//! Versioned save files.
//!
//! A save is JSON: `{"version": 4, "game": {…}}`. When the shape of [`Game`]
//! changes, raise [`VERSION`], add a step to [`upgrade`], and add a file to
//! `tests/saves` so that old saves are known to keep loading. Something new that
//! can start from its default needs only `#[serde(default)]`.

use std::fmt;

use serde::Serialize;
use serde_json::{Value, json};

use crate::{game::Game, lean, shop::Owned};

pub const VERSION: u32 = 4;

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

pub fn write(game: &Game) -> String {
    let save = Written {
        version: VERSION,
        game,
    };
    serde_json::to_string(&save).expect("the game contains only plain data")
}

pub fn read(text: &str) -> Result<Game, LoadError> {
    let damaged = |error: lean::Error| LoadError::Damaged(error.to_string());
    let mut save: Value =
        serde_json::from_str(text).map_err(|error| LoadError::Damaged(error.to_string()))?;
    let version = save["version"].as_u64().unwrap_or(0) as u32;
    if version == 0 || save["game"].is_null() {
        return Err(LoadError::Damaged("this is something else".into()));
    }
    if version > VERSION {
        return Err(LoadError::TooNew(version));
    }
    let mut game: Game =
        lean::from_value(upgrade(version, save["game"].take())?).map_err(damaged)?;
    game.mend();
    if !game.is_valid() {
        return Err(LoadError::Damaged("the numbers don't add up".into()));
    }
    game.wake();
    Ok(game)
}

/// Brings the game data of an older save up to the current shape.
fn upgrade(version: u32, game: Value) -> Result<Value, LoadError> {
    match version {
        1 => upgrade(2, add_economy(game)),
        2 => upgrade(3, add_tools(game)?),
        3 => upgrade(4, add_snake(game)),
        VERSION => Ok(game),
        other => Err(LoadError::Damaged(format!("unknown format {other}"))),
    }
}

/// Version 1 held only the random generator and the Minesweeper desk.
fn add_economy(mut old: Value) -> Value {
    let mut game = json!({
        "clock": null,
        "stock": { "ore": 0.0, "alloy": 0.0, "hours": 0.0 },
        "owned": {},
        "crews": {
            "orders": { "plot": "small", "merging": true },
            "merge": { "bots": [], "due": 0.0, "turn": 0 },
            "tower": { "bots": [], "due": 0.0, "turn": 0 },
        },
        "build": {
            "talents": [],
            "form": {
                "streak": 0,
                "focus": 0.0,
                "momentum": 0.0,
                "training": [0.0, 0.0, 0.0],
                "playing": 0.0,
                "lastWon": null,
            },
        },
        "editions": { "number": 1, "acclaim": 0, "lifetime": 0.0, "can_forget": false },
        "merge": { "side": 4, "tiles": [], "next_id": 0, "number": 0, "best": 0 },
        "tower": {
            "tower": { "disks": 3, "pegs": [[3, 2, 1], [], []], "moves": 0 },
            "number": 1,
            "solved": 0,
        },
    });
    game["rng"] = old["rng"].take();
    game["mines"] = old["mines"].take();
    if let Some(mines) = game["mines"].as_object_mut() {
        mines.insert("haul".into(), json!(0.0));
        mines.insert("chain".into(), json!(0));
    }
    game
}

/// Version 2 had no tools: what they do was either free or didn't exist.
fn add_tools(mut game: Value) -> Result<Value, LoadError> {
    let damaged = |error: lean::Error| LoadError::Damaged(error.to_string());
    let mut owned: Owned = lean::from_value(game["owned"].take()).map_err(damaged)?;
    owned.fill_gaps();
    game["owned"] = serde_json::to_value(owned).expect("levels are plain data");
    // Alloy, hours and acclaim are counted in other units now.
    for (path, scale) in [
        ("/stock/alloy", 10.0),
        ("/stock/hours", 20.0),
        ("/editions/lifetime", 25.0),
    ] {
        if let Some(amount) = game.pointer_mut(path)
            && let Some(old) = amount.as_f64()
        {
            *amount = json!(old * scale);
        }
    }
    for (path, new) in [
        ("/editions", json!({ "known": {} })),
        ("/mines", json!({ "fuses": 0, "blasts": 0, "veins": [] })),
        (
            "/merge",
            json!({
                "combo": 0, "undos": 0, "hammers": 0, "rescues": 0,
                "past": [], "owed": 0.0,
            }),
        ),
        ("/tower", json!({ "loose": 0, "flawless": 0, "past": [] })),
        ("/tower/tower", json!({ "grip": 1 })),
        (
            "",
            json!({ "helpers": { "on": [true, true, true], "due": [0.0, 0.0, 0.0] } }),
        ),
    ] {
        add(game.pointer_mut(path), new);
    }
    if let Some(Value::Array(bots)) = game.pointer_mut("/crews/tower/bots") {
        for bot in bots {
            add(bot.get_mut("tower"), json!({ "grip": 1 }));
        }
    }
    Ok(game)
}

/// Version 3 had three games, and kept some lists with a place for each.
fn add_snake(mut game: Value) -> Value {
    for (path, new) in [
        ("/helpers/on", json!(true)),
        ("/helpers/due", json!(0.0)),
        ("/build/form/training", json!(0.0)),
    ] {
        if let Some(Value::Array(games)) = game.pointer_mut(path) {
            games.push(new);
        }
    }
    add(game.pointer_mut("/stock"), json!({ "charge": 0.0 }));
    game
}

/// Adds fields to a part of a save. A part that is missing is found out later.
fn add(part: Option<&mut Value>, new: Value) {
    if let (Some(Value::Object(part)), Value::Object(new)) = (part, new) {
        part.extend(new);
    }
}
