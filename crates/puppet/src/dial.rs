//! Everything about somebody that can be more or less. Gestures turn some of
//! these, the performance turns the others, and bones and parts follow.

use std::ops::{Index, IndexMut};

use serde::Deserialize;
use tsify::Tsify;

/// Most are 0 at rest, and go up to 1 one way or both ways.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub enum Dial {
    // What a gesture asks for
    /// Bends the head to the side.
    Cant,
    /// Looks towards the hand that is used.
    Glance,
    /// Nods, or looks up.
    Dip,
    /// Shoulders and spirits
    Lift,
    /// Leans to the side of the hand.
    Shift,
    Squint,
    Wink,
    /// Raises both eyebrows, or only one.
    Arch,
    Ask,
    /// Bows from the neck.
    Bow,
    // What a face asks for
    Tilt,
    Nod,
    /// Looks down.
    Down,
    /// Eyes that shut while laughing
    Joy,
    Ears,
    Smile,
    Brow,
    Slant,
    Quirk,
    Blush,
    // The posture that comes of it
    TurnX,
    TurnY,
    Roll,
    Lean,
    Sway,
    Breath,
    Wind,
    /// The shoulder of the arm that is raised, and of the other one
    Gather,
    Support,
    Fold,
    /// Ears that hear something
    FlickLeft,
    FlickRight,
    // Eyes
    GazeX,
    GazeY,
    LidLeft,
    LidRight,
    Tear,
    /// Glasses that are pushed up
    Push,
    // Speech
    Jaw,
    Open,
    Round,
    Voice,
    // The mouth of each face, in the order of `Face`
    MouthCalm,
    MouthSmile,
    MouthLaugh,
    MouthWow,
    MouthSad,
    MouthShy,
    MouthPout,
    MouthSerious,
    // The arm that is used, and the other one
    /// Which drawing of the hand can be seen, in the order of `Drawing`
    Hand,
    OtherHand,
    /// How far the sleeve is turned to its inner side
    Inside,
    OtherInside,
    /// The same in radians, for its cuff, and for the cloth at the elbow
    Cuff,
    OtherCuff,
    Cloth,
    OtherCloth,
    /// Whether upper arm and forearm go the same way.
    Straight,
    OtherStraight,
    // A book to read
    Book,
    Page,
    Grip,
    Brace,
    /// How little room there is for it
    Narrow,
}

const COUNT: usize = Dial::Narrow as usize + 1;

#[derive(Clone, Copy, Debug)]
pub struct Dials([f32; COUNT]);

impl Default for Dials {
    fn default() -> Self {
        Self([0.0; COUNT])
    }
}

impl Index<Dial> for Dials {
    type Output = f32;
    fn index(&self, dial: Dial) -> &f32 {
        &self.0[dial as usize]
    }
}

impl IndexMut<Dial> for Dials {
    fn index_mut(&mut self, dial: Dial) -> &mut f32 {
        &mut self.0[dial as usize]
    }
}

impl Dials {
    pub fn values_mut(&mut self) -> impl Iterator<Item = &mut f32> {
        self.0.iter_mut()
    }

    pub fn values(&self) -> impl Iterator<Item = f32> {
        self.0.iter().copied()
    }

    pub fn limit(&mut self, dial: Dial, least: f32, most: f32) {
        self[dial] = self[dial].clamp(least, most);
    }
}

/// The eight faces that are drawn for everybody.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub enum Face {
    Calm,
    Smile,
    Laugh,
    Wow,
    Sad,
    Shy,
    Pout,
    Serious,
}

impl Face {
    pub const ALL: [Self; 8] = [
        Self::Calm,
        Self::Smile,
        Self::Laugh,
        Self::Wow,
        Self::Sad,
        Self::Shy,
        Self::Pout,
        Self::Serious,
    ];

    pub const fn mouth(self) -> Dial {
        match self {
            Self::Calm => Dial::MouthCalm,
            Self::Smile => Dial::MouthSmile,
            Self::Laugh => Dial::MouthLaugh,
            Self::Wow => Dial::MouthWow,
            Self::Sad => Dial::MouthSad,
            Self::Shy => Dial::MouthShy,
            Self::Pout => Dial::MouthPout,
            Self::Serious => Dial::MouthSerious,
        }
    }
}

/// The four drawings of a hand.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub enum Drawing {
    #[default]
    Palm,
    Knuckles,
    Point,
    Fist,
}

impl Drawing {
    pub const ALL: [Self; 4] = [Self::Palm, Self::Knuckles, Self::Point, Self::Fist];
}
