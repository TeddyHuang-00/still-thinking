//! Somebody who performs: everything that turns a dial comes together here.

use std::{collections::HashMap, rc::Rc};

use crate::{
    acting::{Acting, Beat, Cue, HandArc, Library, Take},
    body::Missing,
    chance::Chance,
    dial::{Dial, Dials, Face},
    director::Director,
    gaze::{Blink, Focus, Gaze},
    hands::{Ears, Hands, Motion, Play},
    layer::{Clip, Layer},
    math::{Side, Vec2, smooth, vec2},
    speech::{self, Speech},
    spring::Spring,
};

/// How long the usual gesture takes to come and to go, and a new face
const FADE: f32 = 0.115;
const FACE: f32 = 0.19;
/// How long props can still be seen after a scene
const LEAVES: f32 = 0.4;
/// How long a face takes until head and shoulders have followed it
const SETTLED: f32 = 1.0;
/// Seconds after which a tear has fallen
const TEAR: f32 = 1.32;

/// How somebody does everything
#[derive(Clone, Copy, Debug)]
struct Style {
    tempo: f32,
    energy: f32,
    side: Side,
    lids: f32,
    joy: f32,
}

/// The props of a scene, which can outlast it for a moment
#[derive(Clone, Debug)]
pub struct Show {
    pub take: Rc<Take>,
    pub time: f32,
    /// When the scene was interrupted. The clock runs on while the props leave.
    pub cut: Option<f32>,
    /// How much of them can still be seen
    pub left: f32,
}

impl Show {
    const fn new(take: Rc<Take>) -> Self {
        Self {
            take,
            time: 0.0,
            cut: None,
            left: 1.0,
        }
    }

    fn leave(&mut self, seconds: f32) {
        if self.take.lasts.is_finite() {
            self.cut.get_or_insert(self.time);
            self.left -= seconds / LEAVES;
        }
        self.time += seconds;
    }
}

#[derive(Clone, Debug)]
pub struct Performer {
    style: Style,
    faces: HashMap<Face, Rc<Clip>>,
    motions: HashMap<String, Rc<Motion>>,
    cues: HashMap<Cue, String>,
    /// Which faces have a mouth that is a line
    lines: [bool; 8],
    /// Whether this is for a picture, in which mouths are as they were drawn
    pub poses: bool,
    chance: Chance,
    pub director: Director,
    pub hands: Hands,
    speech: Speech,
    ears: Ears,
    gaze: Gaze,
    blink: Blink,
    focus: Focus,
    /// Seconds for which it keeps looking where somebody pointed
    attentive: f32,
    lids: Spring,
    /// The layers of a performance
    face: Layer,
    laugh: Layer,
    gesture: Layer,
    accent: Layer,
    scene: Layer,
    mood: Face,
    time: f32,
    crying: f32,
    rustle: f32,
    /// The first one is what is there all the time.
    pub shows: Vec<Show>,
    pub dials: Dials,
}

