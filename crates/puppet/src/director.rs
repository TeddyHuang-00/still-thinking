//! Decides what somebody does when nobody talks to them.

use std::rc::Rc;

use crate::{
    acting::{Acting, Beat, Look, Take},
    chance::Chance,
    dial::Face,
    keys::Keys,
    math::{Vec2, mix, smooth, vec2},
};

/// A little scene that is being played
#[derive(Clone, Debug)]
pub struct Scene {
    pub take: Rc<Take>,
    pub time: f32,
    /// Whether it was won, so it can't be interrupted by a glance
    pub won: bool,
    /// The next beat
    next: usize,
    /// How fast it goes, and how far the eyes move
    pub pace: f32,
    range: f32,
    /// Where to look, how much that matters, and how far the eyes are shut
    pub look: Vec2,
    pub weight: f32,
    pub shut: f32,
}

impl Scene {
    const fn new(take: Rc<Take>, won: bool, [pace, range]: [f32; 2]) -> Self {
        Self {
            take,
            time: 0.0,
            won,
            next: 0,
            pace,
            range,
            look: Vec2::ZERO,
            weight: 0.0,
            shut: 0.0,
        }
    }

    /// The seconds until the next beat, and the beat
    pub fn coming(&self) -> Option<(f32, &Beat)> {
        let (at, beat) = self.take.beats.list().get(self.next)?;
        Some((at - self.time, beat))
    }

    /// How long it still lasts
    pub fn left(&self) -> f32 {
        self.take.lasts - self.time
    }

    fn step(&mut self, seconds: f32) {
        self.time += seconds * self.pace;
        let (time, lasts) = (self.time, self.take.lasts);
        let here = (0.0, Look::default());
        let (before, after) = self.take.looks.around(time);
        let (from, before) = *before.unwrap_or(&here);
        let (to, after) = after.copied().unwrap_or((from + 1.0, before));
        let part = smooth(from, to, time);
        let look = vec2(before.0, before.1).towards(vec2(after.0, after.1), part);
        self.look = look * self.range;
        self.shut = mix(before.2, after.2, part);
        self.weight = smooth(0.0, 0.22, time) * smooth(lasts, lasts - 0.45, time);
    }
}

#[derive(Clone, Debug)]
pub struct Director {
    pub scene: Option<Scene>,
    /// Whether it has only just begun
    fresh: bool,
    idles: Vec<Rc<Take>>,
    win: Rc<Take>,
    rest: String,
    lively: bool,
    tempo: f32,
    /// Seconds until the next idea, and what the last one was
    wait: f32,
    last: usize,
    /// Where somebody pointed at last
    seen: Option<Vec2>,
}

impl Director {
    pub fn new(acting: &Acting, chance: &mut Chance) -> Self {
        let mut director = Self {
            scene: None,
            fresh: false,
            idles: acting.idles.iter().cloned().map(Rc::new).collect(),
            win: Rc::new(acting.win.clone()),
            rest: acting.rest.clone(),
            lively: acting.energy > 1.0,
            tempo: acting.tempo,
            wait: 0.0,
            last: usize::MAX,
            seen: None,
        };
        director.wait = director.pause(chance);
        director
    }

    fn pause(&self, chance: &mut Chance) -> f32 {
        chance.between(7.5, 14.0) / self.tempo
    }

    /// Something was said, so everything else has to wait.
    pub fn quiet(&mut self, seconds: f32, chance: &mut Chance) {
        self.scene = None;
        self.wait = seconds + self.pause(chance);
    }

    fn play(&mut self, scene: Scene) {
        self.scene = Some(scene);
        self.fresh = true;
    }

    /// The scene that has begun since the last time, if there is one
    pub fn begun(&mut self) -> Option<&Scene> {
        self.scene
            .as_ref()
            .filter(|_| std::mem::take(&mut self.fresh))
    }

    pub fn win(&mut self) {
        self.play(Scene::new(self.win.clone(), true, [1.0; 2]));
    }

    /// Plays one of the pastimes.
    pub fn idle(&mut self, index: usize) {
        if let Some(take) = self.idles.get(index) {
            self.play(Scene::new(take.clone(), false, [1.0; 2]));
        }
    }

    /// Somebody points at something. Returns whether a scene ends by that.
    pub fn attend(&mut self, at: Vec2) -> bool {
        if at.x.abs() + at.y.abs() > 0.35 {
            self.seen = Some(at);
        }
        self.wait = self.wait.max(7.0 / self.tempo);
        self.scene.take_if(|scene| !scene.won).is_some()
    }

    /// Lets time pass, and returns all beats that are due. New scenes only
    /// begin while the hands are `free`.
    pub fn step(&mut self, seconds: f32, free: bool, chance: &mut Chance) -> Vec<(f32, Beat)> {
        if self.scene.is_none() {
            self.wait -= seconds;
            if self.wait > 0.0 || !free {
                return Vec::new();
            }
            self.begin(chance);
        }
        let Some(scene) = &mut self.scene else {
            return Vec::new();
        };
        scene.step(seconds);
        if scene.left() <= 0.0 {
            self.scene = None;
            return Vec::new();
        }
        let due = scene.take.beats.list()[scene.next..]
            .iter()
            .take_while(|(at, _)| *at <= scene.time)
            .cloned()
            .collect::<Vec<_>>();
        scene.next += due.len();
        due
    }

    /// Never does the same thing twice in a row, and sometimes only hears
    /// something.
    fn begin(&mut self, chance: &mut Chance) {
        let choices: Vec<_> = (0..=self.idles.len()).filter(|&n| n != self.last).collect();
        self.last = choices[chance.pick(choices.len())];
        let take = self.idles.get(self.last).cloned();
        let take = take.unwrap_or_else(|| Rc::new(self.distraction(chance)));
        let mood = [chance.between(0.9, 1.1), chance.between(0.89, 1.08)];
        self.play(Scene::new(take, false, mood));
        self.wait = self.pause(chance) + 6.0;
    }

    /// Follows a sound, or checks again what somebody pointed at.
    fn distraction(&mut self, chance: &mut Chance) -> Take {
        let seen = self.seen.take().filter(|_| chance.roll() < 0.62);
        let at = seen.map_or_else(
            || {
                vec2(
                    chance.side() * chance.between(0.43, 0.81),
                    chance.between(-0.46, 0.38),
                )
            },
            |at| vec2(at.x * 0.86, at.y * 0.82),
        );
        let pause = chance.between(0.69, 1.76) / self.tempo;
        let answer = match (chance.roll() < 0.5, self.lively) {
            (true, _) => &self.rest,
            (false, true) => "peek",
            (false, false) => "incline",
        };
        let sure = seen.is_some() || chance.roll() < 0.43;
        let face = if sure { Face::Calm } else { Face::Smile };
        let gesture = if seen.is_some() { "arch" } else { "listen" };
        let beat = |face, gesture: &str, weight| Beat {
            face,
            gesture: Some(gesture.to_owned()),
            weight,
        };
        Take {
            lasts: pause + 1.59,
            looks: Keys::from([
                (0.0, Look(at.x, at.y, 0.0)),
                (pause, Look(at.x * 0.82, at.y * 0.86, 0.0)),
                (pause + 0.23, Look(at.x * 0.51, at.y * 0.41, 0.0)),
                (pause + 0.73, Look::default()),
            ]),
            beats: Keys::from([
                (0.0, beat(face, gesture, chance.between(0.41, 0.71))),
                (
                    pause + 0.19,
                    beat(Face::Smile, answer, chance.between(0.38, 0.62)),
                ),
            ]),
            ..Take::default()
        }
    }
}
