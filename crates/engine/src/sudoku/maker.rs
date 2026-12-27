//! Making grids that have one solution, which needs no guess.

use super::{
    rules::{Rules, SudokuSize, each, just},
    solver::{Notes, Technique, grade, solve},
};
use crate::rng::Rng;

/// A new grid and its solution.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Puzzle {
    /// The digits that are there from the start, or 0.
    pub given: Vec<u8>,
    pub solution: Vec<u8>,
    /// The hardest technique it takes.
    pub grade: Technique,
}

impl Puzzle {
    /// The same puzzle in disguise: digits, rows and columns trade places. This
    /// is far quicker than making a new one, and just as hard to solve.
    #[must_use]
    pub fn shuffled(&self, size: SudokuSize, twisted: bool, rng: &mut Rng) -> Self {
        let side = usize::from(size.side());
        let (width, height) = size.part();
        let mut lines = |part: u8| {
            if twisted {
                flipped_lines(side, rng)
            } else {
                shuffled_lines(side, usize::from(part), rng)
            }
        };
        let (rows, columns) = (lines(height), lines(width));
        let mut digits: Vec<u8> = (1..=size.side()).collect();
        rng.shuffle(&mut digits);
        digits.insert(0, 0);
        let disguise = |cells: &[u8]| {
            let cells =
                (0..side * side).map(|cell| cells[rows[cell / side] * side + columns[cell % side]]);
            cells.map(|digit| digits[usize::from(digit)]).collect()
        };
        Self {
            given: disguise(&self.given),
            solution: disguise(&self.solution),
            grade: self.grade,
        }
    }
}

/// An order for rows or columns in which those of one box stay together.
fn shuffled_lines(side: usize, part: usize, rng: &mut Rng) -> Vec<usize> {
    let mut parts: Vec<Vec<usize>> = (0..side / part)
        .map(|at| (at * part..(at + 1) * part).collect())
        .collect();
    rng.shuffle(&mut parts);
    for lines in &mut parts {
        rng.shuffle(lines);
    }
    parts.concat()
}

/// The same order or the opposite one, which are the only ones that keep
/// diagonals.
fn flipped_lines(side: usize, rng: &mut Rng) -> Vec<usize> {
    if rng.below(2) == 0 {
        (0..side).collect()
    } else {
        (0..side).rev().collect()
    }
}

/// How many grids to try for one that is hard enough.
const TRIES: u32 = 40;

/// The most empty cells of a large grid that takes no technique. With fewer
/// digits to start from, it would be long without being any harder.
const EASY: usize = 42;

/// Makes a grid that takes a technique, or else the hardest one found.
pub fn make(size: SudokuSize, twisted: bool, hardest: Technique, rng: &mut Rng) -> Puzzle {
    let rules = size.rules(twisted);
    let mut best = dig(rules, hardest, rng);
    for _ in 1..TRIES {
        if best.grade >= hardest {
            break;
        }
        let next = dig(rules, hardest, rng);
        if next.grade > best.grade {
            best = next;
        }
    }
    best
}

/// Empties a full grid for as long as a technique can still solve it. Logic
/// only ever finds what must be so, which means that there is no second
/// solution.
fn dig(rules: &'static Rules, hardest: Technique, rng: &mut Rng) -> Puzzle {
    let solution = fill(rules, rng);
    let mut given = solution.clone();
    let mut cells: Vec<usize> = (0..given.len()).collect();
    rng.shuffle(&mut cells);
    let mut room = if hardest == Technique::Singles {
        EASY
    } else {
        cells.len()
    };
    for cell in cells {
        if room == 0 {
            break;
        }
        let digit = std::mem::take(&mut given[cell]);
        // If its digit follows at once, the grid is as good as before.
        let plain = Notes::new(rules, &given).is_plain(cell);
        if plain || solve(rules, &given, hardest).is_some() {
            room -= 1;
        } else {
            given[cell] = digit;
        }
    }
    let grade = grade(rules, &given).expect("it was solved a moment ago");
    Puzzle {
        given,
        solution,
        grade,
    }
}

