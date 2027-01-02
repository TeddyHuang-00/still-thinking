//! What the player has chosen, so that it can come back or make way for
//! something better.

use serde::{Deserialize, Serialize};

use crate::{
    arrows::ArrowsSize,
    each::Each,
    mines::{Density, MinesSize},
    nonogram::NonogramSize,
    pipes::PipesSize,
    power::Plug,
    shop::{GameId, SHORTEST, Upgrade},
    snake::Speed,
    sudoku::{rules::SudokuSize, solver::Technique},
    tower::plan::TALLEST,
};

/// Player preferences that follow a save across editions and volumes.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct Controls {
    /// Command and key pairs. The interface supplies defaults for all other
    /// commands.
    pub bindings: Vec<[String; 2]>,
    pub no_help: NoHelp,
}

impl Controls {
    /// Limit the size of the list sent with the view. Key names and the
    /// commands they refer to belong to the interface, and may vary between
    /// versions.
    pub fn valid_bindings(bindings: &[[String; 2]]) -> bool {
        bindings.len() <= 256 && bindings.iter().flatten().all(|word| word.len() <= 64)
    }
}

/// The desk currently in view, including the three guest games.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum PlayerBoard {
    Game(GameId),
    Password,
    Reversi,
    Life,
}

/// Desks to play by hand while looking at them. Agents have their own boards.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct NoHelp {
    pub games: Each<bool>,
    pub password: bool,
    pub reversi: bool,
    pub life: bool,
}

/// The next board of each game, for the player and for the bots.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct NextBoards {
    pub mines: MinesSize,
    pub density: Density,
    pub disks: u8,
    pub sudoku: SudokuSize,
    pub grade: Technique,
    pub pipes: PipesSize,
    pub nonogram: NonogramSize,
    pub arrows: ArrowsSize,
}

impl Default for NextBoards {
    /// The smallest and simplest ones.
    fn default() -> Self {
        Self {
            mines: MinesSize::Small,
            density: Density::Usual,
            disks: SHORTEST,
            sudoku: SudokuSize::Small,
            grade: Technique::Singles,
            pipes: PipesSize::ALL[0],
            nonogram: NonogramSize::ALL[0],
            arrows: ArrowsSize::ALL[0],
        }
    }
}

/// What the next board of one game should be like.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Pick {
    Mines { size: MinesSize, density: Density },
    Tower { disks: u8 },
    Sudoku { size: SudokuSize, grade: Technique },
    Pipes { size: PipesSize },
    Nonogram { size: NonogramSize },
    Arrows { size: ArrowsSize },
}

/// Boards that the player asked for. Whatever is missing may grow.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Picks {
    pub mines: Option<MinesSize>,
    pub density: Option<Density>,
    pub disks: Option<u8>,
    pub sudoku: Option<SudokuSize>,
    pub grade: Option<Technique>,
    pub pipes: Option<PipesSize>,
    pub nonogram: Option<NonogramSize>,
    pub arrows: Option<ArrowsSize>,
}

impl Picks {
    /// Lets everything grow again. How many mines there are is a matter of
    /// taste.
    pub fn let_grow(&mut self) {
        *self = Self {
            density: self.density,
            ..Self::default()
        };
    }
}

/// What an earlier edition had, and this one hasn't yet.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Wishes {
    pub plugs: Vec<Plug>,
    pub queue: Vec<Upgrade>,
    pub speed: Option<Speed>,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Settings {
    pub picks: Picks,
    pub wishes: Wishes,
}

impl Settings {
    /// Whether a saved game can have these. Loading checks this.
    pub fn is_valid(&self) -> bool {
        let Wishes { plugs, queue, .. } = &self.wishes;
        plugs.len() <= Plug::ALL.len()
            && queue.len() <= Upgrade::ALL.len()
            && self
                .picks
                .disks
                .is_none_or(|disks| (SHORTEST..=TALLEST).contains(&disks))
    }
}

/// Adds what isn't there yet.
pub fn join<T: Copy + PartialEq>(list: &mut Vec<T>, more: &[T]) {
    for &one in more {
        if !list.contains(&one) {
            list.push(one);
        }
    }
}
