//! Bots that play Snake.

use std::collections::VecDeque;

use serde::{Deserialize, Serialize};

use super::court::{Court, LARGEST_SIDE, Mask, SHORTEST};
use crate::{grid::Direction, pay, rng::Rng};

/// Bites that count as a win.
const FEW: u32 = 3;

/// Moves spent looking at a run that is over.
pub const PAUSE: u32 = 6;

const AREA: usize = LARGEST_SIDE as usize * LARGEST_SIDE as usize;

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum Skill {
    /// Heads straight for the food, and avoids only what is right in front of
    /// it.
    Chase,
    /// Looks for the shortest way, and keeps out of corners that are too small.
    Careful,
    /// Goes only where it could still follow its own tail afterwards.
    Patient,
    /// Follows a circuit through every cell, with short cuts while there is
    /// room.
    Circuit,
}

impl Skill {
    pub const ALL: [Self; 4] = [Self::Chase, Self::Careful, Self::Patient, Self::Circuit];

    pub fn at(level: u32) -> Self {
        Self::ALL[(level as usize).min(Self::ALL.len() - 1)]
    }

    /// The next move. It leads into something only if everything does.
    pub fn choose(self, court: &Court) -> Direction {
        let found = match self {
            Self::Chase => None,
            Self::Careful => careful(court),
            Self::Patient => patient(court),
            // A short snake that keeps turning around gets on better without a
            // circuit.
            Self::Circuit if court.twisted && court.body.len() < court.area() / 5 => patient(court),
            Self::Circuit => circuit(court).or_else(|| patient(court)),
        };
        found
            .or_else(|| chase(court))
            .unwrap_or_else(|| court.heading())
    }
}

fn chase(court: &Court) -> Option<Direction> {
    let side = i32::from(court.side);
    let distance = |a: u16, b: u16| {
        let ((ax, ay), (bx, by)) = [a, b]
            .map(i32::from)
            .map(|cell| (cell % side, cell / side))
            .into();
        let along = |from: i32, to: i32| {
            let straight = (from - to).abs();
            if court.open {
                straight.min(side - straight)
            } else {
                straight
            }
        };
        along(ax, bx) + along(ay, by)
    };
    let heading = court.heading();
    ways(court)
        .min_by_key(|&(way, cell)| {
            let food = court.food.iter().map(|food| distance(cell, food.cell));
            (food.min(), way != heading)
        })
        .map(|(way, _)| way)
}

/// Every move that leads somewhere, and the cell it leads to.
fn ways(court: &Court) -> impl Iterator<Item = (Direction, u16)> {
    let target = |way| court.target(way).map(|cell| (way, cell));
    Direction::ALL.into_iter().filter_map(target)
}

const FAR: u16 = u16::MAX;

/// Moves to each cell from the nearest of some others.
fn flood(court: &Court, taken: &Mask, from: impl Iterator<Item = u16>) -> [u16; AREA] {
    let mut moves = [FAR; AREA];
    let mut queue = VecDeque::with_capacity(AREA);
    for cell in from {
        moves[usize::from(cell)] = 0;
        queue.push_back(cell);
    }
    while let Some(cell) = queue.pop_front() {
        for beside in court.beside(cell) {
            let at = usize::from(beside);
            if moves[at] == FAR && !taken[at] {
                moves[at] = moves[usize::from(cell)] + 1;
                queue.push_back(beside);
            }
        }
    }
    moves
}

fn careful(court: &Court) -> Option<Direction> {
    let taken = court.taken();
    let to_food = flood(court, &taken, court.food.iter().map(|food| food.cell));
    let room = |cell: u16| {
        let reached = flood(court, &taken, std::iter::once(cell));
        reached.iter().filter(|&&moves| moves != FAR).count()
    };
    ways(court)
        .map(|(way, cell)| (way, to_food[usize::from(cell)], room(cell)))
        .min_by_key(|&(_, moves, room)| {
            let cramped = room < court.body.len();
            (
                cramped,
                if cramped {
                    usize::MAX - room
                } else {
                    moves.into()
                },
            )
        })
        .map(|(way, ..)| way)
}

