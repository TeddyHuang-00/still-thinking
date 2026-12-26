//! Minesweeper.

pub mod board;
pub mod bot;
pub mod layout;
pub mod solver;

use serde::{Deserialize, Serialize};

use crate::{game::MoveError, grid::Grid, rng::Rng};
use board::{Board, MinesStatus};
use bot::Outcome;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum MinesSize {
    Small,
    Medium,
    Large,
}

impl MinesSize {
    pub const ALL: [Self; 3] = [Self::Small, Self::Medium, Self::Large];

    /// Boards are taller than wide so that they fit a page and a phone.
    pub fn board(self) -> Board {
        match self {
            Self::Small => Board::new(Grid::new(8, 8), 10),
            Self::Medium => Board::new(Grid::new(10, 13), 20),
            Self::Large => Board::new(Grid::new(12, 18), 36),
        }
    }

    pub fn safe_squares(self) -> usize {
        let board = self.board();
        board.grid().area() - usize::from(board.mines())
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum MinesMove {
    /// Puts away the current board and starts another.
    New { size: MinesSize },
    /// Opens a covered cell, or the neighbours of a satisfied number.
    Dig { cell: usize },
    /// Adds or removes a flag.
    Flag { cell: usize },
    /// Moves the haul to safety and starts a new chain.
    Bank,
}

/// What the player may see.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct MinesView {
    pub size: MinesSize,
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
}

/// The board being played, and the record so far.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Desk {
    size: MinesSize,
    board: Board,
    number: u32,
    solved: u32,
    haul: f64,
    chain: u32,
}

/// What a move led to.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Played {
    Nothing,
    /// The board is over. Pass its ore to [`Desk::settle`].
    Ended(Outcome),
    /// Ore that is now safe.
    Banked(f64),
}

/// Each solved board in a chain adds this much to what the next one pays.
const CHAIN_STEP: f64 = 0.25;
const LONGEST_CHAIN: u32 = 8;

impl Default for Desk {
    fn default() -> Self {
        Self {
            size: MinesSize::Small,
            board: MinesSize::Small.board(),
            number: 1,
            solved: 0,
            haul: 0.0,
            chain: 0,
        }
    }
}

impl Desk {
    pub fn play(&mut self, action: MinesMove, rng: &mut Rng) -> Result<Played, MoveError> {
        match action {
            MinesMove::New { size } => {
                // Giving up on a board keeps the haul but ends the chain, so that a
                // hard board can't simply be swapped for an easy one.
                if self.board.status() == MinesStatus::Playing {
                    self.chain = 0;
                }
                self.size = size;
                self.board = size.board();
                self.number += 1;
            }
            MinesMove::Dig { cell } => {
                let cell = self.check(cell)?;
                let was_over = self.board.is_over();
                self.board.dig(cell, rng);
                if !was_over && self.board.is_over() {
                    let won = self.board.status() == MinesStatus::Won;
                    self.solved += u32::from(won);
                    return Ok(Played::Ended(Outcome {
                        size: self.size,
                        won,
                        dug: self.board.dug(),
                    }));
                }
            }
            MinesMove::Flag { cell } => {
                let cell = self.check(cell)?;
                self.board.toggle_flag(cell);
            }
            MinesMove::Bank => {
                if self.board.status() == MinesStatus::Playing {
                    return Err(MoveError::NotNow);
                }
                self.chain = 0;
                return Ok(Played::Banked(std::mem::take(&mut self.haul)));
            }
        }
        Ok(Played::Nothing)
    }

    /// Adds the ore from a finished board. A solved board goes on the haul. A mine
    /// costs the haul, except the part kept, and the ore dug up is safe at once.
    pub fn settle(&mut self, won: bool, ore: f64, kept: f64) -> f64 {
        if won {
            self.haul += ore * self.bonus();
            self.chain += 1;
            return 0.0;
        }
        self.chain = 0;
        std::mem::take(&mut self.haul) * kept + ore
    }

