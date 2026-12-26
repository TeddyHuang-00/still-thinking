//! What bots achieve on average for each move they make.
//!
//! Time away is too long to play out move by move, so it uses these figures.
//! They come from the same bots.

use crate::{
    merge::{self, bot::Step},
    mines::{self, MinesSize},
    nonogram::{self, NonogramSize},
    pay,
    pipes::{self, PipesSize},
    rng::Rng,
    snake::{self, COURTS},
    sudoku::{self, rules::SudokuSize, solver::Technique},
    tower::{self, Shape},
};

/// Averages for one move of a 2048 bot.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Merging {
    pub alloy: f64,
    pub boards: f64,
}

/// Ore for each move, by skill and then by board size.
const MINES: [[f64; 5]; 4] = [
    [3.060, 4.629, 7.599, 8.689, 8.044],
    [7.942, 11.147, 12.831, 13.291, 11.142],
    [8.700, 13.115, 17.135, 21.197, 21.247],
    [8.983, 13.585, 18.177, 22.830, 25.295],
];

const fn merges(alloy: f64, boards: f64) -> Merging {
    Merging { alloy, boards }
}

/// By skill, then for grids of 4 and 5.
const MERGE: [[Merging; 2]; 5] = [
    [merges(0.247, 0.008_172_9), merges(0.766, 0.001_842_4)],
    [merges(0.379, 0.004_357_5), merges(0.862, 0.001_116_4)],
    [merges(0.528, 0.002_768_9), merges(1.946, 0.000_384_8)],
    [merges(1.977, 0.000_610_7), merges(8.619, 0.000_056_0)],
    [merges(2.836, 0.000_353_5), merges(9.723, 0.000_061_9)],
];

/// Charge for each move, by skill and then by court.
const SNAKE: [[f64; 5]; 4] = [
    [0.128, 0.148, 0.166, 0.184, 0.217],
    [0.180, 0.240, 0.303, 0.369, 0.516],
    [0.338, 0.419, 0.493, 0.574, 0.720],
    [0.639, 0.816, 0.991, 1.165, 1.499],
];

/// Insight for each move, by technique and then by size.
const SUDOKU: [[f64; 3]; 4] = [
    [0.745, 1.386, 2.739],
    [0.745, 1.493, 4.202],
    [0.745, 1.530, 6.158],
    [0.745, 3.220, 9.725],
];

/// Flow for each move, by skill and then by size.
const PIPES: [[f64; 4]; 4] = [
    [0.301, 0.347, 0.458, 0.610],
    [0.439, 0.605, 0.844, 1.184],
    [0.712, 1.075, 1.546, 2.179],
    [0.987, 1.587, 2.368, 3.478],
];

/// Plates for each move, by skill and then by size.
const NONOGRAM: [[f64; 4]; 4] = [
    [0.504, 0.586, 0.716, 0.962],
    [0.792, 1.380, 2.152, 3.685],
    [0.978, 1.680, 2.612, 4.458],
    [1.256, 2.341, 3.685, 6.369],
];

pub fn ore(skill: mines::solver::Skill, size: MinesSize) -> f64 {
    MINES[skill as usize][size as usize]
}

pub fn merging(skill: merge::bot::Skill, side: u8) -> Merging {
    MERGE[skill as usize][usize::from(side > 4)]
}

pub fn charge(skill: snake::bot::Skill, side: u8) -> f64 {
    let court = COURTS.iter().position(|&court| court == side);
    SNAKE[skill as usize][court.unwrap_or(0)]
}

pub fn insight(technique: Technique, size: SudokuSize) -> f64 {
    SUDOKU[technique as usize][size as usize]
}

pub fn flow(skill: pipes::bot::Skill, size: PipesSize) -> f64 {
    PIPES[skill as usize][size as usize]
}

pub fn plates(skill: nonogram::bot::Skill, size: NonogramSize) -> f64 {
    NONOGRAM[skill as usize][size as usize]
}

/// Hours for each move of a tower bot. Bots waste no moves, so this is exact.
pub fn hours(shape: Shape) -> f64 {
    let moves = shape.fewest_moves();
    pay::hours(shape, moves) / f64::from(moves + tower::PAUSE)
}
