//! Boards full of bent arrows that leave one after the other.

use std::cmp::Reverse;

use serde::{Deserialize, Serialize};

use crate::{
    grid::{Direction, Grid},
    rng::Rng,
};

/// The cells of an arrow, from its head to its tail. There are always two or
/// more, because the second one shows where the head is pointing.
pub type Arrow = Vec<usize>;

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Board {
    pub grid: Grid,
    pub arrows: Vec<Arrow>,
    /// The arrow that each one is tied to. They only leave together.
    pub ties: Vec<Option<usize>>,
    pub gone: Vec<bool>,
}

/// What each arrow has to wait for.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Order(Vec<Vec<usize>>);

/// The cells from the one before `cell` to the edge.
fn ahead(grid: Grid, cell: usize, way: Direction) -> impl Iterator<Item = usize> {
    std::iter::successors(step(grid, cell, way), move |&at| step(grid, at, way))
}

fn step(grid: Grid, cell: usize, way: Direction) -> Option<usize> {
    let width = usize::from(grid.width);
    let (x, y) = (cell % width, cell / width);
    match way {
        Direction::Left => (x > 0).then(|| cell - 1),
        Direction::Right => (x + 1 < width).then_some(cell + 1),
        Direction::Up => (y > 0).then(|| cell - width),
        Direction::Down => (y + 1 < usize::from(grid.height)).then_some(cell + width),
    }
}

const fn opposite(way: Direction) -> Direction {
    match way {
        Direction::Left => Direction::Right,
        Direction::Right => Direction::Left,
        Direction::Up => Direction::Down,
        Direction::Down => Direction::Up,
    }
}

/// Where the head of an arrow points.
pub fn heading(grid: Grid, arrow: &[usize]) -> Option<Direction> {
    let &[head, neck, ..] = arrow else {
        return None;
    };
    let mut ways = Direction::ALL.into_iter();
    ways.find(|&way| step(grid, head, opposite(way)) == Some(neck))
}

impl Board {
    pub const fn blank(grid: Grid) -> Self {
        Self {
            grid,
            arrows: vec![],
            ties: vec![],
            gone: vec![],
        }
    }

    /// Fills a grid with arrows of up to `longest` cells.
    ///
    /// The last arrow to leave is placed first. Every other one gets a way out
    /// past those that are there already, so there is always an order in which
    /// all of them leave. No other order is a dead end, because an arrow that
    /// has left is never in the way.
    pub fn make(grid: Grid, longest: u32, tied: bool, rng: &mut Rng) -> Self {
        let mut taken = vec![false; grid.area()];
        let mut arrows: Vec<Arrow> = vec![];
        while let Some((head, way)) = place(grid, &taken, rng) {
            let arrow = grow(grid, &taken, head, way, longest, rng);
            for &cell in &arrow {
                taken[cell] = true;
            }
            arrows.push(arrow);
        }
        fill(grid, &mut taken, &mut arrows);
        let mut ties = vec![None; arrows.len()];
        if tied {
            // Two that were placed one after the other can always leave
            // together.
            for first in (0..arrows.len().saturating_sub(1)).step_by(5) {
                ties[first] = Some(first + 1);
                ties[first + 1] = Some(first);
            }
        }
        Self {
            grid,
            gone: vec![false; arrows.len()],
            arrows,
            ties,
        }
        .in_reading_order()
    }

    /// Numbers the arrows by their heads, so that the numbers don't tell which
    /// one leaves first.
    fn in_reading_order(mut self) -> Self {
        let mut order: Vec<usize> = (0..self.arrows.len()).collect();
        order.sort_unstable_by_key(|&arrow| self.arrows[arrow][0]);
        let mut place = vec![0; order.len()];
        for (new, &old) in order.iter().enumerate() {
            place[old] = new;
        }
        let old = std::mem::take(&mut self.arrows);
        self.arrows = order.iter().map(|&arrow| old[arrow].clone()).collect();
        let tie = |&arrow: &usize| self.ties[arrow].map(|other| place[other]);
        self.ties = order.iter().map(tie).collect();
        self
    }

    /// The arrow on a cell, if it hasn't left.
    pub fn at(&self, cell: usize) -> Option<usize> {
        let here = |&arrow: &usize| !self.gone[arrow] && self.arrows[arrow].contains(&cell);
        (0..self.arrows.len()).find(here)
    }

