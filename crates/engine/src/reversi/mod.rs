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

/// How wide a board is, and how wide with the right tool.
const WIDTHS: [usize; 2] = [6, 8];

/// Seconds of the last edition that each disc is worth.
pub const MOMENT: f64 = 1.0;

/// Seconds for a move of an agent, for its opponent, until an agent goes on
/// where the player has stopped, and until the next board.
const THINK: f64 = 1.2;
const ANSWER: f64 = 0.8;
const PATIENCE: f64 = 60.0;
const OPEN: f64 = 7.0;

/// The share of the discs on a board that agents bring home on average, and
/// with a corner of their own. They win about every second board, or three out
/// of four, and then all of it counts.
const SHARE: f64 = 0.68;
const SHARE_OF_CORNERS: f64 = 0.85;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum ReversiMove {
    Put {
        cell: usize,
    },
    /// Takes back the player's last move, and the answer to it.
    Undo,
    /// Clears a finished board for the next one.
    Next,
    /// Lets this edition play by itself, or not.
    Alone(bool),
}

/// What the player has got for it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[allow(clippy::struct_excessive_bools)]
pub struct Tools {
    /// The edition that plays here.
    pub edition: u32,
    /// Whether it tells the player what it would do.
    pub hint: bool,
    /// Moves that can be taken back on every board.
    pub undos: u32,
    pub wide: bool,
    /// Whether a corner is the player's from the start.
    pub corner: bool,
    /// Whether it can play by itself.
    pub helper: bool,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Desk {
    /// Boards that have been won. They stay won for good.
    pub won: u32,
    pub played: u32,
    board: Option<Board>,
    /// The board before the player's last move, and how many have been taken
    /// back.
    #[serde(skip)]
    before: Option<Board>,
    #[serde(default)]
    undone: u32,
    /// Where this edition would go now.
    #[serde(skip)]
    hint: Option<usize>,
    /// What the last edition earned in a second when it was handed over.
    pub last: Stock,
    /// What the last board brought.
    pub prize: Stock,
    /// Whether this edition plays by itself, once it can.
    pub alone: bool,
    /// Seconds until the next move, reply or board is due.
    wait: f64,
    /// Time reserved for the player. Their opponent still replies as usual.
    pause: f64,
}

impl Default for Desk {
    fn default() -> Self {
        Self {
            won: 0,
            played: 0,
            board: None,
            before: None,
            undone: 0,
            hint: None,
            last: Stock::default(),
            prize: Stock::default(),
            alone: true,
            wait: 0.0,
            pause: 0.0,
        }
    }
}

impl Desk {
    pub fn is_over(&self) -> bool {
        self.board
            .as_ref()
            .is_some_and(|board| board.turn.is_none())
    }

    /// Makes sure that there is a board.
    pub fn furnish(&mut self, tools: Tools, rng: &mut Rng) {
        if self.board.is_none() {
            self.lay(tools, rng);
        }
    }

