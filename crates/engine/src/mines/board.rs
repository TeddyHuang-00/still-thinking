//! One Minesweeper board and the moves a player can make on it.

use serde::{Deserialize, Serialize};

use super::{layout, solver::Knowledge};
use crate::{cells::Cells, grid::Grid, rng::Rng};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum MinesStatus {
    /// Nothing dug yet, so no mines have been placed.
    Fresh,
    Playing,
    Won,
    Lost,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Board {
    grid: Grid,
    mines: u16,
    status: MinesStatus,
    /// All clear while the board is fresh.
    mined: Cells,
    open: Cells,
    flagged: Cells,
}

impl Board {
    pub fn new(grid: Grid, mines: u16) -> Self {
        let empty = || Cells::new(grid.area());
        Self {
            grid,
            mines,
            status: MinesStatus::Fresh,
            mined: empty(),
            open: empty(),
            flagged: empty(),
        }
    }

    pub fn grid(&self) -> Grid {
        self.grid
    }

    pub fn mines(&self) -> u16 {
        self.mines
    }

    pub fn status(&self) -> MinesStatus {
        self.status
    }

    pub fn flags(&self) -> u16 {
        self.flagged.count() as u16
    }

    pub fn is_over(&self) -> bool {
        matches!(self.status, MinesStatus::Won | MinesStatus::Lost)
    }

    /// Opens a covered cell. On an open number whose mines are all flagged, opens
    /// the rest of its neighbours. The first dig is always safe.
    pub fn dig(&mut self, cell: usize, rng: &mut Rng) {
        if self.is_over() || self.flagged[cell] {
            return;
        }
        if self.status == MinesStatus::Fresh {
            let mines = usize::from(self.mines);
            self.place(layout::fair(self.grid, mines, cell, rng));
        }
        if self.open[cell] {
            self.dig_around(cell);
        } else {
            self.uncover(cell);
        }
        self.finish_if_cleared();
    }

    /// Adds or removes a flag on a covered cell.
    pub fn toggle_flag(&mut self, cell: usize) {
        if !self.is_over() && !self.open[cell] {
            self.flagged[cell] = !self.flagged[cell];
        }
    }

    /// Digs as a bot does: on an ordinary board, which may force a guess.
    pub fn dig_unaided(&mut self, cell: usize, rng: &mut Rng) {
        if self.status == MinesStatus::Fresh {
            let mines = usize::from(self.mines);
            self.place(layout::random(self.grid, mines, cell, rng));
        }
        self.dig(cell, rng);
    }

    fn place(&mut self, mined: Vec<bool>) {
        self.mined = mined.into();
        self.status = MinesStatus::Playing;
    }

    /// What can be known from the open cells, trusting every flag.
    pub fn knowledge(&self) -> Knowledge {
        let clue = |cell: usize| self.open[cell].then(|| self.clue(cell));
        Knowledge {
            grid: self.grid,
            mines: usize::from(self.mines),
            clues: (0..self.grid.area()).map(clue).collect(),
            proved: self.flagged.to_vec(),
        }
    }

    #[cfg(test)]
    pub fn is_mine(&self, cell: usize) -> bool {
        self.mined[cell]
    }

    pub fn is_covered(&self, cell: usize) -> bool {
        !self.open[cell] && !self.flagged[cell]
    }

    /// Safe cells dug so far.
    pub fn dug(&self) -> usize {
        self.open.count() - usize::from(self.status == MinesStatus::Lost)
    }

    fn dig_around(&mut self, cell: usize) {
        let flags = self.grid.neighbours(cell).filter(|&c| self.flagged[c]);
        if flags.count() != usize::from(self.clue(cell)) {
            return;
        }
        for near in self.grid.neighbours(cell) {
            if !self.flagged[near] && !self.open[near] {
                self.uncover(near);
            }
        }
    }

    fn uncover(&mut self, cell: usize) {
        if self.mined[cell] {
            self.open[cell] = true;
            self.status = MinesStatus::Lost;
            return;
        }
        let clues = layout::count_clues(self.grid, &self.mined);
        for opened in layout::flood(self.grid, &clues, &mut self.open, cell) {
            // Flooding proves a cell is safe, so a flag there was a mistake.
            self.flagged[opened] = false;
        }
    }

    fn finish_if_cleared(&mut self) {
        let safe = self.grid.area() - usize::from(self.mines);
        if self.status == MinesStatus::Playing && self.open.count() == safe {
            self.status = MinesStatus::Won;
            self.flagged = self.mined.clone();
        }
    }

    fn clue(&self, cell: usize) -> u8 {
        self.grid
            .neighbours(cell)
            .filter(|&c| self.mined[c])
            .count() as u8
    }

    /// One character per cell, showing only what the player may know:
    ///
    /// - `.` covered, `F` flagged, `0`–`8` open
    /// - after a loss: `X` the mine that was dug, `*` other mines, `W` wrong flags
    pub fn picture(&self) -> String {
        let lost = self.status == MinesStatus::Lost;
        (0..self.grid.area())
            .map(
                |cell| match (self.open[cell], self.flagged[cell], self.mined[cell]) {
                    (true, _, true) => 'X',
                    (true, _, false) => char::from(b'0' + self.clue(cell)),
                    (false, true, false) if lost => 'W',
                    (false, true, _) => 'F',
                    (false, false, true) if lost => '*',
                    (false, false, _) => '.',
                },
            )
            .collect()
    }

    /// Whether a loaded board could have come from real play.
    pub fn is_valid(&self) -> bool {
        let area = self.grid.area();
        let sizes_match = [&self.mined, &self.open, &self.flagged]
            .iter()
            .all(|cells| cells.len() == area);
        let mines = match self.status {
            MinesStatus::Fresh => 0,
            _ => usize::from(self.mines),
        };
        sizes_match && self.mined.count() == mines && usize::from(self.mines) + 9 <= area
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A board in play with mines at `*`.
    fn board(rows: &[&str]) -> Board {
        let grid = Grid::new(rows[0].len() as u8, rows.len() as u8);
        let mined: Vec<bool> = rows.concat().chars().map(|c| c == '*').collect();
        let mines = mined.iter().filter(|&&m| m).count() as u16;
        Board {
            mined: mined.into(),
            status: MinesStatus::Playing,
            ..Board::new(grid, mines)
        }
    }

    fn dig(board: &mut Board, cell: usize) {
        board.dig(cell, &mut Rng::new(0));
    }

    #[test]
    fn the_first_dig_places_the_mines_and_opens_an_area() {
        let mut board = Board::new(Grid::new(8, 8), 10);
        assert_eq!(board.picture(), ".".repeat(64));
        dig(&mut board, 27);
        assert_eq!(board.status(), MinesStatus::Playing);
        assert_eq!(board.picture().as_bytes()[27], b'0');
        assert!(board.is_valid());
    }

    #[test]
    fn opening_every_safe_cell_wins_and_flags_the_mines() {
        let mut board = board(&["..*", "..."]);
        dig(&mut board, 0);
        assert_eq!(board.picture(), "01.01.");
        dig(&mut board, 5);
        assert_eq!(board.status(), MinesStatus::Won);
        assert_eq!(board.picture(), "01F011");
    }

    #[test]
    fn digging_a_mine_loses_and_shows_the_mistakes() {
        let mut board = board(&["*.*.", "...."]);
        board.toggle_flag(1);
        dig(&mut board, 0);
        assert_eq!(board.status(), MinesStatus::Lost);
        assert_eq!(board.picture(), "XW*.....");
        dig(&mut board, 4);
        assert_eq!(board.picture(), "XW*.....", "a lost board ignores moves");
    }

    #[test]
    fn flagged_cells_cannot_be_dug_by_accident() {
        let mut board = board(&["*..", "..."]);
        board.toggle_flag(0);
        dig(&mut board, 0);
        assert_eq!(board.status(), MinesStatus::Playing);
        board.toggle_flag(0);
        assert_eq!(board.flags(), 0);
    }

    #[test]
    fn digging_a_number_opens_its_neighbours_once_its_mines_are_flagged() {
        let mut board = board(&["*...", "....", "...*"]);
        dig(&mut board, 5);
        dig(&mut board, 5);
        assert_eq!(
            board.picture(),
            ".....1......",
            "no flag yet, so nothing opens"
        );
        board.toggle_flag(0);
        dig(&mut board, 5);
        assert_eq!(board.picture(), "F1001111001F", "which clears this board");
    }

    #[test]
    fn a_wrong_flag_makes_digging_around_a_number_dangerous() {
        let mut board = board(&["*...", "....", "...*"]);
        dig(&mut board, 5);
        board.toggle_flag(1);
        dig(&mut board, 5);
        assert_eq!(board.status(), MinesStatus::Lost);
    }

    #[test]
    fn covered_mines_are_never_shown_during_play() {
        let mut board = Board::new(Grid::new(10, 13), 20);
        dig(&mut board, 60);
        assert!(!board.picture().contains(['*', 'X', 'W']));
    }
}
