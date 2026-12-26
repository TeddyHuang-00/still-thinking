//! Versioned save files.
//!
//! A save is JSON: `{"version": 1, "game": {…}}`. When the shape of [`Game`]
//! changes, raise [`VERSION`], add a step to [`upgrade`], and add a file to
//! `tests/saves` so that old saves are known to keep loading.

use std::fmt;

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::game::Game;

pub const VERSION: u32 = 1;

#[derive(Debug, PartialEq, Eq)]
pub enum LoadError {
    /// Not a save, or damaged beyond use.
    Damaged(String),
    /// Written by a newer version of the game.
    TooNew(u32),
}

impl fmt::Display for LoadError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Damaged(reason) => write!(f, "this save can't be read ({reason})"),
            Self::TooNew(version) => {
                write!(
                    f,
                    "this save is from a newer version of the game (format {version})"
                )
            }
        }
    }
}

impl std::error::Error for LoadError {}

#[derive(Serialize)]
struct Written<'a> {
    version: u32,
    game: &'a Game,
}

#[derive(Deserialize)]
struct Found {
    version: u32,
    game: Value,
}

pub fn write(game: &Game) -> String {
    let save = Written {
        version: VERSION,
        game,
    };
    serde_json::to_string(&save).expect("the game contains only plain data")
}

pub fn read(text: &str) -> Result<Game, LoadError> {
    let damaged = |error: serde_json::Error| LoadError::Damaged(error.to_string());
    let Found { version, game } = serde_json::from_str(text).map_err(damaged)?;
    if version > VERSION {
        return Err(LoadError::TooNew(version));
    }
    let game: Game = serde_json::from_value(upgrade(version, game)?).map_err(damaged)?;
    if !game.is_valid() {
        return Err(LoadError::Damaged("the board doesn't add up".into()));
    }
    Ok(game)
}

/// Brings the game data of an older save up to the current shape.
fn upgrade(version: u32, game: Value) -> Result<Value, LoadError> {
    match version {
        VERSION => Ok(game),
        other => Err(LoadError::Damaged(format!("unknown format {other}"))),
    }
}
