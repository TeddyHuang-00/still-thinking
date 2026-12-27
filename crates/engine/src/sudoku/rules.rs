//! Which cells of a grid may not share a digit.

use std::sync::LazyLock;

use serde::{Deserialize, Serialize};

/// A set of digits, with the digit 1 in the lowest bit.
pub type Digits = u16;

pub const fn just(digit: u8) -> Digits {
    1 << (digit - 1)
}

/// The smallest digit in a set.
pub fn first(digits: Digits) -> Option<u8> {
    (digits != 0).then(|| digits.trailing_zeros() as u8 + 1)
}

pub fn each(digits: Digits) -> impl Iterator<Item = u8> {
    (1..=9).filter(move |&digit| digits & just(digit) != 0)
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum SudokuSize {
    /// 4 × 4.
    #[default]
    Small,
    /// 6 × 6.
    Medium,
    /// 9 × 9.
    Large,
}

impl SudokuSize {
    pub const ALL: [Self; 3] = [Self::Small, Self::Medium, Self::Large];

    /// How many cells a row has, and how many digits there are.
    pub const fn side(self) -> u8 {
        [4, 6, 9][self as usize]
    }

    /// The width and height of a box.
    pub const fn part(self) -> (u8, u8) {
        [(2, 2), (3, 2), (3, 3)][self as usize]
    }

    pub fn area(self) -> usize {
        usize::from(self.side()).pow(2)
    }

    /// Twisted grids also hold every digit in both diagonals.
    pub fn rules(self, twisted: bool) -> &'static Rules {
        static RULES: LazyLock<[[Rules; 3]; 2]> = LazyLock::new(|| {
            [false, true].map(|twisted| SudokuSize::ALL.map(|size| Rules::new(size, twisted)))
        });
        &RULES[usize::from(twisted)][self as usize]
    }
}

/// The groups of a grid that hold every digit once.
#[derive(Debug)]
pub struct Rules {
    pub side: u8,
    /// Rows, columns and boxes, in this order, and then any diagonals.
    pub units: Vec<Vec<usize>>,
    /// The units that each cell is part of.
    pub around: Vec<Vec<usize>>,
    /// The other cells that share a unit with each cell.
    pub peers: Vec<Vec<usize>>,
    /// The cells of each unit as a set.
    pub sets: Vec<CellSet>,
}

/// A set of cells, with the first one in the lowest bit.
pub type CellSet = u128;

impl Rules {
    fn new(size: SudokuSize, twisted: bool) -> Self {
        let side = usize::from(size.side());
        let (width, height) = size.part();
        let (width, height) = (usize::from(width), usize::from(height));
        let mut units: Vec<Vec<usize>> = vec![];
        units.extend((0..side).map(|row| (0..side).map(|x| row * side + x).collect()));
        units.extend((0..side).map(|column| (0..side).map(|y| y * side + column).collect()));
        units.extend((0..side).map(|part| {
            let (left, top) = (part % height * width, part / height * height);
            let cells = (0..side).map(|at| (top + at / width) * side + left + at % width);
            cells.collect()
        }));
        if twisted {
            units.push((0..side).map(|at| at * side + at).collect());
            units.push((0..side).map(|at| at * side + side - 1 - at).collect());
        }
        let around: Vec<Vec<usize>> = (0..side * side)
            .map(|cell| {
                (0..units.len())
                    .filter(|&u| units[u].contains(&cell))
                    .collect()
            })
            .collect();
        let peers = (0..side * side)
            .map(|cell| {
                let shared = |&other: &usize| {
                    other != cell
                        && around[cell]
                            .iter()
                            .any(|&unit| units[unit].contains(&other))
                };
                (0..side * side).filter(shared).collect()
            })
            .collect();
        let set = |unit: &Vec<usize>| unit.iter().fold(0, |set, cell| set | 1 << cell);
        Self {
            side: size.side(),
            sets: units.iter().map(set).collect(),
            units,
            around,
            peers,
        }
    }

    pub const fn all_digits(&self) -> Digits {
        (1 << self.side) - 1
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_cell_is_in_a_row_a_column_and_a_box() {
        for (size, peers) in SudokuSize::ALL.into_iter().zip([7, 12, 20]) {
            let rules = size.rules(false);
            assert_eq!(rules.units.len(), 3 * usize::from(size.side()));
            assert!(
                rules
                    .units
                    .iter()
                    .all(|unit| unit.len() == usize::from(size.side()))
            );
            assert!(rules.around.iter().all(|units| units.len() == 3));
            assert!(rules.peers.iter().all(|cells| cells.len() == peers));
        }
    }

    #[test]
    fn twisted_grids_have_two_more_groups() {
        let units = &SudokuSize::Small.rules(true).units;
        assert_eq!(units[12..], [[0, 5, 10, 15], [3, 6, 9, 12]]);
    }
}