impl Performer {
    pub fn new(
        library: &Library,
        acting: &Acting,
        lines: [bool; 8],
        seed: u32,
    ) -> Result<Self, Missing> {
        let mut chance = Chance::new(seed);
        let faces = Face::ALL.map(|face| {
            let pose = library.faces.get(&face).into_iter().flatten();
            let dials = pose.map(|(&dial, &value)| (dial, value));
            let dials = dials.chain([(face.mouth(), 1.0)]);
            (face, Rc::new(Clip::pose(dials, FACE)))
        });
        let motions = library.gestures.iter().map(|(name, gesture)| {
            let motion = Motion {
                name: name.clone(),
                clip: Rc::new(Clip::new(&gesture.body, gesture.lasts, FADE)),
                still: gesture.best(),
                hand: gesture.hand.clone().map(HandArc::ready),
                accent: gesture.accent,
            };
            (name.clone(), Rc::new(motion))
        });
        let style = Style {
            tempo: acting.tempo,
            energy: acting.energy,
            side: Side::of(acting.side),
            lids: acting.lids,
            joy: acting.joy,
        };
        let performer = Self {
            style,
            faces: HashMap::from(faces),
            motions: motions.collect(),
            cues: acting.cues.clone(),
            lines,
            poses: false,
            director: Director::new(acting, &mut chance),
            hands: Hands::new(style.side, style.tempo, style.energy, acting.both.clone()),
            speech: Speech::silent(),
            ears: Ears::default(),
            gaze: Gaze::default(),
            blink: Blink::new(&mut chance),
            focus: Focus {
                at: Vec2::ZERO,
                wait: 1.25,
            },
            attentive: 0.0,
            lids: Spring::new(980.0, 59.0),
            face: Layer::default(),
            laugh: Layer::default(),
            gesture: Layer::default(),
            accent: Layer::default(),
            scene: Layer::default(),
            mood: Face::Smile,
            time: 0.0,
            crying: TEAR,
            rustle: chance.between(1.6, 3.5),
            shows: vec![Show::new(Rc::new(Take {
                lasts: f32::INFINITY,
                props: acting.props.clone(),
                ..Take::default()
            }))],
            dials: Dials::default(),
            chance,
        };
        performer.check(acting)?;
        Ok(performer)
    }

    /// Finds out early whether every gesture exists that is ever needed.
    fn check(&self, acting: &Acting) -> Result<(), Missing> {
        let takes = acting.idles.iter().chain([&acting.win]);
        let of_beats = takes
            .flat_map(|take| take.beats.list())
            .filter_map(|(_, beat)| beat.gesture.as_ref());
        let of_cues = acting.cues.values().chain([&acting.rest]);
        let of_both = acting.both.iter().map(|both| &both.gesture);
        let always = ["listen", "arch", "peek", "incline", LAUGH].map(str::to_owned);
        for name in of_beats.chain(of_cues).chain(of_both).chain(&always) {
            self.motion(name)?;
        }
        Ok(())
    }

    fn motion(&self, name: &str) -> Result<&Rc<Motion>, Missing> {
        let motion = self.motions.get(name);
        motion.ok_or_else(|| Missing(format!("gesture {name:?}")))
    }

    /// Starts with a face, without any way to get there.
    pub fn begin(&mut self, face: Face) {
        self.mood = face;
        self.face.play(self.faces[&face].clone(), 1.0, Some(0.0));
    }

    /// Says something, or only makes a face and a gesture.
    pub fn speak(&mut self, face: Face, cue: Option<Cue>, text: &str) {
        self.speech.say(text);
        let lasts = self.speech.lasts();
        if cue != Some(Cue::Poke) {
            // Looks at whoever listens.
            self.focus.at = Vec2::ZERO;
            self.focus.wait = (1.25 / self.style.tempo).max(lasts + 0.45);
            self.attentive = 0.0;
        }
        self.scene.stop(0.45);
        self.director.quiet(lasts, &mut self.chance);
        if cue == Some(Cue::Win) {
            self.director.win();
            // The scene can begin with a face of its own.
            let first = self
                .director
                .scene
                .as_ref()
                .and_then(|scene| scene.coming());
            if first.is_some_and(|(at, _)| at <= 0.0) {
                return;
            }
        }
        self.react(face);
        let name = cue.and_then(|cue| self.cues.get(&cue)).cloned();
        self.act(name.as_deref(), 1.0, false);
    }

    /// Only says something, without any movement.
    pub fn say(&mut self, text: &str) {
        self.speech.say(text);
    }

    /// Lets nothing but the words go on.
    pub fn talk(&mut self, seconds: f32) {
        self.speech.step(seconds, 1.0, 0.0, &mut Dials::default());
    }

    /// Goes on with the words of somebody else.
    pub fn repeat(&mut self, other: &Self) {
        self.speech = other.speech.clone();
    }

