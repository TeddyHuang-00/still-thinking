//! Finds out where an elbow goes when the hand wants to be somewhere. Arms keep
//! their lengths, and get shorter on the screen when they point at the viewer.

use std::f32::consts::{PI, TAU};

use crate::{
    arm::Arm,
    dial::{Dial, Dials, Drawing},
    math::{Affine, Vec2, mix, ramp, smooth, vec2},
    skeleton::Skeleton,
};

/// A direction, or the way from one joint to the next: outwards, down, and
/// towards the viewer
type Way = [f32; 3];

/// A hand below this shows its back, whatever it is about to do.
const SEEN: f32 = 0.12;

/// What an arm is asked to do
#[derive(Clone, Copy, Debug, Default)]
pub struct ArmPose {
    pub drawing: Drawing,
    /// How far up the hand is, where 1 is beside the face
    pub lift: f32,
    /// How far towards the middle
    pub across: f32,
    /// How far the wrist is bent, and how fast the arm goes up or down
    pub wave: f32,
    pub swing: f32,
}

impl ArmPose {
    /// The drawing that can be seen
    pub fn seen(&self) -> Drawing {
        if self.lift < SEEN {
            Drawing::Knuckles
        } else {
            self.drawing
        }
    }

    /// How far the hand has turned over to change its drawing, from 0 to 1
    pub fn turned(&self) -> f32 {
        if self.drawing == Drawing::Knuckles {
            return 0.0;
        }
        ramp(0.0, 2.0 * SEEN, self.lift)
    }

    /// How wide the hand looks while it does
    fn roll(&self) -> f32 {
        (PI * self.turned()).cos().abs().max(0.34)
    }
}

/// What a hand can touch
#[derive(Clone, Copy, Debug, Default)]
pub struct Reach {
    /// Whether a finger touches the cheek while pointing
    pub cheek: bool,
    /// Where glasses are pushed, on their bone
    pub glasses: Option<(usize, Vec2)>,
    /// The middle between the eyes
    pub centre: Vec2,
    /// The bones of the chest, the face, and the book
    pub chest: usize,
    pub face: usize,
    pub book: Option<Hold>,
    /// How far from the middle a hand may go, in distances between the eyes
    pub room: f32,
}

/// How a book is held
#[derive(Clone, Copy, Debug)]
pub struct Hold {
    pub book: usize,
    /// The corner of the page that turns
    pub corner: usize,
    pub corner_at: Vec2,
    /// Where a hand holds the cover, for the hand on the right
    pub cover: Vec2,
    /// The middle of the book
    pub middle: Vec2,
}

/// Where the hand wants to be
#[derive(Clone, Copy, Debug)]
struct Target {
    wrist: Vec2,
    /// How far in front of the shoulder, in distances between the eyes
    depth: f32,
    /// How far outwards the elbow points
    pole: f32,
    /// How far the hand is turned from the forearm
    turn: f32,
    /// What it touches
    touch: Touch,
}

/// The angle that something has to be touched at
#[derive(Clone, Copy, Debug)]
struct Touch {
    tilt: f32,
    /// How far the hand is there, from 0 to 1
    firm: f32,
    /// How far a wrist can bend for it
    bend: f32,
}

/// What comes out of it
struct Links {
    elbow: Vec2,
    wrist: Vec2,
    /// The angles of the forearm and the hand, and how long the forearm looks
    angle: f32,
    tilt: f32,
    length: f32,
    /// Whether both halves of the arm go the same way, from 0 to 1
    straight: f32,
}

/// How far a lift has come in several respects, from 0 to 1
#[derive(Clone, Copy)]
struct Progress {
    /// Along the way of the wrist
    way: f32,
    /// How far the elbow is up, and how far the forearm has swung in
    elbow: f32,
    forearm: f32,
    /// 1 in the middle of the way
    arc: f32,
}

impl Progress {
    fn new(lift: f32, firm: f32) -> Self {
        // The wrist only starts from a point that the arm can reach without
        // bending the wrong way.
        let way = if lift < 0.76 {
            0.61 + (lift - 0.46).max(0.0).powi(2) / 0.6
        } else {
            lift
        };
        Self {
            way,
            elbow: smooth(0.0, 0.74, lift).max(firm),
            forearm: ramp(0.0, 0.76, lift).max(firm),
            arc: 4.0 * way * (1.0 - way),
        }
    }
}

