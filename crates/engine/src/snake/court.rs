//! The court that a snake moves on, and the rules of moving.

use std::collections::VecDeque;

use serde::{Deserialize, Serialize};

use crate::{
    grid::{Direction, Grid},
    rng::Rng,
};

pub const LARGEST_SIDE: u8 = 20;
const AREA: usize = LARGEST_SIDE as usize * LARGEST_SIDE as usize;

/// The length of a new snake. It never gets shorter than this.
pub const SHORTEST: usize = 3;

/// Whether something is true of each cell.
pub type Mask = [bool; AREA];

/// Something to eat.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Food {
    pub cell: u16,
    /// Moves until it vanishes. Only golden food does that.
    pub left: Option<u16>,
}

/// What was eaten in one move.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Bites {
    pub plain: u8,
    pub golden: u8,
}

/// Courts are square. Their sides are even, or no snake could ever fill them.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Court {
    pub side: u8,
    /// Whether the walls let a snake through to the opposite side.
    pub open: bool,
    /// Whether every bite turns the snake around.
    pub twisted: bool,
    /// Cells from the head to the tail.
    pub body: VecDeque<u16>,
    pub food: Vec<Food>,
    /// Moves for which the tail stays where it is, because the snake has eaten.
    pub growing: u16,
    /// Moves since the last bite.
    pub hunger: u16,
}

impl Court {
    /// A short snake in the middle, and nothing to eat yet.
    pub fn new(side: u8, open: bool) -> Self {
        // Circuits run to the right in even rows.
        let row = u16::from(side / 2) & !1;
        let tail = row * u16::from(side) + u16::from(side / 2) - 2;
        Self {
            side,
            open,
            twisted: false,
            body: (tail..tail + SHORTEST as u16).rev().collect(),
            food: vec![],
            growing: 0,
            hunger: 0,
        }
    }

    #[must_use]
    pub fn with_twist(self, twisted: bool) -> Self {
        Self { twisted, ..self }
    }

    pub const fn grid(&self) -> Grid {
        Grid::new(self.side, self.side)
    }

    pub const fn area(&self) -> usize {
        self.grid().area()
    }

    pub fn head(&self) -> u16 {
        self.body[0]
    }

    pub fn tail(&self) -> u16 {
        self.body[self.body.len() - 1]
    }

    /// Where the snake is going.
    pub fn heading(&self) -> Direction {
        let towards =
            |&direction: &Direction| self.next(self.body[1], direction) == Some(self.body[0]);
        Direction::ALL
            .into_iter()
            .find(towards)
            .unwrap_or(Direction::Right)
    }

    /// The cell beside another one, unless there is a wall between them.
    pub fn next(&self, cell: u16, direction: Direction) -> Option<u16> {
        let side = u16::from(self.side);
        let (x, y) = (cell % side, cell / side);
        let last = side - 1;
        let (at_wall, inside, opposite) = match direction {
            Direction::Left => (x == 0, cell.wrapping_sub(1), cell + last),
            Direction::Right => (x == last, cell + 1, cell.wrapping_sub(last)),
            Direction::Up => (y == 0, cell.wrapping_sub(side), cell + last * side),
            Direction::Down => (y == last, cell + side, cell.wrapping_sub(last * side)),
        };
        match (at_wall, self.open) {
            (false, _) => Some(inside),
            (true, true) => Some(opposite),
            (true, false) => None,
        }
    }

    pub fn beside(&self, cell: u16) -> impl Iterator<Item = u16> {
        Direction::ALL
            .into_iter()
            .filter_map(move |direction| self.next(cell, direction))
    }

    /// The cells that will still be taken after one more move.
    pub fn taken(&self) -> Mask {
        let mut taken = [false; AREA];
        let staying = self.body.len() - usize::from(self.growing == 0);
        for &cell in self.body.iter().take(staying) {
            taken[usize::from(cell)] = true;
        }
        taken
    }

    fn is_taken(&self, cell: u16) -> bool {
        let staying = self.body.len() - usize::from(self.growing == 0);
        self.body.iter().take(staying).any(|&part| part == cell)
    }

    /// Where a move leads, if nothing is in the way.
    pub fn target(&self, direction: Direction) -> Option<u16> {
        self.next(self.head(), direction)
            .filter(|&cell| !self.is_taken(cell))
    }

    pub fn is_stuck(&self) -> bool {
        Direction::ALL.iter().all(|&d| self.target(d).is_none())
    }

    /// Bites still needed to fill the court after accounting for pending
    /// growth.
    pub fn room(&self) -> usize {
        self.area()
            .saturating_sub(self.body.len() + usize::from(self.growing))
    }

