//! Tiles that can bend, because they are made of small triangles.

use crate::{
    arm::Elbow,
    dial::{Dial, Dials},
    math::{Rect, Side, Vec2, ramp, vec2},
    rig::{Edge, Tuck},
    tube::Tube,
};

/// How much each bone has to say about a point
pub type Binding = Vec<(usize, f32)>;

/// Rows of points, from the upper left to the lower right
#[derive(Clone, Debug)]
pub struct Mesh {
    pub points: Vec<Vec2>,
    /// Where each point is in the tile, from 0 to 1
    pub texture: Vec<Vec2>,
    columns: usize,
}

/// A fold changes where a piece is drawn, without giving it another bone.
#[derive(Clone, Copy, Debug)]
pub(crate) enum Section<'a> {
    Whole,
    Under(&'a Tuck),
    Over(&'a Tuck),
}

impl Tuck {
    /// Measure along the fold first, then across the tile.
    const fn axes(&self, point: Vec2) -> Vec2 {
        match self.side {
            Edge::Top => point,
            Edge::Left | Edge::Right => vec2(point.y, point.x),
        }
    }

    pub(crate) fn ordered(&self) -> bool {
        self.edge.len() >= 2
            && self
                .edge
                .windows(2)
                .all(|pair| self.axes(pair[0]).x < self.axes(pair[1]).x)
    }

    /// Include every corner of the fold among the regular rows or columns.
    /// Both halves must meet at exactly the same texture and binding points.
    fn line(&self, size: Vec2, steps: usize) -> Vec<Vec2> {
        let size = self.axes(size);
        let edge: Vec<_> = self.edge.iter().map(|&p| self.axes(p)).collect();
        let mut stops: Vec<_> = (0..=steps).map(|i| i as f32 / steps as f32).collect();
        stops.extend(edge.iter().map(|p| (p.x / size.x).clamp(0.0, 1.0)));
        stops.sort_by(f32::total_cmp);
        stops.dedup();
        stops
            .into_iter()
            .map(|u| {
                let at = u * size.x;
                let next = edge.partition_point(|p| p.x < at).clamp(1, edge.len() - 1);
                let (a, b) = (edge[next - 1], edge[next]);
                let cut = a.towards(b, ramp(a.x, b.x, at));
                vec2(u, (cut.y / size.y).clamp(0.0, 1.0))
            })
            .collect()
    }
}

impl Section<'_> {
    pub(crate) fn grid(self, rect: Rect, columns: usize, rows: usize) -> Mesh {
        let (fold, under) = match self {
            Self::Whole => return Mesh::grid(rect, columns, rows),
            Self::Under(fold) => (fold, true),
            Self::Over(fold) => (fold, false),
        };
        let top = fold.side == Edge::Top;
        let first = under != (fold.side == Edge::Right);
        let line = fold.line(rect.size, if top { columns } else { rows });
        let (columns, rows) = if top {
            (line.len() - 1, rows)
        } else {
            (columns, line.len() - 1)
        };
        let mut texture = Vec::with_capacity((columns + 1) * (rows + 1));
        for row in 0..=rows {
            for column in 0..=columns {
                let (cut, fraction) = if top {
                    (line[column], row as f32 / rows as f32)
                } else {
                    (line[row], column as f32 / columns as f32)
                };
                let across = if first {
                    fraction * cut.y
                } else {
                    cut.y + fraction * (1.0 - cut.y)
                };
                texture.push(fold.axes(vec2(cut.x, across)));
            }
        }
        let points = texture.iter().map(|uv| rect.at(uv.x, uv.y)).collect();
        Mesh {
            points,
            texture,
            columns,
        }
    }
}

impl Mesh {
    pub fn grid(rect: Rect, columns: usize, rows: usize) -> Self {
        let heights: Vec<_> = (0..=rows)
            .map(|row| {
                let v = row as f32 / rows as f32;
                (rect.at(0.0, v).y, v)
            })
            .collect();
        Self::rows(rect.at.x, rect.end().x, columns, &heights)
    }