    /// Works out what is in the way of what.
    pub fn order(&self) -> Order {
        let mut on = vec![None; self.grid.area()];
        for (number, arrow) in self.arrows.iter().enumerate() {
            for &cell in arrow {
                on[cell] = Some(number);
            }
        }
        let in_the_way = |number: usize| {
            let arrow = &self.arrows[number];
            let way = heading(self.grid, arrow).unwrap_or(Direction::Up);
            ahead(self.grid, arrow[0], way).filter_map(|cell| on[cell])
        };
        let waits = (0..self.arrows.len()).map(|number| {
            let tied = self.ties[number];
            let both = [Some(number), tied];
            let all = both.into_iter().flatten().flat_map(in_the_way);
            let mut others: Vec<usize> =
                all.filter(|&other| !both.contains(&Some(other))).collect();
            others.sort_unstable();
            others.dedup();
            others
        });
        Order(waits.collect())
    }

    /// Lets an arrow leave, and whatever is tied to it. Returns those that were
    /// waiting for nothing else.
    pub fn launch(&mut self, arrow: usize, order: &Order) -> Vec<usize> {
        let waiting = order.waiting(&self.gone);
        self.gone[arrow] = true;
        if let Some(other) = self.ties[arrow] {
            self.gone[other] = true;
        }
        let free = |&other: &usize| !self.gone[other] && order.is_free(other, &self.gone);
        waiting.into_iter().filter(free).collect()
    }

    pub fn is_empty(&self) -> bool {
        self.gone.iter().all(|&gone| gone)
    }

    /// How many arrows leave when this one does.
    pub fn size(&self, arrow: usize) -> u32 {
        1 + u32::from(self.ties[arrow].is_some())
    }

    pub fn is_valid(&self, grid: Grid) -> bool {
        let count = self.arrows.len();
        let mut taken = vec![false; grid.area()];
        let mut fits = |&cell: &usize| {
            let free = cell < taken.len() && !taken[cell];
            if free {
                taken[cell] = true;
            }
            free
        };
        let whole = self.arrows.iter().all(|arrow| arrow.iter().all(&mut fits));
        let pairs = self.ties.iter().enumerate().all(|(arrow, tie)| {
            tie.is_none_or(|other| {
                other != arrow
                    && self.ties.get(other) == Some(&Some(arrow))
                    && self.gone[other] == self.gone[arrow]
            })
        });
        self.grid == grid
            && self.gone.len() == count
            && self.ties.len() == count
            && whole
            && pairs
            && self
                .arrows
                .iter()
                .all(|arrow| heading(grid, arrow).is_some())
            && self.can_be_solved()
    }

    /// Whether everything that is left can leave. Always true, unless somebody
    /// has changed the save.
    pub fn can_be_solved(&self) -> bool {
        let order = self.order();
        let mut board = self.clone();
        while let Some(next) = (0..board.arrows.len())
            .find(|&arrow| !board.gone[arrow] && order.is_free(arrow, &board.gone))
        {
            board.launch(next, &order);
        }
        board.is_empty()
    }
}

impl Order {
    /// Whether nothing is left in the way of an arrow.
    pub fn is_free(&self, arrow: usize, gone: &[bool]) -> bool {
        self.0[arrow].iter().all(|&other| gone[other])
    }

    /// The arrows that something is in the way of.
    fn waiting(&self, gone: &[bool]) -> Vec<usize> {
        let waits = |&arrow: &usize| !gone[arrow] && !self.is_free(arrow, gone);
        (0..gone.len()).filter(waits).collect()
    }

    /// The arrows that may leave now.
    pub fn free(&self, gone: &[bool]) -> Vec<usize> {
        let may = |&arrow: &usize| !gone[arrow] && self.is_free(arrow, gone);
        (0..gone.len()).filter(may).collect()
    }
}

/// Lets tails grow into the holes that are left, unless they would get in the
/// way of an arrow that has to leave first.
fn fill(grid: Grid, taken: &mut [bool], arrows: &mut [Arrow]) {
    let ways: Vec<Vec<usize>> = arrows
        .iter()
        .map(|arrow| {
            let way = heading(grid, arrow).unwrap_or(Direction::Up);
            ahead(grid, arrow[0], way).collect()
        })
        .collect();
    for hole in (0..grid.area()).chain((0..grid.area()).rev()) {
        if taken[hole] {
            continue;
        }
        let near = |arrow: &Arrow| {
            let tail = arrow[arrow.len() - 1];
            Direction::ALL
                .into_iter()
                .any(|way| step(grid, hole, way) == Some(tail))
        };
        // Those that were placed later leave earlier.
        let clear = |number: usize| ways[number..].iter().all(|way| !way.contains(&hole));
        let grows = (0..arrows.len()).find(|&number| near(&arrows[number]) && clear(number));
        if let Some(number) = grows {
            arrows[number].push(hole);
            taken[hole] = true;
        }
    }
}

