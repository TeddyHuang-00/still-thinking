//! Hands that come up for a gesture. They are drawn in four ways, and only
//! change from one to another while nobody can see them.

use std::rc::Rc;

use crate::{
    acting::{Both, HandArc},
    dial::{Dial, Dials, Drawing},
    layer::Clip,
    math::{Side, ramp, smooth, window},
    reach::{ArmPose, DOWN},
    spring::Spring,
};

/// A gesture, ready to be played
#[derive(Debug)]
pub struct Motion {
    pub name: String,
    pub clip: Rc<Clip>,
    pub hand: Option<HandArc>,
    /// The best moment for a picture
    pub still: f32,
    /// Only the eyes, on top of whatever else is going on
    pub accent: bool,
}

/// What the body does at the same time as the hands
#[derive(Clone, Debug)]
pub struct Play {
    pub motion: Rc<Motion>,
    pub weight: f32,
    /// How long it takes to come, if not as long as usual
    pub fade: Option<f32>,
}

/// How long it takes to put a hand down for another drawing
const LOWERING: f32 = 0.74;
/// How much of the time that it is up goes into the way there, and into the way
/// back
const EASE: f32 = 0.18;
/// How long it takes to go down after that
const RETURN: f32 = 0.76;

#[derive(Clone, Copy, Debug)]
struct Lowering {
    left: f32,
    from: f32,
    other: f32,
}

#[derive(Clone, Debug)]
pub struct Hands {
    side: Side,
    tempo: f32,
    /// How far wrists are bent
    vigour: f32,
    both: Option<Both>,
    lift: Spring,
    across: Spring,
    sweep: Spring,
    wrist: Spring,
    fold: Spring,
    shoulder: Spring,
    weight: Spring,
    other: Spring,
    current: Option<Rc<Motion>>,
    waiting: Option<Play>,
    lowering: Option<Lowering>,
    drawing: Drawing,
    time: f32,
    /// First the one that is used, then the other one
    pub poses: [ArmPose; 2],
}

/// Ease the speed at both ends of a reach. In between, let the arm swing
/// through the widest part of its arc without speeding up again.
fn travel(time: f32, duration: f32) -> f32 {
    // Each ramp takes this fraction of the trip. Integrating smoothstep
    // over one ramp gives half as much distance as at full speed.
    const RAMP: f32 = 0.18;
    let t = (time / duration).clamp(0.0, 1.0);
    let end = t.min(1.0 - t);
    let distance = if end < RAMP {
        let u = end / RAMP;
        RAMP * u.powi(3) * (1.0 - 0.5 * u)
    } else {
        end - 0.5 * RAMP
    };
    let part = distance / (1.0 - RAMP);
    if t < 0.5 { part } else { 1.0 - part }
}

impl HandArc {
    /// How much later it arrives, and how much earlier it leaves. Even a short
    /// gesture gets all the way up.
    fn ease(&self) -> f32 {
        EASE.min(0.5 * (self.until - self.there))
    }

    /// When it is there
    fn arrival(&self) -> f32 {
        self.there + self.ease()
    }

    /// How far it is up, from 0 to 1
    fn hold(&self, time: f32) -> f32 {
        let left = self.until + RETURN - time;
        travel(time, self.arrival()) * travel(left, RETURN + self.ease())
    }
}

impl Hands {
    pub fn new(side: Side, tempo: f32, energy: f32, both: Option<Both>) -> Self {
        Self {
            side,
            tempo,
            vigour: 0.6 + 0.4 * energy,
            both,
            lift: Spring::new(204.0, 26.0),
            across: Spring::new(166.0, 24.0),
            // The forearm reverses a little before the wrist.
            sweep: Spring::new(565.0, 32.0),
            wrist: Spring::new(299.0, 24.0),
            fold: Spring::new(165.0, 21.0),
            shoulder: Spring::new(175.0, 21.0),
            weight: Spring::new(74.0, 15.0),
            other: Spring::new(183.0, 25.0),
            current: None,
            waiting: None,
            lowering: None,
            drawing: Drawing::Palm,
            time: 0.0,
            poses: Default::default(),
        }
    }

    pub fn are_down(&self) -> bool {
        self.lift.at <= DOWN && self.other.at <= DOWN
    }

    /// Whether the same gesture is on its way up, so it doesn't start again.
    pub fn is_starting(&self, motion: &Rc<Motion>) -> bool {
        let current = self.current.as_ref();
        current.is_some_and(|current| Rc::ptr_eq(current, motion))
            && (motion.hand.as_ref()).is_some_and(|hand| self.time < hand.arrival())
    }

