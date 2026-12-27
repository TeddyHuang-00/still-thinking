//! Pictures, and what can be worked out about them.

use serde::{Deserialize, Serialize};

use super::line::{Known, Line, clue, follow};
use crate::{cells::Cells, rng::Rng};

/// A square picture.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Picture {
    pub side: u8,
    pub cells: Cells,
}

/// The rows, from the top, and then the columns.
pub fn squares(side: u8, line: usize) -> impl Iterator<Item = usize> + Clone {
    let side = usize::from(side);
    (0..side).map(move |at| {
        if line < side {
            line * side + at
        } else {
            at * side + line - side
        }
    })
}

/// The row and the column that a square is in.
pub fn lines_through(side: u8, cell: usize) -> [usize; 2] {
    let side = usize::from(side);
    [cell / side, side + cell % side]
}

pub fn line_of(cells: &[bool], side: u8, line: usize) -> Line {
    let set = squares(side, line)
        .enumerate()
        .filter(|&(_, cell)| cells[cell]);
    set.fold(0, |all, (at, _)| all | 1 << at)
}

impl Picture {
    /// Reads rows of `#` for ink and `.` for paper.
    pub fn read(text: &str) -> Self {
        let rows: Vec<&str> = text.split_whitespace().collect();
        let cells: Vec<bool> = rows.concat().chars().map(|c| c == '#').collect();
        Self {
            side: rows.len() as u8,
            cells: cells.into(),
        }
    }

    /// The squares in one go, with `#` for ink and `.` for paper.
    pub fn write(&self) -> String {
        let cells = self.cells.iter();
        cells.map(|&ink| if ink { '#' } else { '.' }).collect()
    }

    /// The clue of each row and column, except those to hide.
    pub fn clues(&self, hidden: &[usize]) -> Vec<Clue> {
        let clue = |line| clue(line_of(&self.cells, self.side, line), self.side);
        let lines = 0..2 * usize::from(self.side);
        lines
            .map(|line| (!hidden.contains(&line)).then(|| clue(line)))
            .collect()
    }

    /// Whether looking at one line at a time is enough to find the whole
    /// picture. Then it is the only one that fits the clues.
    pub fn is_fair(&self, hidden: &[usize]) -> bool {
        let mut notes = Notes::new(self.side, self.clues(hidden));
        let side = usize::from(self.side);
        let mut fresh = vec![true; 2 * side];
        // Only lines that something has changed in can tell anything new.
        while let Some(line) = fresh.iter().position(|&fresh| fresh) {
            fresh[line] = false;
            let new = notes.study(line);
            // Rows come before columns.
            let across = if line < side { side } else { 0 };
            for at in (0..side).filter(|at| new & 1 << at != 0) {
                fresh[across + at] = true;
            }
        }
        !notes
            .filled
            .iter()
            .zip(notes.empty.iter())
            .any(|(filled, empty)| !filled && !empty)
    }

    /// Picks clues that the picture can do without, up to a third of them. Each
    /// try asks whether one more clue can go.
    pub fn spare_clues(&self, tries: usize, rng: &mut Rng) -> Vec<usize> {
        let count = 2 * usize::from(self.side);
        let mut lines: Vec<usize> = (0..count).collect();
        rng.shuffle(&mut lines);
        let mut hidden = vec![];
        for line in lines.into_iter().take(tries) {
            hidden.push(line);
            if hidden.len() > count / 3 || !self.is_fair(&hidden) {
                hidden.pop();
            }
        }
        hidden.sort_unstable();
        hidden
    }
}

/// The lengths of the blocks in a row or column. Missing if it isn't told.
pub type Clue = Option<Vec<u8>>;

/// What is known about the squares of a picture.
#[derive(Clone, Debug)]
pub struct Notes {
    side: u8,
    pub clues: Vec<Clue>,
    pub filled: Cells,
    pub empty: Cells,
}

impl Notes {
    pub fn new(side: u8, clues: Vec<Clue>) -> Self {
        let area = usize::from(side).pow(2);
        Self {
            side,
            clues,
            filled: Cells::new(area),
            empty: Cells::new(area),
        }
    }

    #[must_use]
    pub fn knowing(self, filled: Cells, empty: Cells) -> Self {
        Self {
            filled,
            empty,
            ..self
        }
    }

    /// The clues, the ink and the empty squares.
    pub fn into_parts(self) -> (Vec<Clue>, Cells, Cells) {
        (self.clues, self.filled, self.empty)
    }

    /// Works out what follows from a single line, and tells which of its
    /// squares that says anything new about.
    pub fn study(&mut self, line: usize) -> Line {
        let Some(clue) = &self.clues[line] else {
            return 0;
        };
        let known = Known {
            filled: line_of(&self.filled, self.side, line),
            empty: line_of(&self.empty, self.side, line),
        };
        let found = follow(clue, self.side, known);
        for (at, cell) in squares(self.side, line).enumerate() {
            self.filled[cell] = found.filled & 1 << at != 0;
            self.empty[cell] = found.empty & 1 << at != 0;
        }
        (found.filled ^ known.filled) | (found.empty ^ known.empty)
    }
}

/// Draws a picture that is the same on both sides, which looks more like
/// something than plain noise does.
pub fn draw(side: u8, rng: &mut Rng) -> Picture {
    loop {
        let width = usize::from(side);
        let mut cells = vec![false; width * width];
        for y in 0..width {
            for x in 0..width.div_ceil(2) {
                let beside = u32::from(x > 0 && cells[y * width + x - 1]);
                let above = u32::from(y > 0 && cells[(y - 1) * width + x]);
                // Ink likes to be next to ink.
                let ink = rng.below(100) < 34 + 20 * (beside + above);
                cells[y * width + x] = ink;
                cells[y * width + width - 1 - x] = ink;
            }
        }
        let picture = Picture {
            side,
            cells: cells.into(),
        };
        let share = picture.cells.count() as f64 / picture.cells.len() as f64;
        let blank = (0..2 * width).any(|line| line_of(&picture.cells, side, line) == 0);
        if (0.45..0.7).contains(&share) && !blank && picture.is_fair(&[]) {
            return picture;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_picture_is_the_only_one_that_fits_its_clues() {
        for side in [5, 8, 10, 15] {
            let mut rng = Rng::new(side.into());
            assert!((0..40).all(|_| draw(side, &mut rng).is_fair(&[])));
        }
    }

    #[test]
    fn some_clues_can_nearly_always_be_spared() {
        for side in [5, 8, 10, 15] {
            let mut rng = Rng::new(side.into());
            let spared = (0..40).map(|_| {
                let picture = draw(side, &mut rng);
                let hidden = picture.spare_clues(usize::MAX, &mut rng);
                assert!(picture.is_fair(&hidden));
                hidden.len()
            });
            let spared: usize = spared.sum();
            println!("{side}: {}", spared as f64 / 40.0);
            assert!(spared > 0);
        }
    }

    #[test]
    fn a_picture_with_two_solutions_is_not_fair() {
        assert!(!Picture::read("#. .#").is_fair(&[]));
        assert!(Picture::read("## #.").is_fair(&[]));
    }
}