    fn bonus(&self) -> f64 {
        1.0 + CHAIN_STEP * f64::from(self.chain.min(LONGEST_CHAIN))
    }

    /// Clears the desk for a new edition, keeping the record.
    pub fn clear(&mut self) {
        *self = Self {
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

    pub fn view(&self) -> MinesView {
        let Grid { width, height } = self.board.grid();
        MinesView {
            size: self.size,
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
        }
    }

    pub fn is_valid(&self) -> bool {
        let expected = self.size.board();
        self.haul.is_finite()
            && self.haul >= 0.0
            && self.board.is_valid()
            && self.board.grid() == expected.grid()
            && self.board.mines() == expected.mines()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use solver::{Knowledge, Skill};

    /// Plays a whole board using only the view, as a careful player would.
    fn solve(desk: &mut Desk, rng: &mut Rng) {
        let first = desk.board.grid().area() / 2;
        desk.play(MinesMove::Dig { cell: first }, rng).unwrap();
        while desk.view().status == MinesStatus::Playing {
            let view = desk.view();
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
                desk.play(MinesMove::Flag { cell }, rng).unwrap();
            }
            for cell in found.safe {
                desk.play(MinesMove::Dig { cell }, rng).unwrap();
            }
        }
    }

    #[test]
    fn every_size_can_always_be_solved_without_guessing() {
        for size in MinesSize::ALL {
            let mut rng = Rng::new(size as u64);
            let mut desk = Desk::default();
            for solved in 1..=100 {
                desk.play(MinesMove::New { size }, &mut rng).unwrap();
                solve(&mut desk, &mut rng);
                assert_eq!(desk.view().status, MinesStatus::Won, "{size:?}");
                assert_eq!(desk.view().solved, solved);
            }
        }
    }

    #[test]
    fn a_solved_board_counts_once() {
        let mut rng = Rng::new(5);
        let mut desk = Desk::default();
        solve(&mut desk, &mut rng);
        desk.play(MinesMove::Dig { cell: 0 }, &mut rng).unwrap();
        assert_eq!(desk.view().solved, 1);
    }

    #[test]
    fn a_chain_pays_more_until_a_mine_or_the_bank_ends_it() {
        let mut rng = Rng::new(5);
        let mut desk = Desk::default();
        assert_eq!(desk.settle(true, 100.0, 0.0), 0.0);
        assert_eq!(desk.settle(true, 100.0, 0.0), 0.0);
        assert_eq!(desk.view().haul, 225.0);
        let banked = desk.play(MinesMove::Bank, &mut rng);
        assert_eq!(banked, Ok(Played::Banked(225.0)));
        assert_eq!((desk.view().haul, desk.view().bonus), (0.0, 1.0));

        desk.settle(true, 100.0, 0.0);
        assert_eq!(desk.settle(false, 7.0, 0.0), 7.0, "only the haul is lost");
        desk.settle(true, 100.0, 0.0);
        assert_eq!(desk.settle(false, 7.0, 0.5), 57.0);
        assert_eq!(desk.view().chain, 0);
    }

    #[test]
    fn giving_up_on_a_board_keeps_the_haul_but_not_the_chain() {
        let mut rng = Rng::new(5);
        let mut desk = Desk::default();
        desk.settle(true, 100.0, 0.0);
        desk.play(MinesMove::Dig { cell: 27 }, &mut rng).unwrap();
        assert_eq!(desk.play(MinesMove::Bank, &mut rng), Err(MoveError::NotNow));
        let size = MinesSize::Small;
        desk.play(MinesMove::New { size }, &mut rng).unwrap();
        assert_eq!((desk.view().haul, desk.view().chain), (100.0, 0));
    }

    #[test]
    fn cells_outside_the_board_are_refused() {
        let result = Desk::default().play(MinesMove::Dig { cell: 64 }, &mut Rng::new(0));
        assert_eq!(result, Err(MoveError::NoSuchCell(64)));
    }
}
