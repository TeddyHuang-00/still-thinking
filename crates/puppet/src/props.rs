//! Small pictures that fly, grow, wave and fade around the host.

use std::{collections::HashMap, f32::consts::TAU};

use crate::{
    acting::{Prop, Stop, Wave},
    draw::Drawing,
    keys::through,
    math::{Rect, Vec2, vec2},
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
    for (index, show) in shows.iter().enumerate() {
        for prop in show.take.props.iter().filter(|prop| prop.behind == behind) {
            // It is only there once.
            let uses = |later: &&Show| later.take.props.iter().any(|p| p.tile == prop.tile);
            let used = shows[index + 1..].iter().find(uses);
            let left = show.left * (1.0 - used.map_or(0.0, |later| later.left));
            if let Some(tile) = sheets.props.tiles.get(&prop.tile) {
                let picture = Picture {
                    prop,
                    tile: *tile,
                    sheet: sheets.props.size,
                    scale: around.span / sheets.detail,
                };
                let stops = prop.path.list().iter();
                let path = stops.map(|(at, stop)| Some((*at, around.find(stop, skeleton)?)));
                if let Some(path) = path.collect::<Option<Vec<_>>>() {
                    picture.draw(&path, show.time, left, drawing);
                }
            }
        }
    }
}

struct Picture<'a> {
    prop: &'a Prop,
    tile: Rect,
    sheet: Vec2,
    scale: f32,
}

impl Picture<'_> {
    fn draw(&self, path: &[(f32, Vec2)], time: f32, left: f32, drawing: &mut Drawing) {
        let prop = self.prop;
        let (Some(first), Some(last)) = (path.first(), path.last()) else {
            return;
        };
        // Something that never moves is there all the time.
        if path.len() > 1 && !(first.0..=last.0).contains(&time) {
            return;
        }
        let size = prop.size.at_or(1.0, time) * self.scale;
        let fade = prop.fade.at_or(1.0, time).clamp(0.0, 1.0) * left;
        let part = prop.part.at_or(1.0, time).clamp(0.0, 1.0);
        if size <= 0.0 || fade <= 0.0 || part <= 0.0 {
            return;
        }
        if prop.trail > 0.0 {
            return self.streak(path, time, size, fade, drawing);
        }
        let (frame, wide) = self.frame(time);
        let place = through(path, time);
        let turn = prop.turn.at(time);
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