    /// A grid whose rows are at some heights, each with its place in the tile.
    pub fn rows(left: f32, right: f32, columns: usize, heights: &[(f32, f32)]) -> Self {
        let across = || (0..=columns).map(|column| column as f32 / columns as f32);
        let all = || {
            heights
                .iter()
                .flat_map(move |&row| across().map(move |u| (u, row)))
        };
        Self {
            points: all()
                .map(|(u, (y, _))| vec2(left + (right - left) * u, y))
                .collect(),
            texture: all().map(|(u, (_, v))| vec2(u, v)).collect(),
            columns,
        }
    }

    pub const fn columns(&self) -> usize {
        self.columns
    }

    /// The height of each row, and its place in the tile
    pub fn heights(&self) -> Vec<(f32, f32)> {
        self.points
            .iter()
            .zip(&self.texture)
            .step_by(self.columns + 1)
            .map(|(point, texture)| (point.y, texture.y))
            .collect()
    }

    /// Only some of the columns
    #[must_use]
    pub fn slice(&self, from: usize, to: usize) -> Self {
        let inside = |index: &usize| (from..=to).contains(&(index % (self.columns + 1)));
        let pick = |all: &[Vec2]| {
            (0..all.len())
                .filter(inside)
                .map(|index| all[index])
                .collect()
        };
        Self {
            points: pick(&self.points),
            texture: pick(&self.texture),
            columns: to - from,
        }
    }

    pub fn bind(&self, weigh: impl Fn(Vec2) -> Binding) -> Vec<Binding> {
        self.points.iter().map(|&point| weigh(point)).collect()
    }

    pub fn triangles(&self) -> impl Iterator<Item = usize> {
        let stride = self.columns + 1;
        let rows = self.points.len() / stride;
        (1..rows).flat_map(move |row| {
            (1..stride).flat_map(move |column| {
                let here = row * stride + column;
                let above = here - stride;
                [above - 1, above, here, above - 1, here, here - 1]
            })
        })
    }
}

/// How far each point goes down when a dial is turned
#[derive(Clone, Debug)]
pub struct Form {
    pub dial: Dial,
    /// For each 1 below 0, and above. Empty if it does nothing.
    pub below: Vec<f32>,
    pub above: Vec<f32>,
    /// Nothing changes above this.
    pub until: f32,
}

impl Form {
    pub fn new(dial: Dial, points: &[Vec2], down: impl Fn(Vec2) -> f32) -> Self {
        Self {
            dial,
            below: Vec::new(),
            above: points.iter().map(|&point| down(point)).collect(),
            until: 1.0,
        }
    }

    /// What it does now: how much, and of what
    pub fn now(&self, dials: &Dials) -> Option<(f32, &[f32])> {
        let value = dials[self.dial].min(self.until);
        let shifts = if value < 0.0 {
            &self.below
        } else {
            &self.above
        };
        (value != 0.0 && !shifts.is_empty()).then_some((value, shifts))
    }
}

/// Lets something appear while a dial goes from one value to another.
#[derive(Clone, Copy, Debug)]
pub struct Shown {
    dial: Dial,
    from: f32,
    to: f32,
}

pub const fn shown(dial: Dial, from: f32, to: f32) -> Shown {
    Shown { dial, from, to }
}

impl Shown {
    pub fn now(&self, dials: &Dials) -> f32 {
        ramp(self.from, self.to, dials[self.dial])
    }
}

/// Which picture a tile is in
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Source {
    #[default]
    Host,
    Props,
}

/// The white of an eye is where an iris ends.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Mask {
    #[default]
    None,
    Outline,
    Inside,
}

#[derive(Clone, Debug)]
pub struct Part {
    pub source: Source,
    pub tile: Rect,
    pub mesh: Mesh,
    /// What it moves with, unless each point has a binding of its own
    pub bone: usize,
    pub bindings: Vec<Binding>,
    pub forms: Vec<Form>,
    /// It can be seen as far as all of these allow.
    pub shown: Vec<Shown>,
    /// Where the forearm passes in front of the sleeve
    pub elbow: Option<Elbow>,
    /// It can only be seen while it turns, and then its points move.
    pub tube: Option<Tube>,
    pub mask: Mask,
    /// Where the shadow falls that it casts on everything behind it
    pub shadow: Option<Side>,
}

