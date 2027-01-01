//! Small pictures that fly, grow, wave and fade around the host.

use std::{collections::HashMap, f32::consts::TAU};

use crate::{
    acting::{Prop, Stop, Wave},
    draw::Drawing,
    keys::through,
    math::{Rect, Vec2, mix, smooth, vec2},
    perform::Show,
    rig::Sheets,
    skeleton::Skeleton,
};

/// How finely something is divided that bends
const BENDS: usize = 10;

/// What props can be fastened to
#[derive(Debug, Default)]
pub struct Surroundings {
    /// The middle between the eyes, the distance between them, and how far away
    /// something is that is beside the host
    pub centre: Vec2,
    pub span: f32,
    pub beside: f32,
    /// Things in the room that have a name
    pub places: HashMap<String, Vec2>,
}

impl Surroundings {
    /// Nothing, if it is fastened to something that this room doesn't have
    fn find(&self, stop: &Stop, skeleton: &Skeleton) -> Option<Vec2> {
        let shift = vec2(stop.0, stop.1) * self.span;
        let Some(name) = &stop.2 else {
            return Some(self.centre + vec2(shift.x * self.beside, shift.y));
        };
        let (name, tip) = name
            .strip_suffix(".tip")
            .map_or((name.as_str(), false), |name| (name, true));
        let mark = skeleton.marks.get(name);
        let mark = mark.map(|mark| skeleton.find(mark, tip));
        let place = || self.places.get(name).copied();
        mark.or_else(place).map(|there| there + shift)
    }

    fn path(&self, prop: &Prop, skeleton: &Skeleton) -> Option<Vec<(f32, Vec2)>> {
        prop.path
            .list()
            .iter()
            .map(|(at, stop)| self.find(stop, skeleton).map(|point| (*at, point)))
            .collect()
    }

    /// Work back from the newest flight. An earlier one steers into it,
    /// or back to the dock if nothing else has taken off yet.
    fn flight<'a>(
        &self,
        dock: &'a Prop,
        scenes: &'a [Show],
        skeleton: &Skeleton,
    ) -> Option<(&'a Prop, f32, Pose)> {
        let name = dock.flies_as.as_ref()?;
        let (_, stop) = dock.path.list().first()?;
        let home = self.find(stop, skeleton)?;
        let mut sprite = (dock, 0.0, Pose::at(dock, home, 0.0));
        for show in scenes.iter().rev() {
            let Some(prop) = show.take.props.iter().find(|prop| &prop.tile == name) else {
                continue;
            };
            let stops = prop.path.list();
            let (start, end) = (stops.first()?.0, stops.last()?.0);
            // A scene cut before launch never sends its courier out.
            if show.cut.unwrap_or(show.time) < start || show.time >= end {
                continue;
            }
            let path = self.path(prop, skeleton)?;
            let mut pose = Pose::at(prop, through(&path, show.time), show.time);
            if let Some(cut) = show.cut {
                // Land by the end of the flight, even for a very late cut.
                let left = show.left.min((end - show.time) / (end - cut));
                pose = pose.approach(sprite.2, &path, smooth(1.0, 0.0, left));
            }
            sprite = (prop, show.time, pose);
        }
        Some(sprite)
    }
}

#[derive(Clone, Copy)]
struct Pose {
    place: Vec2,
    turn: f32,
    size: f32,
}

impl Pose {
    fn at(prop: &Prop, place: Vec2, time: f32) -> Self {
        Self {
            place,
            turn: prop.turn.at(time),
            size: prop.size.at_or(1.0, time),
        }
    }

    fn approach(self, next: Self, path: &[(f32, Vec2)], t: f32) -> Self {
        // Keep the control point of the return arc below the highest stop.
        let (from, to) = (self.place, next.place);
        let top = path.iter().fold(from.y.min(to.y), |y, (_, at)| y.min(at.y));
        let room = (from.y - top) + (to.y - top);
        let rise = (to.x - from.x).abs().min(room) * t * (1.0 - t);
        Self {
            place: from.towards(to, t) - vec2(0.0, rise),
            turn: mix(self.turn, next.turn, t),
            size: mix(self.size, next.size, t),
        }
    }
}

