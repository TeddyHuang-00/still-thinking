//! What hangs from somebody, or stands up: hair, ears, ribbons and jewellery.
//! Each has one spring, which turns it around its pivot.

use crate::{
    dial::{Dial, Dials},
    math::{Affine, Side, Vec2, smooth},
    rig::{Feel, Kind},
    spring::Spring,
};

/// What it is made of
#[derive(Clone, Copy, Debug)]
struct Material {
    /// Without any, it is only pulled down by its weight.
    stiffness: f32,
    /// 1 stops at once, and less swings.
    damping: f32,
    /// How far it can turn, in radians
    travel: f32,
    /// How much of its force is weight, and not its own shape
    weight: f32,
    /// How much the wind moves it, and a sudden start.
    breeze: f32,
    inertia: f32,
}

const fn material([stiffness, damping, travel, weight, breeze, inertia]: [f32; 6]) -> Material {
    Material {
        stiffness,
        damping,
        travel,
        weight,
        breeze,
        inertia,
    }
}

/// What something is, as far as its movement is concerned
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Part {
    Piece(Kind),
    /// The end of an ear
    Tip,
    /// The middle and the end of long hair
    Bend,
    End,
    /// The skin of a wing
    Skin,
    /// The middle and the end of a tail
    Swish,
    Whip,
    /// The ends of the hair around the face
    Fringe,
    /// The same, but only beside it
    Loose,
}

impl Part {
    const fn material(self) -> Material {
        material(match self {
            Self::Piece(kind) => match kind {
                Kind::Ear => [252.0, 0.59, 0.069, 0.0, 0.018, 0.19],
                Kind::Hinge => [345.0, 0.78, 0.041, 0.0, 0.0, 0.11],
                Kind::Fin => [136.0, 0.57, 0.043, 0.04, 0.13, 0.23],
                Kind::Wing => [172.0, 0.62, 0.105, 0.0, 0.05, 0.2],
                Kind::Tail => [44.0, 0.66, 0.13, 0.0, 0.3, 0.2],
                Kind::Tuft | Kind::Loop => [114.0, 0.48, 0.096, 0.015, 0.22, 0.42],
                Kind::Feather => [69.0, 0.56, 0.063, 0.02, 0.26, 0.35],
                Kind::Bang => [102.0, 0.72, 0.017, 0.05, 0.12, 0.13],
                Kind::Wisp => [102.0, 0.72, 0.056, 0.05, 0.27, 0.13],
                Kind::Lock => [86.0, 0.78, 0.018, 0.09, 0.14, 0.18],
                Kind::Strand => [66.0, 0.53, 0.086, 0.07, 0.4, 0.25],
                Kind::Mane => [70.0, 0.91, 0.012, 0.055, 0.13, 0.14],
                Kind::Ribbon => [68.0, 0.59, 0.046, 0.28, 0.25, 0.32],
                Kind::Pendant => [0.0, 0.35, 0.146, 0.98, 0.02, 0.92],
                Kind::Jewel => [124.0, 0.76, 0.022, 0.04, 0.02, 0.08],
                Kind::Silk => [77.0, 0.57, 0.042, 0.08, 0.17, 0.18],
                Kind::Sleeve => [92.0, 0.84, 0.012, 0.0, 0.0, 0.022],
                Kind::Bow | Kind::Fixed | Kind::Clip | Kind::Neck => {
                    [138.0, 0.75, 0.017, 0.0, 0.05, 0.07]
                }
            },
            Self::Tip => [148.0, 0.5, 0.073, 0.0, 0.1, 0.37],
            Self::Bend => [68.0, 0.7, 0.022, 0.0, 0.18, 0.055],
            Self::End => [51.0, 0.68, 0.037, 0.0, 0.29, 0.08],
            Self::Skin => [98.0, 0.58, 0.09, 0.0, 0.07, 0.3],
            Self::Swish => [47.0, 0.66, 0.15, 0.0, 0.2, 0.17],
            Self::Whip => [41.0, 0.61, 0.2, 0.0, 0.24, 0.17],
            Self::Fringe => [92.0, 0.59, 0.034, 0.035, 0.21, 0.15],
            Self::Loose => [92.0, 0.59, 0.039, 0.035, 0.21, 0.15],
        })
    }

    /// Short hair on the head, which the ears stir up
    const fn is_wispy(self) -> bool {
        matches!(
            self,
            Self::Fringe
                | Self::Loose
                | Self::Piece(Kind::Strand | Kind::Bang | Kind::Wisp | Kind::Tuft | Kind::Loop)
        )
    }

    const fn is_long_hair(self) -> bool {
        matches!(
            self,
            Self::Bend | Self::End | Self::Piece(Kind::Lock | Kind::Mane)
        )
    }

    pub const fn is_tail(self) -> bool {
        matches!(self, Self::Piece(Kind::Tail) | Self::Swish | Self::Whip)
    }

    const fn is_ear(self) -> bool {
        matches!(self, Self::Piece(Kind::Ear | Kind::Hinge | Kind::Fin))
    }

    /// How much of the turn of its mount is passed on along a strand
    const fn tension(self) -> f32 {
        match self {
            Self::Bend | Self::End => 0.81,
            Self::Piece(Kind::Strand) | Self::Skin => 0.47,
            Self::Swish | Self::Whip => 0.6,
            _ => 0.0,
        }
    }
}

/// How the mount moved
#[derive(Clone, Copy, Debug)]
struct Mount {
    at: Vec2,
    angle: f32,
    speed: Vec2,
    spin: f32,
}

