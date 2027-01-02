//! Minesweeper.

pub mod board;
pub mod bot;
pub mod layout;
pub mod solver;

use board::{Board, MinesStatus};
use bot::Outcome;
use serde::{Deserialize, Serialize};
use solver::Skill;

use crate::{game::MoveError, grid::Grid, pay, rng::Rng};

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum MinesSize {
    Small,
    Medium,
    Large,
    Huge,
    /// The size that Minesweeper calls expert, turned upright.
    Expert,
}

/// How many mines a board has for its size.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Density {
    Few,
    #[default]
    Usual,
    /// About as many as leave enough boards that need no guess.
    Many,
}

impl Density {
    pub const ALL: [Self; 3] = [Self::Few, Self::Usual, Self::Many];
}

impl MinesSize {
    pub const ALL: [Self; 5] = [
        Self::Small,
        Self::Medium,
        Self::Large,
        Self::Huge,
        Self::Expert,
    ];

    /// Boards are taller than wide so that they fit a phone. Wide pages may
    /// show them on their side.
    pub fn board(self, density: Density, twisted: bool) -> Board {
        let (width, height, mines) = match self {
            Self::Small => (8, 8, [7, 10, 14]),
            Self::Medium => (10, 13, [14, 20, 28]),
            Self::Large => (12, 18, [25, 36, 46]),
            Self::Huge => (14, 24, [42, 60, 72]),
            Self::Expert => (16, 30, [72, 99, 108]),
        };
        // A twisted board has no edges.
        let grid = Grid::new(width, height).wrapping(twisted);
        Board::new(grid, mines[density as usize])
    }

    pub fn safe_squares(self, density: Density) -> usize {
        let board = self.board(density, false);
        board.grid().area() - usize::from(board.mines())
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum MinesMove {
    /// Puts away the current board and starts another.
    New {
        size: MinesSize,
        #[serde(default)]
        density: Density,
    },
    /// Opens a covered cell, or the neighbours of a satisfied number.
    Dig { cell: usize },
    /// Adds or removes a flag.
    Flag { cell: usize },
    /// Uses dynamite to clear a cell and its neighbours, mines included.
    Blast { cell: usize },
    /// Moves the haul to safety and starts a new chain.
    Bank,
}

/// What the player owns that changes the rules of the desk.
#[allow(clippy::struct_excessive_bools)]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Tools {
    /// Charges are kept on the desk but cannot be used in No help.
    pub manual: bool,
    pub largest: MinesSize,
    /// The player decides how many mines there are.
    pub density: bool,
    /// Digging a number opens its neighbours once its mines are flagged.
    pub chord: bool,
    /// Obvious mines get flags by themselves.
    pub flags: bool,
    /// Whatever follows from one number at a time happens by itself.
    pub sweep: bool,
    /// Solved boards go on a haul that grows and can be lost.
    pub chain: bool,
    /// Areas already open on a new board.
    pub openings: u8,
    /// Mines survived on each board.
    pub fuses: u8,
    /// Glittering squares on each board.
    pub veins: u8,
    /// Dynamite for each board.
    pub blasts: u8,
    /// New boards are laid out by themselves.
    pub next: bool,
}

/// What the player may see.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct MinesView {
    pub size: MinesSize,
    pub density: Density,
    /// What each density multiplies pay by. Missing until the player may
    /// choose.
    pub densities: Option<[f64; 3]>,
    pub width: u8,
    pub height: u8,
    pub mines: u16,
    pub flags: u16,
    pub status: MinesStatus,
    /// See [`Board::picture`] for the meaning of each character.
    pub cells: String,
    /// Counts every board started, beginning at 1.
    pub number: u32,
    pub solved: u32,
    /// Ore from solved boards that a mine would still cost.
    pub haul: f64,
    /// Boards solved since the haul was last banked or lost.
    pub chain: u32,
    /// What the chain multiplies the next board by.
    pub bonus: f64,
    /// Mines that can still go off without harm.
    pub fuses: u8,
    pub blasts: u8,
    /// Covered squares that glitter.
    pub veins: Vec<usize>,
}

/// The board being played, and the record so far.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Desk {
    pub size: MinesSize,
    pub density: Density,
    twisted: bool,
    board: Board,
    number: u32,
    solved: u32,
    haul: f64,
    pub(crate) chain: u32,
    pub(crate) fuses: u8,
    blasts: u8,
    /// Glittering squares that are still covered.
    veins: Vec<usize>,
    /// How many squares were open once the board had begun. Forgotten with the
    /// page, which hardly matters for a single board.
    #[serde(skip)]
    given: usize,
}

