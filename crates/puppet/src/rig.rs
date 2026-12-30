//! What is known about the drawings of a host: where everything is, and how
//! loosely it hangs. All of it is measured in the units of the drawing.

use std::collections::HashMap;

use serde::Deserialize;
use tsify::Tsify;

use crate::{
    dial::{Drawing, Face},
    math::{Pair, Rect, Vec2},
};

/// The two pictures that hold everything: the host, and the props.
#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Sheets {
    pub host: Sheet,
    pub props: Sheet,
    /// How many pixels of a prop are as long as the distance between the eyes
    pub detail: f32,
}

#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Sheet {
    pub size: Vec2,
    #[tsify(type = "Record<string, Rect>")]
    pub tiles: HashMap<String, Rect>,
}

#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Rig {
    /// From the back to the front, apart from face and arms.
    pub pieces: Vec<Piece>,
    pub body: Body,
    pub eyes: Pair<Eye>,
    pub mouth: Mouth,
    pub arms: Arms,
    #[serde(default)]
    #[tsify(optional)]
    pub glasses: Option<Rect>,
}

#[derive(Clone, Copy, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Body {
    /// The head turns around the chin, and the neck around the collar.
    pub chin: Vec2,
    pub collar: Vec2,
    /// How far down the shoulders are.
    pub shoulder: f32,
    /// The upper left corners of the forelock and of the hair beside the face
    pub forelock: Vec2,
    pub temples: Pair<Vec2>,
    /// Thick hair is heavy and stiff.
    pub hair: f32,
    /// `[from, to, more]`: makes clothes longer that end too early.
    #[serde(default)]
    #[tsify(optional)]
    pub hem: Option<(f32, f32, f32)>,
}

/// Something that was cut out of the drawing. Its tile has the same name.
#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Piece {
    pub id: String,
    pub kind: Kind,
    /// What it is fastened to: `head`, `chest`, or another piece.
    pub on: String,
    /// Where its upper left corner is.
    pub at: Vec2,
    /// It turns around the pivot, and the tip moves most.
    pub pivot: Vec2,
    pub tip: Vec2,
    /// A line along which it is sewn on
    #[serde(default)]
    #[tsify(optional)]
    pub seam: Option<(Vec2, Vec2)>,
    /// How it differs from others of its kind
    #[serde(default)]
    #[tsify(optional)]
    pub feel: Feel,
}

/// What a piece is made of, and how it moves.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub enum Kind {
    /// Goes along with what it is on.
    Fixed,
    /// The same, but in front of the hair
    Clip,
    /// Between the head and the chest
    Neck,
    Sleeve,
    Ear,
    /// An ear that is worn, and doesn't bend
    Hinge,
    Fin,
    Tail,
    /// Long hair, in front of the shoulders and behind them
    Lock,
    Mane,
    /// The loose end of a lock
    Strand,
    Bang,
    Wisp,
    /// Hair that stands up, in a curl or in a loop
    Tuft,
    Loop,
    Feather,
    Ribbon,
    Silk,
    Bow,
    Jewel,
    Pendant,
}

/// Factors, apart from the way that it can go
#[derive(Clone, Copy, Debug, Deserialize, Tsify)]
#[serde(default, rename_all = "camelCase")]
pub struct Feel {
    #[tsify(optional)]
    pub stiffness: f32,
    /// Of the tip of an ear
    #[tsify(optional)]
    pub tip: f32,
    /// How far it can turn, in radians.
    #[tsify(optional)]
    pub travel: Option<f32>,
}

impl Default for Feel {
    fn default() -> Self {
        Self {
            stiffness: 1.0,
            tip: 1.0,
            travel: None,
        }
    }
}

/// The curves are the heights at some distance from the middle, given as the
/// factors of a parabola.
#[derive(Clone, Copy, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Eye {
    pub at: Vec2,
    /// From the middle to the edge
    pub size: Vec2,
    pub brow: Vec2,
    /// The lower edge of the upper lashes
    pub lash: (f32, f32, f32),
    /// The line of an eye that is shut, compared to where lids would meet
    pub shut: (f32, f32, f32),
}

#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Mouth {
    pub at: Vec2,
    /// Half as wide as a mouth that says something
    pub radius: f32,
    /// How much wider it gets
    pub stretch: f32,
    /// Mouths that are only a line: the middle, half the width, and the
    /// heights from the middle to a corner. All others are open.
    #[tsify(
        type = "Partial<Record<Face, [number, number, [number, number, number, number, number]]>>"
    )]
    pub lines: HashMap<Face, (f32, f32, [f32; 5])>,
}

/// Lengths are in distances between the eyes.
#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Arms {
    pub upper: f32,
    pub lower: f32,
    /// How far elbows point outwards.
    pub elbow: f32,
    /// How large hands are, and how wide the sleeve of the forearm. At 1, a
    /// tile fits a drawing whose eyes are 150 apart.
    pub hand: f32,
    pub sleeve: f32,
    /// How much of the tile of a forearm is cuff and never gets shorter
    pub cuff: f32,
    /// Where its left and right edges are at the elbow, from 0 to 1
    pub edges: (f32, f32),
    pub drape: Drape,
    #[tsify(type = "Record<Drawing, Hand>")]
    pub hands: HashMap<Drawing, Hand>,
    /// Whether a finger touches the cheek while thinking.
    #[serde(default)]
    #[tsify(optional)]
    pub cheek: bool,
}

/// How a sleeve hangs from the shoulder: how far down it doesn't bend, how far
/// out the middle of its end is, and how wide the end is when raised.
#[derive(Clone, Copy, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Drape {
    pub drop: f32,
    pub out: f32,
    pub width: f32,
}

/// Measured in its tile, for a left hand
#[derive(Clone, Debug, Default, Deserialize, Tsify)]
#[serde(default, rename_all = "camelCase")]
pub struct Hand {
    /// The thumb comes last. A fist has none.
    pub fingers: Vec<Finger>,
    /// How far the drawing leans from the axis of the arm.
    #[tsify(optional)]
    pub lean: f32,
    /// Where the thumb ends at each height, if something fits between it and
    /// the other fingers
    #[tsify(optional)]
    pub thumb: Vec<Vec2>,
}

/// From where to where, seen from the wrist, and how far it can bend
#[derive(Clone, Copy, Debug, Deserialize, Tsify)]
pub struct Finger(pub Vec2, pub Vec2, pub f32);