fn patient(court: &Court) -> Option<Direction> {
    let taken = court.taken();
    let to_food = flood(court, &taken, court.food.iter().map(|food| food.cell));
    // Going round and round is safe but leads nowhere, so patience has an end.
    let starving = usize::from(court.hunger) > 2 * court.area();
    let nearest = ways(court)
        .map(|(way, cell)| (way, cell, to_food[usize::from(cell)]))
        .filter(|&(.., moves)| moves != FAR)
        .min_by_key(|&(.., moves)| moves);
    if let Some((way, first, _)) = nearest
        && (starving || leaves_a_way_out(court, &to_food, first))
    {
        return Some(way);
    }
    // Stay close behind the tail, on the longest way there, and wait for room.
    let to_tail = flood(court, &taken, std::iter::once(court.tail()));
    ways(court)
        .map(|(way, cell)| (way, to_tail[usize::from(cell)]))
        .filter(|&(_, moves)| moves != FAR)
        .max_by_key(|&(_, moves)| moves)
        .map(|(way, _)| way)
}

/// Whether the snake could still reach its tail after going to the food.
fn leaves_a_way_out(court: &Court, to_food: &[u16; AREA], first: u16) -> bool {
    let mut path = vec![first];
    let mut cell = first;
    while to_food[usize::from(cell)] > 0 {
        let closer = to_food[usize::from(cell)] - 1;
        let mut around = court.beside(cell);
        let Some(next) = around.find(|&beside| to_food[usize::from(beside)] == closer) else {
            return false;
        };
        cell = next;
        path.push(cell);
    }
    // Whatever was eaten on the way has let the snake grow by then.
    let after = path.iter().rev().chain(&court.body);
    let after: Vec<u16> = after.copied().take(court.body.len() + 1).collect();
    let (head, tail) = (after[0], after[after.len() - 1]);
    let mut taken = [false; AREA];
    for &cell in &after[..after.len() - 1] {
        taken[usize::from(cell)] = true;
    }
    let from_tail = flood(court, &taken, std::iter::once(tail));
    let mut around_head = court.beside(head);
    around_head.any(|cell| from_tail[usize::from(cell)] != FAR) || after.len() == court.area()
}

/// Where a cell comes in a circuit that passes through all of them: up the
/// first column, and then to and fro through the rest of each row.
const fn place(side: u16, cell: u16) -> u16 {
    let (x, y) = (cell % side, cell / side);
    match (x, y % 2) {
        (0, _) if y == 0 => 0,
        (0, _) => side * side - y,
        (_, 0) => y * (side - 1) + x,
        _ => (y + 1) * (side - 1) + 1 - x,
    }
}

/// Room kept between the head and the tail when taking a short cut, for food
/// that turns up right then.
const MARGIN: u16 = 3;

/// The next move along the circuit, in the direction that the body lies in.
/// `None` if it doesn't follow the circuit at all, which can happen when
/// somebody else has steered.
fn circuit(court: &Court) -> Option<Direction> {
    round(court, false).or_else(|| round(court, true))
}

fn round(court: &Court, backwards: bool) -> Option<Direction> {
    let side = u16::from(court.side);
    let area = side * side;
    let ahead = |from: u16, to: u16| {
        let (from, to) = if backwards { (to, from) } else { (from, to) };
        (place(side, to) + area - place(side, from)) % area
    };
    let (head, tail) = (court.head(), court.tail());
    let from_tail = court.body.iter().map(|&cell| ahead(tail, cell));
    if !from_tail.is_sorted_by(|nearer, farther| nearer > farther) {
        return None;
    }
    let room = ahead(head, tail);
    let food = court.food.iter().map(|food| ahead(head, food.cell)).min();
    let short_cuts = court.body.len() < court.area() / 2;
    let furthest = if short_cuts {
        room.saturating_sub(MARGIN + court.food.len() as u16)
            .min(food.unwrap_or(1))
    } else {
        1
    };
    ways(court)
        .map(|(way, cell)| (way, ahead(head, cell)))
        .filter(|&(_, skipped)| skipped <= furthest.max(1))
        .max_by_key(|&(_, skipped)| skipped)
        .map(|(way, _)| way)
}