/// Finds a head with a way out for the next arrow, in the middle first. What is
/// near the edge would otherwise lock up the rest.
fn place(grid: Grid, taken: &[bool], rng: &mut Rng) -> Option<(usize, Direction)> {
    /// How many cells luck can outweigh.
    const LUCK: u32 = 3;
    let mut best = None;
    for head in (0..grid.area()).filter(|&cell| !taken[cell]) {
        for way in Direction::ALL {
            let behind = step(grid, head, opposite(way));
            if behind.is_none_or(|cell| taken[cell]) {
                continue;
            }
            let mut length = 0;
            if ahead(grid, head, way).any(|cell| {
                length += 1;
                taken[cell]
            }) {
                continue;
            }
            let rank = 4 * length + rng.below(4 * LUCK);
            if best.is_none_or(|(most, _)| rank > most) {
                best = Some((rank, (head, way)));
            }
        }
    }
    best.map(|(_, place)| place)
}

/// Gives a head its body, which winds through whatever is still empty.
fn grow(
    grid: Grid,
    taken: &[bool],
    head: usize,
    way: Direction,
    longest: u32,
    rng: &mut Rng,
) -> Arrow {
    let own: Vec<usize> = ahead(grid, head, way).collect();
    let mut arrow = vec![head];
    arrow.extend(step(grid, head, opposite(way)));
    let length = 2 + rng.below(longest - 1);
    while arrow.len() < length as usize {
        let tail = arrow[arrow.len() - 1];
        let empty = |cell: &usize| !taken[*cell] && !arrow.contains(cell);
        let around = |cell| {
            Direction::ALL
                .into_iter()
                .filter_map(move |way| step(grid, cell, way))
        };
        let next = around(tail)
            .filter(|cell| empty(cell) && !own.contains(cell))
            // Tight corners first, or they would stay empty.
            .map(|cell| {
                let room = around(cell).filter(empty).count() as u32;
                (Reverse(2 * room + rng.below(4)), cell)
            })
            .max();
        let Some((_, cell)) = next else {
            break;
        };
        arrow.push(cell);
    }
    arrow
}

#[cfg(test)]
mod tests {
    use super::*;

    fn boards(tied: bool) -> impl Iterator<Item = Board> {
        let grids = [(5, 5, 4), (7, 8, 5), (9, 11, 7), (12, 15, 9)];
        grids.into_iter().flat_map(move |(width, height, longest)| {
            (0..20).map(move |seed| {
                let grid = Grid::new(width, height);
                Board::make(grid, longest, tied, &mut Rng::new(seed))
            })
        })
    }

    #[test]
    fn every_board_is_nearly_full_and_can_be_solved() {
        let (mut filled, mut area) = (0, 0);
        for tied in [false, true] {
            for board in boards(tied) {
                assert!(board.is_valid(board.grid));
                filled += board.arrows.iter().map(Vec::len).sum::<usize>();
                area += board.grid.area();
            }
        }
        assert!(filled * 20 > area * 19, "{filled} of {area}");
    }

    #[test]
    fn whatever_leaves_first_the_rest_can_follow() {
        let mut rng = Rng::new(3);
        for mut board in boards(true) {
            let order = board.order();
            loop {
                let free = order.free(&board.gone);
                if free.is_empty() {
                    break;
                }
                let next = free[rng.below(free.len() as u32) as usize];
                board.launch(next, &order);
            }
            assert!(board.is_empty());
        }
    }

    #[test]
    fn an_arrow_waits_for_whatever_is_before_its_head() {
        // > > v
        // . . v
        let grid = Grid::new(3, 2);
        let mut board = Board {
            grid,
            arrows: vec![vec![1, 0], vec![5, 2]],
            ties: vec![None, None],
            gone: vec![false, false],
        };
        assert_eq!(heading(grid, &board.arrows[0]), Some(Direction::Right));
        let order = board.order();
        assert_eq!(order.free(&board.gone), [1]);
        assert_eq!(board.launch(1, &order), [0]);
        assert_eq!(board.at(2), None);
        assert_eq!(board.at(0), Some(0));
    }

    #[test]
    fn tied_arrows_leave_together() {
        let board = boards(true).last().unwrap();
        let order = board.order();
        let tied = board.ties.iter().flatten().count();
        assert!(tied > 4);
        for (arrow, tie) in board.ties.iter().enumerate() {
            let Some(other) = *tie else { continue };
            assert_eq!(order.0[arrow], order.0[other]);
            let mut board = board.clone();
            board.launch(arrow, &order);
            assert!(board.gone[other]);
        }
    }
}
