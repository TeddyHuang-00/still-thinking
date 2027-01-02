//! 2048. Called "merge" in code, since names can't start with a digit.

pub mod bot;
pub mod slide;

use serde::{Deserialize, Serialize};
use slide::{Merged, Tiles, WILD};

use crate::{game::MoveError, grid::Direction, rng::Rng};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum MergeMove {
    /// Pays for and lays out another board.
    New,
    Slide {
        direction: Direction,
    },
    /// Takes back the last slide.
    Undo,
    /// Smashes a tile with the hammer.
    Smash {
        cell: u8,
    },
}

/// What the player owns that changes the rules of the desk.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Tools {
    /// Charges are kept on the desk but cannot be used in No help.
    pub manual: bool,
    pub side: u8,
    /// How many steps higher new tiles start.
    pub seeds: u8,
    /// Slides that can be taken back on each board.
    pub undos: u8,
    /// Tiles that can be smashed on each board.
    pub hammers: u8,
    /// Times that a stuck board is cleared a little.
    pub rescues: u8,
    /// Slides that merge pay more the more of them there are.
    pub combo: bool,
    /// Some new tiles merge with anything.
    pub wild: bool,
}

/// How many tiles come after every slide.
const fn new_tiles(twisted: bool) -> u8 {
    if twisted { 2 } else { 1 }
}

/// Boards count as won at each new tile from 256 up.
pub const FIRST_WIN: u8 = 8;

/// Whether a merged tile is large enough to count as a win.
pub const fn is_large(power: u8) -> bool {
    power >= FIRST_WIN
}

/// One new tile in this many is wild.
const WILD_CHANCE: u32 = 8;
/// Each slide that merges adds this much to what the next one pays.
const COMBO_STEP: f64 = 0.1;
const LONGEST_COMBO: u32 = 20;

/// A tile that keeps its identity as it moves, so that it can be animated.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Tile {
    pub id: u32,
    pub cell: u8,
    /// The tile shows two to this power, or is wild if this is [`slide::WILD`].
    pub power: u8,
}

/// What the player may see.
#[derive(Clone, Debug, PartialEq, Serialize)]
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
    /// The highest power that a wild tile merges with.
    pub reach: u8,
    /// The lowest displayed power that counts as a win at a new high.
    pub first_win: u8,
    /// Silicon already kept after taking back slides on this board.
    pub owed: f64,
    /// What the combo multiplies the next merge by.
    pub combo: f64,
    /// Slides that can be taken back right now.
    pub undos: u8,
    pub hammers: u8,
    pub rescues: u8,
}

/// The board as it was before a slide.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
struct Past {
    tiles: Vec<Tile>,
    combo: u32,
    /// Alloy that the slide paid.
    paid: f64,
}

/// The board being played, and the record so far.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Desk {
    side: u8,
    /// Whether two new tiles come after every slide.
    twisted: bool,
    tiles: Vec<Tile>,
    #[serde(skip)]
    gone: Vec<Tile>,
    next_id: u32,
    number: u32,
    pub best: u8,
    /// The highest tile made on this board, even if it was taken back since.
    top: u8,
    combo: u32,
    undos: u8,
    hammers: u8,
    rescues: u8,
    /// Slides that can still be taken back, oldest first.
    past: Vec<Past>,
    /// Alloy already paid for slides that were taken back.
    owed: f64,
}

/// What a slide led to.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Played {
    pub merged: Merged,
    /// What the combo multiplies this slide by.
    pub combo: f64,
    /// The board's highest tile, if this move made it for the first time.
    pub new_top: Option<u8>,
}

impl Default for Desk {
    /// An empty desk. Call [`Desk::deal`] to lay out a board.
    fn default() -> Self {
        Self {
            side: 4,
            twisted: false,
            tiles: vec![],
            gone: vec![],
            next_id: 0,
            number: 0,
            best: 0,
            top: 0,
            combo: 0,
            undos: 0,
            hammers: 0,
            rescues: 0,
            past: vec![],
            owed: 0.0,
        }
    }
}

