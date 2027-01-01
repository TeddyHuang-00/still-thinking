//! What somebody does: gestures, faces, and little scenes with props. This is
//! written by hand for each host, so everything can be left out that is usual.

use std::collections::HashMap;

use serde::Deserialize;
use tsify::Tsify;

use crate::{
    dial::{Dial, Drawing, Face},
    keys::{Curve, Keys},
};

/// What everybody can do.
#[derive(Clone, Debug, Default, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Library {
    #[tsify(type = "Record<Face, Partial<Record<Dial, number>>>")]
    pub faces: HashMap<Face, HashMap<Dial, f32>>,
    #[tsify(type = "Record<string, Gesture>")]
    pub gestures: HashMap<String, Gesture>,
}

#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Gesture {
    /// In seconds, for somebody of the usual tempo
    pub lasts: f32,
    #[tsify(type = "Partial<Record<Dial, Curve>>")]
    pub body: HashMap<Dial, Curve>,
    #[serde(default)]
    #[tsify(optional)]
    pub hand: Option<HandArc>,
    /// Doesn't interrupt anything else.
    #[serde(default)]
    #[tsify(optional)]
    pub accent: bool,
    /// The best moment for a picture, if it isn't the usual one
    #[serde(default)]
    #[tsify(optional)]
    pub still: Option<f32>,
}

impl Gesture {
    /// When it says the most: while the hand is up, or early on.
    pub fn best(&self) -> f32 {
        let hand = self.hand.as_ref();
        let usual = hand.map_or(0.4 * self.lasts, |hand| {
            f32::midpoint(hand.there, hand.until)
        });
        self.still.unwrap_or(usual)
    }
}

/// A hand that comes up, does something, and goes down again.
#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct HandArc {
    pub drawing: Drawing,
    /// How far up, where 1 is beside the face
    pub up: f32,
    /// When it is there, and when it leaves again
    #[serde(default = "HandArc::usual_there")]
    #[tsify(optional)]
    pub there: f32,
    pub until: f32,
    /// How far towards the middle
    pub across: f32,
    /// On a wave, -1 is the outside turn and 1 is the inside turn.
    pub turn: Curve,
    /// Half the swing, in radians about the elbow for an open palm and in
    /// distances between the eyes for other hands.
    #[serde(default = "HandArc::usual_sweep")]
    #[tsify(optional)]
    pub sweep: f32,
    /// How far the hand drops once on the way up
    #[serde(default)]
    #[tsify(optional)]
    pub drop: f32,
}

impl HandArc {
    const fn usual_there() -> f32 {
        0.54
    }

    const fn usual_sweep() -> f32 {
        0.036
    }
}

/// Occasions that everybody has a gesture for
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub enum Cue {
    Hello,
    Back,
    Think,
    Win,
    Boom,
    Buy,
    Poke,
}

/// How one of them moves.
#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Acting {
    pub tempo: f32,
    /// How far everything goes.
    pub energy: f32,
    /// The hand that is used, as seen: -1 for the left one, or 1
    #[tsify(type = "-1 | 1")]
    pub side: f32,
    /// How sleepy the eyes are.
    pub lids: f32,
    /// How far eyes shut while laughing
    #[serde(default = "Acting::usual_joy")]
    #[tsify(optional)]
    pub joy: f32,
    /// What the other hand joins in
    #[serde(default)]
    #[tsify(optional)]
    pub both: Option<Both>,
    /// The gesture for in between, and for each occasion
    pub rest: String,
    #[tsify(type = "Record<Cue, string>")]
    pub cues: HashMap<Cue, String>,
    /// Pastimes when it has been quiet for a while
    pub idles: Vec<Take>,
    pub win: Take,
    /// What is there all the time, unless a scene has a use for it
    #[serde(default)]
    #[tsify(optional)]
    pub props: Vec<Prop>,
}

impl Acting {
    const fn usual_joy() -> f32 {
        1.0
    }
}

/// A gesture with two hands. The other one comes a little later.
#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Both {
    pub gesture: String,
    pub delay: f32,
    pub up: f32,
}

/// A little scene. All times are in seconds from its beginning.
#[derive(Clone, Debug, Default, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Take {
    pub lasts: f32,
    pub looks: Keys<Look>,
    pub beats: Keys<Beat>,
    #[serde(default)]
    #[tsify(optional)]
    pub props: Vec<Prop>,
    /// Anything else, for example a book that is opened
    #[serde(default)]
    #[tsify(optional, type = "Partial<Record<Dial, Curve>>")]
    pub dials: HashMap<Dial, Curve>,
}

/// Where to look, from -1 to 1 each way, and how far the eyes are shut
#[derive(Clone, Copy, Debug, Default, Deserialize, Tsify)]
#[tsify(type = "[x: number, y: number, shut?: number]")]
pub struct Look(pub f32, pub f32, #[serde(default)] pub f32);

#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Beat {
    pub face: Face,
    #[serde(default)]
    #[tsify(optional)]
    pub gesture: Option<String>,
    /// How much of the gesture. Nobody is watching, so it's less than usual.
    #[serde(default = "Beat::usual_weight")]
    #[tsify(optional)]
    pub weight: f32,
}

impl Beat {
    const fn usual_weight() -> f32 {
        0.72
    }
}

/// A small picture that moves. Lengths are in distances between the eyes.
#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
#[allow(clippy::struct_excessive_bools)]
pub struct Prop {
    /// The name of its tile
    pub tile: String,
    /// In a scene this tile can leave its place and fly under another name.
    #[serde(default)]
    #[tsify(optional)]
    pub flies_as: Option<String>,
    /// Whether the host is in front of it.
    #[serde(default)]
    #[tsify(optional)]
    pub behind: bool,
    /// Where it is
    pub path: Keys<Stop>,
    /// How large it is, where 1 is as large as drawn. It is gone at 0.
    #[serde(default)]
    #[tsify(optional)]
    pub size: Curve,
    /// In radians, clockwise
    #[serde(default)]
    #[tsify(optional)]
    pub turn: Curve,
    #[serde(default)]
    #[tsify(optional)]
    pub fade: Curve,
    /// How much of it is there, from the left, and whether only its top looks
    /// out from below instead
    #[serde(default)]
    #[tsify(optional)]
    pub part: Curve,
    #[serde(default)]
    #[tsify(optional)]
    pub peeks: bool,
    /// Drawn the other way round
    #[serde(default)]
    #[tsify(optional)]
    pub flip: bool,
    /// Becomes a streak along the way of the last seconds.
    #[serde(default)]
    #[tsify(optional)]
    pub trail: f32,
    #[serde(default)]
    #[tsify(optional)]
    pub wave: Option<Wave>,
    /// Pictures beside each other in the tile, and how many of them a second
    #[serde(default)]
    #[tsify(optional)]
    pub frames: Option<(u32, f32)>,
}

/// Something limp or something that swims. The right end moves most.
#[derive(Clone, Copy, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Wave {
    /// How far
    pub by: f32,
    /// How often a second
    pub rate: f32,
    /// How many waves there are from one end to the other
    pub count: f32,
}

/// A place, seen from something on the host or in the room.
///
/// Without that, it is seen from the middle between the eyes, and 1 to either
/// side is beside the host, as far as there is room. From `middle`, everything
/// is as far away as it says.
#[derive(Clone, Debug, Deserialize, Tsify)]
#[tsify(type = "[x: number, y: number, from?: string]")]
pub struct Stop(pub f32, pub f32, #[serde(default)] pub Option<String>);
