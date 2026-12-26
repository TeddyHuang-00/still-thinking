//! 2048. Called "merge" in code, since names can't start with a digit.

pub mod bot;
pub mod slide;

use serde::{Deserialize, Serialize};

use crate::{game::MoveError, rng::Rng};
use slide::{Direction, Merged, Tiles};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum MergeMove {
    /// Pays for and lays out another board.
    New,
    Slide {
        direction: Direction,
    },
}

/// A tile that keeps its identity as it moves, so that it can be animated.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Tile {
    pub id: u32,
    pub cell: u8,
    /// The tile shows two to this power.
    pub power: u8,
}

/// What the player may see.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct MergeView {
    pub side: u8,
    pub tiles: Vec<Tile>,
    /// Tiles that the last move merged into others, where they ended up.
    pub gone: Vec<Tile>,
    pub stuck: bool,
    /// Counts every board started, beginning at 1.
    pub number: u32,
    /// The highest power ever made by hand.
    pub best: u8,
}

/// The board being played, and the record so far.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Desk {
    side: u8,
    tiles: Vec<Tile>,
    #[serde(skip)]
    gone: Vec<Tile>,
    next_id: u32,
    number: u32,
    best: u8,
}

/// What a slide led to.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Played {
    pub merged: Merged,
    /// The board's highest tile, if this move made it.
    pub new_top: Option<u8>,
}

impl Default for Desk {
    /// An empty desk. Call [`Desk::deal`] to lay out a board.
    fn default() -> Self {
        Self {
            side: 4,
            tiles: vec![],
            gone: vec![],
            next_id: 0,
            number: 0,
            best: 0,
        }
    }
}

impl Desk {
    pub fn deal(&mut self, side: u8, rng: &mut Rng) {
        self.side = side;
        self.number += 1;
        self.gone.clear();
        self.tiles.clear();
        let start = Tiles::start(side, rng);
        for (cell, &power) in start.used().iter().enumerate() {
            if power > 0 {
                self.add(cell, power);
            }
        }
    }

    fn add(&mut self, cell: usize, power: u8) {
        self.tiles.push(Tile {
            id: self.next_id,
            cell: cell as u8,
            power,
        });
        self.next_id += 1;
    }

    /// The board without identities, as the rules see it.
    pub fn tiles(&self) -> Tiles {
        let mut tiles = Tiles::empty(self.side);
        for tile in &self.tiles {
            tiles.cells[usize::from(tile.cell)] = tile.power;
        }
        tiles
    }

    pub fn slide(&mut self, direction: Direction, rng: &mut Rng) -> Result<Played, MoveError> {
        let before = self.tiles();
        let slide = before.slide(direction).ok_or(MoveError::NotNow)?;
        self.gone.clear();
        let mut moved: Vec<Tile> = vec![];
        for mut tile in std::mem::take(&mut self.tiles) {
            tile.cell = slide.targets[usize::from(tile.cell)];
            if let Some(partner) = moved.iter_mut().find(|other| other.cell == tile.cell) {
                partner.power += 1;
                self.gone.push(tile);
            } else {
                moved.push(tile);
            }
        }
        self.tiles = moved;

        let mut after = slide.after;
        if let Some(cell) = after.spawn(rng) {
            self.add(cell, after.cells[cell]);
        }
        let top = slide.after.top();
        self.best = self.best.max(top);
        Ok(Played {
            merged: slide.merged,
            new_top: (top > before.top()).then_some(top),
        })
    }

    /// Clears the desk for a new edition, keeping the record.
    pub fn clear(&mut self) {
        self.tiles.clear();
        self.gone.clear();
    }

    pub fn view(&self) -> MergeView {
        MergeView {
            side: self.side,
            tiles: self.tiles.clone(),
            gone: self.gone.clone(),
            stuck: self.tiles().is_stuck(),
            number: self.number,
            best: self.best,
        }
    }

    pub fn is_valid(&self) -> bool {
        let area = self.side.saturating_mul(self.side);
        let unique = |key: fn(&Tile) -> u32| {
            let mut keys: Vec<u32> = self.tiles.iter().map(key).collect();
            keys.sort_unstable();
            keys.is_sorted_by(|a, b| a < b)
        };
        (4..=slide::LARGEST_SIDE as u8).contains(&self.side)
            && self.tiles.iter().all(|tile| {
                tile.cell < area && (1..31).contains(&tile.power) && tile.id < self.next_id
            })
            && unique(|tile| tile.id)
            && unique(|tile| u32::from(tile.cell))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tiles_keep_their_identity_while_the_rules_stay_the_same() {
        let mut rng = Rng::new(8);
        let mut desk = Desk::default();
        desk.deal(4, &mut rng);
        while let Some(direction) = bot::Skill::Glance.choose(&desk.tiles(), &mut rng) {
            let before = desk.clone();
            let expected = before.tiles().slide(direction).unwrap();
            let played = desk.slide(direction, &mut rng).unwrap();

            let (spawned, stayed) = desk.tiles.split_last().unwrap();
            assert_eq!(spawned.id, before.next_id);
            assert_eq!(stayed.len() + desk.gone.len(), before.tiles.len());
            assert_eq!(desk.gone.len(), played.merged.iter().count());
            for tile in stayed.iter().chain(&desk.gone) {
                let old = before.tiles.iter().find(|old| old.id == tile.id).unwrap();
                assert_eq!(tile.cell, expected.targets[usize::from(old.cell)]);
            }
            for tile in stayed {
                assert_eq!(expected.after.cells[usize::from(tile.cell)], tile.power);
            }
            assert!(desk.is_valid());
        }
        assert!(desk.view().stuck);
        assert_eq!(desk.slide(Direction::Up, &mut rng), Err(MoveError::NotNow));
    }
}
