//! Minesweeper.

pub mod board;
pub mod bot;
pub mod layout;
pub mod solver;

use serde::{Deserialize, Serialize};

use crate::{game::MoveError, grid::Grid, rng::Rng};
use board::{Board, MinesStatus};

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
}

/// What the player may see.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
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
}

/// The board being played, and the record so far.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Desk {
    size: MinesSize,
    board: Board,
    number: u32,
    solved: u32,
}

impl Default for Desk {
    fn default() -> Self {
        Self {
            size: MinesSize::Small,
            board: MinesSize::Small.board(),
            number: 1,
            solved: 0,
        }
    }
}

impl Desk {
    pub fn play(&mut self, action: MinesMove, rng: &mut Rng) -> Result<(), MoveError> {
        match action {
            MinesMove::New { size } => {
                self.size = size;
                self.board = size.board();
                self.number += 1;
            }
            MinesMove::Dig { cell } => {
                let cell = self.check(cell)?;
                let was_over = self.board.is_over();
                self.board.dig(cell, rng);
                if !was_over && self.board.status() == MinesStatus::Won {
                    self.solved += 1;
                }
            }
            MinesMove::Flag { cell } => {
                let cell = self.check(cell)?;
                self.board.toggle_flag(cell);
            }
        }
        Ok(())
    }

    fn check(&self, cell: usize) -> Result<usize, MoveError> {
        (cell < self.board.grid().area())
            .then_some(cell)
            .ok_or(MoveError::NoSuchCell(cell))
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
        }
    }

    pub fn is_valid(&self) -> bool {
        let expected = self.size.board();
        self.board.is_valid()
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
    fn cells_outside_the_board_are_refused() {
        let result = Desk::default().play(MinesMove::Dig { cell: 64 }, &mut Rng::new(0));
        assert_eq!(result, Err(MoveError::NoSuchCell(64)));
    }
}
