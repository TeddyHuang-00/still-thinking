//! Bots that play 2048.

use serde::{Deserialize, Serialize};

use super::{
    new_tiles,
    slide::{Merged, Slide, Tiles, WILD},
};
use crate::{grid::Direction, rng::Rng};

/// Moves spent looking at a finished board and laying out the next one.
pub const PAUSE: u32 = 4;

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum Skill {
    Random,
    /// Pushes everything towards one corner.
    Corner,
    /// Tries each move and picks the best-looking result.
    Glance,
    /// Also considers where the next tile may appear.
    Search,
    /// Looks another move ahead when the board is crowded.
    Deep,
}

impl Skill {
    pub const ALL: [Self; 5] = [
        Self::Random,
        Self::Corner,
        Self::Glance,
        Self::Search,
        Self::Deep,
    ];

    /// The skill for a number of upgrades, up to the best there is.
    pub fn at(level: u32) -> Self {
        Self::ALL[(level as usize).min(Self::ALL.len() - 1)]
    }

    /// The next move, or `None` if the board is stuck.
    pub fn choose(self, tiles: &Tiles, rng: &mut Rng) -> Option<Direction> {
        let possible = || {
            let moves = Direction::ALL.into_iter();
            moves.filter(|&direction| tiles.slide(direction).is_some())
        };
        match self {
            Self::Random => {
                let count = possible().count() as u32;
                (count > 0).then(|| possible().nth(rng.below(count) as usize))?
            }
            Self::Corner => possible().next(),
            Self::Glance => best(tiles, 0).map(|(_, direction)| direction),
            Self::Search => best(tiles, 1).map(|(_, direction)| direction),
            Self::Deep => {
                let depth = if tiles.empties() <= CROWDED { 2 } else { 1 };
                best(tiles, depth).map(|(_, direction)| direction)
            }
        }
    }
}

/// With this few empty cells, a deeper search is both needed and affordable.
const CROWDED: usize = 5;

fn best(tiles: &Tiles, depth: u32) -> Option<(f64, Direction)> {
    let mut found: Option<(f64, Direction)> = None;
    for direction in Direction::ALL {
        if let Some(slide) = tiles.slide(direction) {
            let value = expected(&slide.after, depth) + wild_gain(tiles, &slide);
            if found.is_none_or(|(best, _)| value > best) {
                found = Some((value, direction));
            }
        }
    }
    found
}

/// Wild tiles are best spent on large tiles, which [`outlook`] can't tell.
fn wild_gain(before: &Tiles, slide: &Slide) -> f64 {
    let wild = |tiles: &Tiles| tiles.used().iter().filter(|&&power| power == WILD).count();
    if wild(before) == wild(&slide.after) {
        return 0.0;
    }
    let largest = slide.merged.iter().max().unwrap_or(0);
    // Twice what the outlook takes off for a tile of that size.
    22.0 * WEIGHT[usize::from(largest)] as f64
}

/// The mean value of a board over every tile that may appear next.
fn expected(tiles: &Tiles, depth: u32) -> f64 {
    if depth == 0 {
        return outlook(tiles) as f64;
    }
    let mut next = *tiles;
    let (mut total, mut count) = (0.0, 0.0);
    for cell in 0..tiles.area() {
        if tiles.cells[cell] != 0 {
            continue;
        }
        for (power, chance) in [(1, 0.9), (2, 0.1)] {
            next.cells[cell] = power;
            // Being stuck is worth nothing.
            total += chance * best(&next, depth - 1).map_or(0.0, |(value, _)| value);
        }
        next.cells[cell] = 0;
        count += 1.0;
    }
    total / count
}

/// How promising a board looks: room to move, pairs to merge, and rows that
/// keep large tiles together in order. The weights are the well-known ones from
/// nneonneo's 2048 solver, in whole numbers so every device agrees.
fn outlook(tiles: &Tiles) -> i64 {
    let side = usize::from(tiles.side);
    (0..side)
        .map(|i| {
            line_outlook((0..side).map(|j| tiles.cells[i * side + j]))
                + line_outlook((0..side).map(|j| tiles.cells[j * side + i]))
        })
        .sum()
}

