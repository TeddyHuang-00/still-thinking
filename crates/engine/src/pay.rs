//! What boards are worth before any upgrade.
//!
//! Boards solved by hand and by bots follow the same rules.

use crate::{
    arrows::ArrowsSize,
    mines::{Density, MinesSize, bot::Outcome},
    nonogram,
    pipes::PipesSize,
    sudoku::{self, rules::SudokuSize, solver::Technique},
    tower::Shape,
};

/// Solving a Minesweeper board multiplies what its squares pay.
const SOLVED: f64 = 4.0;

/// Ore for a finished Minesweeper board.
///
/// A lost board pays by how far it got: half the squares earn half the rate.
/// The first dig opens a large area for free, so paying the full rate would
/// reward losing quickly.
pub fn ore(outcome: Outcome) -> f64 {
    let square = match outcome.size {
        MinesSize::Small => 1.0,
        MinesSize::Medium => 1.5,
        MinesSize::Large => 2.25,
        MinesSize::Huge => 3.4,
        // Mines lie closer together there, so each square takes more thought.
        MinesSize::Expert => 6.5,
    };
    let dug = outcome.dug as f64;
    let rate = if outcome.won {
        SOLVED
    } else {
        dug / outcome.size.safe_squares(outcome.density) as f64
    };
    dug * square * thought(outcome.density) * rate
}

/// The more mines there are, the more thought each square takes. Once tools dig
/// whatever is obvious, boards with few mines take next to none.
pub const fn thought(density: Density) -> f64 {
    match density {
        Density::Few => 0.4,
        Density::Usual => 1.0,
        Density::Many => 2.0,
    }
}

/// Ore for a glittering square, dug up on a board of this size.
pub fn vein(size: MinesSize, density: Density) -> f64 {
    let whole = Outcome {
        size,
        density,
        won: true,
        dug: size.safe_squares(density),
    };
    0.1 * ore(whole)
}

/// Alloy for making a tile by merging. Each step up pays three times as much
/// and takes twice the work, so long boards are worth far more than short ones.
pub fn alloy(power: u8) -> f64 {
    3_f64.powi(i32::from(power) - 5)
}

/// Ore needed to lay out a 2048 board.
pub const fn board_price(side: u8) -> f64 {
    if side > 4 { 1500.0 } else { 100.0 }
}

/// Hours for a finished tower. Wasted moves cost a share of the pay, and the
/// few ways to save moves earn some.
pub fn hours(shape: Shape, moves: u32) -> f64 {
    let perfect = f64::from(shape.fewest_moves());
    // Longer ways pay for the time they take.
    let height = 2.2_f64.powi(i32::from(shape.disks) - 3) * shape.detour();
    height * (perfect / f64::from(moves.max(1))).min(2.0)
}

/// Charge for the bite with this number in a run of Snake. Every further bite
/// pays more, and food on a larger court is further away.
pub fn bite(number: u32, side: u8) -> f64 {
    f64::from(number) / 10.0 * f64::from(side) / 10.0
}

/// Charge for filling a court with a run of some bites: as much as all of them
/// have paid.
pub fn full_court(bites: u32, side: u8) -> f64 {
    (1..=bites).map(|number| bite(number, side)).sum()
}

/// Insight for a finished Sudoku with some cells to fill. Each slip costs a
/// share, and a lost grid pays a little for what was right.
pub fn insight(size: SudokuSize, grade: Technique, cells: usize, written: usize, slips: u8) -> f64 {
    let whole = cells as f64 * [1.0, 1.6, 3.0][size as usize] * reasoning(grade);
    if slips < sudoku::MOST_SLIPS {
        whole * (1.0 - 0.25 * f64::from(slips))
    } else {
        0.25 * whole * written as f64 / cells as f64
    }
}

/// Harder techniques take more time to spot.
pub const fn reasoning(grade: Technique) -> f64 {
    [1.0, 1.5, 2.2, 3.5][grade as usize]
}

/// The share of a grid's insight that its rows, columns and boxes pay at once
/// when one digit finishes so many of them.
pub fn full_house(units: usize) -> f64 {
    0.02 * (units * units.min(8)) as f64
}

/// Flow for a finished Pipes board. Wasted turns cost up to half. Turns saved
/// pay extra, up to a limit.
pub fn flow(size: PipesSize, fewest: u32, turns: u32, most: f64) -> f64 {
    let tile = [1.0, 1.5, 2.2, 3.2][size as usize];
    let thrift = f64::from(fewest.max(1)) / f64::from(turns.max(1));
    tile * size.grid().area() as f64 * thrift.max(0.5).min(most)
}

/// The share of a board's flow that a single turn pays at once for letting
/// water into some part of it for the first time.
pub fn pressure(part: f64) -> f64 {
    0.2 * part + part * part
}

/// Plates for a finished Nonogram. Each slip costs a share, and a lost board
/// pays a little for what was right.
pub fn plates(side: u8, painted: f64, slips: u8) -> f64 {
    let square = match side {
        0..=5 => 1.0,
        6..=8 => 1.5,
        9..=10 => 2.2,
        _ => 3.5,
    };
    let whole = square * f64::from(side) * f64::from(side);
    if slips < nonogram::MOST_SLIPS {
        whole * (1.0 - 0.25 * f64::from(slips))
    } else {
        0.25 * whole * painted
    }
}

/// The share of a board's plates that one stroke pays at once for finishing
/// some part of its rows and columns.
pub fn fine_lines(part: f64) -> f64 {
    0.3 * part + 2.0 * part * part
}

/// The share of a board that is paid once it is empty.
const AT_THE_END: f64 = 0.4;

/// What each arrow of a chain adds to the pay of the next one.
pub const LINK: f64 = 1.0;

/// Signals for a board of Arrows without any chain.
const fn signals(size: ArrowsSize) -> f64 {
    let cell = [1.0, 1.5, 2.2, 3.2][size as usize];
    cell * size.grid().area() as f64
}

/// Signals for some arrows that leave together, on a board that had `count` of
/// them. The later in a chain, the more they pay.
pub fn launch(size: ArrowsSize, count: usize, arrows: u32, chain: u32, link: f64) -> f64 {
    let each = (1.0 - AT_THE_END) * signals(size) / count as f64;
    each * f64::from(arrows) * link.mul_add(f64::from(chain.max(1) - 1), 1.0)
}

/// Signals for a board without any arrow left.
pub const fn cleared(size: ArrowsSize) -> f64 {
    AT_THE_END * signals(size)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn plain(disks: u8) -> Shape {
        Shape {
            disks,
            pegs: 3,
            grip: 1,
            near: false,
        }
    }

    #[test]
    fn a_solved_board_beats_an_almost_solved_one() {
        let pay = |won, dug| {
            ore(Outcome {
                size: MinesSize::Small,
                density: Density::Usual,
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
            let moves = plain(disks).fewest_moves();
            hours(plain(disks), moves) / f64::from(moves)
        };
        assert!((3..12).all(|disks| per_move(disks + 1) > per_move(disks)));
    }

    #[test]
    fn a_wasteful_tower_pays_less() {
        assert!(hours(plain(4), 30) < 0.51 * hours(plain(4), 15));
    }
}