#[derive(Clone, Copy, Debug)]
pub struct Hang {
    part: Part,
    material: Material,
    side: Side,
    lever: Vec2,
    length: f32,
    /// How much of the head's tilt it takes back, since it lies on a shoulder
    level: f32,
    spring: Spring,
    mount: Option<Mount>,
    /// Where it is, from -1 to 1
    pub flex: f32,
}

/// Up to this part of its travel, it swings freely. Then it gets harder.
const FREE: f32 = 0.72;

impl Hang {
    /// `hair` is how thick the hair is, and `lever` goes from pivot to tip.
    pub fn new(part: Part, feel: Feel, hair: f32, side: Side, lever: Vec2) -> Self {
        let mut material = part.material();
        material.stiffness *= feel.stiffness;
        if part.is_long_hair() {
            material.stiffness *= hair;
        }
        if part.is_wispy() {
            // Short wisps are quick, and fine ones go far.
            let short = smooth(178.0, 46.0, lever.length());
            material.stiffness *= hair * (0.79 + 0.46 * short);
            material.travel /= hair.sqrt();
            material.inertia *= 1.2 - 0.24 * short;
        }
        if let Some(travel) = feel.travel {
            material.travel = travel;
        }
        let mut hang = Self {
            part,
            material,
            side,
            lever,
            length: 0.0,
            level: 0.0,
            spring: Spring::new(0.0, 0.0),
            mount: None,
            flex: 0.0,
        };
        hang.fit(lever);
        hang
    }

    pub const fn lever(&self) -> Vec2 {
        self.lever
    }

    /// Whatever is longer swings more slowly.
    pub fn fit(&mut self, lever: Vec2) {
        let material = &self.material;
        self.lever = lever;
        self.length = lever.length().max(48.0);
        let stiffness = if material.stiffness > 0.0 {
            material.stiffness * (210.0 / (90.0 + self.length)).sqrt()
        } else {
            10_500.0 / self.length
        };
        self.spring = Spring::new(stiffness, 2.0 * material.damping * stiffness.sqrt());
    }

    /// Forgets how it was moved.
    pub fn rest(&mut self) {
        self.fit(self.lever);
        self.mount = None;
        self.flex = 0.0;
    }

    #[must_use]
    pub const fn level(self, level: f32) -> Self {
        Self { level, ..self }
    }

    pub fn angle(&self) -> f32 {
        self.flex * self.material.travel
    }

    /// `pull` is how far the mount itself is turned, if it hangs, too.
    pub fn swing(&mut self, mount: &Affine, pivot: Vec2, pull: f32, dials: &Dials, seconds: f32) {
        let angle = mount.angle();
        if seconds > 0.0 {
            self.jolt(mount, pivot, angle, seconds);
        }
        let Material {
            travel,
            weight,
            breeze,
            ..
        } = self.material;
        let load = breeze * (dials[Dial::Wind] + 0.21 * self.side.sign() * dials[Dial::Breath])
            + self.part.tension() * pull
            + self.reaction(dials);
        let rest = angle + self.level * dials[Dial::Roll];
        let target = travel * load - weight * rest.sin();
        let bend = self.spring.to(target, seconds) / travel;
        let over = (bend.abs() - FREE).max(0.0) / (1.0 - FREE);
        self.flex = if over > 0.0 {
            bend.signum() * (FREE + (1.0 - FREE) * over.tanh())
        } else {
            bend
        };
    }

    /// Whatever hangs stays behind when its mount suddenly moves or turns.
    fn jolt(&mut self, mount: &Affine, pivot: Vec2, angle: f32, seconds: f32) {
        let at = mount.apply(pivot);
        let (speed, spin) = self.mount.map_or((Vec2::ZERO, 0.0), |last| {
            let speed = (at - last.at) * (1.0 / seconds);
            let spin = (angle - last.angle) / seconds;
            let pushed = (speed - last.speed).cross(self.lever.turned(angle));
            self.spring.speed +=
                self.material.inertia * (pushed / (self.length * self.length) - (spin - last.spin));
            (speed, spin)
        });
        self.mount = Some(Mount {
            at,
            angle,
            speed,
            spin,
        });
    }

    /// What it does by itself when somebody hears, breathes or cheers up.
    fn reaction(&self, dials: &Dials) -> f32 {
        let side = self.side.sign();
        let flick = dials[match self.side {
            Side::Left => Dial::FlickLeft,
            Side::Right => Dial::FlickRight,
        }];
        let lift = dials[Dial::Lift];
        if self.part.is_ear() {
            let attention = side * dials[Dial::GazeX];
            return -side * (0.42 * attention + (1.25 + 0.28 * attention) * flick + 0.18 * lift);
        }
        if self.part.is_wispy() {
            return side * (0.28 * flick + 0.17 * lift);
        }
        // Nobody can hide what their tail thinks.
        let mood = (6.0 * dials[Dial::Ears]).clamp(-1.0, 1.0);
        let heard = dials[Dial::FlickLeft] + dials[Dial::FlickRight];
        match self.part {
            Part::Piece(Kind::Sleeve) => -side * (0.26 * dials[Dial::Breath] + 0.67 * lift),
            Part::Piece(Kind::Wing) => {
                -side * (0.7 * lift + 0.45 * mood + 0.35 * heard + 0.15 * dials[Dial::Breath])
            }
            Part::Piece(Kind::Tail) => {
                -side * (0.55 * lift + 0.45 * mood + 0.3 * heard) + 0.35 * dials[Dial::Lean]
            }
            Part::Whip => 0.35 * side * heard - 0.2 * dials[Dial::GazeX],
            _ => 0.0,
        }
    }
}
