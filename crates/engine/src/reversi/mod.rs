//! A game of Reversi against the edition before this one.
//!
//! It makes nothing of its own: every disc is worth a moment of what the last
//! edition earned when it was handed over.

mod board;
mod bot;

use serde::{Deserialize, Serialize};

pub use self::{
    board::{Board, Side},
    bot::Style,
};
use crate::{game::MoveError, rng::Rng, stock::Stock};

/// The volume from which on there is somebody to play against.
pub const VOLUME: u32 = 5;

/// Boards that have to be won before they get as wide as they ever do.
const STEPS: [u32; 1] = [3];
const WIDTHS: [usize; 2] = [6, 8];

/// Seconds of the last edition that each disc is worth.
pub const MOMENT: f64 = 1.0;

/// Seconds for a move of an agent, for its opponent, until an agent goes on
/// where the player has stopped, and until the next board.
const THINK: f64 = 1.2;
const ANSWER: f64 = 0.8;
const PATIENCE: f64 = 60.0;
const OPEN: f64 = 7.0;

/// The share of the discs on a board that agents bring home on average. They
/// win about every second board, and then all of it counts.
const SHARE: f64 = 0.68;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum ReversiMove {
    Put {
        cell: usize,
    },
    /// Clears a finished board for the next one.
    Next,
    /// Lets this edition play by itself, or not.
    Alone(bool),
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Desk {
    /// Boards that have been won. They stay won for good.
    pub won: u32,
    pub played: u32,
    board: Option<Board>,
    /// What the last edition earned in a second when it was handed over.
    pub last: Stock,
    /// What the last board brought.
    pub prize: Stock,
    /// Whether this edition plays by itself.
    pub alone: bool,
    /// Seconds until something happens by itself.
    wait: f64,
}

impl Default for Desk {
    fn default() -> Self {
        Self {
            won: 0,
            played: 0,
            board: None,
            last: Stock::default(),
            prize: Stock::default(),
            alone: true,
            wait: 0.0,
        }
    }
}

impl Desk {
    fn width(&self) -> usize {
        WIDTHS[STEPS.iter().filter(|&&step| self.won >= step).count()]
    }

    pub fn is_over(&self) -> bool {
        self.board
            .as_ref()
            .is_some_and(|board| board.turn.is_none())
    }

    /// Makes sure that there is a board.
    pub fn furnish(&mut self) {
        if self.board.is_none() {
            self.lay();
        }
    }

    /// Takes the opponent away, until there is another one. What has been won
    /// stays won.
    pub fn close(&mut self) {
        *self = Self {
            won: self.won,
            played: self.played,
            alone: self.alone,
            ..Self::default()
        };
    }

    /// Whoever begins takes turns with the other.
    fn lay(&mut self) {
        let first = if self.played.is_multiple_of(2) {
            Side::You
        } else {
            Side::Them
        };
        self.board = Some(Board::new(self.width(), first));
        self.wait = if first == Side::You { THINK } else { ANSWER };
    }

    /// How many discs a move of the player turns over.
    pub fn turns(&self, action: ReversiMove) -> usize {
        let ReversiMove::Put { cell } = action else {
            return 0;
        };
        let moves = self.board.iter().flat_map(|board| board.moves(Side::You));
        let turned = moves
            .filter(|&(at, _)| at == cell)
            .map(|(_, discs)| discs.len());
        turned.sum()
    }

    /// Returns the discs that count if this was the last move.
    pub fn play(&mut self, action: ReversiMove) -> Result<Option<usize>, MoveError> {
        let board = self.board.as_mut().ok_or(MoveError::NotNow)?;
        match action {
            ReversiMove::Alone(alone) => {
                self.alone = alone;
                self.wait = self.wait.min(OPEN);
                Ok(None)
            }
            ReversiMove::Next if board.turn.is_none() => {
                self.lay();
                Ok(None)
            }
            ReversiMove::Put { cell } if board.turn == Some(Side::You) => {
                if !board.put(cell) {
                    return Err(MoveError::NoSuchCell(cell));
                }
                Ok(self.settle(PATIENCE))
            }
            ReversiMove::Next | ReversiMove::Put { .. } => Err(MoveError::NotNow),
        }
    }

    /// What follows from a move: somebody else's turn, or the end. `mine` is
    /// how long the player's own turn may take.
    fn settle(&mut self, mine: f64) -> Option<usize> {
        let board = self.board.as_ref()?;
        self.wait = match board.turn {
            Some(Side::You) => mine,
            Some(Side::Them) => ANSWER,
            None => OPEN,
        };
        if board.turn.is_some() {
            return None;
        }
        self.played += 1;
        let (yours, theirs) = (board.count(Side::You), board.count(Side::Them));
        let won = yours > theirs;
        self.won += u32::from(won);
        // Whoever wins takes them all.
        Some(if won { board.discs.len() } else { yours })
    }

    /// Lets some seconds pass while the player is there.
    pub fn pass(&mut self, seconds: f64, edition: u32, rng: &mut Rng) -> Option<usize> {
        self.wait -= seconds;
        if self.wait > 0.0 {
            return None;
        }
        let board = self.board.as_mut()?;
        let Some(turn) = board.turn else {
            if self.alone {
                self.lay();
            }
            return None;
        };
        let edition = match turn {
            Side::You if !self.alone => return None,
            Side::You => edition,
            Side::Them => edition - 1,
        };
        let cell = Style::of(edition).choose(board, rng)?;
        board.put(cell);
        self.settle(THINK)
    }

    /// The same while nobody is there. Returns the discs that count.
    pub fn rest(&mut self, seconds: f64) -> f64 {
        if !self.alone {
            return 0.0;
        }
        let cells = (self.width() * self.width()) as f64;
        let takes = cells * f64::midpoint(THINK, ANSWER) + OPEN;
        self.wait -= seconds;
        let mut boards = 0;
        while self.wait <= 0.0 {
            self.wait += takes;
            boards += 1;
        }
        // They win every second one.
        self.won += u32::midpoint(self.played, boards) - self.played / 2;
        self.played += boards;
        f64::from(boards) * cells * SHARE
    }

    /// Puts these discs on the board, for the player to move.
    #[cfg(test)]
    pub fn arrange(&mut self, rows: &[&str]) {
        let board = serde_json::json!({
            "discs": rows.concat(),
            "width": rows.len(),
            "turn": "you",
            "latest": null,
            "passed": false,
        });
        self.board = serde_json::from_value(board).unwrap();
    }

    pub fn is_valid(&self) -> bool {
        self.board.as_ref().is_none_or(Board::is_valid)
            && self.last.is_valid()
            && self.prize.is_valid()
            && self.wait.is_finite()
            && self.won <= self.played
    }

    /// `worth` is what a disc brings.
    pub fn view(&self, edition: u32, worth: Stock) -> Option<ReversiView> {
        let board = self.board.as_ref()?;
        let turn = board.turn;
        Some(ReversiView {
            won: self.won,
            played: self.played,
            width: board.width,
            discs: board.discs.clone(),
            turn,
            moves: if turn == Some(Side::You) {
                let moves = board.moves(Side::You).into_iter();
                moves.map(|(cell, turns)| Turning { cell, turns }).collect()
            } else {
                vec![]
            },
            latest: board.latest,
            passed: board.passed,
            style: Style::of(edition),
            theirs: Style::of(edition - 1),
            worth,
            prize: turn.is_none().then_some(self.prize),
            alone: self.alone,
        })
    }
}

/// A move, and the discs that it turns over.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Turning {
    pub cell: usize,
    pub turns: Vec<usize>,
}