/// A bot plays by the plain rules, whatever tools the player has.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Bot {
    pub court: Court,
    eaten: u32,
    pause: u32,
}

impl Bot {
    pub fn new(side: u8, twisted: bool) -> Self {
        Self {
            court: Court::new(side, false).with_twist(twisted),
            eaten: 0,
            pause: 0,
        }
    }

    /// Makes one move and returns the charge it brings. The next run takes
    /// place on a court with sides of `side` cells.
    pub fn step(&mut self, skill: Skill, side: u8, rng: &mut Rng) -> f64 {
        if self.pause > 0 {
            self.pause -= 1;
            if self.pause == 0 {
                *self = Self::new(side, self.court.twisted);
            }
            return 0.0;
        }
        self.court.feed(1, rng);
        let Some(bites) = self.court.go(skill.choose(&self.court), 0) else {
            self.pause = PAUSE;
            return 0.0;
        };
        if bites.plain == 0 {
            return 0.0;
        }
        self.eaten += 1;
        let earned = pay::bite(self.eaten, self.court.side);
        if self.court.is_full() {
            self.pause = PAUSE;
            return earned + pay::full_court(self.eaten, self.court.side);
        }
        earned
    }

    /// Whether the last bite counts as a win. Bots don't get as far as players,
    /// so they need fewer bites for one.
    pub fn wins(&self) -> bool {
        self.eaten.is_multiple_of(FEW) || self.court.is_full()
    }

    pub fn is_valid(&self) -> bool {
        self.court.is_valid()
            && !self.court.open
            && self.pause <= PAUSE
            && self.eaten as usize + SHORTEST >= self.court.body.len()
            && self.eaten as usize <= self.court.area()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::snake::COURTS;

    /// Plays whole runs and returns the bites in each.
    fn play(skill: Skill, side: u8, runs: usize) -> Vec<u32> {
        let mut rng = Rng::new(8);
        let mut bot = Bot::new(side, false);
        let mut bites = vec![];
        while bites.len() < runs {
            bot.step(skill, side, &mut rng);
            assert!(bot.is_valid());
            if bot.pause == PAUSE {
                bites.push(bot.eaten);
            }
        }
        bites
    }

    #[test]
    fn a_circuit_visits_every_cell_and_closes() {
        for side in COURTS {
            let court = Court::new(side, false);
            let area = court.area() as u16;
            let mut cells: Vec<u16> = (0..area).collect();
            cells.sort_by_key(|&cell| place(side.into(), cell));
            let places = cells.iter().map(|&cell| place(side.into(), cell));
            assert!(places.eq(0..area), "every place is taken once");
            for at in 0..cells.len() {
                let next = cells[(at + 1) % cells.len()];
                assert!(court.beside(cells[at]).any(|cell| cell == next));
            }
        }
    }

    /// This also shows that every court can be filled.
    #[test]
    fn bots_on_a_circuit_fill_every_court() {
        for (side, runs) in COURTS.into_iter().zip([60, 40, 20, 10, 4]) {
            let full = u32::from(side) * u32::from(side) - SHORTEST as u32;
            assert_eq!(play(Skill::Circuit, side, runs), vec![full; runs]);
        }
    }

    #[test]
    fn each_skill_beats_the_one_below() {
        for side in [10, 16] {
            let pay = Skill::ALL.map(|skill| {
                let (mut rng, mut bot) = (Rng::new(8), Bot::new(side, false));
                let moves = 60_000;
                let paid = (0..moves).map(|_| bot.step(skill, side, &mut rng));
                paid.sum::<f64>() / f64::from(moves)
            });
            assert!(pay.is_sorted_by(|a, b| a * 1.1 < *b), "{pay:?}");
        }
    }

    #[test]
    fn a_circuit_can_be_joined_after_somebody_else_has_steered() {
        let mut rng = Rng::new(2);
        let mut court = Court::new(10, true);
        for step in 0..300 {
            court.feed(3, &mut rng);
            let skill = if step < 60 {
                Skill::Chase
            } else {
                Skill::Circuit
            };
            assert!(court.go(skill.choose(&court), 1).is_some(), "{step}");
        }
        assert!(court.body.len() > 20);
    }
}
