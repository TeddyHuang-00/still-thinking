//! Points, affine maps and easing.

use std::ops::{Add, AddAssign, Index, IndexMut, Mul, Sub};

use serde::Deserialize;
use tsify::Tsify;

/// A point, or the way from one to another, in the units of a drawing. `y`
/// points down.
#[derive(Clone, Copy, Debug, Default, PartialEq, Deserialize, Tsify)]
#[serde(from = "[f32; 2]")]
#[tsify(type = "[number, number]")]
pub struct Vec2 {
    pub x: f32,
    pub y: f32,
}

pub const fn vec2(x: f32, y: f32) -> Vec2 {
    Vec2 { x, y }
}

impl Vec2 {
    pub const ZERO: Self = vec2(0.0, 0.0);

    pub fn length(self) -> f32 {
        self.x.hypot(self.y)
    }

    pub fn dot(self, other: Self) -> f32 {
        self.x * other.x + self.y * other.y
    }

    /// Positive if `other` lies clockwise of this, as seen on the screen.
    pub fn cross(self, other: Self) -> f32 {
        self.x * other.y - self.y * other.x
    }

    #[must_use]
    pub fn turned(self, angle: f32) -> Self {
        let (sin, cos) = angle.sin_cos();
        vec2(self.x * cos - self.y * sin, self.x * sin + self.y * cos)
    }

    #[must_use]
    pub fn towards(self, other: Self, part: f32) -> Self {
        self + (other - self) * part
    }
}

impl From<[f32; 2]> for Vec2 {
    fn from([x, y]: [f32; 2]) -> Self {
        vec2(x, y)
    }
}

impl Add for Vec2 {
    type Output = Self;
    fn add(self, other: Self) -> Self {
        vec2(self.x + other.x, self.y + other.y)
    }
}

impl AddAssign for Vec2 {
    fn add_assign(&mut self, other: Self) {
        *self = *self + other;
    }
}

impl Sub for Vec2 {
    type Output = Self;
    fn sub(self, other: Self) -> Self {
        vec2(self.x - other.x, self.y - other.y)
    }
}

impl Mul<f32> for Vec2 {
    type Output = Self;
    fn mul(self, factor: f32) -> Self {
        vec2(self.x * factor, self.y * factor)
    }
}

/// Where the two axes and the origin of a plane end up.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Affine {
    pub x: Vec2,
    pub y: Vec2,
    pub origin: Vec2,
}

impl Affine {
    pub const IDENTITY: Self = Self {
        x: vec2(1.0, 0.0),
        y: vec2(0.0, 1.0),
        origin: Vec2::ZERO,
    };

    pub fn apply(&self, point: Vec2) -> Vec2 {
        self.turn(point) + self.origin
    }

    /// The same without the shift, for directions.
    pub fn turn(&self, way: Vec2) -> Vec2 {
        self.x * way.x + self.y * way.y
    }

    /// First `inner`, and then this.
    #[must_use]
    pub fn after(&self, inner: &Self) -> Self {
        Self {
            x: self.turn(inner.x),
            y: self.turn(inner.y),
            origin: self.apply(inner.origin),
        }
    }

    pub fn angle(&self) -> f32 {
        self.x.y.atan2(self.x.x)
    }

    /// Lays one line on another. Whatever is drawn along it gets as much longer
    /// as the line does, but only `breadth` times as wide.
    pub fn lay([from, to]: [Vec2; 2], [start, end]: [Vec2; 2], breadth: f32) -> Self {
        let (old, new) = (to - from, end - start);
        let along = new * (1.0 / old.dot(old));
        let across = vec2(-new.y, new.x) * (breadth / (old.length() * new.length()));
        let x = along * old.x - across * old.y;
        let y = along * old.y + across * old.x;
        Self {
            x,
            y,
            origin: start - x * from.x - y * from.y,
        }
    }

    /// Turns and stretches around `pivot`, which ends up at `place`. Both are
    /// before this map.
    #[must_use]
    pub fn around(&self, pivot: Vec2, place: Vec2, angle: f32, stretch: Vec2) -> Self {
        let (sin, cos) = angle.sin_cos();
        let x = self.turn(vec2(cos, sin)) * stretch.x;
        let y = self.turn(vec2(-sin, cos)) * stretch.y;
        Self {
            x,
            y,
            origin: self.apply(place) - x * pivot.x - y * pivot.y,
        }
    }
}

