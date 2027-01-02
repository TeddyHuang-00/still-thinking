//! Pipes.

pub mod bot;
pub mod network;

use bot::Skill;
use network::{Ends, Network, Plan, Works, make, turned, turns};
use serde::{Deserialize, Serialize};

use crate::{game::MoveError, grid::Grid, pay, rng::Rng};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum PipesSize {
    #[default]
    Small,
    Medium,
    Large,
    Huge,
}

impl PipesSize {
    pub const ALL: [Self; 4] = [Self::Small, Self::Medium, Self::Large, Self::Huge];

    /// Boards are taller than wide so that they fit a phone.
    pub const fn grid(self) -> Grid {
        let (width, height) = [(5, 5), (7, 9), (9, 11), (11, 15)][self as usize];
        Grid::new(width, height)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum PipesMove {
    /// Puts away the current board and starts another.
    New { size: PipesSize },
    /// Gives a tile a quarter turn, to the right unless told otherwise.
    Turn {
        cell: usize,
        #[serde(default)]
        left: bool,
    },
    /// Swaps a tile for a rubber piece, which fits whatever is around it.
    Loosen { cell: usize },
}

/// What the player owns that changes the rules of the desk.
#[allow(clippy::struct_excessive_bools)]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Tools {
    /// Charges are kept on the desk but cannot be used in No help.
    pub manual: bool,
    pub largest: PipesSize,
    /// Tiles turn left as well.
    pub both_ways: bool,
    /// Tiles next to water that fit only one way turn themselves.
    pub snug: bool,
    /// Saving turns pays extra.
    pub thrift: bool,
    /// Letting water into many tiles at once pays extra.
    pub pressure: bool,
    /// How many tiles may stay dry.
    pub patches: u8,
    /// Rubber pieces for each board.
    pub rubber: u8,
    /// New boards come by themselves.
    pub next: bool,
}

/// What the player may see.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct PipesView {
    pub size: PipesSize,
    pub width: u8,
    pub height: u8,
    /// The sides that each pipe leads to: up, right, down and left, from the
    /// lowest bit.
    pub tiles: Vec<Ends>,
    /// How many tiles the water passes on its way to each one, or `null` for
    /// dry ones.
    pub reach: Vec<Option<u16>>,
    pub source: usize,
    /// Where rubber pieces are.
    pub loose: Vec<usize>,
    pub done: bool,
    pub turns: u32,
    pub fewest: u32,
    pub both_ways: bool,
    pub patches: u8,
    pub rubber: u8,
    /// Counts every board started, beginning at 1.
    pub number: u32,
    pub solved: u32,
}

/// A bot's board.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct PipesPicture {
    pub width: u8,
    /// The ends of each tile, and 16 more if it carries water.
    pub tiles: Vec<u8>,
}

/// The board being played, and the record so far.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Desk {
    pub size: PipesSize,
    twisted: bool,
    network: Network,
    solution: Vec<Ends>,
    /// The tiles that water has reached at some point.
    reached: Vec<bool>,
    pub(crate) loose: Vec<usize>,
    /// The tile that the player has turned last. Not worth saving.
    #[serde(skip)]
    held: Option<usize>,
    done: bool,
    pub(crate) turns: u32,
    pub(crate) fewest: u32,
    rubber: u8,
    number: u32,
    solved: u32,
}

/// What a move led to.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Played {
    /// Before any upgrade.
    pub flow: f64,
    /// Whether the move finished the board.
    pub won: bool,
}

/// The part of some things that is true, from 0 to 1.
fn share(things: impl ExactSizeIterator<Item = bool>) -> f64 {
    let all = things.len() as f64;
    things.filter(|&thing| thing).count() as f64 / all
}

/// The most that saved turns multiply pay by.
const MOST_THRIFT: f64 = 2.0;