/// What a move led to.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Played {
    /// Set when the board is over. Pass its ore to [`Desk::settle`].
    pub ended: Option<Outcome>,
    /// Ore that is now safe.
    pub banked: f64,
    /// Glittering squares dug up.
    pub veins: u32,
}

/// Each solved board in a chain adds this much to what the next one pays.
const CHAIN_STEP: f64 = 0.25;
pub const LONGEST_CHAIN: u32 = 8;

impl Default for Desk {
    fn default() -> Self {
        Self {
            size: MinesSize::Small,
            density: Density::Usual,
            twisted: false,
            board: MinesSize::Small.board(Density::Usual, false),
            number: 1,
            solved: 0,
            haul: 0.0,
            chain: 0,
            fuses: 0,
            blasts: 0,
            veins: vec![],
            given: 0,
        }
    }
}

impl Desk {
    pub fn play(
        &mut self,
        action: MinesMove,
        tools: &Tools,
        rng: &mut Rng,
    ) -> Result<Played, MoveError> {
        let over = self.board.is_over();
        let first = match action {
            MinesMove::New { .. } => true,
            _ => self.board.status() == MinesStatus::Fresh,
        };
        match action {
            MinesMove::New { size, density } => {
                let usual = density == Density::Usual;
                if size > tools.largest || !(usual || tools.density) {
                    return Err(MoveError::NotNow);
                }
                // Giving up on a board keeps the haul but ends the chain, so
                // that a hard board can't simply be swapped for an easy one.
                if self.board.status() == MinesStatus::Playing {
                    self.chain = 0;
                }
                self.lay_out(size, density, tools, rng);
            }
            MinesMove::Dig { cell } => {
                let cell = self.check(cell)?;
                if self.board.status() == MinesStatus::Fresh {
                    if self.board.is_covered(cell) {
                        self.begin(cell, tools, rng);
                    }
                } else if !self.board.is_open(cell) {
                    let mut none = 0;
                    let fuses = if tools.manual {
                        &mut none
                    } else {
                        &mut self.fuses
                    };
                    self.board.dig(cell, fuses, rng);
                } else if tools.chord {
                    self.board.dig_around(cell, &mut self.fuses);
                }
            }
            MinesMove::Flag { cell } => {
                let cell = self.check(cell)?;
                self.board.toggle_flag(cell);
                // Tidying up now would put a flag back that was just taken off.
                return Ok(Played::default());
            }
            MinesMove::Blast { cell } => {
                let cell = self.check(cell)?;
                if tools.manual || self.blasts == 0 || self.board.is_over() {
                    return Err(MoveError::NotNow);
                }
                if self.board.status() == MinesStatus::Fresh {
                    // The first dig is safe anyway, so it takes no dynamite.
                    self.begin(cell, tools, rng);
                } else if self.board.blast(cell) {
                    self.blasts -= 1;
                } else {
                    return Err(MoveError::NotNow);
                }
            }
            MinesMove::Bank => {
                if self.board.status() == MinesStatus::Playing {
                    return Err(MoveError::NotNow);
                }
                self.chain = 0;
                return Ok(Played {
                    banked: std::mem::take(&mut self.haul),
                    ..Played::default()
                });
            }
        }
        Ok(if first {
            self.follow_start(tools)
        } else {
            self.follow_up(over, tools)
        })
    }

    /// Makes one move that needs no luck, or lays out the next board if the
    /// player owns that. Returns `None` if there was nothing to do.
    /// The next board is `next`.
    pub fn help(
        &mut self,
        skill: Skill,
        next: (MinesSize, Density),
        tools: &Tools,
        rng: &mut Rng,
    ) -> Option<Played> {
        match self.board.status() {
            MinesStatus::Fresh => {
                self.begin(self.board.middle(), tools, rng);
                Some(self.follow_start(tools))
            }
            MinesStatus::Playing => self.board.help(skill).then(|| self.follow_up(false, tools)),
            _ if !tools.next => None,
            // Banks a full chain, because it can't grow any more.
            _ if self.chain >= LONGEST_CHAIN => self.play(MinesMove::Bank, tools, rng).ok(),
            _ => {
                let (size, density) = next;
                self.play(MinesMove::New { size, density }, tools, rng).ok()
            }
        }
    }

