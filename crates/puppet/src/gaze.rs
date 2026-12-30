//! Eyes that look somewhere before the head follows, and blink.

use crate::{
    chance::Chance,
    dial::{Dial, Dials},
    math::{Vec2, vec2, window},
    spring::Spring,
};

/// Where to look. Up to this far, only the eyes move.
const EYES_ONLY: f32 = 0.18;

#[derive(Clone, Debug)]
pub struct Gaze {
    eyes: [Spring; 2],
    turn: [Spring; 2],
    roll: Spring,
    chest: Spring,
}

impl Default for Gaze {
    fn default() -> Self {
        Self {
            eyes: [Spring::new(1400.0, 66.0); 2],
            turn: [Spring::new(60.0, 13.0); 2],
            roll: Spring::new(38.0, 10.0),
            chest: Spring::new(14.0, 6.0),
        }
    }
}

impl Gaze {
    /// Turns eyes and head. `nod`, `tilt` and `lean` are added to what the look
    /// itself does. As the head catches up, the eyes come back.
    pub fn step(&mut self, seconds: f32, at: Vec2, [nod, tilt, lean]: [f32; 3], dials: &mut Dials) {
        let beyond = |v: f32| v.signum() * (v.abs() - EYES_ONLY).max(0.0) / (1.0 - EYES_ONLY);
        let [x, y] = &mut self.eyes;
        let [yaw, pitch] = &mut self.turn;
        dials[Dial::GazeX] = x.to(at.x - 0.27 * yaw.at, seconds);
        dials[Dial::GazeY] = y.to(at.y - 0.25 * pitch.at, seconds);
        let yaw = yaw.to(beyond(at.x), seconds);
        dials[Dial::TurnX] = yaw;
        dials[Dial::TurnY] = pitch.to(beyond(at.y) + nod, seconds);
        let roll = self.roll.to(0.039 * yaw + tilt, seconds);
        dials[Dial::Roll] = roll.clamp(-0.153, 0.153);
        dials[Dial::Lean] = self.chest.to(0.84 * yaw + lean, seconds);
    }
}

#[derive(Clone, Debug)]
pub struct Blink {
    /// Seconds until the next one, or since it began if negative
    wait: f32,
}

impl Blink {
    pub fn new(chance: &mut Chance) -> Self {
        Self {
            wait: chance.between(1.45, 2.45),
        }
    }

    pub fn now(&mut self) {
        if self.wait > 0.22 {
            self.wait = 0.0;
        }
    }

    pub fn later(&mut self, seconds: f32) {
        if self.wait > 0.22 {
            self.wait = seconds;
        }
    }

    /// Doesn't begin for so long, unless it already did.
    pub const fn hold(&mut self, seconds: f32) {
        if self.wait > 0.0 {
            self.wait = self.wait.max(seconds);
        }
    }

    pub fn is_near(&self) -> bool {
        (0.0..0.11).contains(&self.wait)
    }

    /// How far the eyes are shut
    pub fn step(&mut self, seconds: f32, chance: &mut Chance) -> f32 {
        self.wait -= seconds;
        if self.wait < -0.21 {
            // Sometimes twice
            self.wait = if chance.roll() < 0.13 {
                0.12
            } else {
                chance.between(2.1, 5.2)
            };
        }
        window([0.0, 0.078, 0.108, 0.207], -self.wait)
    }
}

/// Looks around while nothing else catches the eye.
#[derive(Clone, Debug)]
pub struct Focus {
    pub at: Vec2,
    /// Seconds until something else gets looked at
    pub wait: f32,
}

impl Focus {
    pub fn step(&mut self, seconds: f32, tempo: f32, chance: &mut Chance) {
        self.wait -= seconds;
        if self.wait <= 0.0 {
            self.at = if chance.roll() < 0.55 {
                Vec2::ZERO
            } else {
                vec2(chance.between(-0.38, 0.38), chance.between(-0.2, 0.2))
            };
            self.wait = chance.between(1.25, 3.55) / tempo;
        }
    }
}
