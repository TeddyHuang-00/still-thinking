//! Values that are given for some moments, and found for all others.

use std::collections::HashMap;

use serde::{Deserialize, Deserializer, de::Error};
use tsify::{Tsify, declare};

use crate::math::{Vec2, mix, smooth};

type Key<T> = (f32, T);

/// Something for each of these moments, in seconds: `{ 0.5: … }`
#[derive(Clone, Debug, Tsify)]
#[tsify(type = "Record<number, T>")]
pub struct Keys<T>(Vec<Key<T>>);

/// A number that changes. It never goes beyond any of its values, and only
/// rests where it turns around or stays the same.
#[declare]
pub type Curve = Keys<f32>;

impl<T> Default for Keys<T> {
    fn default() -> Self {
        Self(Vec::new())
    }
}

impl<T, const COUNT: usize> From<[Key<T>; COUNT]> for Keys<T> {
    fn from(keys: [Key<T>; COUNT]) -> Self {
        Self(keys.into())
    }
}

impl<'de, T: Deserialize<'de>> Deserialize<'de> for Keys<T> {
    fn deserialize<D: Deserializer<'de>>(source: D) -> Result<Self, D::Error> {
        let mut keys = HashMap::<String, T>::deserialize(source)?
            .into_iter()
            .map(|(at, value)| Ok((at.parse().map_err(D::Error::custom)?, value)))
            .collect::<Result<Vec<Key<T>>, _>>()?;
        keys.sort_by(|(a, _), (b, _)| a.total_cmp(b));
        Ok(Self(keys))
    }
}

impl<T> Keys<T> {
    pub fn list(&self) -> &[Key<T>] {
        &self.0
    }

    /// The last one up to now, and the first one after that
    pub fn around(&self, time: f32) -> (Option<&Key<T>>, Option<&Key<T>>) {
        let next = self.0.partition_point(|&(at, _)| at <= time);
        let before = next.checked_sub(1).and_then(|index| self.0.get(index));
        (before, self.0.get(next))
    }
}

impl Curve {
    pub fn at(&self, time: f32) -> f32 {
        match self.around(time) {
            (Some(&(from, value)), Some(&(to, target))) => {
                let next = self.0.partition_point(|&(at, _)| at <= time);
                let length = to - from;
                let part = (time - from) / length;
                let left = 1.0 - part;
                let speeds = self.speed(next - 1) * left - self.speed(next) * part;
                mix(value, target, smooth(from, to, time)) + length * part * left * speeds
            }
            (Some(&(_, value)), None) | (None, Some(&(_, value))) => value,
            (None, None) => 0.0,
        }
    }

    /// How fast it goes through one of its values: like the way before and the
    /// way after, but closer to the slower one
    fn speed(&self, index: usize) -> f32 {
        let steep = |index: usize| {
            let (from, to) = (self.0.get(index)?, self.0.get(index + 1)?);
            Some((to.1 - from.1) / (to.0 - from.0))
        };
        match (index.checked_sub(1).and_then(steep), steep(index)) {
            (Some(before), Some(after)) if before * after > 0.0 => {
                2.0 * before * after / (before + after)
            }
            _ => 0.0,
        }
    }

    /// The same, but something else than 0 if there is nothing
    pub fn at_or(&self, usual: f32, time: f32) -> f32 {
        if self.0.is_empty() {
            usual
        } else {
            self.at(time)
        }
    }

    pub fn constant(value: f32) -> Self {
        Self(vec![(0.0, value)])
    }

    /// Begins at 0, even if that isn't written down.
    pub fn begin(&mut self) {
        if self.0.first().is_some_and(|&(at, _)| at > 0.0) {
            self.0.insert(0, (0.0, 0.0));
        }
    }

    /// Is back at 0 by then.
    pub fn finish(&mut self, end: f32) {
        if self.0.last().is_some_and(|&(at, _)| at < end) {
            self.0.push((end, 0.0));
        }
    }
}

/// Goes through points without stopping at any of them.
pub fn through(points: &[(f32, Vec2)], time: f32) -> Vec2 {
    let next = points.partition_point(|&(at, _)| at <= time);
    let Some(&(end, target)) = points.get(next) else {
        return points.last().map_or(Vec2::ZERO, |&(_, point)| point);
    };
    if next == 0 {
        return target;
    }
    let (start, from) = points[next - 1];
    // The way from the point before to the point after gives the direction.
    let speed = |index: usize| {
        let (before, a) = points[index.saturating_sub(1)];
        let (after, b) = points[(index + 1).min(points.len() - 1)];
        if index == 0 || index + 1 == points.len() {
            Vec2::ZERO
        } else {
            (b - a) * (1.0 / (after - before))
        }
    };
    let length = end - start;
    let t = (time - start) / length;
    let (square, cube) = (t * t, t * t * t);
    from * (2.0 * cube - 3.0 * square + 1.0)
        + target * (3.0 * square - 2.0 * cube)
        + speed(next - 1) * ((cube - 2.0 * square + t) * length)
        + speed(next) * ((cube - square) * length)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::math::vec2;

    #[test]
    fn curves_hold_their_ends() {
        let curve: Curve = serde_json::from_str(r#"{ "3": 6, "1.0": 2 }"#).unwrap();
        assert_eq!(curve.at(0.0), 2.0);
        assert_eq!(curve.at(2.0), 4.0);
        assert_eq!(curve.at(9.0), 6.0);
        assert_eq!(Curve::default().at(1.0), 0.0);
    }

    #[test]
    fn curves_only_rest_where_they_turn_around() {
        let curve = Curve::from([(0.0, 0.0), (0.2, 0.5), (1.0, 0.9), (1.4, 0.9), (1.6, -0.5)]);
        let speed = |at: f32| (curve.at(at + 0.001) - curve.at(at - 0.001)) / 0.002;
        assert!(speed(0.2) > 0.4);
        for at in [1.0, 1.2, 1.4] {
            assert!(speed(at).abs() < 0.2);
        }
        for pair in curve.list().windows(2) {
            let [(from, a), (to, b)] = [pair[0], pair[1]];
            for part in 0..=50 {
                let value = curve.at(mix(from, to, part as f32 / 50.0));
                assert!(value > a.min(b) - 1e-4 && value < a.max(b) + 1e-4);
            }
        }
    }

    #[test]
    fn a_way_touches_its_points() {
        let points = [
            (0.0, vec2(0.0, 0.0)),
            (1.0, vec2(10.0, 0.0)),
            (3.0, vec2(10.0, 20.0)),
        ];
        for (at, point) in points {
            assert!((through(&points, at) - point).length() < 1e-4);
        }
        assert_eq!(through(&points, -1.0), points[0].1);
        assert_eq!(through(&points, 5.0), points[2].1);
        // It is still under way at the point in the middle.
        let before = through(&points, 0.99);
        let after = through(&points, 1.01);
        assert!((after - before).length() > 0.05);
    }
}