    pub fn is_full(&self) -> bool {
        self.room() == 0
    }

    /// Moves one cell and eats what is there, and also whatever lies up to
    /// `reach` cells straight ahead. Returns `None` if something is in the way.
    pub fn go(&mut self, direction: Direction, reach: u8) -> Option<Bites> {
        let mut bites = Bites::default();
        let target = self.target(direction)?;
        if self.growing > 0 {
            self.growing -= 1;
        } else {
            self.body.pop_back();
        }
        self.body.push_front(target);
        for food in &mut self.food {
            food.left = food.left.map(|left| left - 1);
        }
        self.eat(target, &mut bites);
        let mut ahead = target;
        for _ in 0..reach {
            match self.next(ahead, direction) {
                Some(cell) if !self.body.contains(&cell) => ahead = cell,
                _ => break,
            }
            self.eat(ahead, &mut bites);
        }
        self.food.retain(|food| food.left != Some(0));
        if bites == Bites::default() {
            self.hunger = self.hunger.saturating_add(1);
        } else {
            self.hunger = 0;
            if self.twisted {
                self.turn_around();
            }
        }
        Some(bites)
    }

    /// Makes the tail the head, unless it has nowhere to go.
    fn turn_around(&mut self) {
        self.body.make_contiguous().reverse();
        if self.is_stuck() {
            self.body.make_contiguous().reverse();
        }
    }

    /// Whether nothing is in the way for some cells straight ahead.
    pub fn is_clear(&self, cells: u8) -> bool {
        let heading = self.heading();
        let ahead = std::iter::successors(self.target(heading), |&cell| self.next(cell, heading));
        let free = ahead.take_while(|&cell| !self.is_taken(cell));
        free.take(cells.into()).count() == usize::from(cells)
    }

    fn eat(&mut self, cell: u16, bites: &mut Bites) {
        if let Some(at) = self.food.iter().position(|food| food.cell == cell) {
            let food = self.food.swap_remove(at);
            self.growing += 1;
            match food.left {
                Some(_) => bites.golden += 1,
                None => bites.plain += 1,
            }
        }
    }

    /// Puts down food until there are `count` plain pieces, as far as they fit.
    pub fn feed(&mut self, count: u8, rng: &mut Rng) {
        let plain = |food: &&Food| food.left.is_none();
        while self.food.iter().filter(plain).count() < usize::from(count) {
            let Some(cell) = self.free_cell(rng) else {
                return;
            };
            self.food.push(Food { cell, left: None });
        }
    }

    /// Puts down golden food for some moves, if there is room.
    pub fn treat(&mut self, moves: u16, rng: &mut Rng) {
        if let Some(cell) = self.free_cell(rng) {
            let left = Some(moves);
            self.food.push(Food { cell, left });
        }
    }

    fn free_cell(&self, rng: &mut Rng) -> Option<u16> {
        let mut taken = [false; AREA];
        let food = self.food.iter().map(|food| &food.cell);
        for &cell in self.body.iter().chain(food) {
            taken[usize::from(cell)] = true;
        }
        let free = || (0..self.area()).filter(|&cell| !taken[cell]);
        let count = free().count() as u32;
        (count > 0).then(|| free().nth(rng.below(count) as usize).unwrap_or(0) as u16)
    }

    /// Loses half of the body, and more if that isn't enough to move on.
    pub fn shed(&mut self) {
        self.growing = 0;
        loop {
            let half = self.body.len().div_ceil(2).max(SHORTEST);
            self.body.truncate(half);
            if half == SHORTEST || !self.is_stuck() {
                return;
            }
        }
    }

    /// One character for each cell, row by row: `.` is free, `o` is food, `H`
    /// is the head, and `<`, `>`, `^` and `v` are parts of the body, pointing
    /// towards the head.
    pub fn picture(&self) -> String {
        let mut cells = vec!['.'; self.area()];
        for food in &self.food {
            cells[usize::from(food.cell)] = 'o';
        }
        for (&ahead, &cell) in self.body.iter().zip(self.body.iter().skip(1)) {
            let direction = Direction::ALL
                .into_iter()
                .find(|&direction| self.next(cell, direction) == Some(ahead));
            cells[usize::from(cell)] = match direction {
                Some(Direction::Left) => '<',
                Some(Direction::Right) => '>',
                Some(Direction::Up) => '^',
                _ => 'v',
            };
        }
        cells[usize::from(self.head())] = 'H';
        cells.into_iter().collect()
    }

