//! A bot that solves Sudoku one digit at a time.

use super::{
    MOST_SLIPS,
    maker::{self, Puzzle},
    rules::{Digits, SudokuSize, each, just},
    solver::{Find, Notes, Technique},
};
use crate::{pay, rng::Rng};

/// Moves spent looking at a finished grid and laying out the next one.
pub const PAUSE: u32 = 4;

/// How many grids a bot gets out of one by shuffling it.
const REUSES: u32 = 12;

/// Not saved: after a reload, bots simply start new grids.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Bot {
    pub size: SudokuSize,
    twisted: bool,
    puzzle: Puzzle,
    /// The hardest technique that the bot knew when it chose the puzzle.
    known: Technique,
    reuses: u32,
    pub digits: Vec<u8>,
    wrong: Vec<Digits>,
    slips: u8,
    pause: u32,
}

impl Bot {
    /// Without a grid. The first step lays one out.
    pub fn new(size: SudokuSize, twisted: bool) -> Self {
        Self {
            size,
            twisted,
            puzzle: Puzzle {
                given: vec![0; size.area()],
                solution: vec![],
                grade: Technique::Singles,
            },
            known: Technique::Singles,
            reuses: 0,
            digits: vec![0; size.area()],
            wrong: vec![],
            slips: 0,
            pause: 1,
        }
    }

    /// Takes the hardest grid that the bot understands.
    fn lay_out(&mut self, technique: Technique, size: SudokuSize, rng: &mut Rng) {
        if self.reuses == 0 || (self.known, self.size) != (technique, size) {
            self.puzzle = maker::make(size, self.twisted, technique, rng);
            (self.known, self.size) = (technique, size);
            self.reuses = REUSES;
        } else {
            self.puzzle = self.puzzle.shuffled(size, self.twisted, rng);
        }
        self.reuses -= 1;
        self.digits.clone_from(&self.puzzle.given);
        self.wrong = vec![0; self.digits.len()];
        self.slips = 0;
    }

    /// Makes one move and returns the insight it brought. The next grid is laid
    /// out in `size`.
    pub fn step(&mut self, technique: Technique, size: SudokuSize, rng: &mut Rng) -> f64 {
        if self.pause > 0 {
            self.pause -= 1;
            if self.pause == 0 {
                self.lay_out(technique, size, rng);
            }
            return 0.0;
        }
        let Find { cell, digit } = self.choose(technique, rng);
        if self.puzzle.solution[cell] == digit {
            self.digits[cell] = digit;
        } else {
            self.wrong[cell] |= just(digit);
            self.slips += 1;
        }
        if self.slips < MOST_SLIPS && self.digits.contains(&0) {
            return 0.0;
        }
        self.pause = PAUSE;
        let count = |digits: &[u8]| digits.iter().filter(|&&digit| digit > 0).count();
        let given = count(&self.puzzle.given);
        let (cells, written) = (self.digits.len() - given, count(&self.digits) - given);
        pay::insight(self.size, self.puzzle.grade, cells, written, self.slips)
    }

    /// Whether the board that has just ended is a win.
    pub const fn wins(&self) -> bool {
        self.slips < MOST_SLIPS
    }

    /// A digit that must be right, or a guess where there is the least choice.
    fn choose(&self, technique: Technique, rng: &mut Rng) -> Find {
        let mut notes = Notes::new(self.size.rules(self.twisted), &self.digits);
        for (open, wrong) in notes.open.iter_mut().zip(&self.wrong) {
            *open &= !wrong;
        }
        notes.find(technique).unwrap_or_else(|| {
            let empty = (0..self.digits.len()).filter(|&cell| self.digits[cell] == 0);
            let least = empty.min_by_key(|&cell| notes.open[cell].count_ones());
            // A grid in play always has an empty cell.
            let cell = least.unwrap_or_default();
            let digits: Vec<u8> = each(notes.open[cell]).collect();
            let digit = digits[rng.below(digits.len() as u32) as usize];
            Find { cell, digit }
        })
    }

    /// For each cell the digit, 0 if it is empty, or 10 more if it was there
    /// from the start.
    pub fn picture(&self) -> Vec<u8> {
        let cells = self.digits.iter().zip(&self.puzzle.given);
        cells
            .map(|(&digit, &given)| if given > 0 { digit + 10 } else { digit })
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_technique_beats_the_ones_below() {
        let mut rng = Rng::new(4);
        let earned = Technique::ALL.map(|technique| {
            let mut bot = Bot::new(SudokuSize::Large, false);
            let moves = (0..60_000).map(|_| bot.step(technique, SudokuSize::Large, &mut rng));
            moves.sum::<f64>() / 60_000.0
        });
        println!("{earned:?}");
        assert!(
            earned.windows(2).all(|pair| pair[1] > 1.2 * pair[0]),
            "{earned:?}"
        );
    }
}
