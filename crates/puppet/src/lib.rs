//! Brings the drawn hosts of Still Thinking to life.
//!
//! A host is one flat drawing that was cut into pieces. This crate puts it on a
//! skeleton, lets it act, and says where every triangle is. It knows nothing
//! about the game or the page.

pub mod acting;
pub mod arm;
pub mod body;
pub mod book;
pub mod chance;
pub mod cloth;
pub mod dial;
pub mod director;
pub mod draw;
pub mod face;
pub mod gaze;
pub mod hands;
pub mod hang;
pub mod keys;
pub mod layer;
pub mod math;
pub mod mesh;
pub mod perform;
pub mod props;
pub mod puppet;
pub mod reach;
pub mod rig;
pub mod skeleton;
pub mod speech;
pub mod spring;
pub mod tube;
pub mod turn;

use tsify::Ts;
use wasm_bindgen::prelude::*;

use crate::math::vec2;
pub use crate::{
    acting::{Cue, Library},
    dial::{Dial, Face},
    draw::{Batch, SQUARES, Vertex},
    puppet::{Host, Puppet},
};

/// The puppet as the page sees it. Lists are read straight out of the memory,
/// so they have to be looked up again after every call.
#[wasm_bindgen(js_name = Puppet)]
pub struct Handle(Puppet);

#[allow(
    clippy::missing_const_for_fn,
    clippy::needless_pass_by_value,
    reason = "wasm-bindgen wants it like this"
)]
#[wasm_bindgen(js_class = Puppet)]
impl Handle {
    #[wasm_bindgen(constructor)]
    pub fn new(host: Ts<Host>, library: Ts<Library>, seed: u32) -> Result<Self, JsError> {
        Ok(Self(Puppet::new(
            &host.to_rust()?,
            &library.to_rust()?,
            seed,
        )?))
    }

    /// The edges of the picture, in units of the drawing
    pub fn camera(&mut self, left: f32, top: f32, right: f32, bottom: f32) {
        self.0.camera(left, top, right, bottom);
    }

    /// Where something in the room is
    pub fn place(&mut self, name: String, x: f32, y: f32) {
        self.0.place(name, vec2(x, y));
    }

    /// How many seconds it takes to say something
    pub fn lasts(text: &str) -> f32 {
        speech::length(text)
    }

    /// Says something, or nothing, with a face and a gesture.
    pub fn speak(
        &mut self,
        face: Ts<Face>,
        cue: Option<Ts<Cue>>,
        text: &str,
    ) -> Result<(), JsError> {
        let cue = cue.map(|cue| cue.to_rust()).transpose()?;
        self.0.speak(face.to_rust()?, cue, text);
        Ok(())
    }

    /// How much of the text has been said
    pub fn said(&self) -> u32 {
        self.0.performer.said()
    }

    /// Looks somewhere for so many seconds, from -1 to 1 each way.
    pub fn look(&mut self, x: f32, y: f32, seconds: f32) {
        self.0.performer.look(vec2(x, y), seconds);
    }

    /// Hears something on the left or on the right.
    pub fn hear(&mut self, side: f32) {
        self.0.performer.hear(side);
    }

    /// Starts one of the pastimes.
    pub fn idle(&mut self, index: usize) {
        self.0.performer.idle(index);
    }

    /// Lets time pass, in seconds.
    pub fn step(&mut self, seconds: f32) {
        self.0.step(seconds);
    }

    /// Holds still in the best moment of a gesture, with a face.
    pub fn pose(&mut self, face: Ts<Face>, cue: Option<Ts<Cue>>) -> Result<(), JsError> {
        let cue = cue.map(|cue| cue.to_rust()).transpose()?;
        self.0.pose(face.to_rust()?, cue);
        Ok(())
    }

    /// Says something, while everything else holds still.
    pub fn say(&mut self, text: &str) {
        self.0.performer.say(text);
    }

    /// Lets nothing but the words go on, in seconds.
    pub fn talk(&mut self, seconds: f32) {
        self.0.performer.talk(seconds);
    }

    #[wasm_bindgen(getter)]
    pub fn busy(&self) -> bool {
        self.0.is_busy()
    }

    /// The middle between the eyes, and how far they are apart
    #[wasm_bindgen(getter)]
    pub fn eyes(&self) -> Vec<f32> {
        let (centre, apart) = self.0.eyes();
        vec![centre.x, centre.y, apart]
    }

    /// How far down the drawing goes at least, whatever somebody does
    #[wasm_bindgen(getter)]
    pub fn foot(&self) -> f32 {
        self.0.foot
    }

    /// Three numbers for each vertex: where it is, and how much can be seen
    #[wasm_bindgen(getter)]
    pub fn vertices(&self) -> *const f32 {
        self.0.drawing.vertices.as_ptr().cast()
    }

    /// How many vertices there are, and how many are in use
    #[wasm_bindgen(getter, js_name = vertexCount)]
    pub fn vertex_count(&self) -> usize {
        self.0.drawing.vertices.len()
    }

    #[wasm_bindgen(getter, js_name = verticesInUse)]
    pub fn vertices_in_use(&self) -> usize {
        self.0.drawing.vertices_in_use()
    }

    /// Two numbers for each vertex: its place in the picture. Nothing changes
    /// before the first one that moves.
    #[wasm_bindgen(getter)]
    pub fn texture(&self) -> *const f32 {
        self.0.drawing.texture.as_ptr().cast()
    }

    /// Where the host ends and the props begin
    #[wasm_bindgen(getter, js_name = firstProp)]
    pub fn first_prop(&self) -> usize {
        self.0.drawing.first_prop()
    }

    #[wasm_bindgen(getter, js_name = firstMoving)]
    pub fn first_moving(&self) -> usize {
        self.0.drawing.first_moving()
    }

    #[wasm_bindgen(getter)]
    pub fn indices(&self) -> *const u16 {
        self.0.drawing.indices.as_ptr()
    }

    #[wasm_bindgen(getter, js_name = indexCount)]
    pub fn index_count(&self) -> usize {
        self.0.drawing.indices.len()
    }

    /// Four numbers for each batch: the first index, how many, the picture, and
    /// the way to draw it
    #[wasm_bindgen(getter)]
    pub fn batches(&self) -> *const u32 {
        self.0.drawing.batches.as_ptr().cast()
    }

    #[wasm_bindgen(getter, js_name = batchCount)]
    pub fn batch_count(&self) -> usize {
        self.0.drawing.batches.len()
    }
}
