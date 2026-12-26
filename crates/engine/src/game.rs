//! The whole game: every desk, and the randomness they share.

use std::fmt;

use serde::{Deserialize, Serialize};

use crate::{mines, rng::Rng};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(tag = "game", content = "move", rename_all = "camelCase")]
pub enum Action {
    Mines(mines::MinesMove),
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum MoveError {
    NoSuchCell(usize),
    /// Allowed at another time, but not now.
    NotNow,
    /// Not enough in stock.
    TooExpensive,
}

impl fmt::Display for MoveError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::NoSuchCell(cell) => write!(f, "there is no cell {cell} on this board"),
            Self::NotNow => write!(f, "that isn't possible right now"),
            Self::TooExpensive => write!(f, "there isn't enough in stock"),
        }
    }
}

impl std::error::Error for MoveError {}

/// Everything the interface needs to draw the game.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct View {
    pub mines: mines::MinesView,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Game {
    rng: Rng,
    mines: mines::Desk,
}

impl Game {
    pub fn new(seed: u64) -> Self {
        Self {
            rng: Rng::new(seed),
            mines: mines::Desk::default(),
        }
    }

    pub fn act(&mut self, action: Action) -> Result<(), MoveError> {
        match action {
            Action::Mines(action) => self.mines.play(action, &mut self.rng).map(|_| ()),
        }
    }

    pub fn view(&self) -> View {
        View {
            mines: self.mines.view(),
        }
    }

    pub fn is_valid(&self) -> bool {
        self.mines.is_valid()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use mines::MinesMove;

    #[test]
    fn the_same_seed_and_actions_give_the_same_game() {
        let play = |seed| {
            let mut game = Game::new(seed);
            game.act(Action::Mines(MinesMove::Dig { cell: 27 }))
                .unwrap();
            game.view()
        };
        assert_eq!(play(1), play(1));
        assert_ne!(play(1), play(2));
    }

    #[test]
    fn actions_use_the_json_shape_the_interface_sends() {
        let action: Action =
            serde_json::from_str(r#"{"game":"mines","move":{"type":"dig","cell":3}}"#).unwrap();
        assert_eq!(action, Action::Mines(MinesMove::Dig { cell: 3 }));
    }
}