impl Default for Desk {
    /// Nothing has been laid out yet. That takes a random generator.
    fn default() -> Self {
        Self {
            size: PipesSize::Small,
            twisted: false,
            network: Network::blank(PipesSize::Small.grid()),
            solution: vec![],
            reached: vec![],
            loose: vec![],
            held: None,
            done: false,
            turns: 0,
            fewest: 0,
            rubber: 0,
            number: 0,
            solved: 0,
        }
    }
}

impl Desk {
    pub fn play(
        &mut self,
        action: PipesMove,
        tools: Tools,
        rng: &mut Rng,
    ) -> Result<Played, MoveError> {
        let (PipesMove::Turn { cell, .. } | PipesMove::Loosen { cell }) = action else {
            let PipesMove::New { size } = action else {
                unreachable!("there are no other moves");
            };
            if size > tools.largest {
                return Err(MoveError::NotNow);
            }
            return Ok(self.lay_out(size, tools, rng));
        };
        if cell >= self.solution.len() {
            return Err(MoveError::NoSuchCell(cell));
        }
        if self.done || self.loose.contains(&cell) {
            return Err(MoveError::NotNow);
        }
        if let PipesMove::Turn { left, .. } = action {
            if left && !tools.both_ways {
                return Err(MoveError::NotNow);
            }
            self.turn(cell, left);
            self.held = Some(cell);
        } else {
            if tools.manual || self.rubber == 0 {
                return Err(MoveError::NotNow);
            }
            self.rubber -= 1;
            self.loose.push(cell);
        }
        Ok(self.follow_up(None, tools, None))
    }

    fn turn(&mut self, cell: usize, left: bool) {
        let tile = &mut self.network.tiles[cell];
        for _ in 0..if left { 3 } else { 1 } {
            *tile = turned(*tile);
        }
        self.turns += 1;
    }

    /// Makes one turn, or lays out the next board if the player owns that.
    /// Where more than one way is left, it takes some thinking before a tile
    /// lies right. Returns `None` if there was nothing to do.
    /// The next board has the size `next`.
    pub fn help(
        &mut self,
        skill: Skill,
        next: PipesSize,
        tools: Tools,
        rng: &mut Rng,
    ) -> Option<Played> {
        if self.done {
            let size = next;
            let new = PipesMove::New { size };
            return tools
                .next
                .then(|| self.play(new, tools, rng).ok())
                .flatten();
        }
        let wet = self.network.wet(&self.loose);
        let mut possible = self.known(skill, &wet);
        // Whatever the water reaches first comes first.
        let first = |cells: &mut dyn Iterator<Item = usize>| {
            cells.min_by_key(|&cell| !wet[cell] && !self.network.is_next(cell, &wet))
        };
        let wrong = |&cell: &usize| {
            self.network.tiles[cell] != self.solution[cell] && !self.loose.contains(&cell)
        };
        let mut wrongs = (0..self.solution.len()).filter(wrong);
        let sure = |&cell: &usize| possible[cell].len() == 1;
        let cell = if let Some(cell) = first(&mut wrongs.clone().filter(sure)) {
            let left = tools.both_ways && self.solution[cell] == self.back(cell);
            self.turn(cell, left);
            cell
        } else {
            let cell = first(&mut wrongs)?;
            // Only a moment, or it would seem to have stopped.
            if skill < Skill::Planner && rng.below(2) > 0 {
                return Some(Played::default());
            }
            let left = tools.both_ways && self.solution[cell] == self.back(cell);
            let (tile, right) = (self.network.tiles[cell], self.solution[cell]);
            for _ in 0..turns(tile, right, tools.both_ways) {
                self.turn(cell, left);
            }
            possible[cell] = vec![self.solution[cell]];
            cell
        };
        // If tiles could settle in other ways than the helper has in mind, the
        // two might turn them back and forth for ever.
        Some(self.follow_up(Some(cell), tools, Some(possible)))
    }

