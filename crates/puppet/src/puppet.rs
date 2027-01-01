//! A host, put together: performs, moves, and is ready to be drawn.

use serde::Deserialize;
use tsify::Tsify;

use crate::{
    acting::{Acting, Cue, Library},
    arm::Arm,
    body::{Builder, Missing},
    book::Page,
    cloth::Cloth,
    dial::{Dial, Drawing as Hand, Face},
    draw::Drawing,
    math::{Side, Vec2, mix, ramp, vec2},
    perform::Performer,
    props::{self, Surroundings},
    reach::Reach,
    rig::{Rig, Sheets},
    skeleton::Skeleton,
    spring::STEP,
};

/// Everything that makes one of them different from the others
#[derive(Clone, Debug, Deserialize, Tsify)]
#[serde(rename_all = "camelCase")]
pub struct Host {
    pub sheets: Sheets,
    pub rig: Rig,
    pub acting: Acting,
}

/// After a longer gap, time only goes on by this much, in seconds.
const GAP: f32 = 0.1;

#[derive(Debug)]
pub struct Puppet {
    sheets: Sheets,
    /// The side of the hand that is used
    side: Side,
    skeleton: Skeleton,
    /// How many bones follow each other. After them come the arms.
    body: usize,
    /// The one that is used, and the other one
    arms: [Arm; 2],
    cloths: [Cloth; 2],
    /// Whether the other one ever does anything but rest
    both: bool,
    page: Option<Page>,
    reach: Reach,
    around: Surroundings,
    /// The drawing goes down to here at least, whatever somebody does.
    pub foot: f32,
    /// Nothing below this can be seen.
    bottom: f32,
    pub performer: Performer,
    /// Somebody who hasn't done anything yet, to begin a pose with
    rested: Performer,
    pub drawing: Drawing,
}

impl Puppet {
    pub fn new(host: &Host, library: &Library, seed: u32) -> Result<Self, Missing> {
        let Host {
            sheets,
            rig,
            acting,
        } = host;
        let mut builder = Builder::body(rig, sheets, acting.side)?;
        let foot = builder.foot()?;
        builder.face()?;
        let mut takes = acting.idles.iter().chain([&acting.win]);
        let reads = takes.any(|take| take.dials.contains_key(&Dial::Book));
        let (hold, page) = if reads { Some(builder.book()?) } else { None }.unzip();
        let body = builder.skeleton.bones.len();

        let side = Side::of(acting.side);
        let second = acting.both.as_ref().and_then(|both| {
            let gesture = library.gestures.get(&both.gesture)?;
            Some(gesture.hand.as_ref()?.drawing)
        });
        let both = reads || second.is_some();
        // A hand that rests shows its back, just like one that holds a book.
        let second = second.filter(|_| !reads).unwrap_or(Hand::Knuckles);
        let arms = [
            builder.arm(side, None)?,
            builder.arm(side.other(), Some(second))?,
        ];

        let centre = builder.centre();
        let span = builder.span();
        let glasses = builder.skeleton.marks.get("glasses");
        let reach = Reach {
            cheek: rig.arms.cheek,
            glasses: glasses.map(|mark| (mark.bone, mark.tip)),
            centre,
            chest: builder.bone("chest")?,
            face: builder.bone("face")?,
            book: hold,
            room: 5.0,
        };
        let lines = Face::ALL.map(|face| rig.mouth.lines.contains_key(&face));
        let performer = Performer::new(library, acting, lines, seed)?;
        let sizes = [sheets.host.size, sheets.props.size];
        let mut puppet = Self {
            skeleton: builder.skeleton,
            drawing: Drawing::new(builder.parts, sizes),
            body,
            arms,
            cloths: Default::default(),
            both,
            page,
            reach,
            around: Surroundings {
                centre,
                span,
                beside: 2.25,
                ..Surroundings::default()
            },
            foot,
            bottom: f32::INFINITY,
            rested: performer.clone(),
            performer,
            sheets: sheets.clone(),
            side,
        };
        puppet.place("middle".to_owned(), centre);
        puppet.performer.begin(Face::Smile);
        puppet.step(0.0);
        Ok(puppet)
    }