impl Arm {
    /// Places all bones but the fingers. Returns how straight the arm is.
    pub fn reach(
        &self,
        skeleton: &mut Skeleton,
        reach: &Reach,
        pose: &ArmPose,
        dials: &Dials,
    ) -> f32 {
        let held = reach.book.filter(|_| dials[Dial::Book] > 0.0);
        let firm = held.map_or(0.0, |_| smooth(0.0, 0.19, dials[Dial::Book]));
        let progress = Progress::new(pose.lift, firm);
        let mut target = self.free(skeleton, reach, pose, progress);
        self.touch(skeleton, reach, pose, dials, &mut target);
        if let Some(hold) = held {
            self.hold(skeleton, &hold, dials, firm, &mut target);
        }
        let mut links = self.bend(skeleton, pose, progress, &target);
        if target.touch.firm == 0.0 {
            let over = self.sticks_out(reach, pose.drawing, &links);
            if over > 0.0 {
                // Bends more, instead of moving the shoulder.
                target.wrist.x -= self.side.sign() * self.span * over;
                links = self.bend(skeleton, pose, progress, &target);
            }
        }
        self.place(skeleton, pose, &links);
        links.straight
    }

    /// A way on the screen, given outwards and down in distances between the
    /// eyes.
    fn out(&self, out: f32, down: f32) -> Vec2 {
        vec2(self.side.sign() * out, down) * self.span
    }

    /// Where the hand goes if it doesn't touch anything.
    fn free(
        &self,
        skeleton: &Skeleton,
        reach: &Reach,
        pose: &ArmPose,
        progress: Progress,
    ) -> Target {
        let centre = skeleton.worlds[reach.chest].apply(reach.centre);
        let Progress { way, arc, .. } = progress;
        let close = smooth(0.12, 0.8, pose.across);
        let (out, turn) = match pose.drawing {
            Drawing::Palm => (2.05, 0.46),
            Drawing::Fist => (1.98, 0.28),
            _ => (1.91, 0.39),
        };
        let fist = pose.drawing == Drawing::Fist;
        // The back of a hand can lie on the chest.
        let heart = if pose.drawing == Drawing::Knuckles {
            close
        } else {
            0.0
        };
        let end = out - 1.14 * pose.across - 0.14 * pose.wave + 0.46 * heart;
        let down = 5.64 - 4.63 * way + 0.15 * close + 0.23 * heart + if fist { 0.07 } else { 0.0 };
        let lean = self.grasps[pose.drawing as usize].lean;
        let bend = match pose.drawing {
            Drawing::Palm | Drawing::Fist => {
                lean + (0.035 + 0.12 * arc - turn * pose.wave).clamp(-0.32, 0.32)
            }
            // A finger at the chin leaves the mouth free.
            Drawing::Point => {
                (0.08 + 0.4 * arc + 0.33 * close - turn * pose.wave).clamp(-0.54, 0.63)
            }
            Drawing::Knuckles => (0.08 + 0.4 * arc - turn * pose.wave).clamp(-0.54, 0.63),
        };
        Target {
            wrist: centre + self.out(mix(0.86, end, way) - 0.36 * arc, down),
            depth: mix(2.15, 1.96 - 0.78 * close, way) + 0.64 * arc,
            pole: self.pole + 0.2 * close + 0.064 * arc,
            turn: bend - 0.26 * heart * smooth(0.38, 0.73, way),
            touch: Touch {
                tilt: 0.0,
                firm: 0.0,
                bend: PI,
            },
        }
    }

    /// Where the wrist has to be, so that a bent finger is at some point.
    fn wrist_for(&self, drawing: Drawing, finger: usize, at: Vec2, tilt: f32, fold: f32) -> Vec2 {
        let digit = self.grasps[drawing as usize].fingers.get(finger);
        digit.map_or(at, |digit| at - digit.tip(fold).turned(tilt))
    }

    /// Lays a finger on the cheek, or on the glasses.
    fn touch(
        &self,
        skeleton: &Skeleton,
        reach: &Reach,
        pose: &ArmPose,
        dials: &Dials,
        target: &mut Target,
    ) {
        if pose.drawing != Drawing::Point {
            return;
        }
        let (at, firm, press) = if reach.cheek {
            let cheek = reach.centre + self.out(0.75, 0.39);
            let at = skeleton.worlds[reach.face].apply(cheek);
            (at, smooth(0.58, 0.835, pose.lift), -0.17 - 0.14 * pose.wave)
        } else if let Some((bone, rim)) = reach.glasses {
            let at = skeleton.worlds[bone].apply(rim);
            (at, smooth(0.82, 0.921, pose.lift), -0.19 - 0.19 * pose.wave)
        } else {
            return;
        };
        if firm > 0.0 {
            let tilt = press * self.side.sign();
            let wrist = self.wrist_for(pose.drawing, 0, at, tilt, self.fold(pose, dials));
            target.wrist = target.wrist.towards(wrist, firm);
            target.touch.tilt = tilt;
            target.touch.firm = firm;
        }
    }

