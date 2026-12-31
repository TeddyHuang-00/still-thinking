//! What bots achieve on average for each move they make.
//!
//! Time away is too long to play out move by move, so it uses these figures.
//! They come from the same bots, first for the plain games and then for their
//! twists.

use crate::{
    arrows::{self, ArrowsSize},
    merge,
    mines::{self, Density, MinesSize},
    nonogram::{self, NonogramSize},
    pay,
    pipes::{self, PipesSize},
    snake::{self, COURTS},
    sudoku::{rules::SudokuSize, solver::Technique},
    tower::{self, Shape},
};

/// Averages for one move of a 2048 bot.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Merging {
    pub alloy: f64,
    pub boards: f64,
}

/// Ore for each move, by how many mines there are, by skill and then by board
/// size.
const MINES: [[[[f64; 5]; 4]; 3]; 2] = [
    [
        [
            [1.945, 4.264, 8.255, 12.416, 13.096],
            [5.324, 9.080, 12.825, 16.740, 18.890],
            [5.415, 9.376, 13.637, 18.573, 24.575],
            [5.460, 9.455, 13.798, 18.840, 25.604],
        ],
        [
            [3.064, 4.630, 7.595, 8.677, 8.031],
            [7.933, 11.167, 12.794, 13.203, 11.096],
            [8.696, 13.084, 17.181, 21.090, 21.227],
            [8.958, 13.581, 18.135, 22.876, 24.994],
        ],
        [
            [3.526, 3.440, 6.833, 8.462, 10.972],
            [7.712, 7.181, 9.613, 11.365, 15.590],
            [9.709, 11.567, 16.237, 20.314, 25.612],
            [10.831, 13.429, 19.120, 24.336, 31.202],
        ],
    ],
    [
        [
            [2.783, 6.736, 12.467, 19.057, 18.174],
            [7.411, 13.123, 17.747, 23.137, 30.546],
            [7.497, 13.171, 17.762, 23.166, 30.930],
            [7.611, 13.206, 17.820, 23.218, 30.988],
        ],
        [
            [3.810, 7.624, 9.614, 10.578, 8.875],
            [9.840, 16.442, 21.573, 28.518, 35.018],
            [10.201, 16.696, 21.882, 29.673, 43.710],
            [10.844, 17.056, 22.238, 30.062, 45.026],
        ],
        [
            [3.778, 5.463, 7.423, 9.172, 11.566],
            [9.993, 16.170, 24.537, 33.774, 42.736],
            [10.991, 18.101, 28.136, 42.148, 69.549],
            [13.002, 19.910, 29.795, 44.157, 73.657],
        ],
    ],
];

const fn merges(alloy: f64, boards: f64) -> Merging {
    Merging { alloy, boards }
}

/// By skill, then for grids of 4 and 5.
const MERGE: [[[Merging; 2]; 5]; 2] = [
    [
        [merges(0.247, 0.008_172_9), merges(0.766, 0.001_842_4)],
        [merges(0.379, 0.004_357_5), merges(0.862, 0.001_116_4)],
        [merges(0.528, 0.002_768_9), merges(1.946, 0.000_384_8)],
        [merges(1.977, 0.000_610_7), merges(8.619, 0.000_056_0)],
        [merges(2.836, 0.000_353_5), merges(9.723, 0.000_061_9)],
    ],
    [
        [merges(0.307, 0.018_917_5), merges(0.726, 0.006_924_0)],
        [merges(0.388, 0.012_762_4), merges(0.574, 0.006_061_4)],
        [merges(0.614, 0.007_806_1), merges(1.584, 0.002_115_7)],
        [merges(2.027, 0.002_522_9), merges(4.197, 0.000_826_5)],
        [merges(2.720, 0.001_901_1), merges(9.092, 0.000_358_0)],
    ],
];

/// Charge for each move, by skill and then by court.
const SNAKE: [[[f64; 5]; 4]; 2] = [
    [
        [0.128, 0.148, 0.166, 0.184, 0.217],
        [0.180, 0.240, 0.303, 0.369, 0.516],
        [0.338, 0.419, 0.493, 0.574, 0.720],
        [0.639, 0.816, 0.991, 1.165, 1.499],
    ],
    [
        [0.167, 0.189, 0.211, 0.229, 0.263],
        [0.202, 0.275, 0.351, 0.428, 0.582],
        [0.580, 0.781, 0.978, 1.181, 1.681],
        [0.641, 0.803, 0.988, 1.236, 1.690],
    ],
];

