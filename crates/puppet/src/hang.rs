//! What hangs from somebody, or stands up: hair, ears, ribbons and jewellery.
//! Each has one spring, which turns it around its pivot.

use crate::{
    dial::{Dial, Dials},
    math::{Affine, Side, Vec2, mix, smooth},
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
    /// The middle and the end of a tail, or both lobes of a fluke
    Swish,
    Whip,
    Paddle,
    /// The ends of the hair around the face
    Fringe,
    /// The same, but only beside it
    Loose,
}

impl Part {
    const fn material(self) -> Material {
        material(match self {
            Self::Piece(kind) => match kind {
                Kind::Ear => [252.0, 0.59, 0.132, 0.0, 0.018, 0.19],
                Kind::Hinge => [345.0, 0.78, 0.041, 0.0, 0.0, 0.11],
                Kind::Fin => [138.0, 0.63, 0.12, 0.02, 0.075, 0.23],
                Kind::Wing => [184.0, 0.61, 0.15, 0.0, 0.038, 0.19],
                Kind::Tail | Kind::Fluke => [62.0, 0.66, 0.135, 0.0, 0.09, 0.22],
                Kind::Tuft | Kind::Loop => [114.0, 0.48, 0.096, 0.015, 0.22, 0.42],
                Kind::Feather => [69.0, 0.56, 0.063, 0.02, 0.26, 0.35],
                Kind::Bang => [127.0, 0.7, 0.021, 0.045, 0.1, 0.27],
                Kind::Wisp => [106.0, 0.61, 0.063, 0.05, 0.25, 0.28],
                Kind::Lock => [99.0, 0.68, 0.031, 0.105, 0.13, 0.42],
                Kind::Strand => [78.0, 0.56, 0.094, 0.07, 0.32, 0.31],
                Kind::Mane => [89.0, 0.79, 0.019, 0.07, 0.1, 0.24],
                Kind::Pony => [61.0, 0.56, 0.075, 0.14, 0.18, 0.64],
                Kind::Ribbon => [68.0, 0.59, 0.046, 0.28, 0.25, 0.32],
                Kind::Pendant => [0.0, 0.35, 0.146, 0.98, 0.02, 0.92],
                Kind::Jewel => [124.0, 0.76, 0.022, 0.04, 0.02, 0.08],
                Kind::Silk => [77.0, 0.57, 0.042, 0.08, 0.17, 0.18],
                Kind::Sleeve => [92.0, 0.84, 0.012, 0.0, 0.0, 0.022],
                Kind::Bow | Kind::Fixed | Kind::Clip | Kind::Neck => {
                    [138.0, 0.75, 0.017, 0.0, 0.05, 0.07]
                }
            },
            Self::Tip => [158.0, 0.54, 0.106, 0.0, 0.06, 0.32],
            Self::Skin => [100.0, 0.59, 0.116, 0.0, 0.05, 0.29],
            Self::Swish => [50.0, 0.66, 0.155, 0.0, 0.08, 0.18],
            Self::Whip => [43.0, 0.63, 0.16, 0.0, 0.12, 0.16],
            Self::Paddle => [74.0, 0.65, 0.2, 0.0, 0.02, 0.21],
            Self::Bend => [69.0, 0.62, 0.048, 0.0, 0.14, 0.23],
            Self::End => [48.0, 0.55, 0.072, 0.0, 0.22, 0.26],
            Self::Fringe => [95.0, 0.61, 0.036, 0.035, 0.17, 0.26],
            Self::Loose => [85.0, 0.58, 0.045, 0.035, 0.19, 0.29],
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
            Self::Bend | Self::End | Self::Piece(Kind::Lock | Kind::Mane | Kind::Pony)
        )
    }

    pub const fn is_tail(self) -> bool {
        matches!(
            self,
            Self::Piece(Kind::Tail | Kind::Fluke) | Self::Swish | Self::Whip | Self::Paddle
        )
    }

    /// How much of the turn of its mount is passed on. The lobes of a fluke
    /// push against it.
    const fn tension(self) -> f32 {
        match self {
            Self::Bend | Self::Skin | Self::Piece(Kind::Strand) => 0.47,
            Self::End | Self::Swish => 0.59,
            Self::Tip => 0.53,
            Self::Whip => 0.64,
            Self::Paddle => -0.76,
            _ => 0.0,
        }
    }

    /// How long hair takes to notice that it is pulled, in periods of its swing
    const fn delay(self) -> Option<f32> {
        match self {
            Self::Piece(Kind::Pony) => Some(0.3),
            _ if self.is_long_hair() || self.is_wispy() => Some(0.22),
            _ => None,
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
    /// What lifts that shoulder
    shoulder: Option<Dial>,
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
            shoulder: None,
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

    /// Lets a shoulder carry it along.
    pub const fn lie_on(&mut self, shoulder: Dial) {
        self.shoulder = Some(shoulder);
    }

    pub fn angle(&self) -> f32 {
        self.flex * self.material.travel
    }

    /// `pull` is how far the mount itself is turned, if it hangs, too.
    pub fn swing(&mut self, mount: &Affine, pivot: Vec2, pull: f32, dials: &Dials, seconds: f32) {
        // What a shoulder holds doesn't fly off when the head tilts.
        let angle = mount.angle() + self.level * dials[Dial::Roll];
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
        let target = travel * load - weight * angle.sin();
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
            let arm = self.lever.turned(angle) * (1.0 / (self.length * self.length));
            let inertia = self.material.inertia;
            let Some(delay) = self.part.delay() else {
                let pushed = (speed - last.speed).cross(arm) - (spin - last.spin);
                self.spring.speed += inertia * pushed;
                return (speed, spin);
            };
            // Hair is light: it takes a moment until it is pulled along, and
            // then the air holds it back for as long as it moves.
            let pulled = seconds / (seconds + delay / self.spring.stiffness.sqrt());
            let speed = last.speed.towards(speed, pulled);
            let spin = mix(last.spin, spin, pulled);
            let pushed = (speed - last.speed).cross(arm) - (spin - last.spin);
            let air = 0.55 * self.spring.damping * seconds * (speed.cross(arm) - spin);
            self.spring.speed += inertia * (pushed + air);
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
    /// Nobody can hide what their ears and their tail think.
    fn reaction(&self, dials: &Dials) -> f32 {
        let side = self.side.sign();
        let flick = dials[match self.side {
            Side::Left => Dial::FlickLeft,
            Side::Right => Dial::FlickRight,
        }];
        let (lift, breath) = (dials[Dial::Lift], dials[Dial::Breath]);
        if self.part.is_wispy() {
            return side * (0.28 * flick + 0.17 * lift);
        }
        let gaze = side * dials[Dial::GazeX];
        let mood = (8.0 * dials[Dial::Ears]).clamp(-1.0, 1.0);
        let heard = dials[Dial::FlickLeft] + dials[Dial::FlickRight];
        // How far the outer end goes up
        let up = match self.part {
            Part::Piece(Kind::Ear) => {
                // Flat ears turn to what somebody looks at, and upright ones
                // away from it.
                let flat = self.lever.x.abs() > self.lever.y.abs();
                let (mood, gaze) = if flat {
                    (0.82 * mood, 0.42 * gaze)
                } else {
                    (0.63 * mood, -0.24 * gaze)
                };
                let heard = (1.32 + 0.22 * side * dials[Dial::GazeX]) * flick;
                mood + gaze + heard + 0.28 * lift - 0.13 * dials[Dial::GazeY] + 0.065 * breath
            }
            Part::Piece(Kind::Hinge) => 0.56 * mood + 0.9 * flick + 0.16 * lift - 0.16 * gaze,
            Part::Piece(Kind::Fin) => {
                0.64 * mood + 0.26 * gaze + 0.94 * flick + 0.45 * lift + 0.17 * breath
            }
            Part::Piece(Kind::Wing) => {
                let strokes = 0.54 * heard + 0.38 * flick + 0.78 * lift;
                strokes + 0.54 * mood + 0.14 * breath - 0.32 * dials[Dial::Bow]
            }
            Part::Piece(Kind::Tail | Kind::Fluke) => {
                let wags = 0.46 * heard + 0.55 * lift - 0.37 * side * dials[Dial::Lean];
                wags + 0.54 * mood + 0.26 * breath - 0.13 * gaze
            }
            Part::Swish => -0.14 * side * dials[Dial::Sway],
            Part::Whip => 0.31 * heard + 0.17 * gaze,
            Part::Paddle => -0.24 * breath,
            Part::Piece(Kind::Sleeve) => 0.26 * breath + 0.67 * lift,
            _ => self
                .shoulder
                .map_or(0.0, |shoulder| -0.49 * dials[shoulder]),
        };
        -side * up
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{math::vec2, spring::STEP};

    fn hang(kind: Kind, side: Side, lever: Vec2) -> Hang {
        Hang::new(Part::Piece(kind), Feel::default(), 1.0, side, lever)
    }

    #[test]
    fn a_shoulder_keeps_hair_from_flying_when_the_head_tilts() {
        let mut lock = hang(Kind::Lock, Side::Left, vec2(0.0, 160.0)).level(-1.0);
        let mut dials = Dials::default();
        for step in 0..60 {
            let tilt = 0.14 * (0.15 * step as f32).sin();
            dials[Dial::Roll] = tilt;
            let head = Affine::IDENTITY.around(Vec2::ZERO, Vec2::ZERO, tilt, vec2(1.0, 1.0));
            lock.swing(&head, Vec2::ZERO, 0.0, &dials, STEP);
            assert!(lock.angle().abs() < 1e-6);
        }
    }

    #[test]
    fn hair_stays_behind_and_comes_to_rest() {
        let dials = Dials::default();
        for kind in [Kind::Pony, Kind::Lock, Kind::Mane, Kind::Wisp] {
            let mut hair = hang(kind, Side::Right, vec2(0.0, 180.0));
            let mut mount = Affine::IDENTITY;
            hair.swing(&mount, Vec2::ZERO, 0.0, &dials, STEP);
            for _ in 0..24 {
                mount.origin.x += 0.5;
                hair.swing(&mount, Vec2::ZERO, 0.0, &dials, STEP);
            }
            // Its end is still further left than where it hangs from.
            assert!(hair.angle() > 1e-4, "{kind:?}");
            for _ in 0..600 {
                hair.swing(&mount, Vec2::ZERO, 0.0, &dials, STEP);
            }
            assert!(hair.angle().abs() < 1e-4, "{kind:?}");
        }
    }

    #[test]
    fn ears_turn_to_a_sound_and_droop_when_their_owner_is_sad() {
        let mut ears = Side::BOTH.map(|side| hang(Kind::Ear, side, vec2(120.0 * side.sign(), 9.0)));
        let mut dials = Dials::default();
        let mut wait = |dials: &Dials, steps| {
            for ear in &mut ears {
                for _ in 0..steps {
                    ear.swing(&Affine::IDENTITY, Vec2::ZERO, 0.0, dials, STEP);
                }
            }
            ears.map(|ear| ear.angle())
        };
        dials[Dial::FlickRight] = 1.0;
        let [left, right] = wait(&dials, 14);
        assert!(right < -0.03 && left.abs() < 1e-6);
        dials[Dial::FlickRight] = 0.0;
        dials[Dial::Ears] = -0.13;
        let [left, right] = wait(&dials, 120);
        assert!(right > 0.03 && left < -0.03);
    }
}