    /// The ways in which each tile may lie, as far as a helper can tell from
    /// the shapes and from where the water runs as it should.
    fn known(&self, skill: Skill, wet: &[bool]) -> Vec<Vec<Ends>> {
        let mut plan = Plan::new(&self.network);
        for (cell, &right) in self.solution.iter().enumerate() {
            let runs = wet[cell] && self.network.tiles[cell] == right;
            if skill == Skill::Planner || runs && !self.loose.contains(&cell) {
                plan.ways[cell] = vec![right];
            }
        }
        if skill < Skill::Planner {
            plan.fit();
        }
        plan.ways
    }

    /// How a tile would lie after a turn to the left.
    fn back(&self, cell: usize) -> Ends {
        turned(turned(turned(self.network.tiles[cell])))
    }

    /// How much of the board is solved, from 0 to 1, unless it is over.
    pub fn done(&self) -> Option<f64> {
        let wet = || self.network.wet(&self.loose);
        let playing = !self.is_blank() && !self.done;
        playing.then(|| share(wet().into_iter()))
    }

    /// Whether there has been no board yet.
    pub const fn is_blank(&self) -> bool {
        self.solution.is_empty()
    }

    /// Lets newly bought tools work on the board that is on the desk.
    pub fn equip(&mut self, old: Tools, new: Tools, rng: &mut Rng) -> Played {
        if self.is_blank() {
            return self.lay_out(PipesSize::Small, new, rng);
        }
        self.rubber += new.rubber - old.rubber;
        if self.done {
            Played::default()
        } else {
            self.follow_up(None, new, None)
        }
    }

    /// Good tools may finish a small board before anybody has touched it.
    fn lay_out(&mut self, size: PipesSize, tools: Tools, rng: &mut Rng) -> Played {
        // A twisted board has no edge on its left and right.
        let grid = size.grid().wrapping(self.twisted);
        let Works { network, solution } = make(grid, rng);
        *self = Self {
            size,
            twisted: self.twisted,
            network,
            solution,
            loose: vec![],
            held: None,
            reached: vec![],
            done: false,
            turns: 0,
            fewest: 0,
            rubber: tools.rubber,
            number: self.number + 1,
            solved: self.solved,
        };
        let pairs = self.network.tiles.iter().zip(&self.solution);
        self.fewest = pairs
            .map(|(&from, &to)| turns(from, to, tools.both_ways))
            .sum();
        if tools.snug {
            self.settle(None, None);
        }
        self.reached = self.network.wet(&[]);
        self.follow_up(None, tools, None)
    }

    /// Lets water turn the tiles beside it. The tile to `keep` stays as it is,
    /// and so does the one that the player has turned last, and whatever
    /// already lies right: water may well come from a tile that doesn't. All
    /// others only turn to ways that are `possible`, as far as one can tell
    /// unless told more.
    fn settle(&mut self, keep: Option<usize>, possible: Option<Vec<Vec<Ends>>>) {
        let mut possible = possible.unwrap_or_else(|| self.network.possible());
        for (cell, &right) in self.solution.iter().enumerate() {
            if self.network.tiles[cell] == right {
                possible[cell] = vec![right];
            }
        }
        let keep: Vec<usize> = self.held.into_iter().chain(keep).collect();
        self.network.settle(&self.loose, &keep, &possible);
    }

    /// Lets the tools finish what a move began, and sums up what came of it.
    fn follow_up(
        &mut self,
        keep: Option<usize>,
        tools: Tools,
        possible: Option<Vec<Vec<Ends>>>,
    ) -> Played {
        if tools.snug {
            self.settle(keep, possible);
        }
        let wet = self.network.wet(&self.loose);
        let dry = wet.iter().filter(|&&wet| !wet).count();
        let new = wet
            .iter()
            .zip(&self.reached)
            .filter(|&(&wet, &before)| wet && !before);
        let part = new.count() as f64 / wet.len() as f64;
        for (reached, wet) in self.reached.iter_mut().zip(wet) {
            *reached |= wet;
        }
        self.done = dry <= usize::from(tools.patches);
        self.solved += u32::from(self.done);
        let mut flow = 0.0;
        if tools.pressure {
            flow += pay::flow(self.size, 1, 1, 1.0) * pay::pressure(part);
        }
        if self.done {
            let most = if tools.thrift { MOST_THRIFT } else { 1.0 };
            flow += pay::flow(self.size, self.fewest, self.turns, most);
        }
        Played {
            flow,
            won: self.done,
        }
    }

