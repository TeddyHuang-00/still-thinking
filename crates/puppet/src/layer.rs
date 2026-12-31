//! Gestures on top of each other. Whatever is played adds to what is below, and
//! begins from wherever the last one was interrupted.

use std::{collections::HashMap, rc::Rc};

use crate::{
    dial::{Dial, Dials},
    keys::Curve,
    math::{mix, smooth},
};

/// Something to be played
#[derive(Clone, Debug)]
pub struct Clip {
    curves: Vec<(Dial, Curve)>,
    lasts: f32,
    /// How long it takes to come and to go
    fade: f32,
}

impl Clip {
    /// Every curve starts and ends at rest.
    pub fn new(curves: &HashMap<Dial, Curve>, lasts: f32, fade: f32) -> Self {
        let rested = |curve: &Curve| {
            let mut curve = curve.clone();
            curve.begin();
            curve.finish(lasts);
            curve
        };
        let curves = curves.iter();
        Self {
            curves: curves.map(|(&dial, curve)| (dial, rested(curve))).collect(),
            lasts,
            fade,
        }
    }

    /// One that stays until something else is played
    pub fn pose(dials: impl IntoIterator<Item = (Dial, f32)>, fade: f32) -> Self {
        let curves = dials.into_iter();
        Self {
            curves: curves
                .map(|(dial, value)| (dial, Curve::constant(value)))
                .collect(),
            lasts: f32::INFINITY,
            fade,
        }
    }
}

/// How long something goes on after it is interrupted, in seconds
const DRIFT: f32 = 0.05;

#[derive(Clone, Debug, Default)]
pub struct Layer {
    clip: Option<Rc<Clip>>,
    weight: f32,
    fade: f32,
    time: f32,
    /// Where everything was when this began, and where it is
    from: Dials,
    now: Dials,
    /// How fast it still goes on from there, and how fast it goes now
    drift: Dials,
    speed: Dials,
    /// Whether there is nothing left to do
    done: bool,
}

impl Layer {
    pub fn play(&mut self, clip: Rc<Clip>, weight: f32, fade: Option<f32>) {
        let fade = fade.unwrap_or(clip.fade);
        self.change(Some(clip), weight, fade);
    }

    pub fn stop(&mut self, fade: f32) {
        self.change(None, 0.0, fade);
    }

    fn change(&mut self, clip: Option<Rc<Clip>>, weight: f32, fade: f32) {
        *self = Self {
            clip,
            weight,
            fade,
            time: 0.0,
            from: self.now,
            now: self.now,
            drift: self.speed,
            speed: self.speed,
            done: false,
        };
    }

    /// Lets time pass, and adds what is played to the dials.
    pub fn step(&mut self, seconds: f32, dials: &mut Dials) {
        if self.done {
            return;
        }
        self.time += seconds;
        let mut target = Dials::default();
        let lasts = self.clip.as_ref().map_or(self.fade, |clip| clip.lasts);
        self.done = self.time >= lasts;
        if self.done {
            self.now = target;
            self.speed = target;
            return;
        }
        if let Some(clip) = &self.clip {
            let weight = self.weight * self.fades(lasts - self.time);
            for (dial, curve) in &clip.curves {
                target[*dial] = weight * curve.at(self.time);
            }
        }
        // Something that is interrupted slows down before it follows.
        let slower = (-seconds / DRIFT).exp();
        for (from, drift) in self.from.values_mut().zip(self.drift.values_mut()) {
            *from += *drift * seconds;
            *drift *= slower;
        }
        let part = self.fades(self.time);
        let before = self.now;
        let values = self.now.values_mut().zip(self.from.values());
        for (((now, from), target), dial) in values.zip(target.values()).zip(dials.values_mut()) {
            *now = mix(from, target, part);
            *dial += *now;
        }
        if seconds > 0.0 {
            let ways = self.now.values().zip(before.values());
            for (speed, (now, before)) in self.speed.values_mut().zip(ways) {
                *speed = (now - before) / seconds;
            }
        }
    }

    /// How much is there that long after the start, or before the end
    fn fades(&self, seconds: f32) -> f32 {
        if seconds < self.fade {
            smooth(0.0, self.fade, seconds)
        } else {
            1.0
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn nod() -> Rc<Clip> {
        let curves = HashMap::from([(Dial::Dip, Curve::constant(1.0))]);
        Rc::new(Clip::new(&curves, 1.0, 0.1))
    }

    fn step(layer: &mut Layer, seconds: f32) -> f32 {
        let mut dials = Dials::default();
        layer.step(seconds, &mut dials);
        dials[Dial::Dip]
    }

    #[test]
    fn something_without_a_fade_is_there_at_once() {
        let curves = HashMap::from([(Dial::Book, Curve::constant(1.0))]);
        let mut layer = Layer::default();
        layer.play(Rc::new(Clip::new(&curves, 1.0, 0.0)), 1.0, None);
        let mut dials = Dials::default();
        layer.step(0.1, &mut dials);
        assert!(dials[Dial::Book] > 0.9);
    }

    #[test]
    fn an_interruption_starts_where_things_are() {
        let mut layer = Layer::default();
        layer.play(nod(), 1.0, None);
        let before = step(&mut layer, 0.5);
        assert!(before > 0.4);
        layer.stop(0.2);
        let after = step(&mut layer, 0.001);
        assert!((before - after).abs() < 0.01);
        assert_eq!(step(&mut layer, 0.3), 0.0);
    }

    #[test]
    fn an_interruption_slows_down_and_does_not_stop() {
        let mut layer = Layer::default();
        let curves = HashMap::from([(Dial::Dip, Curve::from([(0.0, 0.0), (0.5, 1.0)]))]);
        layer.play(Rc::new(Clip::new(&curves, 1.0, 0.0)), 1.0, None);
        let start = step(&mut layer, 0.25);
        let before = step(&mut layer, 0.002) - start;
        layer.stop(0.3);
        let middle = step(&mut layer, 0.002);
        let after = middle - start - before;
        assert!(after > 0.8 * before && after < before, "{before} {after}");
        assert_eq!(step(&mut layer, 0.4), 0.0);
    }

    #[test]
    fn everything_ends_at_rest() {
        let mut layer = Layer::default();
        layer.play(nod(), 0.7, None);
        assert!(step(&mut layer, 0.999) < 0.01);
        assert_eq!(step(&mut layer, 0.1), 0.0);
        assert_eq!(step(&mut layer, 0.1), 0.0);
    }
}
