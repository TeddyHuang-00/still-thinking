//! What bots achieve on average for each move they make.
//!
//! Time away is too long to play out move by move, so it uses these figures.
//! They come from the same bots.

use crate::{
    merge::{self, bot::Step},
    mines::{self, MinesSize},
    pay,
    rng::Rng,
    tower::{self, plan::fewest_moves},
};

/// Averages for one move of a 2048 bot.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Merging {
    pub alloy: f64,
    pub boards: f64,
}

/// Ore for each move, by skill and then by board size.
const MINES: [[f64; 3]; 4] = [
    [3.060, 4.629, 7.599],
    [7.942, 11.147, 12.831],
    [8.700, 13.115, 17.135],
    [8.983, 13.585, 18.177],
];

const fn merges(alloy: f64, boards: f64) -> Merging {
    Merging { alloy, boards }
}

/// By skill, then for grids of 4 and 5.
const MERGE: [[Merging; 2]; 5] = [
    [merges(0.0247, 0.008_172_9), merges(0.0766, 0.001_842_4)],
    [merges(0.0379, 0.004_357_5), merges(0.0862, 0.001_116_4)],
    [merges(0.0528, 0.002_768_9), merges(0.1946, 0.000_384_8)],
    [merges(0.1977, 0.000_610_7), merges(0.8619, 0.000_056_0)],
    [merges(0.2836, 0.000_353_5), merges(0.9723, 0.000_061_9)],
];

pub fn ore(skill: mines::solver::Skill, size: MinesSize) -> f64 {
    MINES[skill as usize][size as usize]
}

pub fn merging(skill: merge::bot::Skill, side: u8) -> Merging {
    MERGE[skill as usize][usize::from(side > 4)]
}

/// Hours for each move of a tower bot. Bots waste no moves, so this is exact.
pub fn hours(disks: u8, pegs: u8) -> f64 {
    let moves = fewest_moves(disks, pegs);
    pay::hours(disks, pegs, moves) / f64::from(moves + tower::PAUSE)
}