    /// Begins a gesture. Returns what the body can do right now: if there is
    /// another drawing of the hand to see, the gesture has to wait for it.
    pub fn play(&mut self, play: Option<Play>, book: bool) -> Option<Play> {
        self.waiting = None;
        self.current = None;
        let Some(play) = play else {
            self.lower();
            return None;
        };
        if let Some(hand) = &play.motion.hand {
            let seen = self.lift.at > DOWN;
            if book || (seen && hand.drawing != self.drawing) {
                self.waiting = Some(play);
                self.lower();
                return None;
            }
            self.raise(play.motion.clone());
        } else {
            self.lower();
        }
        Some(play)
    }

    fn raise(&mut self, motion: Rc<Motion>) {
        self.lowering = None;
        if let Some(hand) = &motion.hand {
            // A hand that is half up already goes on from there.
            let soon = self.lift.at + 0.1 * self.lift.speed.max(0.0);
            self.time = if soon > DOWN {
                hand.arrival() * ramp(0.0, hand.up, soon)
            } else {
                0.0
            };
            self.drawing = hand.drawing;
        }
        self.current = Some(motion);
    }

    fn lower(&mut self) {
        let moves = self.lift.at > DOWN || self.lift.speed > 0.0;
        if moves && self.lowering.is_none() {
            // It goes on for a moment in the way that it was going.
            let from = |spring: &Spring| {
                let ahead = if spring.speed > 0.0 { 0.13 } else { 0.05 };
                (spring.at + ahead * spring.speed).clamp(0.0, 1.0)
            };
            self.lowering = Some(Lowering {
                left: LOWERING,
                from: from(&self.lift),
                other: from(&self.other),
            });
        }
    }

    /// Lets time pass. Returns a gesture that was waiting until now.
    pub fn step(&mut self, seconds: f32, dials: &mut Dials) -> Option<Play> {
        let reads = dials[Dial::Book] > 0.0;
        let next = if !reads && self.lift.at <= DOWN {
            self.waiting.take()
        } else {
            None
        };
        if let Some(play) = &next {
            self.raise(play.motion.clone());
        }
        self.time += seconds * self.tempo;
        let (mut lift, mut across, mut sweep, mut wave) = (0.0, 0.0, 0.0, 0.0);
        let (mut lead, mut follow) = (0.0, 0.0);
        if let Some(lowering) = &mut self.lowering {
            lowering.left -= seconds * self.tempo;
            // Two fists don't meet on the way: the second one goes first.
            let pair = smooth(0.2, 0.54, lowering.other);
            let left = travel(lowering.left, LOWERING - 0.08 * pair);
            lift = lowering.from * left;
            follow = lowering.other * travel(lowering.left - 0.21, LOWERING - 0.21);
            across = self.across.at;
            // Finish the turn where the interruption caught it.
            sweep = self.sweep.at;
            wave = self.wrist.at * left;
            if lowering.left <= 0.0 {
                self.lowering = None;
            }
        }
        let motion = self.current.clone();
        if let Some((motion, hand)) = (motion.as_ref()).and_then(|m| Some((m, m.hand.as_ref()?))) {
            let time = self.time;
            let hold = hand.hold(time);
            let drop = window([0.32, 0.58, 0.58, 0.86], time);
            lift = hand.up * hold - hand.drop * drop;
            wave = hand.turn.at(time) * self.vigour;
            across = hand.across;
            if hand.drawing == Drawing::Palm {
                sweep = hand.sweep * ArmPose::inward(wave);
            } else {
                across -= hand.sweep * (10.2 * time - 0.7).sin();
            }
            across -= 0.16 * (1.0 - hold);
            lead = window([0.0, 0.23, hand.until + 0.06, hand.until + 0.49], time);
            if let Some(both) = &self.both
                && both.gesture == motion.name
            {
                // The second hand is a little late, and relaxes first.
                let ago = time - both.delay;
                let up = travel(ago, 0.65) * travel(hand.until + 0.58 - time, 0.7);
                let drop = 0.75 * hand.drop * window([0.28, 0.54, 0.54, 0.84], ago);
                follow = up * (both.up - drop);
            }
            if time > hand.until + RETURN {
                self.current = None;
            }
        }
        self.move_to(seconds, [lift, across, sweep, wave, follow], lead, dials);
        if reads {
            self.read(dials);
        }
        next
    }

