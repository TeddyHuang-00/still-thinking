//! Browser bindings. Rules belong in the `engine` crate, not here.

use engine::{
    game::{Absence, Action, Game, SnakeDesk, View},
    save,
};
use tsify::{Ts, Tsify};
use wasm_bindgen::prelude::*;

#[wasm_bindgen(start)]
pub fn start() {
    console_error_panic_hook::set_once();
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

    /// Continues a saved game. Throws a readable message if it can't be loaded.
    pub fn load(save: &str) -> Result<Self, JsError> {
        Ok(Self(save::read(save)?))
    }

    pub fn save(&self) -> String {
        save::write(&self.0)
    }

    #[allow(clippy::needless_pass_by_value)] // wasm-bindgen passes ownership
    pub fn act(&mut self, action: Ts<Action>) -> Result<(), JsError> {
        self.0.act(action.to_rust()?)?;
        Ok(())
    }

    /// Lets time pass until `now`, in milliseconds since 1970. After a long gap this
    /// returns what the bots did in the meantime.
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
