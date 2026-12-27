//! One Minesweeper board and the moves a player can make on it.

use serde::{Deserialize, Serialize};

use super::{
    layout,
    solver::{Knowledge, Skill},
};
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

    pub const fn grid(&self) -> Grid {
        self.grid
    }

    pub const fn mines(&self) -> u16 {
        self.mines
    }

    pub const fn status(&self) -> MinesStatus {
        self.status
    }

    pub fn has_wrong_flag(&self) -> bool {
        (0..self.grid.area()).any(|cell| self.flagged[cell] && !self.mined[cell])
    }

    pub fn flags(&self) -> u16 {
        self.flagged.count() as u16
    }

    pub const fn is_over(&self) -> bool {
        matches!(self.status, MinesStatus::Won | MinesStatus::Lost)
    }

    /// Opens a covered cell. The first dig is always safe. Each mine dug by
    /// accident burns one of the `fuses` instead of ending the board.
    pub fn dig(&mut self, cell: usize, fuses: &mut u8, rng: &mut Rng) {
        if self.is_over() || self.flagged[cell] || self.open[cell] {
            return;
        }
        if self.status == MinesStatus::Fresh {
            let mines = usize::from(self.mines);
            self.place(layout::fair(self.grid, mines, cell, rng));
        }
        self.uncover(cell, fuses);
        self.finish_if_cleared();
    }

    /// Opens the neighbours of an open number, if its mines are all flagged.
    pub fn dig_around(&mut self, cell: usize, fuses: &mut u8) {
        if self.is_over() || !self.open[cell] {
            return;
        }
        let flags = self.grid.neighbours(cell).filter(|&c| self.flagged[c]);
        if flags.count() != usize::from(self.clue(cell)) {
            return;
        }
        for near in self.grid.neighbours(cell) {
            if self.is_covered(near) && !self.is_over() {
                self.uncover(near, fuses);
            }
        }
        self.finish_if_cleared();
    }

    /// Clears a cell and its neighbours. Mines there go off without harm.
    /// Returns whether there was anything to clear.
    pub fn blast(&mut self, cell: usize) -> bool {
        let around = self.grid.neighbours(cell).chain([cell]);
        let block: Vec<usize> = around.filter(|&near| !self.open[near]).collect();
        if self.status != MinesStatus::Playing || block.is_empty() {
            return false;
        }
        for near in block {
            if self.mined[near] {
                self.flagged[near] = true;
            } else if !self.open[near] {
                self.uncover(near, &mut 0);
            }
        }
        self.finish_if_cleared();
        true
    }

    /// Flags the covered neighbours of every number that needs them all.
    pub fn flag_obvious(&mut self) {
        if self.status != MinesStatus::Playing {
            return;
        }
        for cell in (0..self.grid.area()).filter(|&c| self.open[c]) {
            let covered = || self.grid.neighbours(cell).filter(|&c| !self.open[c]);
            if covered().count() == usize::from(self.clue(cell)) {
                let mines: Vec<usize> = covered().collect();
                for mine in mines {
                    self.flagged[mine] = true;
                }
            }
        }
    }

    /// Flags and digs whatever follows from one number at a time, until nothing
    /// more does. Ignores the player's flags, which may be wrong.
    pub fn sweep(&mut self) {
        let mut known = self.unflagged();
        while self.status == MinesStatus::Playing {
            let Some(found) = known.deduce_widely(Skill::Single) else {
                return;
            };
            for cell in found.mines {
                self.flagged[cell] = true;
                known.proved[cell] = true;
            }
            for cell in found.safe {
                if !self.open[cell] {
                    self.uncover(cell, &mut 0);
                }
            }
            known.clues = self.clues();
            self.finish_if_cleared();
        }
    }

    /// Digs or flags one more cell that can be proved. Returns whether it
    /// could.
    pub fn help(&mut self, skill: Skill) -> bool {
        if self.status != MinesStatus::Playing {
            return false;
        }
        let mut known = self.unflagged();
        while let Some(found) = known.deduce_widely(skill) {
            if let Some(&cell) = found.safe.first() {
                self.uncover(cell, &mut 0);
                self.finish_if_cleared();
                return true;
            }
            for cell in found.mines {
                known.proved[cell] = true;
                if !self.flagged[cell] {
                    self.flagged[cell] = true;
                    return true;
                }
            }
        }
        false
    }

    /// A good place for the first dig.
    pub fn middle(&self) -> usize {
        self.grid.area() / 2 + usize::from(self.grid.width) / 2
    }

    /// Opens this many areas, the first one of a fresh board in the middle.
    pub fn open_areas(&mut self, areas: u8, rng: &mut Rng) {
        for _ in 0..areas {
            let cell = if self.status == MinesStatus::Fresh {
                self.clear_flag(self.middle());
                self.middle()
            } else {
                let clues = layout::count_clues(self.grid, &self.mined);
                let clear: Vec<usize> = (0..self.grid.area())
                    .filter(|&c| self.is_covered(c) && !self.mined[c] && clues[c] == 0)
                    .collect();
                if clear.is_empty() {
                    return;
                }
                clear[rng.below(clear.len() as u32) as usize]
            };
            self.dig(cell, &mut 0, rng);
        }
    }

    pub fn clear_flag(&mut self, cell: usize) {
        self.flagged[cell] = false;
    }

    /// Picks covered safe cells, for something good to find.
    pub fn pick_safe(&self, count: u8, rng: &mut Rng) -> Vec<usize> {
        let mut safe: Vec<usize> = (0..self.grid.area())
            .filter(|&c| !self.open[c] && !self.mined[c])
            .collect();
        let mut picked = vec![];
        while picked.len() < usize::from(count) && !safe.is_empty() {
            picked.push(safe.swap_remove(rng.below(safe.len() as u32) as usize));
        }
        picked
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
        self.dig(cell, &mut 0, rng);
    }

    fn place(&mut self, mined: Vec<bool>) {
        self.mined = mined.into();
        self.status = MinesStatus::Playing;
    }

    /// What can be known from the open cells, trusting every flag.
    pub fn knowledge(&self) -> Knowledge {
        Knowledge {
            proved: self.flagged.to_vec(),
            ..self.unflagged()
        }
    }

    fn unflagged(&self) -> Knowledge {
        Knowledge {
            grid: self.grid,
            mines: usize::from(self.mines),
            clues: self.clues(),
            proved: vec![false; self.grid.area()],
        }
    }

    fn clues(&self) -> Vec<Option<u8>> {
        let clue = |cell: usize| self.open[cell].then(|| self.clue(cell));
        (0..self.grid.area()).map(clue).collect()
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

    pub fn is_open(&self, cell: usize) -> bool {
        self.open[cell]
    }

    fn uncover(&mut self, cell: usize, fuses: &mut u8) {
        if self.mined[cell] && *fuses > 0 {
            *fuses -= 1;
            self.flagged[cell] = true;
            return;
        }
        if self.mined[cell] {
            self.open[cell] = true;
            self.status = MinesStatus::Lost;
            return;
        }
        let (grid, mined) = (self.grid, &self.mined);
        let clue = |cell| grid.neighbours(cell).filter(|&c| mined[c]).count() as u8;
        for opened in layout::flood(grid, clue, &mut self.open, cell) {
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
    /// - after a loss: `X` the mine that was dug, `*` other mines, `W` wrong
    ///   flags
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
        if board.is_open(cell) {
            board.dig_around(cell, &mut 0);
        } else {
            board.dig(cell, &mut 0, &mut Rng::new(0));
        }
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

    #[test]
    fn a_fuse_turns_an_accident_into_a_flag() {
        let mut board = board(&["*..", "...", "..*"]);
        let mut fuses = 1;
        board.dig(0, &mut fuses, &mut Rng::new(0));
        assert_eq!((fuses, board.picture().as_str()), (0, "F........"));
        board.dig(8, &mut fuses, &mut Rng::new(0));
        assert_eq!(board.status(), MinesStatus::Lost);
    }

    #[test]
    fn a_blast_clears_a_block_and_the_mines_in_it() {
        let mut board = board(&["*....", "...*.", "....."]);
        board.toggle_flag(1);
        assert!(board.blast(6));
        assert_eq!(board.picture(), "F11..111..001..");
        assert_eq!(board.status(), MinesStatus::Playing);
    }

    #[test]
    fn obvious_mines_get_flags_but_nothing_is_dug() {
        let mut board = board(&["*...", "....", "...*"]);
        for cell in [8, 1] {
            board.uncover(cell, &mut 0);
        }
        board.flag_obvious();
        assert_eq!(board.picture(), "F1..111.001.");
    }

    #[test]
    fn sweeping_ignores_wrong_flags_and_never_digs_a_mine() {
        let mut rng = Rng::new(9);
        for _ in 0..200 {
            let mut board = Board::new(Grid::new(10, 13), 20);
            board.dig(65, &mut 0, &mut rng);
            for cell in 0..20 {
                board.toggle_flag(cell * 6);
            }
            while board.status() == MinesStatus::Playing {
                board.sweep();
                if board.status() == MinesStatus::Playing {
                    assert!(board.help(Skill::Pairs), "no guess is ever needed");
                }
            }
            assert_eq!(board.status(), MinesStatus::Won);
        }
    }
}
