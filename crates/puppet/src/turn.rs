//! Hands show their backs at rest, and turn over on their way up. Fingers that
//! would jump from one drawing to the other are folded while that happens.

use std::f32::consts::PI;

use crate::{
    arm::{Arm, Digit, Grasp},
    dial::{Dial, Dials, Drawing},
    math::{Affine, Vec2, mix, ramp, smooth, vec2},
    reach::ArmPose,
    skeleton::Skeleton,
};

/// From here on, nothing is left of how a hand hangs.
const AWAKE: f32 = 0.32;
/// How far a finger is folded that nobody should see
const HIDDEN: f32 = 2.0;

/// The heights that matter to a hand on its way to a gesture
#[derive(Clone, Copy, Debug)]
struct Turn {
    /// Here its fingers are folded, and here its other drawing appears.
    folded: f32,
    seen: f32,
    /// Here it is done.
    done: f32,
    /// How much narrower it gets in between
    narrow: f32,
}

impl Turn {
    const fn to(drawing: Drawing, inside: bool) -> Self {
        let [folded, seen, done, narrow] = match drawing {
            // It waits until the finger is free of the body.
            Drawing::Point => [0.34, 0.34, 0.58, 0.34],
            Drawing::Palm => [0.125, 0.125, 0.36, 0.28],
            Drawing::Fist if inside => [0.125, 0.21, 0.46, 0.24],
            Drawing::Fist | Drawing::Knuckles => [0.125, 0.125, 0.36, 0.06],
        };
        Self {
            folded,
            seen,
            done,
            narrow,
        }
    }

    /// How far it is seen from the side, which is most when its drawing changes
    fn aside(&self, lift: f32) -> f32 {
        smooth(0.0, self.seen, lift) * smooth(self.done, self.seen, lift)
    }

    /// Which part of half a circle it has turned
    fn part(&self, lift: f32) -> f32 {
        let lift = lift.clamp(0.0, self.done);
        let before = (self.done - lift) * self.seen;
        let after = lift * (self.done - self.seen);
        smooth(0.0, 1.0, after / (before + after))
    }
}

impl Arm {
    const fn grasp(&self, drawing: Drawing) -> &Grasp {
        &self.grasps[drawing as usize]
    }

    const fn turn(&self, drawing: Drawing) -> Turn {
        Turn::to(drawing, self.grasp(drawing).inside)
    }

    /// The drawing of the hand that can be seen
    pub fn seen(&self, pose: &ArmPose) -> Drawing {
        if pose.lift < self.turn(pose.drawing).seen {
            Drawing::Knuckles
        } else {
            pose.drawing
        }
    }

    /// Which way a finger points that both drawings of the hand have: before
    /// and after it has turned, and now
    fn axis(&self, drawing: Drawing, lift: f32) -> [f32; 3] {
        let (from, to) = match drawing {
            Drawing::Point => (1, 0),
            Drawing::Fist => (2, 0),
            _ => (2, 2),
        };
        let from = self.grasp(Drawing::Knuckles).axis(from);
        let to = match drawing {
            Drawing::Fist => -self.side.sign() * self.grasp(drawing).lean,
            _ => self.grasp(drawing).axis(to),
        };
        let now = smooth(0.0, self.turn(drawing).done, lift);
        [from, to, mix(from, to, now)]
    }

    /// Which way its middle finger points, compared to the forearm
    pub fn middle(&self, pose: &ArmPose) -> f32 {
        let drawing = match pose.drawing {
            Drawing::Point => Drawing::Knuckles,
            other => other,
        };
        self.axis(drawing, pose.lift)[2]
    }

    /// Turns a drawing around the wrist, and makes it narrower, so that it goes
    /// on where the other one ends.
    pub fn roll(&self, pose: &ArmPose) -> Affine {
        let (lift, turn) = (pose.lift, self.turn(pose.drawing));
        if lift >= turn.done {
            return Affine::IDENTITY;
        }
        // At rest, palms face the legs, and a little less so in front of them.
        let forward = smooth(5.0, 32.0, self.rest.lower.1);
        let until = if pose.drawing == Drawing::Knuckles {
            AWAKE
        } else {
            turn.seen
        };
        let hangs = mix(0.47, 0.26, forward) * smooth(until, 0.0, lift);
        let wide = hangs.cos() * (1.0 - turn.narrow * turn.aside(lift));
        let [from, to, now] = self.axis(pose.drawing, lift);
        let drawn = if lift < turn.seen { from } else { to };
        let around =
            |angle, stretch| Affine::IDENTITY.around(Vec2::ZERO, Vec2::ZERO, angle, stretch);
        around(now, vec2(wide, 1.0)).after(&around(-drawn, vec2(1.0, 1.0)))
    }

