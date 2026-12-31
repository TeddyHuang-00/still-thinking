//! How agents play Reversi. Every edition of them plays a little better.

use serde::{Deserialize, Serialize};

use super::board::{Board, Side};
use crate::rng::Rng;

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Style {
    /// Takes whatever it can.
    Any,
    /// Takes as many as it can.
    Many,
    /// Wants the corners, and stays away from what is next to them.
    Corners,
    /// Thinks about what the other side will do.
    Ahead,
}

/// The editions with which each style after the first begins.
const LEARNT: [u32; 3] = [2, 5, 9];

/// Moves that it looks ahead, and more if only so many cells are left.
const DEPTH: usize = 3;
const LAST: usize = 7;

/// More than any position is worth.
const ALL: i32 = 1_000_000;

impl Style {
    pub fn of(edition: u32) -> Self {
        match LEARNT.iter().filter(|&&from| edition >= from).count() {
            0 => Self::Any,
            1 => Self::Many,
            2 => Self::Corners,
            _ => Self::Ahead,
        }
    }

    /// Where to put the next disc. It decides between equals by chance.
    pub fn choose(self, board: &Board, rng: &mut Rng) -> Option<usize> {
        let side = board.turn?;
        let mut moves = board.moves(side);
        rng.shuffle(&mut moves);
        let left = board.empty();
        let worth = |(cell, turned): &(usize, Vec<usize>)| match self {
            Self::Any => 0,
            Self::Many => turned.len() as i32,
            Self::Corners => place(board.width, *cell) + turned.len() as i32,
            Self::Ahead => {
                let depth = if left <= LAST { left } else { DEPTH };
                let mut next = board.clone();
                next.put(*cell);
                look(&next, side, depth - 1, -ALL, ALL)
            }
        };
        let best = moves.iter().max_by_key(|&one| worth(one));
        best.map(|&(cell, _)| cell)
    }
}

/// What a cell is worth because of where it is.
fn place(width: usize, cell: usize) -> i32 {
    let far = |at: usize| at.min(width - 1 - at);
    let (row, column) = (far(cell / width), far(cell % width));
    match (row.min(column), row.max(column)) {
        (0, 0) => 100,
        // Whoever goes there gives the corner away.
        (0, 1) => -20,
        (1, 1) => -40,
        (0, _) => 8,
        (1, _) => -4,
        _ => 0,
    }
}

/// How good the board is for a side, whoever is to move.
fn judge(board: &Board, side: Side) -> i32 {
    let discs = |side: Side| {
        let own = (0..board.discs.len()).filter(|&cell| board.discs[cell] == Some(side));
        own.map(|cell| place(board.width, cell)).sum::<i32>()
    };
    let free = |side: Side| 5 * board.moves(side).len() as i32;
    let other = side.other();
    discs(side) - discs(other) + free(side) - free(other)
}

/// How good the board is for a side if both play well from here (alpha-beta).
fn look(board: &Board, side: Side, depth: usize, mut low: i32, mut high: i32) -> i32 {
    let Some(turn) = board.turn else {
        // All that counts in the end is who has more.
        let ahead = board.count(side) as i32 - board.count(side.other()) as i32;
        return ahead.signum() * ALL / 2 + ahead;
    };
    if depth == 0 {
        return judge(board, side);
    }
    let own = turn == side;
    let mut best = if own { -ALL } else { ALL };
    for (cell, _) in board.moves(turn) {
        let mut next = board.clone();
        next.put(cell);
        let found = look(&next, side, depth - 1, low, high);
        if own {
            best = best.max(found);
            low = low.max(found);
        } else {
            best = best.min(found);
            high = high.min(found);
        }
        if low >= high {
            break;
        }
    }
    best
}

#[cfg(test)]
mod tests {
    use super::*;

    /// How many of some boards the first style wins against the second.
    fn duel(you: Style, them: Style, width: usize, boards: u32) -> f64 {
        let mut rng = Rng::new(5);
        let mut won = 0.0;
        for number in 0..boards {
            let first = if number % 2 == 0 {
                Side::You
            } else {
                Side::Them
            };
            let mut board = Board::new(width, first);
            while let Some(turn) = board.turn {
                let style = if turn == Side::You { you } else { them };
                let cell = style.choose(&board, &mut rng).unwrap();
                assert!(board.put(cell));
            }
            let (yours, theirs) = (board.count(Side::You), board.count(Side::Them));
            won += f64::from(u8::from(yours > theirs)) + f64::from(u8::from(yours == theirs)) / 2.0;
        }
        won / f64::from(boards)
    }

    #[test]
    fn every_style_beats_the_one_before() {
        for (better, worse) in [
            (Style::Many, Style::Any),
            (Style::Corners, Style::Many),
            (Style::Ahead, Style::Corners),
        ] {
            for width in [6, 8] {
                let won = duel(better, worse, width, 60);
                assert!(won > 0.55, "{better:?} won {won} against {worse:?}");
            }
        }
    }

    #[test]
    fn two_of_a_kind_win_as_often_and_not_always_the_same_way() {
        for style in [Style::Many, Style::Ahead] {
            let won = duel(style, style, 6, 60);
            assert!((0.25..0.75).contains(&won), "{style:?}: {won}");
        }
    }

    #[test]
    fn styles_come_in_order() {
        let styles: Vec<Style> = [1, 2, 3, 4, 6, 7, 99].map(Style::of).to_vec();
        assert!(styles.is_sorted());
        assert_eq!((styles[0], styles[6]), (Style::Any, Style::Ahead));
    }
}