/// Left, top, width and height
#[derive(Clone, Copy, Debug, Default, PartialEq, Deserialize, Tsify)]
#[serde(from = "[f32; 4]")]
#[tsify(type = "[number, number, number, number]")]
pub struct Rect {
    pub at: Vec2,
    pub size: Vec2,
}

impl From<[f32; 4]> for Rect {
    fn from([x, y, width, height]: [f32; 4]) -> Self {
        Self {
            at: vec2(x, y),
            size: vec2(width, height),
        }
    }
}

impl Rect {
    pub fn around(centre: Vec2, size: Vec2) -> Self {
        Self {
            at: centre - size * 0.5,
            size,
        }
    }

    pub fn end(&self) -> Vec2 {
        self.at + self.size
    }

    /// The point at these fractions of the width and the height.
    pub fn at(&self, u: f32, v: f32) -> Vec2 {
        self.at + vec2(self.size.x * u, self.size.y * v)
    }
}

/// Things that come in pairs: first the one on the left, as seen.
#[derive(Clone, Copy, Debug, Default, Deserialize, Tsify)]
pub struct Pair<T>(pub [T; 2]);

impl<T> Index<Side> for Pair<T> {
    type Output = T;
    fn index(&self, side: Side) -> &T {
        &self.0[side as usize]
    }
}

impl<T> IndexMut<Side> for Pair<T> {
    fn index_mut(&mut self, side: Side) -> &mut T {
        &mut self.0[side as usize]
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Side {
    Left,
    Right,
}

impl Side {
    pub const BOTH: [Self; 2] = [Self::Left, Self::Right];

    pub fn of(x: f32) -> Self {
        if x < 0.0 { Self::Left } else { Self::Right }
    }

    /// Where it is: -1 or 1
    pub const fn sign(self) -> f32 {
        match self {
            Self::Left => -1.0,
            Self::Right => 1.0,
        }
    }

    #[must_use]
    pub const fn other(self) -> Self {
        match self {
            Self::Left => Self::Right,
            Self::Right => Self::Left,
        }
    }
}

pub fn mix(from: f32, to: f32, part: f32) -> f32 {
    from + (to - from) * part
}

/// How far `value` is on its way, from 0 to 1. `from` may be the larger one.
pub fn ramp(from: f32, to: f32, value: f32) -> f32 {
    ((value - from) / (to - from)).clamp(0.0, 1.0)
}

/// The same, but slow at both ends.
pub fn smooth(from: f32, to: f32, value: f32) -> f32 {
    let part = ramp(from, to, value);
    part * part * (3.0 - 2.0 * part)
}

/// Comes between the first two values, and goes between the last two.
pub fn window([from, there, until, gone]: [f32; 4], value: f32) -> f32 {
    smooth(from, there, value) * smooth(gone, until, value)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_pivot_stays_in_place() {
        let parent = Affine::IDENTITY.around(vec2(3.0, 4.0), vec2(5.0, 1.0), 0.7, vec2(1.0, 1.0));
        let pivot = vec2(10.0, -2.0);
        let child = parent.around(pivot, pivot, 1.3, vec2(2.0, 0.5));
        assert!((child.apply(pivot) - parent.apply(pivot)).length() < 1e-4);
        assert!((parent.angle() - 0.7).abs() < 1e-6);
    }

    #[test]
    fn a_line_lies_on_another_and_keeps_its_sides() {
        let line = [vec2(1.0, 2.0), vec2(4.0, 6.0)];
        let place = [vec2(10.0, 0.0), vec2(10.0, 3.0)];
        let laid = Affine::lay(line, place, 0.5);
        for (point, end) in line.into_iter().zip(place) {
            assert!((laid.apply(point) - end).length() < 1e-4);
        }
        // Two units beside the line, on the side to which its left turns
        let beside = laid.apply(line[0] + vec2(-0.8, 0.6) * 2.0) - place[0];
        assert!((beside - vec2(-1.0, 0.0)).length() < 1e-4);
    }

    #[test]
    fn ramps_work_both_ways() {
        assert_eq!(ramp(2.0, 4.0, 3.0), 0.5);
        assert_eq!(ramp(4.0, 2.0, 1.0), 1.0);
        assert_eq!(smooth(0.0, 1.0, 0.5), 0.5);
        assert_eq!(window([0.0, 1.0, 2.0, 3.0], 1.5), 1.0);
        assert_eq!(window([0.0, 1.0, 2.0, 3.0], 3.5), 0.0);
    }
}