/// Insight for each move, by technique and then by size.
const SUDOKU: [[[f64; 3]; 4]; 2] = [
    [
        [0.745, 1.386, 2.739],
        [0.745, 1.493, 4.202],
        [0.745, 1.530, 6.158],
        [0.745, 3.220, 9.725],
    ],
    [
        [0.763, 1.409, 2.739],
        [0.763, 2.115, 4.225],
        [0.763, 2.864, 6.198],
        [0.763, 4.931, 9.858],
    ],
];

/// Flow for each move, by skill and then by size.
const PIPES: [[[f64; 4]; 4]; 2] = [
    [
        [0.301, 0.347, 0.458, 0.610],
        [0.439, 0.605, 0.844, 1.184],
        [0.712, 1.075, 1.546, 2.179],
        [0.987, 1.587, 2.368, 3.478],
    ],
    [
        [0.212, 0.271, 0.382, 0.533],
        [0.363, 0.515, 0.746, 1.056],
        [0.675, 0.961, 1.386, 1.911],
        [0.981, 1.577, 2.352, 3.455],
    ],
];

/// Plates for each move, by skill and then by size.
const NONOGRAM: [[[f64; 4]; 4]; 2] = [
    [
        [0.504, 0.586, 0.716, 0.962],
        [0.792, 1.380, 2.152, 3.685],
        [0.978, 1.680, 2.612, 4.458],
        [1.256, 2.341, 3.685, 6.369],
    ],
    [
        [0.380, 0.432, 0.565, 0.907],
        [0.803, 1.385, 2.149, 3.653],
        [0.906, 1.586, 2.477, 4.272],
        [1.112, 2.111, 3.350, 5.908],
    ],
];

/// Signals for each move, by skill and then by size.
const ARROWS: [[[f64; 4]; 4]; 2] = [
    [
        [1.204, 1.463, 2.073, 2.686],
        [2.554, 5.025, 9.363, 16.435],
        [2.845, 6.160, 12.367, 23.737],
        [2.953, 6.578, 13.458, 26.390],
    ],
    [
        [1.474, 1.695, 2.354, 2.996],
        [3.327, 6.641, 12.449, 21.899],
        [3.558, 7.696, 15.181, 28.312],
        [3.657, 8.196, 16.448, 31.318],
    ],
];

pub fn ore(skill: mines::solver::Skill, size: MinesSize, density: Density, twisted: bool) -> f64 {
    MINES[usize::from(twisted)][density as usize][skill as usize][size as usize]
}

pub fn merging(skill: merge::bot::Skill, side: u8, twisted: bool) -> Merging {
    MERGE[usize::from(twisted)][skill as usize][usize::from(side > 4)]
}

pub fn charge(skill: snake::bot::Skill, side: u8, twisted: bool) -> f64 {
    let court = COURTS.iter().position(|&court| court == side);
    SNAKE[usize::from(twisted)][skill as usize][court.unwrap_or(0)]
}

/// For bots that know the hardest technique that their grids need, and so never
/// guess.
pub fn insight(grade: Technique, size: SudokuSize, twisted: bool) -> f64 {
    SUDOKU[usize::from(twisted)][grade as usize][size as usize]
}

pub fn flow(skill: pipes::bot::Skill, size: PipesSize, twisted: bool) -> f64 {
    PIPES[usize::from(twisted)][skill as usize][size as usize]
}

pub fn plates(skill: nonogram::bot::Skill, size: NonogramSize, twisted: bool) -> f64 {
    NONOGRAM[usize::from(twisted)][skill as usize][size as usize]
}

pub fn signals(skill: arrows::bot::Skill, size: ArrowsSize, twisted: bool) -> f64 {
    ARROWS[usize::from(twisted)][skill as usize][size as usize]
}

/// Hours for each move of a tower bot. Bots waste no moves, so this is exact.
pub fn hours(shape: Shape) -> f64 {
    let moves = shape.fewest_moves();
    pay::hours(shape, moves) / f64::from(moves + tower::PAUSE)
}