    /// Clears the desk for a new edition, keeping the record.
    pub fn clear(&mut self, twisted: bool) {
        *self = Self {
            twisted,
            number: self.number,
            solved: self.solved,
            ..Self::default()
        };
    }

    pub fn view(&self, tools: Tools) -> PipesView {
        let Grid { width, height, .. } = self.network.grid();
        PipesView {
            size: self.size,
            width,
            height,
            tiles: self.network.tiles.clone(),
            reach: self.network.reach(&self.loose),
            source: self.network.source,
            loose: self.loose.clone(),
            done: self.done,
            turns: self.turns,
            fewest: self.fewest,
            both_ways: tools.both_ways,
            patches: tools.patches,
            rubber: if tools.manual { 0 } else { self.rubber },
            number: self.number,
            solved: self.solved,
        }
    }

    pub fn is_valid(&self) -> bool {
        let area = self.size.grid().area();
        let whole = |cells: usize| cells == area;
        let edges = Grid {
            wraps: false,
            ..self.network.grid()
        };
        let laid_out = edges == self.size.grid()
            && whole(self.network.tiles.len())
            && self.network.source < area
            && self.network.tiles.iter().all(|&ends| ends < 0b1_0000);
        if self.solution.is_empty() {
            return laid_out && self.reached.is_empty() && self.loose.is_empty();
        }
        laid_out
            && self.network.grid().wraps == self.twisted
            && whole(self.solution.len())
            && whole(self.reached.len())
            && self.loose.iter().all(|&cell| cell < area)
    }

