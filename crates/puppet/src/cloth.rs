//! What the sleeve of a forearm does on its own: its cloth is late when the arm
//! turns over, and hangs down between the hand and the elbow.

use crate::{
    arm::Arm,
    dial::Dials,
    math::{mix, smooth},
    reach::ArmPose,
    skeleton::Skeleton,
    spring::Spring,
};

/// How cloth at the elbow follows the cuff
const TURN: Spring = Spring::new(480.0, 37.0);
/// How it trails behind an arm that goes up or down
const TRAIL: Spring = Spring::new(240.0, 19.0);

#[derive(Clone, Copy, Debug)]
pub struct Cloth {
    turn: Spring,
    trail: Spring,
}

impl Default for Cloth {
    fn default() -> Self {
        Self {
            turn: TURN,
            trail: TRAIL,
        }
    }
}

/// How much of it hangs free, from the cuff to the elbow
pub fn loose(along: f32) -> f32 {
    smooth(0.0, 0.35, along) * smooth(0.87, 0.35, along)
}

impl Cloth {
    pub fn step(&mut self, arm: &Arm, pose: &ArmPose, seconds: f32) {
        self.turn.to(arm.sleeve(pose)[1], seconds);
        self.trail.to(pose.swing, seconds);
    }

    /// Dresses an arm that has been placed.
    pub fn dress(&self, arm: &Arm, pose: &ArmPose, skeleton: &mut Skeleton, dials: &mut Dials) {
        let own = arm.dials();
        let [cuff, elbow] = arm.sleeve(pose);
        dials[own.turns[0]] = cuff;
        dials[own.turns[1]] = mix(elbow, self.turn.at, 0.58);
        dials[own.inside] = smooth(0.5, -0.5, cuff.cos());

        // Cloth can only fall across the arm, and not along it.
        let mut free = skeleton.worlds[arm.bones.elbow];
        let trail = 0.46 * arm.side.sign() * self.trail.at;
        let fall = (free.x.y - trail).clamp(-1.25, 1.25);
        free.origin += free.x * (arm.slack * fall);
        skeleton.worlds[arm.bones.free] = free;
    }
}