    /// Begins with a face and a gesture, to be looked at in one moment. Returns
    /// how many seconds it takes until then.
    pub fn strike(&mut self, face: Face, cue: Option<Cue>) -> f32 {
        self.react(face);
        if face == Face::Laugh {
            let shut = Clip::pose([(Dial::Joy, 1.0)], FADE);
            self.laugh.play(Rc::new(shut), 1.0, None);
        }
        let motion = cue.and_then(|cue| self.motions.get(self.cues.get(&cue)?));
        let best = motion.map_or(SETTLED, |motion| motion.still);
        let name = motion.map(|motion| motion.name.clone());
        self.act(name.as_deref(), 1.0, false);
        // Eyes are open, and look at whoever looks.
        self.blink.hold(f32::INFINITY);
        self.focus.wait = f32::INFINITY;
        let seconds = best / self.style.tempo;
        if face == Face::Sad {
            // By then, a tear is halfway down.
            self.crying = 1.0 - seconds;
        }
        seconds
    }

    /// Plays one of the pastimes right now.
    pub fn idle(&mut self, index: usize) {
        self.director.idle(index);
    }

    /// Looks somewhere for a while, from -1 to 1 each way.
    pub fn look(&mut self, at: Vec2, seconds: f32) {
        if self.director.attend(at) {
            self.scene.stop(0.45);
            self.react(Face::Smile);
            self.act(None, 0.0, false);
        }
        self.focus.at = at;
        self.focus.wait = seconds;
        self.attentive = seconds;
    }

    /// Hears something on one side.
    pub const fn hear(&mut self, side: f32) {
        self.ears.hear(side.signum(), 1.0, false);
    }

    /// How much of the text can be seen by now
    pub fn said(&self) -> u32 {
        self.speech.said()
    }

    fn react(&mut self, face: Face) {
        if face == Face::Sad {
            self.crying = 0.0;
        }
        // A laugh that goes on doesn't open its eyes in between.
        if face != Face::Laugh {
            self.laugh.stop(0.12);
        } else if (self.mood != Face::Laugh || self.dials[Dial::Joy] <= 0.0)
            && let Some(motion) = self.motions.get(LAUGH)
        {
            self.laugh.play(motion.clip.clone(), 1.0, None);
        }
        if face != self.mood {
            // Surprise keeps the eyes open. Anything quiet begins with a blink.
            match face {
                Face::Calm | Face::Sad | Face::Serious => self.blink.now(),
                _ => {
                    let seconds = self.chance.between(1.15, 2.55);
                    self.blink.later(seconds);
                }
            }
        }
        self.face.play(self.faces[&face].clone(), 1.0, None);
        self.mood = face;
    }

    /// Makes a gesture, or stops with all of them. One that goes on within a
    /// scene lets the hands finish what they do.
    fn act(&mut self, name: Option<&str>, weight: f32, goes_on: bool) {
        let motion = name.and_then(|name| self.motions.get(name)).cloned();
        if let Some(motion) = &motion {
            if motion.accent && goes_on {
                self.accent.play(motion.clip.clone(), 1.0, None);
                return;
            }
            if self.hands.is_starting(motion) {
                return;
            }
        }
        if !goes_on {
            self.accent.stop(0.12);
        }
        if motion.is_some() && !self.ears.is_busy() {
            let x = self.focus.at.x;
            let side = if x.abs() > 0.18 {
                x.signum()
            } else {
                self.style.side.sign()
            };
            let twice = self.chance.roll() < 0.2;
            self.ears.hear(side, self.chance.between(0.73, 1.1), twice);
            self.rustle = self.chance.between(2.0, 5.2);
        }
        let play = motion.map(|motion| Play {
            motion,
            weight,
            fade: goes_on.then_some(0.22),
        });
        let only_body = play.as_ref().is_some_and(|play| play.motion.hand.is_none());
        let now = if goes_on && only_body {
            play
        } else {
            self.hands.play(play, self.dials[Dial::Book] > 0.0)
        };
        match now {
            Some(play) => self
                .gesture
                .play(play.motion.clip.clone(), play.weight, play.fade),
            None => self.gesture.stop(0.18),
        }
    }