    #[cfg(test)]
    pub fn right(&self, cell: usize) -> Ends {
        self.solution[cell]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const BARE: Tools = Tools {
        manual: false,
        largest: PipesSize::Huge,
        both_ways: false,
        snug: false,
        thrift: false,
        pressure: false,
        patches: 0,
        rubber: 0,
        next: false,
    };

    fn desk(size: PipesSize, tools: Tools) -> (Desk, Rng) {
        let (mut desk, mut rng) = (Desk::default(), Rng::new(6));
        desk.play(PipesMove::New { size }, tools, &mut rng).unwrap();
        (desk, rng)
    }

    /// Turns every tile the right way, and returns what each turn led to.
    fn finish(desk: &mut Desk, tools: Tools, rng: &mut Rng) -> Vec<Played> {
        let mut played = vec![];
        while !desk.done {
            let wet = desk.network.wet(&desk.loose);
            let wrong = |&cell: &usize| {
                desk.network.tiles[cell] != desk.solution[cell] && !desk.loose.contains(&cell)
            };
            // Start at the water, or snug tiles would turn back.
            let cell = (0..wet.len())
                .filter(wrong)
                .min_by_key(|&cell| !wet[cell] && !desk.network.is_next(cell, &wet));
            let turn = PipesMove::Turn {
                cell: cell.expect("something is wrong"),
                left: false,
            };
            played.push(desk.play(turn, tools, rng).unwrap());
        }
        played
    }

    #[test]
    fn a_finished_board_pays_once_and_waste_costs() {
        for waste in [0, 1] {
            let (mut desk, mut rng) = desk(PipesSize::Medium, BARE);
            for _ in 0..4 * waste * desk.fewest {
                let turn = PipesMove::Turn {
                    cell: 0,
                    left: false,
                };
                desk.play(turn, BARE, &mut rng).unwrap();
            }
            let played = finish(&mut desk, BARE, &mut rng);
            let (last, rest) = played.split_last().unwrap();
            assert!(rest.iter().all(|played| *played == Played::default()));
            let whole = 63.0 * 1.5;
            let share = if waste > 0 { 0.5 } else { 1.0 };
            assert_eq!((last.won, last.flow), (true, whole * share));
            assert_eq!((desk.solved, desk.done), (1, true));
            assert!(desk.is_valid());
            let turn = PipesMove::Turn {
                cell: 0,
                left: false,
            };
            assert_eq!(desk.play(turn, BARE, &mut rng), Err(MoveError::NotNow));
        }
    }

    #[test]
    fn snug_tiles_save_turns_which_thrift_pays_for() {
        let tools = Tools {
            snug: true,
            thrift: true,
            ..BARE
        };
        let (mut desk, mut rng) = desk(PipesSize::Large, tools);
        let played = finish(&mut desk, tools, &mut rng);
        assert!(desk.turns < desk.fewest);
        assert!(played.last().unwrap().flow > 1.1 * 99.0 * 2.2);
    }

    #[test]
    fn pressure_pays_for_each_tile_only_once() {
        let tools = Tools {
            pressure: true,
            ..BARE
        };
        let (mut desk, mut rng) = desk(PipesSize::Small, tools);
        let first = desk.network.source;
        // Away from the water and back again.
        let turn = PipesMove::Turn {
            cell: first,
            left: false,
        };
        let mut rounds = (0..3).map(|_| {
            let round = (0..4).map(|_| desk.play(turn, tools, &mut rng).unwrap().flow);
            round.sum::<f64>()
        });
        assert!(rounds.next().unwrap() > 0.0);
        assert_eq!(rounds.next(), Some(0.0));
    }

    #[test]
    fn patches_let_a_board_pass_with_a_few_dry_tiles() {
        let tools = Tools { patches: 4, ..BARE };
        let (mut desk, mut rng) = desk(PipesSize::Medium, tools);
        finish(&mut desk, tools, &mut rng);
        let dry = desk
            .view(tools)
            .reach
            .iter()
            .filter(|steps| steps.is_none())
            .count();
        assert!((1..=4).contains(&dry), "{dry}");
    }

    #[test]
    fn a_rubber_piece_fits_everywhere() {
        let tools = Tools { rubber: 1, ..BARE };
        let (mut desk, mut rng) = desk(PipesSize::Small, tools);
        let wrong = |desk: &Desk| {
            let mut cells = 0..desk.solution.len();
            cells.find(|&cell| desk.network.tiles[cell] != desk.solution[cell])
        };
        let cell = wrong(&desk).unwrap();
        desk.play(PipesMove::Loosen { cell }, tools, &mut rng)
            .unwrap();
        let again = desk.play(PipesMove::Loosen { cell: 0 }, tools, &mut rng);
        assert_eq!(again, Err(MoveError::NotNow));
        let turn = PipesMove::Turn { cell, left: false };
        assert_eq!(desk.play(turn, tools, &mut rng), Err(MoveError::NotNow));
        finish(&mut desk, tools, &mut rng);
        assert!(desk.done);
    }

    #[test]
    fn the_best_helper_wastes_no_turn() {
        let tools = Tools {
            next: true,
            both_ways: true,
            ..BARE
        };
        let (mut desk, mut rng) = desk(PipesSize::Large, tools);
        for _ in 0..2_000 {
            assert!(
                desk.help(Skill::Planner, desk.size, tools, &mut rng)
                    .is_some()
            );
        }
        assert!(desk.solved > 10);
        assert!(desk.turns <= desk.fewest);
    }

    #[test]
    fn helpers_go_on_where_nothing_is_certain() {
        let tools = Tools {
            next: true,
            snug: true,
            ..BARE
        };
        for size in PipesSize::ALL {
            let steps = Skill::ALL.map(|skill| {
                let (mut desk, mut rng) = desk(size, tools);
                let mut steps = 0;
                while desk.solved < 80 {
                    let played = desk.help(skill, size, tools, &mut rng);
                    assert!(played.is_some(), "{size:?} {skill:?}");
                    steps += 1;
                }
                steps
            });
            // They think for a moment, but never for long.
            assert!(steps[0] < steps[3] * 5 / 4, "{size:?} {steps:?}");
        }
    }

    #[test]
    fn helpers_and_snug_tiles_never_undo_each_other() {
        let tools = Tools {
            both_ways: true,
            snug: true,
            ..BARE
        };
        let mut rng = Rng::new(8);
        for (at, size) in PipesSize::ALL.into_iter().cycle().take(120).enumerate() {
            let mut desk = Desk::default();
            desk.clear(at % 3 == 0);
            let skill = Skill::ALL[at / 4 % 4];
            desk.play(PipesMove::New { size }, tools, &mut rng).unwrap();
            // Somebody has made a mess of it before.
            for _ in 0..size.grid().area() {
                let cell = rng.below(size.grid().area() as u32) as usize;
                let _ = desk.play(PipesMove::Turn { cell, left: false }, tools, &mut rng);
            }
            let before = desk.turns;
            while !desk.done && desk.help(skill, desk.size, tools, &mut rng).is_some() {}
            assert!(desk.turns - before <= 3 * size.grid().area() as u32);
            assert!(desk.done);
        }
    }

    #[test]
    fn no_tool_turns_what_lies_right_or_was_turned_last() {
        let tools = Tools {
            both_ways: true,
            snug: true,
            ..BARE
        };
        let mut rng = Rng::new(9);
        for (at, size) in PipesSize::ALL.into_iter().cycle().take(80).enumerate() {
            let mut desk = Desk::default();
            desk.clear(at % 3 == 0);
            desk.play(PipesMove::New { size }, tools, &mut rng).unwrap();
            for _ in 0..150 {
                if desk.done {
                    break;
                }
                let area = size.grid().area() as u32;
                let before = desk.network.tiles.clone();
                let cell = rng.below(area) as usize;
                let turn = PipesMove::Turn { cell, left: false };
                desk.play(turn, tools, &mut rng).unwrap();
                let last = turned(before[cell]);
                for (tile, &now) in desk.network.tiles.iter().enumerate() {
                    if tile == cell {
                        assert_eq!(now, last);
                    } else if before[tile] == desk.solution[tile] {
                        assert_eq!(now, before[tile]);
                    }
                }
                // Not even when a helper sets the water in motion elsewhere.
                let other = rng.below(area) as usize;
                if other != cell && !desk.done {
                    desk.turn(other, false);
                    desk.follow_up(Some(other), tools, None);
                    assert_eq!(desk.network.tiles[cell], last);
                }
            }
        }
    }

    #[test]
    fn a_board_that_tools_finish_at_once_counts() {
        let tools = Tools {
            snug: true,
            patches: 4,
            ..BARE
        };
        let size = PipesSize::Small;
        let (mut desk, mut rng) = desk(size, tools);
        let mut deals = (0..1000).map(|_| desk.play(PipesMove::New { size }, tools, &mut rng));
        let lucky = deals.find(|played| played.is_ok_and(|played| played.won));
        assert!(lucky.unwrap().unwrap().flow > 0.0);
        assert!(desk.done && desk.solved == 1);
    }

    #[test]
    fn turning_left_and_larger_boards_must_be_owned() {
        let tools = Tools {
            largest: PipesSize::Medium,
            ..BARE
        };
        let (mut desk, mut rng) = desk(PipesSize::Small, tools);
        let left = PipesMove::Turn {
            cell: 0,
            left: true,
        };
        assert_eq!(desk.play(left, tools, &mut rng), Err(MoveError::NotNow));
        let large = PipesMove::New {
            size: PipesSize::Large,
        };
        assert_eq!(desk.play(large, tools, &mut rng), Err(MoveError::NotNow));
    }
}