/// Draws either what is behind the host, or what is in front.
pub fn show(
    shows: &[Show],
    behind: bool,
    around: &Surroundings,
    skeleton: &Skeleton,
    sheets: &Sheets,
    drawing: &mut Drawing,
) {
    let Some((rest, scenes)) = shows.split_first() else {
        return;
    };
    let docks = || rest.take.props.iter().filter(|p| p.flies_as.is_some());
    for (index, show) in shows.iter().enumerate() {
        for prop in show.take.props.iter().filter(|prop| prop.behind == behind) {
            if prop.flies_as.is_some() || docks().any(|p| p.flies_as.as_ref() == Some(&prop.tile)) {
                continue;
            }
            // It is only there once.
            let uses = |later: &&Show| later.take.props.iter().any(|p| p.tile == prop.tile);
            let used = shows[index + 1..].iter().find(uses);
            let left = show.left * (1.0 - used.map_or(0.0, |later| later.left));
            if let Some(picture) = Picture::new(prop, sheets, around)
                && let Some(path) = around.path(prop, skeleton)
            {
                picture.draw(&path, show.time, left, drawing);
            }
        }
    }
    // One solid sprite, in front of its trail.
    for dock in docks().filter(|dock| dock.behind == behind) {
        if let Some((prop, time, pose)) = around.flight(dock, scenes, skeleton)
            && let Some(picture) = Picture::new(prop, sheets, around)
        {
            picture.sprite(pose, time, 1.0, 1.0, drawing);
        }
    }
}

struct Picture<'a> {
    prop: &'a Prop,
    tile: Rect,
    sheet: Vec2,
    scale: f32,
}

impl<'a> Picture<'a> {
    fn new(prop: &'a Prop, sheets: &Sheets, around: &Surroundings) -> Option<Self> {
        let tile = *sheets.props.tiles.get(&prop.tile)?;
        Some(Self {
            prop,
            tile,
            sheet: sheets.props.size,
            scale: around.span / sheets.detail,
        })
    }

    fn draw(&self, path: &[(f32, Vec2)], time: f32, left: f32, drawing: &mut Drawing) {
        let prop = self.prop;
        let (Some(first), Some(last)) = (path.first(), path.last()) else {
            return;
        };
        // Something that never moves is there all the time.
        if path.len() > 1 && !(first.0..=last.0).contains(&time) {
            return;
        }
        let fade = prop.fade.at_or(1.0, time).clamp(0.0, 1.0) * left;
        let part = prop.part.at_or(1.0, time).clamp(0.0, 1.0);
        if fade <= 0.0 || part <= 0.0 {
            return;
        }
        if prop.trail > 0.0 {
            let size = prop.size.at_or(1.0, time) * self.scale;
            if size > 0.0 {
                self.streak(path, time, size, fade, drawing);
            }
            return;
        }
        let pose = Pose::at(prop, through(path, time), time);
        if pose.size > 0.0 {
            self.sprite(pose, time, fade, part, drawing);
        }
    }

    fn sprite(&self, pose: Pose, time: f32, fade: f32, part: f32, drawing: &mut Drawing) {
        let prop = self.prop;
        let (frame, wide) = self.frame(time);
        let Pose { place, turn, size } = pose;
        let size = size * self.scale;
        let half = vec2(wide, self.tile.size.y) * (0.5 * size);
        // It comes from the left, or its top looks out from below.
        let [right, bottom] = if prop.peeks { [1.0, part] } else { [part, 1.0] };
        let columns = if prop.wave.is_some() { BENDS } else { 1 };
        let mirror = if prop.flip { -1.0 } else { 1.0 };
        let corner = |u: f32, v: f32| {
            let wave = prop
                .wave
                .map_or(0.0, |wave| wave.at(u, time) * self.tile.size.y * size);
            // What peeks stands on the line that it comes from.
            let down = if prop.peeks { v - part } else { v - 0.5 } * 2.0 * half.y;
            let way = vec2((u - 0.5) * 2.0 * half.x * mirror, down + wave);
            place + way.turned(turn)
        };
        let texture = |u: f32, v: f32| self.texture(frame + u * wide, v);
        for column in 0..columns {
            let [from, to] = [column, column + 1].map(|at| right * at as f32 / columns as f32);
            let corners = [(from, 0.0), (to, 0.0), (from, bottom), (to, bottom)];
            drawing.square(
                corners.map(|(u, v)| corner(u, v)),
                corners.map(|(u, v)| texture(u, v)),
                fade,
            );
        }
    }