    /// Puts up another board if new tools make a difference to it and nobody
    /// has begun with this one.
    pub fn equip(&mut self, tools: Tools, rng: &mut Rng) {
        let begun = |board: &Board| board.latest.is_some();
        if self.board.as_ref().is_some_and(|board| !begun(board)) {
            self.lay(tools, rng);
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
    fn lay(&mut self, tools: Tools, rng: &mut Rng) {
        let first = if self.played.is_multiple_of(2) {
            Side::You
        } else {
            Side::Them
        };
        let width = WIDTHS[usize::from(tools.wide)];
        let mut board = Board::new(width, first);
        if tools.corner {
            let mut side = || rng.below(2) as usize * (width - 1);
            let corner = side() * width + side();
            board.discs[corner] = Some(Side::You);
        }
        self.board = Some(board);
        self.before = None;
        self.undone = 0;
        self.hint = None;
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
    pub fn play(
        &mut self,
        action: ReversiMove,
        tools: Tools,
        rng: &mut Rng,
    ) -> Result<Option<usize>, MoveError> {
        let can_undo = self.can_undo(tools);
        let board = self.board.as_mut().ok_or(MoveError::NotNow)?;
        match action {
            ReversiMove::Alone(alone) => {
                self.alone = alone;
                if alone {
                    self.pause = 0.0;
                }
                self.wait = self.wait.min(OPEN);
                Ok(None)
            }
            ReversiMove::Next if board.turn.is_none() => {
                self.lay(tools, rng);
                Ok(None)
            }
            ReversiMove::Undo if can_undo => {
                self.board = self.before.take();
                self.undone += 1;
                self.hint = None;
                self.wait = THINK;
                self.pause = PATIENCE;
                Ok(None)
            }
            ReversiMove::Put { cell } if board.turn == Some(Side::You) => {
                let before = board.clone();
                if !board.put(cell) {
                    return Err(MoveError::NoSuchCell(cell));
                }
                self.before = Some(before);
                self.pause = PATIENCE;
                Ok(self.settle())
            }
            ReversiMove::Next | ReversiMove::Undo | ReversiMove::Put { .. } => {
                Err(MoveError::NotNow)
            }
        }
    }

    /// Whether this edition plays by itself.
    const fn is_helped(&self, tools: Tools) -> bool {
        tools.helper && self.alone && self.pause <= 0.0
    }

    /// A board that is over has been paid for.
    const fn can_undo(&self, tools: Tools) -> bool {
        self.before.is_some() && self.undone < tools.undos
    }

    /// What follows a move, either another turn or the end of the board.
    fn settle(&mut self) -> Option<usize> {
        let board = self.board.as_ref()?;
        self.hint = None;
        self.wait = match board.turn {
            Some(Side::You) => THINK,
            Some(Side::Them) => ANSWER,
            None => OPEN,
        };
        if board.turn.is_some() {
            return None;
        }
        self.before = None;
        self.played += 1;
        let (yours, theirs) = (board.count(Side::You), board.count(Side::Them));
        let won = yours > theirs;
        self.won += u32::from(won);
        // Whoever wins takes them all.
        Some(if won { board.discs.len() } else { yours })
    }

    /// Count both clocks down and return the time available for autoplay.
    /// A negative result means that at least one clock is still running.
    fn elapse(&mut self, seconds: f64) -> f64 {
        let until = self.wait.max(self.pause);
        self.wait = (self.wait - seconds).max(0.0);
        self.pause = (self.pause - seconds).max(0.0);
        seconds - until
    }

    /// Lets some seconds pass while the player is there.
    pub fn pass(&mut self, seconds: f64, tools: Tools, rng: &mut Rng) -> Option<usize> {
        self.elapse(seconds);
        if tools.hint && self.hint.is_none() {
            let board = self.board.as_ref();
            let board = board.filter(|board| board.turn == Some(Side::You));
            self.hint = board.and_then(|board| Style::of(tools.edition).choose(board, rng));
        }
        if self.wait > 0.0 {
            return None;
        }
        let is_helped = self.is_helped(tools);
        let board = self.board.as_mut()?;
        let Some(turn) = board.turn else {
            if is_helped {
                self.lay(tools, rng);
            }
            return None;
        };
        let edition = match turn {
            Side::You if !is_helped => return None,
            // Nobody takes back what somebody else did.
            Side::You => {
                self.before = None;
                tools.edition
            }
            Side::Them => tools.edition - 1,
        };
        // Keep the marked square even if another move is just as good.
        let cell = self
            .hint
            .or_else(|| Style::of(edition).choose(board, rng))?;
        board.put(cell);
        self.settle()
    }

    /// The same while nobody is there. Returns the discs that count.
    pub fn rest(&mut self, seconds: f64, tools: Tools) -> f64 {
        let available = self.elapse(seconds);
        if !self.is_helped(tools) || available < 0.0 {
            return 0.0;
        }
        let cells = WIDTHS[usize::from(tools.wide)].pow(2) as f64;
        let share = if tools.corner {
            SHARE_OF_CORNERS
        } else {
            SHARE
        };
        let takes = cells * f64::midpoint(THINK, ANSWER) + OPEN;
        self.wait = -available;
        let mut boards = 0;
        while self.wait <= 0.0 {
            self.wait += takes;
            boards += 1;
        }
        // Every second one is won, or three out of four with a corner.
        let won = |played: u32| {
            if tools.corner {
                3 * played / 4
            } else {
                played / 2
            }
        };
        self.won += won(self.played + boards) - won(self.played);
        self.played += boards;
        f64::from(boards) * cells * share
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
            && (0.0..=PATIENCE).contains(&self.pause)
            && self.won <= self.played
    }

    /// `worth` is what a disc brings.
    pub fn view(&self, tools: Tools, worth: Stock) -> Option<ReversiView> {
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
            hint: self.hint.filter(|_| tools.hint),
            undos: tools.undos.saturating_sub(self.undone),
            can_undo: self.can_undo(tools),
            style: Style::of(tools.edition),
            theirs: Style::of(tools.edition - 1),
            worth,
            prize: turn.is_none().then_some(self.prize),
            alone: tools.helper.then_some(self.alone),
            autoplaying: self.is_helped(tools),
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
    /// Where this edition would go, for players who ask it.
    pub hint: Option<usize>,
    /// How many moves can be taken back, and whether there is one now.
    pub undos: u32,
    pub can_undo: bool,
    /// How this edition plays, and how the one before does.
    pub style: Style,
    pub theirs: Style,
    /// What every disc brings.
    pub worth: Stock,
    /// What the board brought, once it is over.
    pub prize: Option<Stock>,
    /// Whether this edition plays by itself, if it can.
    pub alone: Option<bool>,
    /// Whether the agent is in charge, accounting for a recent manual move.
    pub autoplaying: bool,
}

#[cfg(test)]
mod tests {
    use super::*;

    /// An edition that plays by itself, with nothing else.
    const fn tools(edition: u32) -> Tools {
        Tools {
            edition,
            hint: false,
            undos: 0,
            wide: false,
            corner: false,
            helper: true,
        }
    }

    fn desk() -> Desk {
        let mut desk = Desk::default();
        desk.furnish(tools(5), &mut Rng::new(1));
        desk
    }

    #[test]
    fn an_edition_plays_whole_boards_by_itself() {
        for (wide, corner) in [(false, false), (true, false), (true, true)] {
            let tools = Tools {
                wide,
                corner,
                ..tools(7)
            };
            let mut rng = Rng::new(3);
            let mut desk = Desk::default();
            desk.furnish(tools, &mut rng);
            let mut discs = vec![];
            for _ in 0..80_000 {
                discs.extend(desk.pass(0.1, tools, &mut rng));
            }
            assert!(desk.played > 100, "{}", desk.played);
            assert_eq!(discs.len() as u32, desk.played);
            let all = discs.iter().sum::<usize>() as f64;
            let cells = if wide { 64.0 } else { 36.0 };
            let mut away = Desk {
                won: 0,
                played: 0,
                ..desk.clone()
            };
            // As good and as fast as it is said to be while nobody looks.
            let said = away.rest(8000.0, tools) / cells / f64::from(away.played);
            let share = all / (cells * discs.len() as f64);
            assert!((share - said).abs() < 0.1, "{share} and {said}");
            let ratio = f64::from(away.played) / discs.len() as f64;
            assert!((ratio - 1.0).abs() < 0.15, "{ratio}");
            let won = |desk: &Desk| f64::from(desk.won) / f64::from(desk.played);
            assert!(
                (won(&desk) - won(&away)).abs() < 0.12,
                "{} and {}",
                won(&desk),
                won(&away)
            );
        }
    }

    #[test]
    fn autoplay_plays_the_suggested_move_even_when_the_options_are_tied() {
        let tools = Tools {
            hint: true,
            ..tools(2)
        };
        let (mut desk, mut rng) = (desk(), Rng::new(3));
        desk.pass(THINK / 2.0, tools, &mut rng);
        let suggestion = desk.view(tools, Stock::default()).unwrap().hint.unwrap();
        let after_choice = rng.clone();

        desk.pass(THINK / 2.0, tools, &mut rng);
        let reply = desk.view(tools, Stock::default()).unwrap();
        assert_eq!(reply.latest, Some(suggestion));
        assert_eq!(reply.hint, None);
        assert_eq!(rng, after_choice);
    }

    #[test]
    fn a_reply_does_not_end_the_players_minute() {
        let (mut desk, mut rng) = (desk(), Rng::new(5));
        let tools = tools(2);
        let cell = desk.board.as_ref().unwrap().moves(Side::You)[0].0;
        desk.play(ReversiMove::Put { cell }, tools, &mut rng)
            .unwrap();
        desk.pass(ANSWER, tools, &mut rng);
        let reply = desk.board.clone().unwrap();
        assert_eq!(reply.turn, Some(Side::You));
        desk.pass(PATIENCE - ANSWER - 0.1, tools, &mut rng);
        assert_eq!(desk.board.as_ref(), Some(&reply));
        desk.pass(0.2, tools, &mut rng);
        assert_ne!(desk.board.as_ref(), Some(&reply));
    }

    #[test]
    fn saving_does_not_restart_or_cancel_the_players_minute() {
        let (mut desk, mut rng) = (desk(), Rng::new(5));
        let tools = tools(2);
        let cell = desk.board.as_ref().unwrap().moves(Side::You)[0].0;
        desk.play(ReversiMove::Put { cell }, tools, &mut rng)
            .unwrap();
        desk.pass(10.0, tools, &mut rng);

        let saved = serde_json::to_value(&desk).unwrap();
        let mut back: Desk = crate::lean::from_value(saved).unwrap();
        assert_eq!(back.rest(49.0, tools), 0.0);
        assert!(!back.is_helped(tools));
        assert!(back.rest(1.5, tools) > 0.0);
        assert!(back.is_helped(tools));
    }

    #[test]
    fn autoplay_counts_only_the_time_left_after_the_players_minute() {
        let (mut desk, mut rng) = (desk(), Rng::new(4));
        let tools = Tools {
            undos: 1,
            ..tools(2)
        };
        let cell = desk.board.as_ref().unwrap().moves(Side::You)[0].0;
        desk.play(ReversiMove::Put { cell }, tools, &mut rng)
            .unwrap();
        assert_eq!(desk.rest(20.0, tools), 0.0);
        desk.pass(ANSWER, tools, &mut rng);
        assert_eq!(desk.board.as_ref().unwrap().turn, Some(Side::You));
        desk.play(ReversiMove::Undo, tools, &mut rng).unwrap();
        assert_eq!(desk.rest(PATIENCE - 1.0, tools), 0.0);
        assert!(desk.rest(2.0, tools) > 0.0);
        assert_eq!(desk.played, 1);
    }

    #[test]
    fn switching_autoplay_back_on_hands_over_the_current_suggestion() {
        let (mut desk, mut rng) = (desk(), Rng::new(2));
        let tools = Tools {
            hint: true,
            ..tools(5)
        };
        let cell = desk.board.as_ref().unwrap().moves(Side::You)[0].0;
        desk.play(ReversiMove::Put { cell }, tools, &mut rng)
            .unwrap();
        desk.pass(ANSWER, tools, &mut rng);
        desk.pass(THINK, tools, &mut rng);
        let view = desk.view(tools, Stock::default()).unwrap();
        assert!(!view.autoplaying);
        let cell = view.hint.unwrap();
        for on in [false, true] {
            desk.play(ReversiMove::Alone(on), tools, &mut rng).unwrap();
            let view = desk.view(tools, Stock::default()).unwrap();
            assert_eq!(view.autoplaying, on);
            assert_eq!(view.hint, Some(cell));
        }
        desk.pass(THINK, tools, &mut rng);
        assert_eq!(desk.board.as_ref().unwrap().latest, Some(cell));
    }

    #[test]
    fn nobody_moves_for_a_player_who_wants_to() {
        let (mut desk, mut rng) = (desk(), Rng::new(3));
        let nobody = Tools {
            helper: false,
            ..tools(5)
        };
        for _ in 0..1000 {
            desk.pass(1.0, nobody, &mut rng);
        }
        let view = desk.view(nobody, Stock::default()).unwrap();
        assert_eq!((view.turn, view.latest), (Some(Side::You), None));
        assert_eq!((view.alone, view.hint), (None, None));
        assert_eq!(view.moves.len(), 4);
        assert_eq!(desk.rest(1e5, nobody), 0.0);
        let play = |desk: &mut Desk, action| desk.play(action, nobody, &mut Rng::new(1));
        let wrong = play(&mut desk, ReversiMove::Put { cell: 0 });
        assert_eq!(wrong, Err(MoveError::NoSuchCell(0)));
        let cell = view.moves[0].cell;
        play(&mut desk, ReversiMove::Put { cell }).unwrap();
        let early = play(&mut desk, ReversiMove::Put { cell: 0 });
        assert_eq!(early, Err(MoveError::NotNow));
        // The others answer all the same.
        desk.pass(ANSWER, nobody, &mut rng);
        let view = desk.view(nobody, Stock::default()).unwrap();
        assert_eq!(view.turn, Some(Side::You));
        // Whoever can play by itself can also be told not to.
        play(&mut desk, ReversiMove::Alone(false)).unwrap();
        desk.pass(1000.0, tools(5), &mut rng);
        let view = desk.view(tools(5), Stock::default()).unwrap();
        assert_eq!((view.turn, view.alone), (Some(Side::You), Some(false)));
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
            (desk.settle().unwrap(), desk.won, desk.played)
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

    #[test]
    fn moves_can_be_taken_back_as_often_as_the_tools_allow() {
        let tools = Tools {
            undos: 1,
            hint: true,
            helper: false,
            ..tools(5)
        };
        let (mut desk, mut rng) = (desk(), Rng::new(3));
        let start = desk.board.clone();
        let undo = |desk: &mut Desk| desk.play(ReversiMove::Undo, tools, &mut Rng::new(1));
        assert_eq!(undo(&mut desk), Err(MoveError::NotNow));
        for again in [true, false] {
            // It is told where to go, and that is a move that is allowed.
            desk.pass(0.1, tools, &mut rng);
            let view = desk.view(tools, Stock::default()).unwrap();
            let cell = view.hint.unwrap();
            assert!(view.moves.iter().any(|one| one.cell == cell));
            desk.play(ReversiMove::Put { cell }, tools, &mut rng)
                .unwrap();
            desk.pass(ANSWER, tools, &mut rng);
            let view = desk.view(tools, Stock::default()).unwrap();
            assert_eq!((view.can_undo, view.undos), (again, u32::from(again)));
            assert_eq!(undo(&mut desk).is_ok(), again);
            assert_eq!(desk.board == start, again);
        }
        // Every board has its own.
        desk.board.as_mut().unwrap().turn = None;
        desk.play(ReversiMove::Next, tools, &mut rng).unwrap();
        assert_eq!(desk.view(tools, Stock::default()).unwrap().undos, 1);
    }

    #[test]
    fn new_tools_change_the_board_until_somebody_has_begun() {
        let mut desk = desk();
        let mut rng = Rng::new(2);
        let better = Tools {
            wide: true,
            corner: true,
            ..tools(5)
        };
        desk.equip(better, &mut rng);
        let board = desk.board.clone().unwrap();
        assert_eq!((board.width, board.count(Side::You)), (8, 3));
        let corners = [0, 7, 56, 63].map(|cell| board.discs[cell]);
        assert!(corners.contains(&Some(Side::You)));
        let cell = board.moves(Side::You)[0].0;
        desk.play(ReversiMove::Put { cell }, better, &mut rng)
            .unwrap();
        let begun = desk.board.clone();
        desk.equip(tools(5), &mut rng);
        assert_eq!(desk.board, begun);
    }
}