    /// Keeps the hand on the cover, or on the corner of the page that it turns.
    fn hold(
        &self,
        skeleton: &Skeleton,
        hold: &Hold,
        dials: &Dials,
        firm: f32,
        target: &mut Target,
    ) {
        let book = skeleton.worlds[hold.book];
        let up = dials[Dial::Book];
        let brace = if self.other { 0.0 } else { dials[Dial::Brace] };
        let grip = if self.other { dials[Dial::Grip] } else { 0.0 };
        let page = 0.068 + 0.52 * smooth(0.01, 0.62, dials[Dial::Page]);
        let sign = self.side.sign();
        let tilt = book.angle() - sign * mix(0.32 + 0.038 * brace, page, grip);
        let cover = vec2(sign * hold.cover.x, hold.cover.y);
        let lower = if self.other { 7.1 } else { 0.0 };
        let shift = vec2(-5.7 * sign, -8.5) * brace + vec2(0.0, lower);
        let mut wrist = book.apply(hold.middle + cover + shift);
        if grip > 0.0 {
            let corner = skeleton.worlds[hold.corner].apply(hold.corner_at);
            let fold = dials[Dial::Fold];
            let there = self.wrist_for(Drawing::Knuckles, 1, corner, tilt, fold);
            wrist = wrist.towards(there, grip);
        }
        target.wrist = wrist;
        target.touch = Touch {
            tilt,
            firm,
            bend: 0.41,
        };
        // Elbows stay close to the body until the book is up, and follow the
        // covers when these close.
        let settled = smooth(0.52, 1.0, up);
        let closed = 1.0 - book.x.length();
        let pole = 0.05 + 0.25 * settled - 0.65 * closed
            + 0.11 * smooth(0.47, 0.69, up)
            + 0.25 * smooth(0.47, 0.22, up);
        target.pole = mix(target.pole, pole, firm);
        target.depth = mix(target.depth, 2.5 - 0.4 * settled, firm);
    }

    /// Turns each part of the arm on its own, so that the way up is an arc.
    fn bend(
        &self,
        skeleton: &Skeleton,
        pose: &ArmPose,
        progress: Progress,
        target: &Target,
    ) -> Links {
        let (sign, span) = (self.side.sign(), self.span);
        let mount = skeleton.worlds[self.sleeve];
        let shoulder = mount.apply(self.shoulder);
        // From here on, everything is seen from the shoulder, and outwards.
        let way = target.wrist - shoulder;
        let way = vec2(way.x * sign, way.y) * (1.0 / span);
        let far = way.length().hypot(target.depth);
        let near = ((self.upper + self.lower - 0.035) / far).min(1.0);
        let wrist = [way.x * near, way.y * near, target.depth * near];
        let elbow = elbow(wrist, self.upper, self.lower, target.pole);
        let aim = std::array::from_fn(|axis| wrist[axis] - elbow[axis]);
        // An arm at rest hangs from the shoulder, and leans along with it.
        let hangs = |angles| {
            let [out, down, near] = direction(angles);
            let way = mount.turn(vec2(out * sign, down));
            [way.x * sign, way.y, near]
        };
        let Touch { tilt, firm, bend } = target.touch;

        let hanging = hangs(self.rest.upper);
        let raised = blend([(1.0, elbow)]);
        let upper = blend([(1.0 - progress.elbow, hanging), (progress.elbow, raised)]);
        let upper = [upper[0], upper[1], mix(shy(upper[2]), upper[2], firm)];
        let down = 1.0 - upper[0].hypot(upper[2]).powi(2);
        let upper = [upper[0], down.max(0.0).sqrt() * upper[1].signum(), upper[2]];
        let bent = shoulder + self.out(self.upper * upper[0], self.upper * upper[1]);

        // The forearm swings up in front of the body.
        let t = progress.forearm;
        let lower = blend([
            ((1.0 - t).powi(2), hangs(self.rest.lower)),
            (2.0 * t * (1.0 - t), [-0.82, 0.0, 0.57]),
            (t.powi(2), blend([(1.0, aim)])),
        ]);
        let length = lower[0].hypot(lower[1]);
        // From straight down, it goes up on the inside.
        let angle = lower[0].atan2(-lower[1]);
        let angle = if angle > 0.6 * PI { angle - TAU } else { angle };
        let angle = sign * angle;

        // At rest, it is known where the middle finger points.
        let axis = sign * self.grasps[pose.seen() as usize].axis();
        let hand = (self.rest.lower.0 - self.rest.hand.0).to_radians() - axis;
        let lead = pose.swing * 4.0 * progress.elbow * (1.0 - progress.elbow);
        let turn = mix(hand, target.turn, smooth(0.0, 1.0, pose.lift).max(firm)) - 0.1 * lead;
        let free = angle + sign * turn.clamp(-0.54, 0.57);
        Links {
            elbow: bent,
            wrist: bent + vec2(angle.sin(), -angle.cos()) * (span * self.lower * length),
            angle,
            tilt: angle + (mix(free, tilt, firm) - angle).clamp(-bend, bend),
            length,
            straight: smooth(0.62, 0.9, dot(upper, lower)),
        }
    }