    /// One that is there from the beginning ends whatever was going on.
    fn follow(&mut self, at: f32, beat: &Beat) {
        let opens = at <= 0.0;
        if opens || beat.face != self.mood {
            self.react(beat.face);
        }
        if opens || beat.gesture.is_some() {
            self.act(beat.gesture.as_deref(), beat.weight, !opens);
        }
    }

    /// Goes on with the scene, or lets whatever is left of it disappear.
    fn play(&mut self, seconds: f32) {
        let free = self.hands.are_down();
        for (at, beat) in self.director.step(seconds, free, &mut self.chance) {
            self.follow(at, &beat);
        }
        if let Some(scene) = self.director.begun() {
            let clip = Clip::new(&scene.take.dials, scene.take.lasts, 0.0);
            self.scene.play(Rc::new(clip), 1.0, Some(0.0));
            self.shows.push(Show::new(scene.take.clone()));
        }
        // A take can play again before its previous props have left.
        // Only the most recent instance follows the director's clock.
        let mut shows = self.shows.iter_mut();
        if let Some(scene) = &self.director.scene
            && let Some(current) = shows.next_back()
        {
            current.time = scene.time;
        }
        for show in shows {
            show.leave(seconds);
        }
        self.shows
            .retain(|show| show.left > 0.0 && show.time < show.take.lasts);
    }

    /// Lets time pass, for at most one step of a spring.
    pub fn step(&mut self, seconds: f32) {
        let Style {
            tempo,
            energy,
            side,
            ..
        } = self.style;
        let sign = side.sign();
        self.time += seconds;
        self.play(seconds);
        let silent = self.speech.time() > (self.speech.lasts() + 0.82).max(1.8);
        if self.director.scene.is_none() && silent && self.mood != Face::Smile {
            self.react(Face::Smile);
        }

        let mut dials = Dials::default();
        let own = seconds * tempo;
        for layer in [
            &mut self.face,
            &mut self.gesture,
            &mut self.laugh,
            &mut self.accent,
        ] {
            layer.step(own, &mut dials);
        }
        let pace = self.director.scene.as_ref().map_or(1.0, |scene| scene.pace);
        self.scene.step(seconds * pace, &mut dials);
        dials.limit(Dial::Wink, 0.0, 1.0);
        if let Some(play) = self.hands.step(seconds, &mut dials) {
            self.gesture
                .play(play.motion.clip.clone(), play.weight, play.fade);
        }
        self.rustle -= own;
        if self.rustle <= 0.0 {
            let side = self.chance.side();
            let twice = self.chance.roll() < 0.36;
            self.ears.hear(side, self.chance.between(0.83, 1.05), twice);
            self.rustle = self.chance.between(2.8, 7.1);
        }
        self.ears.step(own, &mut dials);

        let chance = self.chance.roll();
        let stress = self.speech.step(seconds, tempo, chance, &mut dials);
        let lines = self.lines;
        if self.poses {
            dials[Dial::Smile] = 0.0;
        } else {
            speech::close(&mut dials, |face| lines[face as usize]);
        }

        // A tear falls to its end, whatever happens in the meantime.
        self.crying = (self.crying + seconds).min(TEAR);
        if self.crying < TEAR {
            let held = smooth(0.0, 0.83, self.crying);
            dials[Dial::Tear] = 0.32 * held + 0.68 * smooth(0.83, TEAR, self.crying);
        }

        dials[Dial::Lift] = ((dials[Dial::Lift] + 0.18 * stress) * energy).clamp(-1.0, 1.0);
        self.show(own, stress, &mut dials);
        self.gaze(seconds, stress, &mut dials);
        let beat = self.time * tempo;
        dials[Dial::Breath] = (1.5 * beat + 0.3 * (0.64 * beat).sin()).sin();
        dials[Dial::Wind] = 0.6 * (1.1 * self.time).sin() + 0.4 * (1.9 * self.time + 1.0).sin();
        dials[Dial::Quirk] = (0.65 * dials[Dial::Quirk] + sign * dials[Dial::Ask]).clamp(-1.0, 1.0);
        dials[Dial::Slant] *= energy;
        let blush = dials[Dial::Blush] * (0.5 + 0.55 * energy);
        dials[Dial::Blush] = blush.clamp(0.0, 1.0);
        self.dials = dials;
    }