    /// How much of the board is solved, from 0 to 1, unless it is over.
    pub fn done(&self) -> Option<f64> {
        let safe = self.board.grid().area() - usize::from(self.board.mines());
        (!self.board.is_over()).then(|| self.board.dug() as f64 / safe as f64)
    }

    /// Whether hardly anything has been opened since the board began.
    pub fn has_just_begun(&self) -> bool {
        let own = self.board.dug().saturating_sub(self.given);
        5 * own < self.size.safe_squares(self.density)
    }

    pub fn has_wrong_flag(&self) -> bool {
        self.board.has_wrong_flag()
    }

    /// Ore for a glittering square on this board.
    pub fn vein(&self) -> f64 {
        pay::vein(self.size, self.density)
    }

    /// Lets newly bought tools work on the board that is on the desk.
    pub fn equip(&mut self, old: &Tools, new: &Tools, rng: &mut Rng) -> Played {
        let over = self.board.is_over();
        self.fuses += new.fuses - old.fuses;
        self.blasts += new.blasts - old.blasts;
        if new.openings > old.openings {
            self.open_start(new.openings - old.openings, new, rng);
        }
        if new.veins > old.veins && self.board.status() == MinesStatus::Playing {
            self.veins = self.board.pick_safe(new.veins, rng);
        }
        self.follow_up(over, new)
    }

    /// The first dig, which decides where the mines are. A flag from before
    /// that can't mean anything, so it gives way.
    fn begin(&mut self, cell: usize, tools: &Tools, rng: &mut Rng) {
        self.board.clear_flag(cell);
        self.board.dig(cell, &mut self.fuses, rng);
        self.veins = self.board.pick_safe(tools.veins, rng);
    }

    fn lay_out(&mut self, size: MinesSize, density: Density, tools: &Tools, rng: &mut Rng) {
        self.size = size;
        self.density = density;
        self.board = size.board(density, self.twisted);
        self.number += 1;
        self.fuses = tools.fuses;
        self.blasts = tools.blasts;
        self.veins.clear();
        self.open_start(tools.openings, tools, rng);
    }

    /// Opens some areas of the board for free.
    fn open_start(&mut self, areas: u8, tools: &Tools, rng: &mut Rng) {
        let fresh = self.board.status() == MinesStatus::Fresh;
        self.board.open_areas(areas, rng);
        if fresh && areas > 0 {
            self.veins = self.board.pick_safe(tools.veins, rng);
        }
    }

    /// Lets the tools go on from the start of a board. They may finish it at
    /// once, which counts like any other.
    fn follow_start(&mut self, tools: &Tools) -> Played {
        let played = self.follow_up(false, tools);
        self.given = self.board.dug();
        played
    }

    /// Lets the tools finish what a move began, and sums up what came of it.
    fn follow_up(&mut self, was_over: bool, tools: &Tools) -> Played {
        if tools.sweep {
            self.board.sweep();
        } else if tools.flags {
            self.board.flag_obvious();
        }
        let hidden = self.veins.len();
        self.veins.retain(|&cell| !self.board.is_open(cell));
        let won = self.board.status() == MinesStatus::Won;
        let ended = !was_over && self.board.is_over();
        self.solved += u32::from(ended && won);
        Played {
            ended: ended.then(|| Outcome {
                size: self.size,
                density: self.density,
                won,
                dug: self.board.dug(),
            }),
            banked: 0.0,
            veins: (hidden - self.veins.len()) as u32,
        }
    }

    /// Adds the ore from a finished board, and returns what is safe at once.
    /// With `chain`, a solved board goes on the haul. A mine costs the haul,
    /// except the part kept.
    pub fn settle(&mut self, won: bool, ore: f64, chain: bool, kept: f64) -> f64 {
        if won && chain {
            self.haul += ore * self.bonus();
            self.chain += 1;
            return 0.0;
        }
        self.chain = 0;
        std::mem::take(&mut self.haul) * if won { 1.0 } else { kept } + ore
    }

    fn bonus(&self) -> f64 {
        1.0 + CHAIN_STEP * f64::from(self.chain.min(LONGEST_CHAIN))
    }