    /// How far a hand is beyond the edge of the picture
    fn sticks_out(&self, reach: &Reach, drawing: Drawing, links: &Links) -> f32 {
        let sign = self.side.sign();
        let least = if drawing == Drawing::Fist { 0.47 } else { 0.41 };
        let extent = (self.grasps[drawing as usize].fingers.iter())
            .flat_map(|digit| [digit.from, digit.to])
            .map(|point| sign * point.turned(links.tilt).x / self.span + 0.13)
            .fold(least, f32::max);
        sign * (links.wrist.x - reach.centre.x) / self.span + extent - reach.room
    }

    fn place(&self, skeleton: &mut Skeleton, pose: &ArmPose, links: &Links) {
        let forearm = vec2(0.0, self.lower * self.span);
        let put =
            |pivot, place, angle, stretch| Affine::IDENTITY.around(pivot, place, angle, stretch);
        let (worlds, bones) = (&mut skeleton.worlds, &self.bones);
        let long = vec2(1.0, links.length);
        worlds[bones.elbow] = put(forearm, links.elbow, links.angle, long);
        // The point of the elbow only shows when it is bent.
        let round = vec2(1.0, 1.0 - 0.5 * links.straight);
        worlds[bones.knob] = put(forearm, links.elbow, links.angle, round);
        // Only a cuff that points at the viewer gets shorter.
        let short = vec2(1.0, (links.length / 0.49).min(1.0));
        worlds[bones.cuff] = put(Vec2::ZERO, links.wrist, links.angle, short);
        let roll = vec2(pose.roll(), 1.0);
        worlds[bones.wrist] = put(Vec2::ZERO, links.wrist, links.tilt, roll);

        // The sleeve is laid along the upper arm, and ends inside of the elbow.
        let mount = worlds[self.sleeve];
        let painted = [self.shoulder, self.hem];
        let shoulder = mount.apply(self.shoulder);
        let upper = links.elbow - shoulder;
        let more = 1.0 + 0.26 * self.radius / upper.length();
        let arm = [shoulder, shoulder + upper * more];
        let (width, end) = self.rest.sleeve;
        worlds[bones.cap] = mount;
        worlds[bones.shaft] = Affine::lay(painted, arm, width);
        worlds[bones.hem] = Affine::lay(painted, arm, end);
    }
}

/// Where something points, by its angles in degrees: how far outwards from
/// straight down, and how far towards the viewer
fn direction((out, near): (f32, f32)) -> Way {
    let (out, near) = (out.to_radians(), near.to_radians());
    [out.sin() * near.cos(), out.cos() * near.cos(), near.sin()]
}

/// The direction between several ways, each with its weight
fn blend<const COUNT: usize>(ways: [(f32, Way); COUNT]) -> Way {
    let sum = |axis: usize| ways.iter().map(|(much, way)| much * way[axis]).sum();
    let way: Way = std::array::from_fn(sum);
    let length = dot(way, way).sqrt();
    way.map(|part| part / length)
}

fn dot(a: Way, b: Way) -> f32 {
    a.iter().zip(b).map(|(a, b)| a * b).sum()
}

/// An elbow doesn't like to be pushed at the viewer.
fn shy(near: f32) -> f32 {
    near / (1.0 + (near / 0.53).powi(4)).powf(0.25)
}

/// The elbow is on a circle around the way from the shoulder to the wrist. It
/// is where the circle comes closest to a pole that points down and outwards.
fn elbow(wrist: Way, upper: f32, lower: f32, pole: f32) -> Way {
    let distance = wrist[0].hypot(wrist[1]).hypot(wrist[2]);
    let [right, down, near] = wrist.map(|way| way / distance);
    let centre = (upper * upper - lower * lower + distance * distance) / (2.0 * distance);
    let radius = (upper * upper - centre * centre).max(0.0).sqrt();
    let along = pole * right + down;
    let out = radius / (1.0 + pole * pole - along * along).sqrt();
    [
        centre * right + out * (pole - along * right),
        centre * down + out * (1.0 - along * down),
        (centre - out * along) * near,
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn arms_keep_their_lengths() {
        for wrist in [[1.0, 2.0, 1.5], [-0.4, -1.2, 2.0], [0.1, 3.9, 1.0]] {
            let elbow = elbow(wrist, 2.6, 2.3, 0.25);
            let length = |a: [f32; 3], b: [f32; 3]| {
                let square: f32 = a.iter().zip(b).map(|(a, b)| (a - b).powi(2)).sum();
                square.sqrt()
            };
            assert!((length(elbow, [0.0; 3]) - 2.6).abs() < 1e-3);
            assert!((length(elbow, wrist) - 2.3).abs() < 1e-3);
        }
    }
}