fn line_outlook(line: impl Iterator<Item = u8>) -> i64 {
    let (mut empty, mut merges, mut weight, mut falling, mut rising) = (0, 0, 0, 0, 0);
    let (mut last_tile, mut run, mut before) = (0, 0, None);
    for power in line {
        if power == WILD {
            // It fits anywhere, so where it is doesn't matter.
            continue;
        }
        weight += WEIGHT[usize::from(power)];
        if power == 0 {
            empty += 1;
        } else if power == last_tile {
            run += 1;
        } else {
            merges += if run > 0 { run + 1 } else { 0 };
            (last_tile, run) = (power, 0);
        }
        if let Some(before) = before {
            let step = STEEPNESS[before] - STEEPNESS[usize::from(power)];
            if step > 0 {
                falling += step;
            } else {
                rising -= step;
            }
        }
        before = Some(usize::from(power));
    }
    merges += if run > 0 { run + 1 } else { 0 };
    1000 * (200_000 + 270 * empty + 700 * merges - 47 * falling.min(rising)) - 11 * weight
}

/// `power⁴`
const STEEPNESS: [i64; 32] = {
    let mut table = [0; 32];
    let mut power = 0;
    while power < 32 {
        table[power as usize] = power * power * power * power;
        power += 1;
    }
    table
};

/// `1000 × power^3.5`
const WEIGHT: [i64; 32] = {
    let mut table = [0; 32];
    let mut power: u64 = 0;
    while power < 32 {
        table[power as usize] = (1_000_000 * power.pow(7)).isqrt() as i64;
        power += 1;
    }
    table
};

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Bot {
    twisted: bool,
    pub tiles: Tiles,
    pause: u32,
}

/// What came of one move.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Step {
    Merged(Merged),
    Pausing,
    /// Ready to lay out a board. Call [`Bot::deal`] once it has been paid for.
    NeedsBoard,
}

impl Bot {
    pub const fn new(twisted: bool) -> Self {
        Self {
            twisted,
            tiles: Tiles::empty(4),
            pause: 0,
        }
    }

    pub fn deal(&mut self, side: u8, rng: &mut Rng) {
        self.tiles = Tiles::start(side, rng);
    }

    /// Whether a loaded bot could have come from real play.
    pub fn is_valid(&self) -> bool {
        self.tiles.is_valid()
            && self.pause <= PAUSE
            && (self.pause > 0 || self.tiles.top() == 0 || !self.tiles.is_stuck())
    }

    /// Makes one move.
    pub fn step(&mut self, skill: Skill, rng: &mut Rng) -> Step {
        if self.pause > 0 {
            self.pause -= 1;
            if self.pause == 0 {
                self.tiles = Tiles::empty(self.tiles.side);
            }
            return Step::Pausing;
        }
        if self.tiles.top() == 0 {
            return Step::NeedsBoard;
        }
        let slide = skill
            .choose(&self.tiles, rng)
            .and_then(|direction| self.tiles.slide(direction));
        let Some(slide) = slide else {
            self.pause = PAUSE;
            return Step::Pausing;
        };
        self.tiles = slide.after;
        for _ in 0..new_tiles(self.twisted) {
            self.tiles.spawn(rng);
        }
        if self.tiles.is_stuck() {
            self.pause = PAUSE;
        }
        Step::Merged(slide.merged)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Mean score per board: the sum of every tile made by merging.
    fn mean_score(skill: Skill, side: u8, boards: u32) -> f64 {
        let mut rng = Rng::new(21);
        let mut bot = Bot::new(false);
        let (mut score, mut dealt) = (0, 0);
        loop {
            match bot.step(skill, &mut rng) {
                Step::Merged(merged) => score += merged.iter().map(|p| 1 << p).sum::<u64>(),
                Step::Pausing => {}
                Step::NeedsBoard if dealt == boards => return score as f64 / f64::from(boards),
                Step::NeedsBoard => {
                    dealt += 1;
                    bot.deal(side, &mut rng);
                }
            }
        }
    }

    #[test]
    fn each_skill_beats_the_one_below() {
        let boards = [400, 400, 200, 30, 10];
        let scores: Vec<f64> = Skill::ALL
            .iter()
            .zip(boards)
            .map(|(&skill, boards)| mean_score(skill, 4, boards))
            .collect();
        assert!(scores.is_sorted_by(|a, b| a * 1.2 < *b), "{scores:?}");
    }

    #[test]
    fn a_larger_grid_scores_more() {
        assert!(mean_score(Skill::Corner, 5, 50) > 3.0 * mean_score(Skill::Corner, 4, 50));
    }
}