    /// Clears the desk for a new edition, keeping the record.
    pub fn clear(&mut self, twisted: bool) {
        *self = Self {
            twisted,
            board: MinesSize::Small.board(Density::Usual, twisted),
            number: self.number + 1,
            solved: self.solved,
            ..Self::default()
        };
    }

    fn check(&self, cell: usize) -> Result<usize, MoveError> {
        (cell < self.board.grid().area())
            .then_some(cell)
            .ok_or(MoveError::NoSuchCell(cell))
    }

    #[cfg(test)]
    pub fn is_mine(&self, cell: usize) -> bool {
        self.board.is_mine(cell)
    }

    pub fn view(&self, tools: &Tools) -> MinesView {
        let Grid { width, height, .. } = self.board.grid();
        MinesView {
            size: self.size,
            density: self.density,
            densities: tools.density.then(|| Density::ALL.map(pay::thought)),
            width,
            height,
            mines: self.board.mines(),
            flags: self.board.flags(),
            status: self.board.status(),
            cells: self.board.picture(),
            number: self.number,
            solved: self.solved,
            haul: self.haul,
            chain: self.chain,
            bonus: self.bonus(),
            fuses: if tools.manual { 0 } else { self.fuses },
            blasts: if tools.manual { 0 } else { self.blasts },
            veins: if tools.manual {
                vec![]
            } else {
                self.veins.clone()
            },
        }
    }

    pub fn is_valid(&self) -> bool {
        let expected = self.size.board(self.density, self.twisted);
        self.haul.is_finite()
            && self.haul >= 0.0
            && self.board.is_valid()
            && self.board.grid() == expected.grid()
            && self.board.mines() == expected.mines()
            && self
                .veins
                .iter()
                .all(|&cell| cell < self.board.grid().area())
    }
}

#[cfg(test)]
mod tests {
    use solver::Knowledge;

    use super::*;

    const BARE: Tools = Tools {
        manual: false,
        largest: MinesSize::Expert,
        density: true,
        chord: false,
        flags: false,
        sweep: false,
        chain: true,
        openings: 0,
        fuses: 0,
        veins: 0,
        blasts: 0,
        next: false,
    };

    fn usual(size: MinesSize) -> MinesMove {
        let density = Density::Usual;
        MinesMove::New { size, density }
    }

    /// Plays a whole board using only the view, as a careful player would.
    fn solve(desk: &mut Desk, rng: &mut Rng) {
        let first = desk.board.grid().area() / 2;
        desk.play(MinesMove::Dig { cell: first }, &BARE, rng)
            .unwrap();
        while desk.view(&BARE).status == MinesStatus::Playing {
            let view = desk.view(&BARE);
            let known = Knowledge {
                grid: Grid::new(view.width, view.height),
                mines: usize::from(view.mines),
                clues: view
                    .cells
                    .chars()
                    .map(|c| c.to_digit(10).map(|d| d as u8))
                    .collect(),
                proved: view.cells.chars().map(|c| c == 'F').collect(),
            };
            let found = known.deduce(Skill::Pairs).expect("no guess is ever needed");
            for cell in found.mines {
                desk.play(MinesMove::Flag { cell }, &BARE, rng).unwrap();
            }
            for cell in found.safe {
                desk.play(MinesMove::Dig { cell }, &BARE, rng).unwrap();
            }
        }
    }

    #[test]
    fn every_board_can_be_solved_without_guessing() {
        for size in MinesSize::ALL {
            // Boards with many mines take far longer to find.
            for (density, boards) in Density::ALL.into_iter().zip([50, 50, 20]) {
                let mut rng = Rng::new(size as u64);
                let mut desk = Desk::default();
                for solved in 1..=boards {
                    let new = MinesMove::New { size, density };
                    desk.play(new, &BARE, &mut rng).unwrap();
                    solve(&mut desk, &mut rng);
                    let view = desk.view(&BARE);
                    assert_eq!(view.status, MinesStatus::Won, "{size:?} {density:?}");
                    assert_eq!(view.solved, solved);
                    assert!(desk.is_valid());
                }
            }
        }
    }

    #[test]
    fn a_solved_board_counts_once() {
        let mut rng = Rng::new(5);
        let mut desk = Desk::default();
        solve(&mut desk, &mut rng);
        desk.play(MinesMove::Dig { cell: 0 }, &BARE, &mut rng)
            .unwrap();
        assert_eq!(desk.view(&BARE).solved, 1);
    }

