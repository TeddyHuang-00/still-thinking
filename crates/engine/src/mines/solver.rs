//! Minesweeper logic that sees only what a player can see.

use crate::grid::Grid;

/// How far a solver can reason. Later skills include the earlier ones.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum Skill {
    /// Looks at one number at a time.
    Single,
    /// Also compares two overlapping numbers.
    Pairs,
}

/// What a solver knows about a board. It never contains a hidden mine.
#[derive(Clone, Debug)]
pub struct Knowledge {
    pub grid: Grid,
    pub mines: usize,
    /// The number shown on each open cell.
    pub clues: Vec<Option<u8>>,
    /// Cells the solver has proved to be mines.
    pub proved: Vec<bool>,
}

/// Cells proved safe or mined in one step of reasoning. Never empty.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Deduction {
    pub safe: Vec<usize>,
    pub mines: Vec<usize>,
}

/// "Exactly `mines` of these `cells` are mined."
struct Constraint {
    cells: Vec<usize>,
    mines: usize,
}

impl Constraint {
    fn resolve(&self) -> Option<Deduction> {
        if self.cells.is_empty() {
            None
        } else if self.mines == 0 {
            Some(Deduction {
                safe: self.cells.clone(),
                ..Deduction::default()
            })
        } else if self.mines == self.cells.len() {
            Some(Deduction {
                mines: self.cells.clone(),
                ..Deduction::default()
            })
        } else {
            None
        }
    }

    /// What must hold for the cells of `self` that are not in `part`.
    fn without(&self, part: &Self) -> Option<Self> {
        let contained = part.cells.len() < self.cells.len()
            && part.cells.iter().all(|c| self.cells.contains(c));
        contained.then(|| Self {
            cells: self
                .cells
                .iter()
                .copied()
                .filter(|c| !part.cells.contains(c))
                .collect(),
            mines: self.mines - part.mines,
        })
    }
}

impl Knowledge {
    /// Everything that follows from one step of reasoning, or `None` if stuck.
    pub fn deduce(&self, skill: Skill) -> Option<Deduction> {
        let constraints = self.constraints();
        constraints
            .iter()
            .find_map(Constraint::resolve)
            .or_else(|| self.remaining().resolve())
            .or_else(|| {
                (skill >= Skill::Pairs)
                    .then(|| Self::compare_pairs(&constraints))
                    .flatten()
            })
    }

    fn compare_pairs(constraints: &[Constraint]) -> Option<Deduction> {
        constraints.iter().find_map(|whole| {
            constraints
                .iter()
                .find_map(|part| whole.without(part)?.resolve())
        })
    }

    fn constraints(&self) -> Vec<Constraint> {
        let numbered = self.clues.iter().enumerate();
        numbered
            .filter_map(|(cell, clue)| {
                let clue = usize::from((*clue)?);
                let around = || self.grid.neighbours(cell);
                let proved = around().filter(|&c| self.proved[c]).count();
                let cells: Vec<usize> = around().filter(|&c| self.unknown(c)).collect();
                (!cells.is_empty()).then(|| Constraint {
                    cells,
                    mines: clue - proved,
                })
            })
            .collect()
    }

    /// The whole board as a single constraint, which often settles the endgame.
    fn remaining(&self) -> Constraint {
        Constraint {
            cells: (0..self.grid.area()).filter(|&c| self.unknown(c)).collect(),
            mines: self.mines - self.proved.iter().filter(|&&p| p).count(),
        }
    }

    fn unknown(&self, cell: usize) -> bool {
        self.clues[cell].is_none() && !self.proved[cell]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Digits are open cells, `*` is a proved mine and `.` is unknown.
    fn knowledge(rows: &[&str], mines: usize) -> Knowledge {
        let cells: Vec<char> = rows.iter().flat_map(|row| row.chars()).collect();
        Knowledge {
            grid: Grid::new(rows[0].len() as u8, rows.len() as u8),
            mines,
            clues: cells
                .iter()
                .map(|c| c.to_digit(10).map(|d| d as u8))
                .collect(),
            proved: cells.iter().map(|&c| c == '*').collect(),
        }
    }

    #[test]
    fn a_full_number_proves_its_neighbours_are_mines() {
        let found = knowledge(&["1.", "11"], 1).deduce(Skill::Single);
        assert_eq!(found.unwrap().mines, [1]);
    }

    #[test]
    fn a_satisfied_number_proves_its_neighbours_are_safe() {
        let found = knowledge(&["*1.", "11."], 2).deduce(Skill::Single);
        assert_eq!(found.unwrap().safe, [2, 5]);
    }

    #[test]
    fn pairs_solve_what_single_numbers_cannot() {
        // The left 1 needs a mine in the first two cells. The middle 1 sees
        // all three, so the last one must be safe.
        let board = knowledge(&["...", "111", "000"], 1);
        assert_eq!(board.deduce(Skill::Single), None);
        assert_eq!(board.deduce(Skill::Pairs).unwrap().safe, [2]);
    }

    #[test]
    fn the_mine_total_settles_cells_no_number_touches() {
        let found = knowledge(&["*10.", "1100"], 1).deduce(Skill::Single);
        assert_eq!(found.unwrap().safe, [3]);
    }

    #[test]
    fn a_true_guess_gives_no_deduction() {
        let board = knowledge(&["..", "11"], 1);
        assert_eq!(board.deduce(Skill::Pairs), None);
    }
}
