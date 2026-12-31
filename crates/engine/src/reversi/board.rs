//! The rules of Reversi, on a square board of any even size.

use serde::{Deserialize, Deserializer, Serialize, Serializer, de::Error};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Side {
    You,
    Them,
}

impl Side {
    #[must_use]
    pub const fn other(self) -> Self {
        match self {
            Self::You => Self::Them,
            Self::Them => Self::You,
        }
    }
}

type Discs = Vec<Option<Side>>;

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Board {
    #[serde(serialize_with = "write", deserialize_with = "read")]
    pub discs: Discs,
    pub width: usize,
    /// Whose turn it is. Nobody can move once it is over.
    pub turn: Option<Side>,
    /// Where the last disc went.
    pub latest: Option<usize>,
    /// Whether the other side had to pass.
    pub passed: bool,
}

/// Saved as a string with one letter for every cell.
fn write<S: Serializer>(discs: &Discs, serializer: S) -> Result<S::Ok, S::Error> {
    let letter = |disc: &Option<Side>| match disc {
        None => '.',
        Some(Side::You) => 'x',
        Some(Side::Them) => 'o',
    };
    serializer.serialize_str(&discs.iter().map(letter).collect::<String>())
}

fn read<'de, D: Deserializer<'de>>(deserializer: D) -> Result<Discs, D::Error> {
    let disc = |letter| match letter {
        '.' => Ok(None),
        'x' => Ok(Some(Side::You)),
        'o' => Ok(Some(Side::Them)),
        _ => Err(D::Error::custom("a disc has two sides")),
    };
    let text = String::deserialize(deserializer)?;
    text.chars().map(disc).collect()
}

impl Board {
    /// The four discs in the middle, two for each side.
    pub fn new(width: usize, first: Side) -> Self {
        let mut discs = vec![None; width * width];
        let middle = width / 2;
        for (row, column) in [(0, 0), (0, 1), (1, 0), (1, 1)] {
            let side = if row == column { Side::Them } else { Side::You };
            discs[(middle - 1 + row) * width + middle - 1 + column] = Some(side);
        }
        Self {
            discs,
            width,
            turn: Some(first),
            latest: None,
            passed: false,
        }
    }

    pub fn count(&self, side: Side) -> usize {
        self.discs
            .iter()
            .filter(|&&disc| disc == Some(side))
            .count()
    }

    pub fn empty(&self) -> usize {
        self.discs.iter().filter(|disc| disc.is_none()).count()
    }

    /// The discs that a move of this side turns over, nearest first in every
    /// direction. There are none if it isn't allowed.
    pub fn turned(&self, cell: usize, side: Side) -> Vec<usize> {
        let mut turned = vec![];
        if self.discs[cell].is_some() {
            return turned;
        }
        let width = self.width as isize;
        let (row, column) = (cell as isize / width, cell as isize % width);
        for (down, right) in [
            (-1, -1),
            (-1, 0),
            (-1, 1),
            (0, -1),
            (0, 1),
            (1, -1),
            (1, 0),
            (1, 1),
        ] {
            let before = turned.len();
            let mut far = 1;
            loop {
                let (row, column) = (row + far * down, column + far * right);
                let inside = (0..width).contains(&row) && (0..width).contains(&column);
                let there = (row * width + column) as usize;
                match inside.then(|| self.discs[there]).flatten() {
                    Some(disc) if disc != side => turned.push(there),
                    Some(_) => break,
                    None => {
                        turned.truncate(before);
                        break;
                    }
                }
                far += 1;
            }
        }
        turned
    }

    /// Every move that is allowed, with the discs that it turns over.
    pub fn moves(&self, side: Side) -> Vec<(usize, Vec<usize>)> {
        let all = (0..self.discs.len()).map(|cell| (cell, self.turned(cell, side)));
        all.filter(|(_, turned)| !turned.is_empty()).collect()
    }

    /// Puts a disc there for whoever's turn it is, and tells whether that was
    /// allowed.
    pub fn put(&mut self, cell: usize) -> bool {
        let Some(side) = self.turn.filter(|_| cell < self.discs.len()) else {
            return false;
        };
        let turned = self.turned(cell, side);
        if turned.is_empty() {
            return false;
        }
        for cell in turned.into_iter().chain([cell]) {
            self.discs[cell] = Some(side);
        }
        self.latest = Some(cell);
        let can = |side: Side| {
            let mut cells = 0..self.discs.len();
            cells.any(|cell| !self.turned(cell, side).is_empty())
        };
        self.turn = [side.other(), side].into_iter().find(|&side| can(side));
        self.passed = self.turn == Some(side);
        true
    }

    pub fn is_valid(&self) -> bool {
        self.width.is_multiple_of(2)
            && (4..=8).contains(&self.width)
            && self.discs.len() == self.width * self.width
            && self.latest.is_none_or(|cell| cell < self.discs.len())
            && self.turn.is_none_or(|side| !self.moves(side).is_empty())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn picture(board: &Board) -> String {
        let text = serde_json::to_value(board).unwrap();
        text["discs"].as_str().unwrap().to_owned()
    }

    fn board(rows: &[&str], turn: Side) -> Board {
        let text = serde_json::json!({
            "discs": rows.concat(),
            "width": rows.len(),
            "turn": turn,
            "latest": null,
            "passed": false,
        });
        serde_json::from_value(text).unwrap()
    }

    #[test]
    fn a_disc_turns_whatever_it_has_between_itself_and_another() {
        let mut board = Board::new(4, Side::You);
        assert_eq!(picture(&board), ".....ox..xo.....");
        let cells = |side| -> Vec<usize> {
            board
                .moves(side)
                .into_iter()
                .map(|(cell, _)| cell)
                .collect()
        };
        assert_eq!(cells(Side::You), [1, 4, 11, 14]);
        assert_eq!(cells(Side::Them), [2, 7, 8, 13]);
        assert!(!board.put(0) && !board.put(5) && !board.put(99));
        assert!(board.put(1));
        assert_eq!(picture(&board), ".x...xx..xo.....");
        assert_eq!((board.turn, board.latest), (Some(Side::Them), Some(1)));
    }

    #[test]
    fn it_turns_discs_in_every_direction_but_not_through_the_edge() {
        let mut board = board(
            &["x.x.x.", ".ooo..", "xo.oox", ".ooo..", "x.x.xo", "o....."],
            Side::You,
        );
        let turned = board.turned(14, Side::You);
        assert_eq!(turned.len(), 9, "{turned:?}");
        assert!(board.put(14));
        assert_eq!(picture(&board), "x.x.x..xxx..xxxxxx.xxx..x.x.xoo.....");
    }

    #[test]
    fn whoever_cannot_move_has_to_pass() {
        let mut board = board(&["xo.o", "....", "....", "...."], Side::You);
        assert!(board.put(2));
        // There is nothing left for the others to turn over from the last
        // corner.
        assert_eq!(picture(&board), "xxxo............");
        assert_eq!((board.turn, board.passed), (None, false));
        let mut board = self::board(&["xo..", "xo..", "....", "...."], Side::You);
        assert!(board.put(2));
        assert_eq!(picture(&board), "xxx.xo..........");
        assert_eq!((board.turn, board.passed), (Some(Side::You), true));
        assert!(board.is_valid());
    }

    #[test]
    fn boards_that_cannot_be_are_refused() {
        let good = Board::new(6, Side::Them);
        assert!(good.is_valid());
        let stuck = board(&["xxxx", "....", "....", "...."], Side::You);
        assert!(!stuck.is_valid());
        let short = Board { width: 8, ..good };
        assert!(!short.is_valid());
    }
}