    #[test]
    fn a_chain_pays_more_until_a_mine_or_the_bank_ends_it() {
        let mut rng = Rng::new(5);
        let mut desk = Desk::default();
        assert_eq!(desk.settle(true, 100.0, true, 0.0), 0.0);
        assert_eq!(desk.settle(true, 100.0, true, 0.0), 0.0);
        assert_eq!(desk.view(&BARE).haul, 225.0);
        let banked = desk.play(MinesMove::Bank, &BARE, &mut rng);
        assert_eq!(banked.unwrap().banked, 225.0);
        assert_eq!((desk.view(&BARE).haul, desk.view(&BARE).bonus), (0.0, 1.0));

        desk.settle(true, 100.0, true, 0.0);
        assert_eq!(
            desk.settle(false, 7.0, true, 0.0),
            7.0,
            "only the haul is lost"
        );
        desk.settle(true, 100.0, true, 0.0);
        assert_eq!(desk.settle(false, 7.0, true, 0.5), 57.0);
        assert_eq!(desk.view(&BARE).chain, 0);
    }

    #[test]
    fn giving_up_on_a_board_keeps_the_haul_but_not_the_chain() {
        let mut rng = Rng::new(5);
        let mut desk = Desk::default();
        desk.settle(true, 100.0, true, 0.0);
        desk.play(MinesMove::Dig { cell: 27 }, &BARE, &mut rng)
            .unwrap();
        assert_eq!(
            desk.play(MinesMove::Bank, &BARE, &mut rng),
            Err(MoveError::NotNow)
        );
        let size = MinesSize::Small;
        desk.play(usual(size), &BARE, &mut rng).unwrap();
        assert_eq!((desk.view(&BARE).haul, desk.view(&BARE).chain), (100.0, 0));
    }

    #[test]
    fn cells_outside_the_board_are_refused() {
        let result = Desk::default().play(MinesMove::Dig { cell: 64 }, &BARE, &mut Rng::new(0));
        assert_eq!(result, Err(MoveError::NoSuchCell(64)));
    }

    #[test]
    fn a_board_without_a_chain_pays_at_once() {
        let mut desk = Desk::default();
        assert_eq!(desk.settle(true, 100.0, false, 0.0), 100.0);
        assert_eq!((desk.haul, desk.chain), (0.0, 0));
    }

    #[test]
    fn larger_boards_must_be_owned() {
        let tools = Tools {
            largest: MinesSize::Medium,
            ..BARE
        };
        let (mut desk, mut rng) = (Desk::default(), Rng::new(1));
        let mut new = |size| desk.play(usual(size), &tools, &mut rng);
        assert!(new(MinesSize::Medium).is_ok());
        assert_eq!(new(MinesSize::Large), Err(MoveError::NotNow));
    }

    #[test]
    fn a_number_opens_its_neighbours_only_with_the_tool() {
        for chord in [false, true] {
            let tools = Tools {
                chord,
                flags: true,
                ..BARE
            };
            let (mut desk, mut rng) = (Desk::default(), Rng::new(3));
            let first = MinesMove::Dig { cell: 27 };
            desk.play(first, &tools, &mut rng).unwrap();
            let opened = desk.view(&BARE).cells;
            for cell in (0..64).filter(|&cell| opened.as_bytes()[cell].is_ascii_digit()) {
                desk.play(MinesMove::Dig { cell }, &tools, &mut rng)
                    .unwrap();
            }
            assert_eq!(desk.view(&BARE).cells != opened, chord);
        }
    }

    #[test]
    fn a_blast_may_open_the_board() {
        let tools = Tools { blasts: 1, ..BARE };
        let (mut desk, mut rng) = (Desk::default(), Rng::new(3));
        desk.play(usual(MinesSize::Small), &tools, &mut rng)
            .unwrap();
        let blast = MinesMove::Blast { cell: 27 };
        desk.play(blast, &tools, &mut rng).unwrap();
        let view = desk.view(&BARE);
        assert_eq!((view.blasts, view.status), (1, MinesStatus::Playing));
        for cell in [18, 19, 20, 26, 27, 28, 34, 35, 36] {
            assert_ne!(view.cells.as_bytes()[cell], b'.', "{}", view.cells);
        }
        let wasted = desk.play(blast, &tools, &mut rng);
        assert_eq!(
            wasted,
            Err(MoveError::NotNow),
            "nothing left to clear there"
        );
        let cell = view.cells.find('.').unwrap();
        let blast = MinesMove::Blast { cell };
        desk.play(blast, &tools, &mut rng).unwrap();
        assert_eq!(desk.view(&BARE).blasts, 0);
        assert!(desk.play(blast, &tools, &mut rng).is_err());
    }

