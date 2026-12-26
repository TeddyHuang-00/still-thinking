//! What boards are worth before any upgrade.
//!
//! Boards solved by hand and by bots follow the same rules.

use crate::{
    mines::{MinesSize, bot::Outcome},
    tower::plan::fewest_moves,
};

/// Solving a Minesweeper board multiplies what its squares pay.
const SOLVED: f64 = 4.0;

/// Ore for a finished Minesweeper board.
///
/// A lost board pays by how far it got: half the squares earn half the rate. The
/// first dig opens a large area for free, so paying the full rate would reward
/// losing quickly.
pub fn ore(outcome: Outcome) -> f64 {
    let square = match outcome.size {
        MinesSize::Small => 1.0,
        MinesSize::Medium => 1.5,
        MinesSize::Large => 2.25,
    };
    let dug = outcome.dug as f64;
    let rate = if outcome.won {
        SOLVED
    } else {
        dug / outcome.size.safe_squares() as f64
    };
    dug * square * rate
}

/// Alloy for making a tile by merging. Each step up pays three times as much and
/// takes twice the work, so long boards are worth far more than short ones.
pub fn alloy(power: u8) -> f64 {
    0.1 * 3_f64.powi(i32::from(power) - 5)
}

/// Ore needed to lay out a 2048 board.
pub fn board_price(side: u8) -> f64 {
    if side > 4 { 1500.0 } else { 100.0 }
}

/// Hours for a finished tower. Wasted moves cost a share of the pay.
pub fn hours(disks: u8, pegs: u8, moves: u32) -> f64 {
    let perfect = f64::from(fewest_moves(disks, pegs));
    0.05 * 2.2_f64.powi(i32::from(disks) - 3) * perfect / f64::from(moves.max(1))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_solved_board_beats_an_almost_solved_one() {
        let pay = |won, dug| {
            ore(Outcome {
                size: MinesSize::Small,
                won,
                dug,
            })
        };
        assert!(pay(true, 54) > 3.9 * pay(false, 53));
        assert!(pay(false, 40) > 3.9 * pay(false, 20));
    }

    #[test]
    fn each_extra_disk_pays_more_for_each_move() {
        let per_move = |disks| {
            let moves = fewest_moves(disks, 3);
            hours(disks, 3, moves) / f64::from(moves)
        };
        assert!((3..12).all(|disks| per_move(disks + 1) > per_move(disks)));
    }

    #[test]
    fn a_wasteful_tower_pays_less() {
        assert!(hours(4, 3, 30) < 0.51 * hours(4, 3, 15));
    }
}