    /// Whether a loaded court could have come from real play.
    pub fn is_valid(&self) -> bool {
        let area = self.area();
        let mut seen = [false; AREA];
        let mut once = |cell: u16| {
            let cell = usize::from(cell);
            cell < area && !std::mem::replace(&mut seen[cell], true)
        };
        let side = (6..=LARGEST_SIDE).contains(&self.side) && self.side.is_multiple_of(2);
        side && (SHORTEST..=area).contains(&self.body.len())
            && usize::from(self.growing) <= area
            && self.body.iter().all(|&cell| once(cell))
            && self.food.iter().all(|food| once(food.cell))
            && self.food.iter().all(|food| food.left != Some(0))
            && self
                .body
                .iter()
                .zip(self.body.iter().skip(1))
                // Walls may have opened since, but never the other way round.
                .all(|(&ahead, &cell)| self.beside(cell).any(|beside| beside == ahead))
    }
}

#[cfg(test)]
mod tests {
    use Direction::{Down, Left, Right, Up};

    use super::*;

    fn court(side: u8, body: &[u16]) -> Court {
        Court {
            body: body.iter().copied().collect(),
            ..Court::new(side, false)
        }
    }

    fn plain(cell: u16) -> Food {
        Food { cell, left: None }
    }

    #[test]
    fn a_new_snake_lies_in_the_middle_and_goes_right() {
        for side in crate::snake::COURTS {
            let court = Court::new(side, false);
            assert!(court.is_valid());
            assert_eq!(court.heading(), Right);
            assert_eq!(court.target(Left), None, "there is no turning on the spot");
        }
    }

    #[test]
    fn walls_and_bodies_are_in_the_way_but_a_leaving_tail_is_not() {
        let mut snake = court(6, &[0, 1, 7, 6]);
        assert_eq!((snake.target(Up), snake.target(Left)), (None, None));
        assert_eq!(snake.target(Right), None);
        assert_eq!(snake.target(Down), Some(6), "the tail moves away in time");
        snake.growing = 1;
        assert!(snake.is_stuck(), "unless the snake is growing");
    }

    #[test]
    fn eating_makes_the_snake_longer_by_one() {
        let mut snake = court(6, &[8, 7, 6]);
        snake.food = vec![plain(9)];
        let bites = snake.go(Right, 0).unwrap();
        assert_eq!((bites.plain, bites.golden), (1, 0));
        assert_eq!(snake.body, [9, 8, 7]);
        snake.go(Right, 0).unwrap();
        assert_eq!(snake.body, [10, 9, 8, 7]);
        snake.go(Down, 0).unwrap();
        assert_eq!(snake.body.len(), 4);
    }

    #[test]
    fn open_walls_lead_to_the_other_side() {
        let mut snake = court(6, &[0, 1, 2]);
        snake.open = true;
        assert_eq!(snake.target(Left), Some(5));
        assert_eq!(snake.target(Up), Some(30));
        snake.go(Up, 0).unwrap();
        assert_eq!(snake.heading(), Up);
        assert!(snake.is_valid());
        snake.open = false;
        assert!(!snake.is_valid(), "a snake can't lie across a wall");
    }

    #[test]
    fn a_long_tongue_reaches_ahead_but_not_through_anything() {
        let mut snake = court(6, &[13, 12, 6]);
        snake.food = vec![plain(16), plain(17)];
        let bites = snake.go(Right, 2).unwrap();
        assert_eq!(bites.plain, 1, "17 is three cells ahead");
        assert_eq!(snake.food, [plain(17)]);
        let mut snake = court(6, &[13, 12, 18, 19, 20, 21, 15, 9]);
        snake.food = vec![plain(16)];
        assert_eq!(snake.go(Right, 2).unwrap().plain, 0);
    }

    #[test]
    fn golden_food_vanishes_in_time() {
        let mut snake = court(6, &[8, 7, 6]);
        snake.food = vec![Food {
            cell: 35,
            left: Some(2),
        }];
        snake.go(Right, 0).unwrap();
        assert_eq!(snake.food.len(), 1);
        snake.go(Right, 0).unwrap();
        assert_eq!(snake.food.len(), 0);
    }

    #[test]
    fn shedding_always_makes_a_way_out() {
        let mut snake = court(6, &[7, 8, 14, 13, 12, 6, 0, 1, 2]);
        assert!(snake.is_stuck());
        snake.shed();
        assert!(!snake.is_stuck());
        assert!(snake.is_valid());
    }

    #[test]
    fn a_picture_shows_which_way_the_body_goes() {
        let mut snake = court(6, &[13, 7, 8]);
        snake.food = vec![plain(0)];
        assert_eq!(&snake.picture()[..18], "o......v<....H....");
    }
}