    #[test]
    fn a_board_that_the_tools_solve_at_once_counts_and_pays() {
        let tools = Tools {
            openings: 3,
            veins: 5,
            sweep: true,
            ..BARE
        };
        let size = MinesSize::Small;
        let (mut desk, mut rng) = (Desk::default(), Rng::new(7));
        let mut at_once = 0;
        for _ in 0..200 {
            let played = desk.play(usual(size), &tools, &mut rng);
            let won = desk.view(&BARE).status == MinesStatus::Won;
            let outcome = won.then_some(Outcome {
                size,
                density: Density::Usual,
                won,
                dug: 54,
            });
            assert_eq!(played.unwrap().ended, outcome);
            if won {
                at_once += 1;
                desk.settle(true, 1.0, true, 0.0);
            }
            assert_eq!(desk.view(&BARE).solved, at_once);
        }
        assert!(at_once > 20, "{at_once}");
        assert!(desk.haul >= f64::from(at_once));
    }

    #[test]
    fn a_flag_on_an_untouched_board_stops_neither_helper_nor_dynamite() {
        let tools = Tools { blasts: 1, ..BARE };
        let flagged = || {
            let mut desk = Desk {
                blasts: 1,
                ..Desk::default()
            };
            let flag = MinesMove::Flag { cell: 36 };
            desk.play(flag, &tools, &mut Rng::new(3)).unwrap();
            desk
        };
        let mut desk = flagged();
        desk.play(MinesMove::Dig { cell: 36 }, &tools, &mut Rng::new(3))
            .unwrap();
        assert_eq!(
            desk.view(&BARE).status,
            MinesStatus::Fresh,
            "it stops the player"
        );
        let next = (MinesSize::Small, Density::Usual);
        desk.help(Skill::Single, next, &tools, &mut Rng::new(3))
            .unwrap();
        assert_eq!(desk.view(&BARE).status, MinesStatus::Playing);

        let mut desk = flagged();
        desk.play(MinesMove::Blast { cell: 36 }, &tools, &mut Rng::new(3))
            .unwrap();
        assert_eq!(desk.view(&BARE).status, MinesStatus::Playing);
    }

    #[test]
    fn a_new_head_start_works_on_the_board_at_hand() {
        let tools = Tools {
            openings: 1,
            veins: 2,
            ..BARE
        };
        let old = Tools {
            openings: 0,
            ..tools
        };
        let (mut desk, mut rng) = (Desk::default(), Rng::new(3));
        let size = MinesSize::Medium;
        desk.play(usual(size), &old, &mut rng).unwrap();
        desk.equip(&old, &tools, &mut rng);
        let view = desk.view(&BARE);
        assert_eq!((view.status, view.veins.len()), (MinesStatus::Playing, 2));

        let more = Tools {
            openings: 2,
            ..tools
        };
        desk.equip(&tools, &more, &mut rng);
        assert_ne!(desk.view(&BARE).cells, view.cells);
        assert!(desk.is_valid());
    }

    #[test]
    fn every_tool_together_plays_and_restarts_without_a_loss() {
        let tools = Tools {
            openings: 3,
            fuses: 1,
            veins: 5,
            blasts: 1,
            sweep: true,
            next: true,
            ..BARE
        };
        let (mut desk, mut rng) = (Desk::default(), Rng::new(7));
        let (mut solved, mut banked, mut veins) = (0, 0, 0);
        let next = (MinesSize::Small, Density::Usual);
        while solved < 60 {
            let played = desk.help(Skill::Pairs, next, &tools, &mut rng).unwrap();
            if let Some(outcome) = played.ended {
                assert!(outcome.won);
                desk.settle(true, 1.0, true, 0.0);
                solved += 1;
            }
            banked += u32::from(played.banked > 0.0);
            veins += played.veins;
            assert!(desk.is_valid());
        }
        assert_eq!(desk.fuses, 1, "the helper never digs a mine");
        assert_eq!(banked, 7, "once for every full chain");
        assert!(veins > 200, "{veins}");
    }
}