    /// Lids and brows
    fn show(&mut self, own: f32, stress: f32, dials: &mut Dials) {
        let Style {
            tempo,
            energy,
            side,
            lids,
            joy,
        } = self.style;
        if let Some(scene) = &self.director.scene {
            // Nobody blinks at the best moment.
            let winks = (scene.coming()).is_some_and(|(wait, beat)| {
                wait < 0.32
                    && beat
                        .gesture
                        .as_deref()
                        .is_some_and(|name| self.is_accent(name))
            });
            if scene.shut > 0.6 || dials[Dial::Wink] > 0.05 || winks {
                self.blink.hold(1.35);
            } else if scene.won && self.blink.is_near() {
                let seconds = scene.left() * tempo + self.chance.between(0.53, 1.43);
                self.blink.hold(seconds);
            }
        }
        let shut = self.blink.step(own, &mut self.chance);
        let brow = (dials[Dial::Brow] + dials[Dial::Arch]) * energy + 0.16 * stress - 0.17 * shut;
        dials[Dial::Brow] = brow.clamp(-1.0, 1.3);
        let asleep = self.director.scene.as_ref().map_or(0.0, |scene| scene.shut);
        let asleep = self.lids.to(asleep, own / tempo);
        let both = shut.max(joy * dials[Dial::Joy]).max(asleep);
        let relaxed = lids + energy * dials[Dial::Squint] - 0.13 * dials[Dial::Brow];
        let relaxed = relaxed.clamp(-0.21, 0.72);
        for (at, dial) in [(Side::Left, Dial::LidLeft), (Side::Right, Dial::LidRight)] {
            let much = if at == side {
                both.max(dials[Dial::Wink])
            } else {
                both
            };
            dials[dial] = much + (1.0 - much) * relaxed;
        }
    }

    fn is_accent(&self, name: &str) -> bool {
        self.motions.get(name).is_some_and(|motion| motion.accent)
    }

    /// Eyes and head
    fn gaze(&mut self, seconds: f32, stress: f32, dials: &mut Dials) {
        let Style {
            tempo,
            energy,
            side,
            ..
        } = self.style;
        let sign = side.sign();
        self.attentive -= seconds;
        let scene = self.director.scene.as_ref();
        if scene.is_some() && self.attentive <= 0.0 {
            self.focus.at = Vec2::ZERO;
            self.focus.wait = 1.0;
        }
        self.focus.step(seconds, tempo, &mut self.chance);
        let down = dials[Dial::Down];
        let mut at = self.focus.at
            + vec2(
                sign * energy * dials[Dial::Glance] - 0.27 * down,
                0.39 * down + 0.4 * dials[Dial::Dip],
            );
        at = vec2(at.x.clamp(-1.0, 1.0), at.y.clamp(-1.0, 1.0));
        // The chin goes along with a long look.
        let follow = scene.map_or(0.0, |scene| {
            at = at.towards(scene.look, scene.weight);
            scene.weight * (0.045 * scene.look.x - 0.026 * sign * scene.look.y)
        });
        let beat = self.time * tempo;
        let nod = dials[Dial::Nod] + dials[Dial::Dip] + 0.16 * stress;
        let tilt = follow + 0.58 * dials[Dial::Tilt] - 1.15 * sign * dials[Dial::Cant]
            + 0.016 * (0.84 * beat).sin();
        let lean = 0.28 * (0.69 * beat).sin() + 1.3 * sign * dials[Dial::Shift];
        let body = [
            0.19 * down + energy * nod,
            energy * tilt - 0.023 * dials[Dial::Lift],
            energy * lean,
        ];
        self.gaze.step(seconds, at, body, dials);
    }
}

/// The gesture that shuts the eyes while somebody laughs
const LAUGH: &str = "laugh";