    /// How far its sleeve is turned at the cuff and at the elbow, up to half a
    /// circle. Cloth at the elbow takes its time, so it only says where that
    /// one is going.
    pub fn sleeve(&self, pose: &ArmPose) -> [f32; 2] {
        if self.grasp(pose.drawing).inside {
            let all = PI + 0.1 * pose.wave;
            return [all * self.turn(pose.drawing).part(pose.lift); 2];
        }
        let aside = if pose.drawing == Drawing::Point {
            0.22
        } else {
            0.14
        };
        let cuff = smooth(0.0, 0.58, pose.lift) * (aside + 0.07 * pose.wave);
        [cuff, cuff + 0.52 * smooth(0.12, 0.68, pose.lift)]
    }

    /// How far the fingers are bent. A hand that rests has a way of its own.
    pub fn fold(&self, pose: &ArmPose, dials: &Dials) -> f32 {
        let fold = dials[Dial::Fold];
        if self.seen(pose) == Drawing::Knuckles {
            mix(self.rest.hand.1, fold, smooth(0.0, AWAKE, pose.lift))
        } else {
            fold
        }
    }

    /// The same for one of them
    fn fold_of(&self, pose: &ArmPose, finger: usize, fold: f32) -> f32 {
        let (lift, turn) = (pose.lift, self.turn(pose.drawing));
        match (self.seen(pose), pose.drawing) {
            // A thumb comes out on the other side.
            (Drawing::Knuckles, Drawing::Palm) if finger == 0 => {
                mix(fold, HIDDEN, turn.aside(lift))
            }
            (Drawing::Palm, _) if finger == 4 => mix(fold, HIDDEN, turn.aside(lift)),
            (Drawing::Knuckles, Drawing::Point) if finger == 1 => {
                mix(fold, 1.52, ramp(0.0, turn.folded, lift))
            }
            (Drawing::Point, _) => mix(fold, 1.66, smooth(turn.done, turn.seen, lift)),
            // The little finger goes first.
            (Drawing::Knuckles, Drawing::Fist | Drawing::Point) => {
                let until = turn.folded * (0.97 - 0.058 * finger as f32);
                mix(fold, HIDDEN, ramp(0.0, until, lift))
            }
            _ => fold,
        }
    }

    /// Bends the fingers, after the wrist is placed.
    pub fn curl(&self, skeleton: &mut Skeleton, pose: &ArmPose, dials: &Dials) {
        let wrist = skeleton.worlds[self.bones.wrist];
        let (seen, fold) = (self.seen(pose), self.fold(pose, dials));
        let grasp = self.grasp(seen);
        for (index, digit) in grasp.fingers.iter().enumerate() {
            let wrist = if index == 4 && seen == Drawing::Knuckles {
                let angle = closer(&grasp.fingers) * smooth(AWAKE, 0.0, pose.lift);
                wrist.around(digit.from, digit.from, angle, vec2(1.0, 1.0))
            } else {
                wrist
            };
            let bent = digit.bent(self.fold_of(pose, index, fold));
            let links = digit.straight();
            for (link, (from, to)) in links.windows(2).zip(bent.windows(2)).enumerate() {
                let turned = Affine::lay([from[0], from[1]], [to[0], to[1]], 1.0);
                skeleton.worlds[digit.bone + link] = wrist.after(&turned);
            }
        }
    }
}

/// How far a little finger that is spread out turns towards the next one
fn closer(fingers: &[Digit]) -> f32 {
    let [.., ring, little] = fingers else {
        return 0.0;
    };
    let (ring, little) = (ring.to - ring.from, little.to - little.from);
    let gap = (ring.x * little.y - ring.y * little.x).atan2(ring.dot(little));
    -gap.signum() * (gap.abs() - 0.18).clamp(0.0, 0.11)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn all() -> impl Iterator<Item = Turn> {
        let both = Drawing::ALL
            .into_iter()
            .flat_map(|drawing| [(drawing, false), (drawing, true)]);
        both.map(|(drawing, inside)| Turn::to(drawing, inside))
    }

    #[test]
    fn a_hand_is_seen_from_the_side_when_its_drawing_changes() {
        for turn in all() {
            assert!((turn.part(turn.seen) - 0.5).abs() < 1e-4, "{turn:?}");
            assert!((turn.aside(turn.seen) - 1.0).abs() < 1e-4, "{turn:?}");
        }
    }

    #[test]
    fn a_turn_ends_where_it_says() {
        for turn in all() {
            assert!(turn.part(0.0) <= 0.0 && turn.aside(0.0) <= 0.0, "{turn:?}");
            assert!(
                turn.part(1.0) >= 1.0 && turn.aside(turn.done) <= 0.0,
                "{turn:?}"
            );
        }
    }
}