    fn move_to(&mut self, seconds: f32, to: [f32; 5], lead: f32, dials: &mut Dials) {
        let [lift, across, sweep, wave, follow] = to;
        let sign = self.side.sign();
        let lift = self.lift.to(lift, seconds).clamp(0.0, 1.0);
        let across = self.across.to(across, seconds);
        let sweep = self.sweep.to(sweep, seconds);
        let wave = self.wrist.to(wave, seconds);
        // Nobody drops a hand just because the other one has something to do.
        let follow = follow.max(self.other.at - 0.21);
        let other = self.other.to(follow, seconds).clamp(0.0, 1.0);
        self.poses = [
            ArmPose {
                drawing: self.drawing,
                lift,
                across,
                sweep,
                wave,
                swing: (0.33 * self.lift.speed).clamp(-1.0, 1.0),
            },
            ArmPose {
                drawing: Drawing::Fist,
                lift: other,
                across: 0.45 + 0.12 * wave,
                sweep: 0.0,
                // At rest, it doesn't wave along.
                wave: (0.28 - 0.5 * wave) * other,
                swing: 0.0,
            },
        ];
        // The shoulder starts to move before the hand, and takes back the
        // weight just after the hand begins to fall.
        let effort = match self.drawing {
            Drawing::Palm | Drawing::Fist => 1.0,
            Drawing::Point => 0.72,
            Drawing::Knuckles => 0.55,
        };
        let mut gather = (0.56 * lead + 0.44 * lift) * effort;
        if self.drawing == Drawing::Palm {
            // Let the shoulder settle a little on each inward beat.
            gather -= 0.46 * lift * sweep;
        }
        let gather = self.shoulder.to(gather, seconds).clamp(0.0, 1.0);
        let shift = 0.37 * lift * across - 0.8 * (gather - other);
        dials[Dial::Gather] = gather;
        dials[Dial::Support] = other;
        dials[Dial::Sway] = self.weight.to(sign * shift, seconds);
        let fold = 0.77 - 0.73 * lift + 0.35 * wave.abs();
        dials[Dial::Fold] = self.fold.to(fold, seconds).clamp(0.0, 1.0);
        if self.drawing == Drawing::Point {
            dials[Dial::Push] = smooth(0.918, 0.947, lift);
        }
    }

    /// Both hands hold a book.
    fn read(&mut self, dials: &mut Dials) {
        let lift = smooth(0.0, 0.28, dials[Dial::Book]);
        self.drawing = Drawing::Knuckles;
        dials[Dial::Support] = lift;
        dials[Dial::Gather] = 0.61 * lift;
        dials[Dial::Fold] = 0.3 - 0.24 * dials[Dial::Grip];
        for pose in &mut self.poses {
            pose.drawing = Drawing::Knuckles;
            pose.lift = lift;
            pose.swing = 0.0;
        }
    }
}

/// Ears that turn to a sound. The nearer one is first.
#[derive(Clone, Debug)]
pub struct Ears {
    age: f32,
    side: f32,
    strength: f32,
    twice: bool,
}

impl Default for Ears {
    fn default() -> Self {
        Self {
            age: f32::INFINITY,
            side: 1.0,
            strength: 0.0,
            twice: false,
        }
    }
}

impl Ears {
    pub const fn is_busy(&self) -> bool {
        self.age <= 0.06
    }

    pub const fn hear(&mut self, side: f32, strength: f32, twice: bool) {
        *self = Self {
            age: 0.0,
            side,
            strength,
            twice,
        };
    }

    pub fn step(&mut self, seconds: f32, dials: &mut Dials) {
        self.age += seconds;
        for (side, dial) in [(-1.0, Dial::FlickLeft), (1.0, Dial::FlickRight)] {
            let near = self.side * side > 0.0;
            let (time, much) = if near {
                (self.age, 1.0)
            } else {
                (self.age - 0.092, 0.34)
            };
            let there = window([0.0, 0.055, 0.083, 0.18], time);
            let back = window([0.105, 0.195, 0.204, 0.355], time);
            let again = window([0.24, 0.32, 0.33, 0.46], time);
            let again = if self.twice && near { again } else { 0.0 };
            dials[dial] = self.strength * much * (there - 0.53 * back + 0.7 * again);
        }
    }
}

impl HandArc {
    /// Everything begins at rest.
    #[must_use]
    pub fn ready(mut self) -> Self {
        self.turn.begin();
        self
    }
}