impl Part {
    pub const fn new(tile: Rect, mesh: Mesh, bone: usize) -> Self {
        Self {
            source: Source::Host,
            tile,
            mesh,
            bone,
            bindings: Vec::new(),
            forms: Vec::new(),
            shown: Vec::new(),
            elbow: None,
            tube: None,
            mask: Mask::None,
            shadow: None,
        }
    }

    #[must_use]
    pub fn bound(self, weigh: impl Fn(Vec2) -> Binding) -> Self {
        let bindings = self.mesh.bind(weigh);
        Self { bindings, ..self }
    }

    /// Sews some of it to another bone. Says for each point how firmly, and how
    /// far it is moved for that.
    pub fn sew(&mut self, to: usize, hold: impl Fn(Vec2) -> (f32, Vec2)) {
        if self.bindings.is_empty() {
            self.bindings = self.mesh.bind(|_| vec![(self.bone, 1.0)]);
        }
        for (point, binding) in self.mesh.points.iter_mut().zip(&mut self.bindings) {
            let (firm, shift) = hold(*point);
            *point += shift;
            for (_, weight) in binding.iter_mut() {
                *weight *= 1.0 - firm;
            }
            binding.push((to, firm));
        }
    }

    #[must_use]
    pub fn shown(mut self, shown: impl IntoIterator<Item = Shown>) -> Self {
        self.shown.extend(shown);
        self
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const RECT: Rect = Rect {
        at: vec2(10.0, 20.0),
        size: vec2(40.0, 60.0),
    };

    #[test]
    fn both_sides_share_every_corner_and_cover_the_tile_once() {
        for side in [Edge::Left, Edge::Top, Edge::Right] {
            let fold = Tuck {
                behind: "sleeve".into(),
                side,
                edge: vec![vec2(3.0, 7.0), vec2(15.0, 21.0), vec2(31.0, 48.0)],
            };
            let under = Section::Under(&fold).grid(RECT, 4, 5);
            let over = Section::Over(&fold).grid(RECT, 4, 5);
            let corner = if side == Edge::Right {
                vec2(1.0, 0.0)
            } else {
                Vec2::ZERO
            };
            assert!(under.texture.contains(&corner));
            assert!(!over.texture.contains(&corner));
            for &point in &fold.edge {
                assert!(under.points.contains(&(RECT.at + point)));
                assert!(over.points.contains(&(RECT.at + point)));
            }
            let common = under.texture.iter().filter(|uv| over.texture.contains(uv));
            assert_eq!(common.count(), 8);
            let mut area = 0.0;
            for mesh in [under, over] {
                for (&p, uv) in mesh.points.iter().zip(&mesh.texture) {
                    assert_eq!(p, RECT.at(uv.x, uv.y));
                }
                let indices: Vec<_> = mesh.triangles().collect();
                for &triangle in indices.as_chunks::<3>().0 {
                    let [a, b, c] = triangle.map(|i| mesh.texture[i]);
                    area += (b - a).cross(c - a).abs() * 0.5;
                }
            }
            assert!((area - 1.0).abs() < 0.00001);
        }
    }

    #[test]
    fn a_grid_covers_its_rect() {
        let mesh = Mesh::grid(RECT, 4, 3);
        assert_eq!(mesh.points.len(), 20);
        assert_eq!(mesh.points[0], RECT.at);
        assert_eq!(mesh.points[19], RECT.end());
        assert_eq!(mesh.triangles().count(), 4 * 3 * 6);
        assert_eq!(mesh.heights()[1], (40.0, 1.0 / 3.0));
    }

    #[test]
    fn slices_share_the_seam() {
        let mesh = Mesh::grid(RECT, 4, 1);
        let (left, right) = (mesh.slice(0, 1), mesh.slice(1, 4));
        assert_eq!(left.points[1], right.points[0]);
        assert_eq!(left.texture[3], right.texture[4]);
        assert_eq!(right.triangles().count(), 3 * 6);
    }
}
