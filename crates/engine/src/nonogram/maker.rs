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

    pub fn clues(&self) -> Vec<Vec<u8>> {
        let lines = 0..2 * usize::from(self.side);
        lines
            .map(|line| clue(line_of(&self.cells, self.side, line), self.side))
            .collect()
    }

    /// Whether looking at one line at a time is enough to find the whole picture.
    /// Then it is the only one that fits the clues.
    pub fn is_fair(&self) -> bool {
        let mut notes = Notes::new(self.side, self.clues());
        while (0..2 * usize::from(self.side)).any(|line| notes.study(line)) {}
        !notes
            .filled
            .iter()
            .zip(notes.empty.iter())
            .any(|(filled, empty)| !filled && !empty)
    }
}

/// What is known about the squares of a picture.
#[derive(Clone, Debug)]
pub struct Notes {
    side: u8,
    clues: Vec<Vec<u8>>,
    pub filled: Cells,
    pub empty: Cells,
}

impl Notes {
    pub fn new(side: u8, clues: Vec<Vec<u8>>) -> Self {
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
    pub fn into_parts(self) -> (Vec<Vec<u8>>, Cells, Cells) {
        (self.clues, self.filled, self.empty)
    }

    /// Works out what follows from a single line, and tells whether that was
    /// anything new.
    pub fn study(&mut self, line: usize) -> bool {
        let known = Known {
            filled: line_of(&self.filled, self.side, line),
            empty: line_of(&self.empty, self.side, line),
        };
        let found = follow(&self.clues[line], self.side, known);
        for (at, cell) in squares(self.side, line).enumerate() {
            self.filled[cell] = found.filled & 1 << at != 0;
            self.empty[cell] = found.empty & 1 << at != 0;
        }
        found != known
    }
}

/// Draws a picture that is the same on both sides, which looks more like something
/// than plain noise does.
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
        if (0.45..0.7).contains(&share) && !blank && picture.is_fair() {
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
            assert!((0..40).all(|_| draw(side, &mut rng).is_fair()));
        }
    }

    #[test]
    fn a_picture_with_two_solutions_is_not_fair() {
        assert!(!Picture::read("#. .#").is_fair());
        assert!(Picture::read("## #.").is_fair());
    }
}
