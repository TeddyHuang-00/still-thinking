//! The rules of 2048 on a square grid.
//!
//! Cells hold the power of two on them: 0 is empty, 1 is a 2, 2 is a 4.

use serde::{Deserialize, Serialize};

use crate::{grid::Direction, rng::Rng};

pub const LARGEST_SIDE: usize = 5;
/// Stands for a tile that merges with any other up to [`WILD_LIMIT`], except
/// another of its kind. No grid is large enough to reach it as a number.
pub const WILD: u8 = 31;

/// Without a limit, spending every wild tile on the largest one would double it
/// again and again.
pub const WILD_LIMIT: u8 = 7;
const AREA: usize = LARGEST_SIDE * LARGEST_SIDE;

/// A new tile is a 4 one time in this many, and otherwise a 2.
const FOUR_CHANCE: u32 = 10;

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

/// The power to show for a tile when all tiles start this many seeds higher.
/// The rules never need it, since every tile is lifted alike.
pub const fn shown(power: u8, seeds: u8) -> u8 {
    match power {
        0 | WILD => power,
        _ => power + seeds,
    }
}

/// What two tiles become, if they merge. `open` is 0 if there is no second one.
fn merged(power: u8, open: u8) -> Option<u8> {
    let same = if power == WILD { open } else { power };
    let wild = power == WILD || open == WILD;
    match wild {
        _ if open == 0 => None,
        true => (same <= WILD_LIMIT).then_some(same + 1),
        false => (power == open).then_some(power + 1),
    }
}

impl Tiles {
    pub const fn empty(side: u8) -> Self {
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

    /// The highest power, not counting wild tiles.
    pub fn top(&self) -> u8 {
        let numbered = self.used().iter().copied().filter(|&power| power < WILD);
        numbered.max().unwrap_or(0)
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
                if let Some(power) = merged(power, open) {
                    let target = at(next - 1);
                    slide.after.cells[target] = power;
                    slide.targets[at(step)] = target as u8;
                    slide.merged.push(power);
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
            && self.used().iter().all(|&power| power <= WILD)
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
    fn a_wild_tile_merges_with_anything_but_another_one() {
        let before = tiles(&[&[3, WILD, 0], &[WILD, 0, 5], &[WILD, WILD, 0]]);
        let after = before.slide(Direction::Left).unwrap().after;
        assert_eq!(after, tiles(&[&[4, 0, 0], &[6, 0, 0], &[WILD, WILD, 0]]));
        assert_eq!(before.top(), 5);
    }

    #[test]
    fn it_makes_no_difference_whether_a_wild_tile_moves_or_waits() {
        for power in 1..=12 {
            let pairs = tiles(&[&[WILD, power], &[power, WILD]]);
            let slid = pairs.slide(Direction::Left).map(|slide| slide.after);
            let both = tiles(&[&[power + 1, 0], &[power + 1, 0]]);
            let expected = (power <= WILD_LIMIT).then_some(both);
            assert_eq!(slid, expected, "2 to the power of {power}");
        }
    }

    #[test]
    fn wild_tiles_are_taken_one_at_a_time_from_the_wall_on() {
        let large = WILD_LIMIT + 2;
        let before = tiles(&[&[WILD, 3, WILD, large], &[0; 4], &[0; 4], &[0; 4]]);
        let row = |direction| before.slide(direction).unwrap().after.cells[..4].to_vec();
        assert_eq!(row(Direction::Left), [4, WILD, large, 0]);
        assert_eq!(row(Direction::Right), [0, WILD, 4, large]);
    }

    #[test]
    fn a_full_board_goes_on_as_long_as_a_wild_tile_can_merge() {
        let large = WILD_LIMIT + 1;
        assert!(!tiles(&[&[1, WILD], &[2, large]]).is_stuck());
        assert!(!tiles(&[&[WILD, large], &[WILD_LIMIT, 1]]).is_stuck());
        assert!(tiles(&[&[large, WILD], &[2, large]]).is_stuck());
        assert!(tiles(&[&[WILD, WILD], &[large, large + 1]]).is_stuck());
    }

    #[test]
    fn a_move_that_changes_nothing_is_not_a_move() {
        let board = tiles(&[&[1, 2], &[0, 0]]);
        assert_eq!(board.slide(Direction::Up), None);
        assert!(!board.is_stuck());
        assert!(tiles(&[&[1, 2], &[2, 1]]).is_stuck());
    }
}