impl Desk {
    pub fn deal(&mut self, tools: Tools, rng: &mut Rng) {
        self.clear(self.twisted);
        self.side = tools.side;
        self.undos = tools.undos;
        self.hammers = tools.hammers;
        self.rescues = tools.rescues;
        self.number += 1;
        let start = Tiles::start(self.side, rng);
        for (cell, &power) in start.used().iter().enumerate() {
            if power > 0 {
                self.add(cell, power);
            }
        }
        self.top = start.top();
    }

    /// Lets newly bought tools work on the board that is on the desk.
    pub fn equip(&mut self, old: Tools, new: Tools) {
        self.undos += new.undos - old.undos;
        self.hammers += new.hammers - old.hammers;
        self.rescues += new.rescues - old.rescues;
        if !new.manual {
            self.rescue();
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

    /// Slides the tiles. Tell [`Desk::paid`] what the merges were worth.
    pub fn slide(
        &mut self,
        direction: Direction,
        tools: Tools,
        rng: &mut Rng,
    ) -> Result<Played, MoveError> {
        let before = self.tiles();
        let slide = before.slide(direction).ok_or(MoveError::NotNow)?;
        self.remember();
        self.gone.clear();
        let mut moved: Vec<Tile> = vec![];
        for mut tile in std::mem::take(&mut self.tiles) {
            tile.cell = slide.targets[usize::from(tile.cell)];
            if let Some(partner) = moved.iter_mut().find(|other| other.cell == tile.cell) {
                partner.power = slide.after.cells[usize::from(tile.cell)];
                self.gone.push(tile);
            } else {
                moved.push(tile);
            }
        }
        self.tiles = moved;

        let mut after = slide.after;
        for _ in 0..new_tiles(self.twisted) {
            let Some(cell) = after.spawn(rng) else {
                break;
            };
            let wild = tools.wild && rng.below(WILD_CHANCE) == 0;
            let power = if wild { WILD } else { after.cells[cell] };
            self.add(cell, power);
        }
        let top = slide.after.top();
        self.best = self.best.max(top + tools.seeds);
        // Saves from before this was kept have only the board to go by.
        let highest = self.top.max(before.top());
        self.top = highest.max(top);
        let combo = self.bonus();
        if slide.merged.iter().next().is_none() {
            self.combo /= 2;
        } else if tools.combo {
            self.combo = (self.combo + 1).min(LONGEST_COMBO);
        }
        if !tools.manual {
            self.rescue();
        }
        Ok(Played {
            merged: slide.merged,
            combo,
            new_top: (top > highest).then_some(top),
        })
    }

    /// Notes what the last slide paid, and returns what is left after settling
    /// what is owed for slides that were taken back.
    pub fn paid(&mut self, alloy: f64) -> f64 {
        if let Some(last) = self.past.last_mut() {
            last.paid = alloy;
        }
        let settled = alloy.min(self.owed);
        self.owed -= settled;
        alloy - settled
    }

    fn remember(&mut self) {
        if self.undos == 0 {
            return;
        }
        if self.past.len() >= usize::from(self.undos) {
            self.past.remove(0);
        }
        self.past.push(Past {
            tiles: self.tiles.clone(),
            combo: self.combo,
            paid: 0.0,
        });
    }

    /// Takes back the last slide. Its alloy stays, but the next merges pay for
    /// it.
    pub fn undo(&mut self) -> Result<(), MoveError> {
        let past = self.past.pop().ok_or(MoveError::NotNow)?;
        self.undos -= 1;
        self.tiles = past.tiles;
        self.combo = past.combo;
        self.owed += past.paid;
        self.gone.clear();
        Ok(())
    }

    pub fn smash(&mut self, cell: u8) -> Result<(), MoveError> {
        let found = self.tiles.iter().position(|tile| tile.cell == cell);
        let at = found.ok_or_else(|| MoveError::NoSuchCell(cell.into()))?;
        // The last tile has to stay, or nothing could slide.
        if self.hammers == 0 || self.tiles.len() == 1 {
            return Err(MoveError::NotNow);
        }
        self.hammers -= 1;
        self.tiles.remove(at);
        self.gone.clear();
        self.past.clear();
        Ok(())
    }

    /// Clears the smaller half of a stuck board, if a rescue is left.
    fn rescue(&mut self) {
        if self.rescues == 0 || !self.tiles().is_stuck() {
            return;
        }
        self.rescues -= 1;
        self.past.clear();
        let mut powers: Vec<u8> = self.tiles.iter().map(|tile| tile.power).collect();
        powers.sort_unstable();
        let middle = powers[powers.len() / 2];
        self.tiles.retain(|tile| tile.power >= middle);
        self.tiles.truncate(powers.len() - 1);
    }

    fn bonus(&self) -> f64 {
        1.0 + COMBO_STEP * f64::from(self.combo)
    }

    /// Clears the desk for a new edition, keeping the record.
    pub fn clear(&mut self, twisted: bool) {
        self.twisted = twisted;
        self.tiles.clear();
        self.gone.clear();
        self.past.clear();
        self.combo = 0;
        self.owed = 0.0;
    }

    /// The tiles as they look with this many seeds.
    pub fn view(&self, seeds: u8) -> MergeView {
        let shown = |tiles: &[Tile]| {
            let lift = |tile: &Tile| Tile {
                power: slide::shown(tile.power, seeds),
                ..*tile
            };
            tiles.iter().map(lift).collect()
        };
        MergeView {
            side: self.side,
            tiles: shown(&self.tiles),
            gone: shown(&self.gone),
            stuck: self.tiles().is_stuck(),
            number: self.number,
            best: self.best,
            reach: slide::shown(slide::WILD_LIMIT, seeds),
            first_win: slide::shown(FIRST_WIN, seeds),
            owed: self.owed,
            combo: self.bonus(),
            undos: self.undos.min(self.past.len() as u8),
            hammers: self.hammers,
            rescues: self.rescues,
        }
    }

    pub fn is_valid(&self) -> bool {
        (4..=slide::LARGEST_SIDE as u8).contains(&self.side)
            && self.are_valid(&self.tiles)
            && self.past.iter().all(|past| {
                self.are_valid(&past.tiles) && past.combo <= LONGEST_COMBO && past.paid >= 0.0
            })
            && self.past.len() <= usize::from(self.undos)
            && self.combo <= LONGEST_COMBO
            && self.owed >= 0.0
    }

    fn are_valid(&self, tiles: &[Tile]) -> bool {
        let area = self.side.saturating_mul(self.side);
        let unique = |key: fn(&Tile) -> u32| {
            let mut keys: Vec<u32> = tiles.iter().map(key).collect();
            keys.sort_unstable();
            keys.is_sorted_by(|a, b| a < b)
        };
        tiles.iter().all(|tile| {
            tile.cell < area && (1..=WILD).contains(&tile.power) && tile.id < self.next_id
        }) && unique(|tile| tile.id)
            && unique(|tile| u32::from(tile.cell))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const BARE: Tools = Tools {
        manual: false,
        side: 4,
        seeds: 0,
        undos: 0,
        hammers: 0,
        rescues: 0,
        combo: false,
        wild: false,
    };

    /// Plays until no move is left. Returns the slides and the sum of the
    /// merges.
    fn play_out(desk: &mut Desk, tools: Tools, rng: &mut Rng) -> (u32, u64) {
        let (mut slides, mut score) = (0, 0);
        while let Some(direction) = bot::Skill::Glance.choose(&desk.tiles(), rng) {
            let played = desk.slide(direction, tools, rng).unwrap();
            assert!(desk.is_valid());
            slides += 1;
            score += played.merged.iter().map(|power| 1 << power).sum::<u64>();
        }
        (slides, score)
    }

    #[test]
    fn tiles_keep_their_identity_while_the_rules_stay_the_same() {
        let mut rng = Rng::new(8);
        let mut desk = Desk::default();
        desk.deal(BARE, &mut rng);
        while let Some(direction) = bot::Skill::Glance.choose(&desk.tiles(), &mut rng) {
            let before = desk.clone();
            let expected = before.tiles().slide(direction).unwrap();
            let played = desk.slide(direction, BARE, &mut rng).unwrap();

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
        assert!(desk.view(0).stuck);
        assert_eq!(
            desk.slide(Direction::Up, BARE, &mut rng),
            Err(MoveError::NotNow)
        );
    }

    #[test]
    fn taking_back_a_slide_restores_the_board_but_not_its_pay() {
        let tools = Tools {
            undos: 3,
            combo: true,
            ..BARE
        };
        let (mut desk, mut rng) = (Desk::default(), Rng::new(8));
        desk.deal(tools, &mut rng);
        assert_eq!(desk.undo(), Err(MoveError::NotNow));
        for _ in 0..20 {
            let direction = bot::Skill::Glance.choose(&desk.tiles(), &mut rng).unwrap();
            desk.slide(direction, tools, &mut rng).unwrap();
            desk.paid(1.0);
        }
        let before = desk.view(0);
        let direction = bot::Skill::Glance.choose(&desk.tiles(), &mut rng).unwrap();
        desk.slide(direction, tools, &mut rng).unwrap();
        assert_eq!(desk.paid(5.0), 5.0);
        desk.undo().unwrap();
        assert_eq!(
            (&desk.view(0).tiles, desk.view(0).combo),
            (&before.tiles, before.combo)
        );
        desk.slide(direction, tools, &mut rng).unwrap();
        assert_eq!(desk.view(0).owed, 5.0);
        assert_eq!(desk.paid(5.0), 0.0, "already paid once");
        assert_eq!(desk.view(0).owed, 0.0);
        assert_eq!(desk.paid(5.0), 5.0);
        desk.undo().unwrap();
        desk.undo().unwrap();
        assert_eq!(desk.undo(), Err(MoveError::NotNow), "all three are used");
    }

    #[test]
    fn making_the_highest_tile_again_is_nothing_new() {
        let tools = Tools { undos: 1, ..BARE };
        let (mut desk, mut rng) = (Desk::default(), Rng::new(8));
        desk.deal(tools, &mut rng);
        loop {
            let direction = bot::Skill::Glance.choose(&desk.tiles(), &mut rng).unwrap();
            let played = desk.slide(direction, tools, &mut rng).unwrap();
            if let Some(top) = played.new_top {
                assert_eq!(desk.tiles().top(), top);
                desk.undo().unwrap();
                let again = desk.slide(direction, tools, &mut rng).unwrap();
                assert_eq!((again.merged, again.new_top), (played.merged, None));
                return;
            }
        }
    }

    #[test]
    fn a_hammer_removes_one_tile() {
        let tools = Tools { hammers: 1, ..BARE };
        let (mut desk, mut rng) = (Desk::default(), Rng::new(8));
        desk.deal(tools, &mut rng);
        let cell = desk.tiles[0].cell;
        desk.smash(cell).unwrap();
        assert_eq!(desk.tiles.len(), 1);
        assert_eq!(desk.smash(cell), Err(MoveError::NoSuchCell(cell.into())));
        assert_eq!(desk.smash(desk.tiles[0].cell), Err(MoveError::NotNow));
    }

    #[test]
    fn rescues_make_boards_last_and_wild_tiles_make_them_pay() {
        let total = |tools: Tools| {
            let mut rng = Rng::new(5);
            let boards = (0..150).map(|_| {
                let mut desk = Desk::default();
                desk.deal(tools, &mut rng);
                play_out(&mut desk, tools, &mut rng)
            });
            boards.fold((0, 0), |sum, board| (sum.0 + board.0, sum.1 + board.1))
        };
        let plain = total(BARE);
        assert!(total(Tools { rescues: 2, ..BARE }).0 > plain.0 * 5 / 4);
        assert!(total(Tools { wild: true, ..BARE }).1 > plain.1 * 5 / 4);
    }

    #[test]
    fn seeds_lift_every_tile_that_the_player_sees() {
        let (mut desk, mut rng) = (Desk::default(), Rng::new(8));
        desk.deal(BARE, &mut rng);
        let powers = |seeds| desk.view(seeds).tiles.into_iter().map(|tile| tile.power);
        let lifted: Vec<u8> = powers(0).map(|power| power + 2).collect();
        assert!(powers(2).eq(lifted));
        assert_eq!(desk.view(2).reach, desk.view(0).reach + 2);
        assert_eq!(desk.view(2).first_win, FIRST_WIN + 2);
    }
}