    /// The edges of the picture that can be seen, in units of the drawing
    pub fn camera(&mut self, left: f32, top: f32, right: f32, bottom: f32) {
        let (left, right) = (self.reach.centre.x - left, right - self.reach.centre.x);
        let least = if self.both {
            left.min(right)
        } else if self.side == Side::Right {
            right
        } else {
            left
        };
        let room = least / self.around.span;
        self.reach.room = room.clamp(1.6, 5.0);
        self.around.beside = (left.min(right) / self.around.span - 0.45).clamp(1.3, 2.25);
        let above = vec2(0.0, top - self.around.centre.y);
        let edges = [
            ("middle", Vec2::ZERO),
            ("left", vec2(-left, 0.0)),
            ("top", above),
            ("right", vec2(right, 0.0)),
        ];
        for (name, away) in edges {
            self.place(name.to_owned(), self.around.centre + away);
        }
        self.bottom = bottom;
    }

    /// Tells where something is in the room.
    pub fn place(&mut self, name: String, at: Vec2) {
        self.around.places.insert(name, at);
    }

    pub fn speak(&mut self, face: Face, cue: Option<Cue>, text: &str) {
        self.performer.speak(face, cue, text);
    }

    /// Lets time pass, and gets everything ready to be drawn.
    pub fn step(&mut self, seconds: f32) {
        let seconds = seconds.clamp(0.0, GAP);
        let steps = (seconds / STEP).ceil().max(1.0);
        self.performer.poses = false;
        for _ in 0..steps as usize {
            self.go_on(seconds / steps);
        }
        self.draw();
    }

    fn go_on(&mut self, seconds: f32) {
        self.performer.step(seconds);
        self.performer.dials[Dial::Narrow] = self.narrow();
        let arms = self.arms.iter().zip(&self.performer.hands.poses);
        for ((arm, pose), cloth) in arms.zip(&mut self.cloths) {
            cloth.step(arm, pose, seconds);
        }
        let dials = &self.performer.dials;
        self.skeleton.swing(0..self.body, dials, seconds);
        if let Some(book) = &self.reach.book {
            book.lift(&mut self.skeleton, dials[Dial::Book]);
        }
    }

    /// Holds still in the best moment of a gesture, with a face. Only words go
    /// on after that.
    pub fn pose(&mut self, face: Face, cue: Option<Cue>) {
        let before = std::mem::replace(&mut self.performer, self.rested.clone());
        self.performer.poses = true;
        self.skeleton.rest();
        self.cloths = Default::default();
        let seconds = self.performer.strike(face, cue);
        for _ in 0..(seconds / STEP).ceil() as usize {
            self.go_on(STEP);
        }
        self.performer.repeat(&before);
        self.draw();
    }

    /// A book opens less far where there isn't much room.
    fn narrow(&self) -> f32 {
        let room = self.reach.room;
        let much = mix(1.0, 0.79, ramp(1.6, 2.22, room));
        much * ramp(2.5, 2.22, room)
    }

    fn draw(&mut self) {
        let mut dials = self.performer.dials;
        if let Some(page) = &self.page {
            page.turn(&mut self.skeleton, &dials);
        }
        let arms = self.arms.iter().zip(&self.performer.hands.poses);
        for ((arm, pose), cloth) in arms.zip(&self.cloths) {
            let own = arm.dials();
            let skeleton = &mut self.skeleton;
            dials[own.straight] = arm.reach(skeleton, &self.reach, pose, &dials);
            dials[own.hand] = arm.seen(pose) as usize as f32;
            arm.curl(skeleton, pose, &dials);
            cloth.dress(arm, pose, skeleton, &mut dials);
        }
        self.drawing.begin();
        self.show_props(true);
        self.drawing.host(&self.skeleton, &dials, self.bottom);
        self.show_props(false);
    }

    fn show_props(&mut self, behind: bool) {
        let shows = &self.performer.shows;
        let (sheets, drawing) = (&self.sheets, &mut self.drawing);
        props::show(shows, behind, &self.around, &self.skeleton, sheets, drawing);
    }

    /// The middle between the eyes, and how far they are apart
    pub const fn eyes(&self) -> (Vec2, f32) {
        (self.reach.centre, self.around.span)
    }

    /// Whether something happens that is worth a closer look
    pub fn is_busy(&self) -> bool {
        self.performer.director.scene.is_some() || !self.performer.hands.are_down()
    }
}
