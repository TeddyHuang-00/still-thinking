//! Minesweeper logic that sees only what a player can see.

use crate::{grid::Grid, rng::Rng};

/// How far a solver can reason. Later skills include the earlier ones.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum Skill {
    /// Doesn't reason at all.
    Random,
    /// Looks at one number at a time.
    Single,
    /// Also compares two overlapping numbers.
    Pairs,
    /// Also guesses where a mine is least likely.
    Odds,
}

impl Skill {
    pub const ALL: [Self; 4] = [Self::Random, Self::Single, Self::Pairs, Self::Odds];

    /// The skill for a number of upgrades, up to the best there is.
    pub fn at(level: u32) -> Self {
        Self::ALL[(level as usize).min(Self::ALL.len() - 1)]
    }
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

impl Deduction {
    fn and(mut self, mut other: Self) -> Self {
        self.safe.append(&mut other.safe);
        self.mines.append(&mut other.mines);
        self
    }
}

impl Knowledge {
    /// Everything that follows from one step of reasoning, or `None` if stuck.
    pub fn deduce(&self, skill: Skill) -> Option<Deduction> {
        self.reason(skill, false)
    }

    /// The same, but takes all steps at once that need only one number. That
    /// gets to the end of a board much sooner. A cell may be listed more than
    /// once.
    pub fn deduce_widely(&self, skill: Skill) -> Option<Deduction> {
        self.reason(skill, true)
    }

    fn reason(&self, skill: Skill, widely: bool) -> Option<Deduction> {
        if skill == Skill::Random {
            return None;
        }
        let constraints = self.constraints();
        let mut simple = constraints.iter().filter_map(Constraint::resolve);
        let found = if widely {
            simple.reduce(Deduction::and)
        } else {
            simple.next()
        };
        found.or_else(|| self.remaining().resolve()).or_else(|| {
            (skill >= Skill::Pairs)
                .then(|| Self::compare_pairs(&constraints))
                .flatten()
        })
    }

    /// Picks a cell to dig when nothing can be proved. `None` if none are left.
    pub fn guess(&self, skill: Skill, rng: &mut Rng) -> Option<usize> {
        let unknown = self.remaining();
        if unknown.cells.is_empty() {
            return None;
        }
        if skill < Skill::Odds {
            let pick = rng.below(unknown.cells.len() as u32) as usize;
            return Some(unknown.cells[pick]);
        }
        // The most worrying number next to a cell sets its risk. Cells no
        // number touches share the average.
        let mut risk = vec![None; self.grid.area()];
        for constraint in self.constraints() {
            let share = constraint.mines as f64 / constraint.cells.len() as f64;
            for cell in constraint.cells {
                let worst = risk[cell].map_or(share, |known: f64| known.max(share));
                risk[cell] = Some(worst);
            }
        }
        let average = unknown.mines as f64 / unknown.cells.len() as f64;
        let risk_of = |cell: &usize| risk[*cell].unwrap_or(average);
        let safest = |a: &usize, b: &usize| risk_of(a).total_cmp(&risk_of(b));
        unknown.cells.iter().copied().min_by(safest)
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
                let cells: Vec<usize> = around().filter(|&c| self.unknown(c)).collect();
                (!cells.is_empty()).then(|| Constraint {
                    cells,
                    mines: clue - around().filter(|&c| self.proved[c]).count(),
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
    fn odds_dig_where_a_mine_is_least_likely() {
        // Touching the 2 is a coin flip or worse. The far column holds no mine.
        let board = knowledge(&["...", "2..", "..."], 2);
        let guess = board.guess(Skill::Odds, &mut Rng::new(0)).unwrap();
        assert!([2, 5, 8].contains(&guess), "{guess}");
    }

    #[test]
    fn a_true_guess_gives_no_deduction() {
        let board = knowledge(&["..", "11"], 1);
        assert_eq!(board.deduce(Skill::Pairs), None);
    }
}
