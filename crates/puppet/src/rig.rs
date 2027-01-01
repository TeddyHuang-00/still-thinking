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
    /// Where the left and right edges of the sleeves of a forearm are, from 0
    /// to 1, in even steps from the cuff to the elbow
    #[serde(default)]
    #[tsify(optional)]
    pub outline: Vec<(f32, f32)>,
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
}

/// Something that was cut out of the drawing. Its tile has the same name. The
/// right one of a pair, `1`, can also be the left one, `0`, seen in a mirror.
#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Piece {
    pub id: String,
    pub kind: Kind,
    /// What it is fastened to: `head`, `chest`, or another piece.
    pub on: String,
    /// Where its upper left corner is.
    pub at: Vec2,
    /// How large it is, if it isn't as large as its tile
    #[serde(default)]
    #[tsify(optional)]
    pub size: Option<Vec2>,
    /// It turns around the pivot, and the tip moves most.
    pub pivot: Vec2,
    pub tip: Vec2,
    /// Where a fixed piece holds on with its tip, if it wasn't painted that way
    #[serde(default)]
    #[tsify(optional)]
    pub holds: Option<Vec2>,
    /// A line along which it is sewn on
    #[serde(default)]
    #[tsify(optional)]
    pub seam: Option<(Vec2, Vec2)>,
    /// A fold that takes part of the drawing behind another piece.
    #[serde(default)]
    #[tsify(optional)]
    pub tuck: Option<Tuck>,
    /// Where a tail bends, between its root and its tip
    #[serde(default)]
    #[tsify(optional)]
    pub bends: Option<(Vec2, Vec2)>,
    /// How it differs from others of its kind
    #[serde(default)]
    #[tsify(optional)]
    pub feel: Feel,
}

#[derive(Clone, Debug, Deserialize, Tsify)]
pub struct Tuck {
    /// An earlier piece in the drawing.
    pub behind: String,
    pub side: Edge,
    /// Measured from the top left as worn. Trace down for a side edge
    /// and to the right for a top edge.
    pub edge: Vec<Vec2>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub enum Edge {
    Left,
    Right,
    Top,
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
    /// It opens when its owner is glad, and its skin is carried along.
    Wing,
    Tail,
    /// A tail that ends in two lobes, which paddle
    Fluke,
    /// Long hair, in front of the shoulders and behind them
    Lock,
    Mane,
    /// The same, but tied, so that it swings from there
    Pony,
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
    /// How far the middle and the end of a tail can
    #[tsify(optional)]
    pub curl: Option<(f32, f32)>,
}

impl Default for Feel {
    fn default() -> Self {
        Self {
            stiffness: 1.0,
            tip: 1.0,
            travel: None,
            curl: None,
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
    /// How much wider than painted it begins at the hand
    pub flare: f32,
    /// How far its cloth can hang down
    pub slack: f32,
    /// Where its left and right edges are at the elbow, from 0 to 1
    pub edges: (f32, f32),
    /// How far below the shoulder a sleeve begins to follow the arm
    pub drop: f32,
    pub rest: Pair<Rest>,
    #[tsify(type = "Record<Drawing, Hand>")]
    pub hands: HashMap<Drawing, Hand>,
    /// Whether a finger touches the cheek while thinking.
    #[serde(default)]
    #[tsify(optional)]
    pub cheek: bool,
}

/// An arm at rest, and what it takes to dress it. Angles are in degrees.
#[derive(Clone, Copy, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Rest {
    /// How far each half points outwards, and towards the viewer.
    pub upper: (f32, f32),
    pub lower: (f32, f32),
    /// How far the middle finger points outwards, and how far all of them are
    /// bent
    pub hand: (f32, f32),
    /// How far outside of the shoulder the middle of the painted sleeve ends
    pub hem: f32,
    /// How much wider than painted the sleeve is along the arm, and at its end
    pub sleeve: (f32, f32),
    /// The same for the forearm: above its cuff, and at the elbow
    pub cloth: (f32, f32),
    /// For a sleeve with a `seam`, which stays on the chest: from which height
    /// down it slips under the collar, where it is as far in as it gets, and
    /// how far that is
    #[serde(default)]
    #[tsify(optional)]
    pub overlap: Option<(f32, f32, f32)>,
    #[serde(default)]
    #[tsify(optional)]
    pub joint: Joint,
    /// Whether what is painted on the forearm belongs on its other edge.
    #[serde(default)]
    #[tsify(optional)]
    pub flipped: bool,
}

/// What can be seen of the elbow when the arm is straight. When it is bent, the
/// forearm is always in front.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub enum Joint {
    /// Nothing, because it is all one garment.
    #[default]
    Smooth,
    /// The forearm comes out of the sleeve.
    Under,
    /// The forearm begins on top of the sleeve.
    Over,
}

/// Measured in its tile, for a left hand
#[derive(Clone, Debug, Default, Deserialize, Tsify)]
#[serde(default, rename_all = "camelCase")]
pub struct Hand {
    /// From the left to the right, so the thumb is the last one of a palm and
    /// the first one of a back. A fist has none.
    pub fingers: Vec<Finger>,
    /// How far the drawing leans from the axis of the arm.
    #[tsify(optional)]
    pub lean: f32,
    /// Whether it shows the inner side of a hand, and so of its sleeve.
    #[tsify(optional)]
    pub inside: bool,
    /// Where the thumb ends at each height, if something fits between it and
    /// the other fingers
    #[tsify(optional)]
    pub thumb: Vec<Vec2>,
}

/// From where to where, seen from the wrist, and how far it can bend
#[derive(Clone, Copy, Debug, Deserialize, Tsify)]
pub struct Finger(pub Vec2, pub Vec2, pub f32);