    /// The left edge of the current frame in the tile, and how wide it is
    fn frame(&self, time: f32) -> (f32, f32) {
        self.prop
            .frames
            .map_or((0.0, self.tile.size.x), |(count, rate)| {
                let wide = self.tile.size.x / count as f32;
                let frame = (time * rate) as u32 % count;
                (frame as f32 * wide, wide)
            })
    }

    fn texture(&self, x: f32, v: f32) -> Vec2 {
        let at = self.tile.at + vec2(x, v * self.tile.size.y);
        vec2(at.x / self.sheet.x, at.y / self.sheet.y)
    }

    /// Follows its own way, with the right end of the tile in front.
    fn streak(&self, path: &[(f32, Vec2)], time: f32, size: f32, fade: f32, drawing: &mut Drawing) {
        let at = |part: f32| through(path, time - self.prop.trail * (1.0 - part));
        let half = 0.5 * size * self.tile.size.y;
        let edge = |part: f32| {
            let way = at(part + 0.02) - at(part - 0.02);
            let across = vec2(way.y, -way.x) * (half / way.length().max(0.001));
            (at(part) + across, at(part) - across)
        };
        for bend in 0..BENDS {
            let [from, to] = [bend, bend + 1].map(|at| at as f32 / BENDS as f32);
            let ((a, c), (b, d)) = (edge(from), edge(to));
            let texture = |u: f32, v: f32| self.texture(u * self.tile.size.x, v);
            let places = [
                texture(from, 0.0),
                texture(to, 0.0),
                texture(from, 1.0),
                texture(to, 1.0),
            ];
            drawing.square([a, b, c, d], places, fade);
        }
    }
}

impl Wave {
    fn at(&self, u: f32, time: f32) -> f32 {
        self.by * u * (TAU * (self.rate * time - self.count * u)).sin()
    }
}

#[cfg(test)]
mod tests {
    use std::rc::Rc;

    use super::*;
    use crate::acting::Take;

    #[test]
    fn a_flight_can_be_cancelled_or_diverted() {
        let dock = serde_json::from_str(
            r#"{"tile":"parked","fliesAs":"air","path":{"0":[0,0]},"size":{"0":0.5}}"#,
        )
        .unwrap();
        let air =
            serde_json::from_str(r#"{"tile":"air","path":{"0.15":[0,0],"1":[8,2],"2":[0,0]}}"#)
                .unwrap();
        let take = Rc::new(Take {
            props: vec![air],
            ..Take::default()
        });
        let room = Surroundings {
            span: 1.0,
            beside: 1.0,
            ..Surroundings::default()
        };
        let scene = |time, cut, left| Show {
            time,
            cut,
            left,
            take: take.clone(),
        };
        let sample = |shows: &[Show]| {
            let (_, _, pose) = room.flight(&dock, shows, &Skeleton::default()).unwrap();
            (pose.place, pose.size)
        };
        let parked = (Vec2::ZERO, 0.5);
        let high = (vec2(8.0, 2.0), 1.0);
        let next = || scene(1.0, None, 1.0);
        assert_eq!(sample(&[scene(0.3, Some(0.1), 0.5)]), parked);
        assert_eq!(sample(&[next()]), high);
        assert_eq!(
            sample(&[scene(1.0, Some(0.8), 0.5)]),
            (vec2(4.0, 0.5), 0.75)
        );
        assert_eq!(sample(&[scene(2.0, None, 1.0)]), parked);
        assert_eq!(sample(&[scene(1.0, Some(0.8), 0.5), next()]), high);
        // The old path can end before the usual time to hand over is up.
        let (place, _) = sample(&[scene(1.999, Some(1.8), 0.5), next()]);
        assert!((place.x - high.0.x).abs() < 0.001);
    }
}
