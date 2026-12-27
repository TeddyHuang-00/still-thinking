//! Versioned save files.
//!
//! A save is JSON: `{"version": 1, "game": {…}}`. The engine reads only the
//! current version. When the shape of [`Game`] changes, raise [`VERSION`],
//! teach `web/src/engine/older.ts` how to bring the last version up to date,
//! and add a file to `tests/saves`. The page fetches those steps only for
//! players who need them.

use std::fmt;

use serde::Serialize;
use serde_json::Value;

use crate::{game::Game, lean};

pub const VERSION: u32 = 1;

#[derive(Debug, PartialEq, Eq)]
pub enum LoadError {
    /// Not a save, or damaged beyond use.
    Damaged(String),
    /// Written by an older version of the game, so it has to be brought up to
    /// date.
    TooOld(u32),
    /// Written by a newer version of the game.
    TooNew(u32),
}

impl fmt::Display for LoadError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Damaged(reason) => f.write_str(reason),
            Self::TooOld(version) => write!(f, "format {version} is older than {VERSION}"),
            Self::TooNew(version) => write!(f, "format {version} is newer than {VERSION}"),
        }
    }
}

impl std::error::Error for LoadError {}

#[derive(Serialize)]
struct Written<'a> {
    version: u32,
    game: &'a Game,
}

pub fn write(game: &Game) -> String {
    let save = Written {
        version: VERSION,
        game,
    };
    serde_json::to_string(&save).expect("the game contains only plain data")
}

pub fn read(text: &str) -> Result<Game, LoadError> {
    let mut save: Value =
        serde_json::from_str(text).map_err(|error| LoadError::Damaged(error.to_string()))?;
    let version = save["version"].as_u64().unwrap_or(0) as u32;
    if version == 0 || save["game"].is_null() {
        return Err(LoadError::Damaged("this is something else".into()));
    }
    if version != VERSION {
        return Err(if version > VERSION {
            LoadError::TooNew(version)
        } else {
            LoadError::TooOld(version)
        });
    }
    let mut game: Game = lean::from_value(save["game"].take())
        .map_err(|error| LoadError::Damaged(error.to_string()))?;
    if !game.is_valid() {
        return Err(LoadError::Damaged("the numbers don't add up".into()));
    }
    game.wake();
    Ok(game)
}
