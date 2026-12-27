//! Browser bindings. Rules belong in the `engine` crate, not here.

use engine::{
    game::{Absence, Action, Game, SnakeDesk, View},
    records::RecordsView,
    save::{self, LoadError},
};
use tsify::{Ts, Tsify};
use wasm_bindgen::prelude::*;

#[wasm_bindgen(start)]
pub fn start() {
    console_error_panic_hook::set_once();
}

/// The version of the saves that [`Engine::load`] can read.
#[allow(clippy::missing_const_for_fn, reason = "wasm-bindgen can't export one")]
#[wasm_bindgen(js_name = saveVersion)]
pub fn save_version() -> u32 {
    save::VERSION
}

#[wasm_bindgen]
pub struct Engine(Game);

#[wasm_bindgen]
impl Engine {
    /// Starts a new game. The seed decides every board that follows.
    #[wasm_bindgen(constructor)]
    pub fn new(seed: u64) -> Self {
        Self(Game::new(seed))
    }

    /// Continues a saved game. If that fails, the message is a word for the
    /// page to explain.
    pub fn load(save: &str) -> Result<Self, JsError> {
        let problem = |error| match error {
            LoadError::Damaged(_) => "damaged",
            LoadError::TooOld(_) => "tooOld",
            LoadError::TooNew(_) => "tooNew",
        };
        let game = save::read(save).map_err(|error| JsError::new(problem(error)))?;
        Ok(Self(game))
    }

    pub fn save(&self) -> Result<String, JsError> {
        Ok(save::write(&self.0)?)
    }

    /// Takes an [`Action`] as JSON.
    pub fn act(&mut self, action: &str) -> Result<(), JsError> {
        self.0.act(Action::read(action)?)?;
        Ok(())
    }

    /// Lets time pass until `now`, in milliseconds since 1970. After a long gap
    /// this returns what the bots did in the meantime.
    pub fn advance(&mut self, now: f64) -> Result<Option<Ts<Absence>>, JsError> {
        Ok(self
            .0
            .advance(now)
            .map(|absence| absence.into_ts())
            .transpose()?)
    }

    pub fn view(&self) -> Result<Ts<View>, JsError> {
        Ok(self.0.view().into_ts()?)
    }

    /// Everything that is counted, which is a lot to send with every view.
    pub fn records(&self) -> Result<Ts<RecordsView>, JsError> {
        Ok(self.0.records().into_ts()?)
    }

    /// Milliseconds until the snake moves by itself, if it does.
    #[wasm_bindgen(js_name = nextStep)]
    pub fn next_step(&self) -> Option<f64> {
        self.0.next_step().map(|seconds| 1000.0 * seconds)
    }

    /// The part of the view that changes with every step of a snake.
    pub fn snake(&self) -> Result<Option<Ts<SnakeDesk>>, JsError> {
        Ok(self.0.snake_desk().map(|desk| desk.into_ts()).transpose()?)
    }
}
