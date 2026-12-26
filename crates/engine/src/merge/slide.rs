//! The rules of 2048 on a square grid.
//!
//! Cells hold the power of two on them: 0 is empty, 1 is a 2, 2 is a 4.

use serde::{Deserialize, Serialize};

use crate::rng::Rng;

pub const LARGEST_SIDE: usize = 5;
/// More than a 5 × 5 grid can ever reach, and what the tables allow for.
const HIGHEST: u8 = 31;
const AREA: usize = LARGEST_SIDE * LARGEST_SIDE;

/// A new tile is a 4 one time in this many, and otherwise a 2.
const FOUR_CHANCE: u32 = 10;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Direction {
    Left,
    Right,
    Up,
    Down,
}

impl Direction {
    pub const ALL: [Self; 4] = [Self::Down, Self::Left, Self::Right, Self::Up];
}

/// A grid of tiles. Only the first `side × side` cells are used.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Tiles {
    pub side: u8,
    pub cells: [u8; AREA],
}

/// What a move does, before the new tile appears.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Slide {
    pub after: Tiles,
    /// The powers created by merging.
    pub merged: Merged,
    /// Where the tile in each cell went.
    pub targets: [u8; AREA],
}

/// A short list that needs no allocation, since bots slide very often.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Merged {
    powers: [u8; AREA / 2],
    len: u8,
}

impl Merged {
    fn push(&mut self, power: u8) {
        self.powers[usize::from(self.len)] = power;
        self.len += 1;
    }

    pub fn iter(&self) -> impl Iterator<Item = u8> {
        self.powers.into_iter().take(usize::from(self.len))
    }
}

impl Tiles {
    pub fn empty(side: u8) -> Self {
        Self {
            side,
            cells: [0; AREA],
        }
    }

    /// A new board: two tiles.
    pub fn start(side: u8, rng: &mut Rng) -> Self {
        let mut tiles = Self::empty(side);
        tiles.spawn(rng);
        tiles.spawn(rng);
        tiles
    }

    pub fn area(self) -> usize {
        usize::from(self.side) * usize::from(self.side)
    }

    pub fn used(&self) -> &[u8] {
        &self.cells[..self.area()]
    }

    pub fn top(&self) -> u8 {
        self.used().iter().copied().max().unwrap_or(0)
    }

    pub fn empties(&self) -> usize {
        self.used().iter().filter(|&&cell| cell == 0).count()
    }

    /// Puts a 2 or a 4 on a random empty cell and returns the cell.
    pub fn spawn(&mut self, rng: &mut Rng) -> Option<usize> {
        let empties = self.empties();
        if empties == 0 {
            return None;
        }
        let pick = rng.below(empties as u32) as usize;
        let cell = (0..self.area()).filter(|&c| self.cells[c] == 0).nth(pick)?;
        self.cells[cell] = if rng.below(FOUR_CHANCE) == 0 { 2 } else { 1 };
        Some(cell)
    }

    /// Slides every tile, or `None` if nothing would move.
    pub fn slide(&self, direction: Direction) -> Option<Slide> {
        let side = usize::from(self.side);
        let mut slide = Slide {
            after: Self::empty(self.side),
            merged: Merged::default(),
            targets: [0; AREA],
        };
        for line in 0..side {
            let at = |step: usize| match direction {
                Direction::Left => line * side + step,
                Direction::Right => line * side + side - 1 - step,
                Direction::Up => step * side + line,
                Direction::Down => (side - 1 - step) * side + line,
            };
            let mut next = 0;
            // The tile that could still merge, if there is one.
            let mut open = 0;
            for step in 0..side {
                let power = self.cells[at(step)];
                if power == 0 {
                    continue;
                }
                if power == open {
                    let target = at(next - 1);
                    slide.after.cells[target] = power + 1;
                    slide.targets[at(step)] = target as u8;
                    slide.merged.push(power + 1);
                    open = 0;
                } else {
                    slide.after.cells[at(next)] = power;
                    slide.targets[at(step)] = at(next) as u8;
                    open = power;
                    next += 1;
                }
            }
        }
        (slide.after != *self).then_some(slide)
    }

    /// Whether loaded tiles fit a real grid.
    pub fn is_valid(&self) -> bool {
        (4..=LARGEST_SIDE as u8).contains(&self.side)
            && self.cells[self.area()..].iter().all(|&cell| cell == 0)
            && self.top() < HIGHEST
    }

    pub fn is_stuck(&self) -> bool {
        self.empties() == 0 && Direction::ALL.iter().all(|&d| self.slide(d).is_none())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tiles(rows: &[&[u8]]) -> Tiles {
        let mut tiles = Tiles::empty(rows.len() as u8);
        for (cell, &power) in rows.iter().copied().flatten().enumerate() {
            tiles.cells[cell] = power;
        }
        tiles
    }

    #[test]
    fn equal_neighbours_merge_once_per_move() {
        let before = tiles(&[&[1, 1, 1, 1], &[1, 0, 1, 2], &[0, 0, 0, 3], &[3, 2, 2, 0]]);
        let slide = before.slide(Direction::Left).unwrap();
        let after = tiles(&[&[2, 2, 0, 0], &[2, 2, 0, 0], &[3, 0, 0, 0], &[3, 3, 0, 0]]);
        assert_eq!(slide.after, after);
        assert_eq!(slide.merged.iter().collect::<Vec<_>>(), [2, 2, 2, 3]);
        assert_eq!(slide.targets[..4], [0, 0, 1, 1]);
    }

    #[test]
    fn tiles_slide_in_every_direction() {
        let before = tiles(&[&[0, 1, 0], &[0, 0, 0], &[1, 0, 0]]);
        let ends = |direction| {
            let after = before.slide(direction).unwrap().after;
            (0..9).filter(|&c| after.cells[c] == 1).collect::<Vec<_>>()
        };
        assert_eq!(ends(Direction::Left), [0, 6]);
        assert_eq!(ends(Direction::Right), [2, 8]);
        assert_eq!(ends(Direction::Up), [0, 1]);
        assert_eq!(ends(Direction::Down), [6, 7]);
    }

    #[test]
    fn a_move_that_changes_nothing_is_not_a_move() {
        let board = tiles(&[&[1, 2], &[0, 0]]);
        assert_eq!(board.slide(Direction::Up), None);
        assert!(!board.is_stuck());
        assert!(tiles(&[&[1, 2], &[2, 1]]).is_stuck());
    }
}