/// What the player sees of the board.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct ReversiView {
    pub won: u32,
    pub played: u32,
    pub width: usize,
    pub discs: Vec<Option<Side>>,
    /// Whose turn it is. Nobody can move once it is over.
    pub turn: Option<Side>,
    /// What the player may do now.
    pub moves: Vec<Turning>,
    pub latest: Option<usize>,
    /// Whether the other side had to pass.
    pub passed: bool,
    /// How this edition plays, and how the one before does.
    pub style: Style,
    pub theirs: Style,
    /// What every disc brings.
    pub worth: Stock,
    /// What the board brought, once it is over.
    pub prize: Option<Stock>,
    /// Whether this edition plays by itself.
    pub alone: bool,
}

#[cfg(test)]
mod tests {
    use super::*;

    fn desk() -> Desk {
        let mut desk = Desk::default();
        desk.furnish();
        desk
    }

    #[test]
    fn an_edition_plays_whole_boards_by_itself() {
        let (mut desk, mut rng) = (desk(), Rng::new(3));
        let mut discs = vec![];
        for _ in 0..40_000 {
            discs.extend(desk.pass(0.1, 7, &mut rng));
        }
        assert!(desk.played > 50, "{}", desk.played);
        assert_eq!(discs.len() as u32, desk.played);
        assert_eq!(desk.width(), 8);
        let all = discs.iter().sum::<usize>() as f64;
        let share = all / (64.0 * discs.len() as f64);
        assert!((share - SHARE).abs() < 0.12, "{share}");
        // As fast as it is said to be while nobody looks.
        let mut away = Desk { played: 0, ..desk };
        away.rest(4000.0);
        let ratio = f64::from(away.played) / discs.len() as f64;
        assert!((ratio - 1.0).abs() < 0.15, "{ratio}");
    }

    #[test]
    fn nobody_moves_for_a_player_who_wants_to() {
        let (mut desk, mut rng) = (desk(), Rng::new(3));
        desk.play(ReversiMove::Alone(false)).unwrap();
        for _ in 0..1000 {
            desk.pass(1.0, 5, &mut rng);
        }
        let view = desk.view(5, Stock::default()).unwrap();
        assert_eq!((view.turn, view.latest), (Some(Side::You), None));
        assert_eq!(view.moves.len(), 4);
        assert_eq!(desk.rest(1e5), 0.0);
        let wrong = desk.play(ReversiMove::Put { cell: 0 });
        assert_eq!(wrong, Err(MoveError::NoSuchCell(0)));
        desk.play(ReversiMove::Put {
            cell: view.moves[0].cell,
        })
        .unwrap();
        assert_eq!(
            desk.play(ReversiMove::Put { cell: 0 }),
            Err(MoveError::NotNow)
        );
        // The others answer all the same.
        desk.pass(ANSWER, 5, &mut rng);
        assert_eq!(
            desk.view(5, Stock::default()).unwrap().turn,
            Some(Side::You)
        );
        assert!(desk.is_valid());
    }

    #[test]
    fn whoever_wins_takes_all() {
        let result = |discs: [Option<Side>; 16]| {
            let mut desk = desk();
            let mut board = Board::new(4, Side::You);
            board.discs = discs.to_vec();
            board.turn = None;
            desk.board = Some(board);
            (desk.settle(0.0).unwrap(), desk.won, desk.played)
        };
        let (you, them) = (Some(Side::You), Some(Side::Them));
        let mut discs = [you; 16];
        assert_eq!(result(discs), (16, 1, 1));
        discs[..7].fill(them);
        assert_eq!(result(discs), (16, 1, 1));
        discs[..8].fill(them);
        assert_eq!(result(discs), (8, 0, 1));
        discs[..15].fill(them);
        assert_eq!(result(discs), (1, 0, 1));
    }
}
