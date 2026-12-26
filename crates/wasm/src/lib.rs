//! Browser bindings. Rules belong in the `engine` crate, not here.

use engine::{
    game::{Action, Game, View},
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

    pub fn view(&self) -> Result<Ts<View>, JsError> {
        Ok(self.0.view().into_ts()?)
    }
}