/// A full grid.
fn fill(rules: &'static Rules, rng: &mut Rng) -> Vec<u8> {
    let area = rules.peers.len();
    loop {
        let mut digits = vec![0; area];
        // Few starts lead far astray, and those are given up.
        if place(rules, &mut digits, rng, &mut 400) {
            return digits;
        }
    }
}

/// Fills the cell with the fewest choices, then the next, and goes back when
/// one has none.
fn place(rules: &'static Rules, digits: &mut Vec<u8>, rng: &mut Rng, steps: &mut u32) -> bool {
    let open = Notes::new(rules, digits).open;
    let empty = (0..digits.len()).filter(|&cell| digits[cell] == 0);
    let Some(cell) = empty.min_by_key(|&cell| open[cell].count_ones()) else {
        return true;
    };
    let mut choices: Vec<u8> = each(open[cell]).collect();
    rng.shuffle(&mut choices);
    for digit in choices {
        if *steps == 0 {
            return false;
        }
        *steps -= 1;
        digits[cell] = digit;
        if place(rules, digits, rng, steps) {
            return true;
        }
    }
    digits[cell] = 0;
    false
}

/// Whether a full grid follows the rules.
pub fn is_solved(rules: &Rules, digits: &[u8]) -> bool {
    let full = rules.all_digits();
    rules.units.iter().all(|unit| {
        let digits = unit.iter().map(|&cell| digits[cell]);
        digits
            .filter(|&d| (1..=rules.side).contains(&d))
            .fold(0, |set, d| set | just(d))
            == full
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Counts solutions by trying everything, up to two.
    fn solutions(rules: &'static Rules, digits: &mut Vec<u8>) -> u32 {
        let open = Notes::new(rules, digits).open;
        let empty = (0..digits.len()).filter(|&cell| digits[cell] == 0);
        let Some(cell) = empty.min_by_key(|&cell| open[cell].count_ones()) else {
            return 1;
        };
        let mut found = 0;
        for digit in each(open[cell]) {
            digits[cell] = digit;
            found += solutions(rules, digits);
            if found > 1 {
                break;
            }
        }
        digits[cell] = 0;
        found
    }

    #[test]
    fn every_grid_has_exactly_one_solution() {
        for twisted in [false, true] {
            for size in SudokuSize::ALL {
                let rules = size.rules(twisted);
                for hardest in Technique::ALL {
                    let mut rng = Rng::new(size as u64);
                    for _ in 0..25 {
                        let mut puzzle = make(size, twisted, hardest, &mut rng);
                        assert!(is_solved(rules, &puzzle.solution));
                        assert!(puzzle.grade <= hardest);
                        let solved = solve(rules, &puzzle.given, puzzle.grade);
                        assert_eq!(solved.as_ref(), Some(&puzzle.solution));
                        assert_eq!(solutions(rules, &mut puzzle.given), 1);
                    }
                }
            }
        }
    }

    #[test]
    fn a_shuffled_grid_is_just_as_hard() {
        let mut rng = Rng::new(9);
        for twisted in [false, true] {
            for size in SudokuSize::ALL {
                let rules = size.rules(twisted);
                let puzzle = make(size, twisted, Technique::Wings, &mut rng);
                let other = puzzle.shuffled(size, twisted, &mut rng);
                assert_ne!(other, puzzle);
                assert!(is_solved(rules, &other.solution));
                let solved = solve(rules, &other.given, puzzle.grade);
                assert_eq!(solved, Some(other.solution));
                assert_eq!(grade(rules, &other.given), Some(puzzle.grade));
            }
        }
    }

    #[test]
    fn large_grids_nearly_always_take_the_technique_asked_for() {
        for twisted in [false, true] {
            for hardest in Technique::ALL {
                let mut rng = Rng::new(5);
                let hits = (0..40).filter(|_| {
                    make(SudokuSize::Large, twisted, hardest, &mut rng).grade == hardest
                });
                let hits = hits.count();
                println!("{twisted} {hardest:?} {hits}");
                assert!(hits >= 34, "{twisted} {hardest:?} {hits}");
            }
        }
    }
}
