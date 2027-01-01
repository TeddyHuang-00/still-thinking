//! Puts all parts where their bones are, and says what to draw in which order.
//! Everything is kept in a few long lists that the graphics card can read.

use crate::{
    dial::Dials,
    math::{Rect, Side, Vec2, vec2},
    mesh::{Fade, Form, Mask, Part, Shown, Source},
    skeleton::Skeleton,
    tube::{Spot, Tube},
};

/// A place on the screen, and how much can be seen: up to 1 for something
/// solid, and up to 2 for light, which is only added
#[repr(C)]
#[derive(Clone, Copy, Debug, Default)]
pub struct Vertex {
    pub at: [f32; 2],
    pub alpha: f32,
}

/// Several triangles that are drawn in the same way
#[repr(C)]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Batch {
    /// The first index, and how many
    pub start: u32,
    pub count: u32,
    /// 0 for the host, 1 for the props
    pub source: u32,
    pub way: u32,
}

/// The ways to draw something, as [`Batch::way`]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(u32)]
pub enum Way {
    Plain,
    /// Only remembers the outline.
    Outline,
    /// Only inside of that
    Inside,
    ShadeLeft,
    ShadeRight,
}

/// How many squares there are for props. A wavy one takes several.
pub const SQUARES: usize = 600;

/// A part whose bones are sorted out
#[derive(Debug)]
struct Piece {
    source: Source,
    mask: Mask,
    shadow: Option<Side>,
    shown: Vec<Shown>,
    forms: Vec<Form>,
    fade: Option<Fade>,
    tube: Option<Tube>,
    /// The tile of a tube
    tile: Rect,
    points: Vec<Vec2>,
    /// How much can be seen of each point, if they aren't all the same
    alphas: Vec<f32>,
    /// The only bone, or for each point how many bones there are
    bone: usize,
    counts: Vec<u8>,
    links: Vec<(u16, f32)>,
    /// Its first vertex and index, and how many indices there are
    vertex: usize,
    start: u32,
    count: u32,
    /// How much can be seen of it right now
    alpha: f32,
}

impl Piece {
    fn new(part: Part, vertex: usize, start: usize, count: usize) -> Self {
        let mut counts = Vec::with_capacity(part.bindings.len());
        let mut links = Vec::new();
        for binding in &part.bindings {
            let before = links.len();
            let sum: f32 = binding.iter().map(|link| link.1).sum();
            let felt = binding.iter().filter(|link| link.1 > 0.0);
            links.extend(felt.map(|&(bone, weight)| (bone as u16, weight / sum)));
            counts.push((links.len() - before) as u8);
        }
        Self {
            source: part.source,
            mask: part.mask,
            shadow: part.shadow,
            shown: part.shown,
            forms: part.forms,
            fade: part.fade,
            alphas: part
                .tube
                .iter()
                .flat_map(|_| vec![1.0; part.mesh.points.len()])
                .collect(),
            tube: part.tube,
            tile: part.tile,
            points: part.mesh.points,
            bone: part.bone,
            counts,
            links,
            vertex,
            start: start as u32,
            count: count as u32,
            alpha: 0.0,
        }
    }

    /// Turns a tube as far as its dials say. Returns whether it can be seen.
    fn turn(&mut self, dials: &Dials, size: Vec2, texture: &mut [[f32; 2]]) -> bool {
        let Some(tube) = &self.tube else {
            return true;
        };
        if !tube.is_turned(dials) {
            return false;
        }
        let spots = tube
            .spots(dials)
            .zip(&mut self.points)
            .zip(&mut self.alphas);
        for (((Spot { at, paint, alpha }, point), seen), place) in spots.zip(texture) {
            point.x = at;
            *seen = alpha;
            place[0] = (self.tile.at.x + self.tile.size.x * paint) / size.x;
        }
        true
    }

    /// Moves all points, and returns the height of the uppermost one.
    fn pose(&self, skeleton: &Skeleton, dials: &Dials, vertices: &mut [Vertex]) -> f32 {
        let mut top = f32::INFINITY;
        let forms: Vec<_> = self
            .forms
            .iter()
            .filter_map(|form| form.now(dials))
            .collect();
        let fade = self
            .fade
            .as_ref()
            .map(|fade| (fade.dial.map_or(1.0, |dial| dials[dial]), &fade.much));
        let mut links = self.links.as_slice();
        for (index, (&point, vertex)) in self.points.iter().zip(vertices).enumerate() {
            let down: f32 = forms
                .iter()
                .map(|(much, shifts)| much * shifts[index])
                .sum();
            let point = vec2(point.x, point.y + down);
            let at = if let Some(&count) = self.counts.get(index) {
                let (own, rest) = links.split_at(count as usize);
                links = rest;
                own.iter().fold(Vec2::ZERO, |sum, &(bone, weight)| {
                    sum + skeleton.worlds[bone as usize].apply(point) * weight
                })
            } else {
                skeleton.worlds[self.bone].apply(point)
            };
            top = top.min(at.y);
            let gone = fade.map_or(0.0, |(much, points)| much * points[index]);
            let seen = self.alphas.get(index).unwrap_or(&1.0) * (1.0 - gone);
            // Nothing is drawn next to a point that is gone for good.
            *vertex = Vertex {
                at: [at.x, at.y],
                alpha: self.alpha * seen.max(0.002),
            };
        }
        top
    }
}

#[derive(Debug)]
pub struct Drawing {
    pieces: Vec<Piece>,
    pub vertices: Vec<Vertex>,
    /// Where each vertex is in its picture
    pub texture: Vec<[f32; 2]>,
    pub indices: Vec<u16>,
    pub batches: Vec<Batch>,
    /// The size of the picture of the host
    size: Vec2,
    /// The first vertex and the first index of a tube, and whether any of them
    /// turns
    tubes: usize,
    first_tube: u32,
    turning: bool,
    /// Where the squares for props begin, and how many are used
    squares: usize,
    used: usize,
}

impl Drawing {
    /// `sizes` are those of the pictures of host and props.
    pub fn new(parts: Vec<Part>, sizes: [Vec2; 2]) -> Self {
        let mut texture = Vec::new();
        let mut indices = Vec::new();
        let mut pieces = Vec::with_capacity(parts.len());
        // What changes its place in the picture comes last.
        let mut parts: Vec<_> = parts.into_iter().enumerate().collect();
        parts.sort_by_key(|(_, part)| part.tube.is_some());
        let mut tubes = None;
        for (order, part) in parts {
            let (vertex, start) = (texture.len(), indices.len());
            if part.tube.is_some() {
                tubes.get_or_insert((vertex, start as u32));
            }
            let size = sizes[part.source as usize];
            texture.extend(part.mesh.texture.iter().map(|at| {
                let at = part.tile.at(at.x, at.y);
                [at.x / size.x, at.y / size.y]
            }));
            indices.extend(part.mesh.triangles().map(|index| (vertex + index) as u16));
            let count = indices.len() - start;
            pieces.push((order, Piece::new(part, vertex, start, count)));
        }
        pieces.sort_by_key(|&(order, _)| order);
        let squares = texture.len();
        let (tubes, first_tube) = tubes.unwrap_or((squares, indices.len() as u32));
        texture.resize(squares + 4 * SQUARES, [0.0; 2]);
        indices.extend((0..SQUARES).flat_map(|square| {
            let first = (squares + 4 * square) as u16;
            [0, 1, 2, 1, 3, 2].map(|corner| first + corner)
        }));
        Self {
            pieces: pieces.into_iter().map(|(_, piece)| piece).collect(),
            vertices: vec![Vertex::default(); texture.len()],
            texture,
            indices,
            batches: Vec::new(),
            size: sizes[Source::Host as usize],
            tubes,
            first_tube,
            turning: false,
            squares,
            used: 0,
        }
    }

    /// How many vertices are in use. All after that can be ignored.
    pub const fn vertices_in_use(&self) -> usize {
        self.squares + 4 * self.used
    }

    /// Where the props begin
    pub const fn first_prop(&self) -> usize {
        self.squares
    }

    /// The first vertex whose place in the picture has changed
    pub const fn first_moving(&self) -> usize {
        if self.turning {
            self.tubes
        } else {
            self.squares
        }
    }

    /// Starts again with the props that are behind everything.
    pub fn begin(&mut self) {
        self.batches.clear();
        self.used = 0;
    }

    /// Adds a square with its corners and their places in the picture: upper
    /// left, upper right, lower left, lower right.
    pub fn square(&mut self, corners: [Vec2; 4], texture: [Vec2; 4], alpha: f32) {
        if self.used == SQUARES || alpha <= 0.0 {
            return;
        }
        let first = self.squares + 4 * self.used;
        for (index, (at, place)) in corners.into_iter().zip(texture).enumerate() {
            self.vertices[first + index] = Vertex {
                at: [at.x, at.y],
                alpha,
            };
            self.texture[first + index] = [place.x, place.y];
        }
        let solid: usize = self.pieces.iter().map(|piece| piece.count as usize).sum();
        let start = (solid + 6 * self.used) as u32;
        self.used += 1;
        self.add(Way::Plain, Source::Props, start, 6);
    }

    /// Poses everything that is above `bottom`.
    pub fn host(&mut self, skeleton: &Skeleton, dials: &Dials, bottom: f32) {
        self.turning = false;
        for piece in &mut self.pieces {
            let before = piece.alpha;
            piece.alpha = piece.shown.iter().map(|shown| shown.now(dials)).product();
            let range = piece.vertex..piece.vertex + piece.points.len();
            let texture = &mut self.texture[range.clone()];
            if piece.alpha > 0.0 && !piece.turn(dials, self.size, texture) {
                piece.alpha = 0.0;
            }
            self.turning |= piece.alpha > 0.0 && piece.tube.is_some();
            let vertices = &mut self.vertices[range];
            let posed = piece.alpha > 0.0;
            if posed && piece.pose(skeleton, dials, vertices) >= bottom {
                piece.alpha = 0.0;
            }
            if piece.alpha <= 0.0 && (posed || before > 0.0) {
                vertices.fill(Vertex::default());
            }
        }
        self.order();
    }

    fn order(&mut self) {
        let seen: Vec<_> = (0..self.pieces.len())
            .filter(|&index| self.pieces[index].alpha > 0.0)
            .collect();
        let alike = |a: &usize, b: &usize| {
            let (a, b) = (&self.pieces[*a], &self.pieces[*b]);
            let tubes = a.tube.is_some() == b.tube.is_some();
            tubes && a.source == b.source && a.mask == b.mask && a.shadow == b.shadow
        };
        let runs: Vec<_> = seen
            .chunk_by(alike)
            .map(|run| {
                let (first, last) = (&self.pieces[run[0]], &self.pieces[run[run.len() - 1]]);
                let count = last.start + last.count - first.start;
                (first.source, first.mask, first.shadow, first.start, count)
            })
            .collect();
        for (source, mask, shadow, start, count) in runs {
            if let Some(side) = shadow {
                let way = match side {
                    Side::Left => Way::ShadeLeft,
                    Side::Right => Way::ShadeRight,
                };
                self.add(way, source, start, count);
            }
            let way = if mask == Mask::Inside {
                Way::Inside
            } else {
                Way::Plain
            };
            self.add(way, source, start, count);
            if mask == Mask::Outline {
                self.add(Way::Outline, source, start, count);
            }
        }
    }

    /// Goes on with the last batch if that is possible. Parts in between that
    /// can't be seen don't matter, but tubes are kept behind all others.
    fn add(&mut self, way: Way, source: Source, start: u32, count: u32) {
        let (way, source) = (way as u32, source as u32);
        let is_tube = |start| start >= self.first_tube;
        if let Some(last) = self.batches.last_mut()
            && (last.way, last.source) == (way, source)
            && is_tube(last.start) == is_tube(start)
            && last.start + last.count <= start
        {
            last.count = start + count - last.start;
            return;
        }
        self.batches.push(Batch {
            start,
            count,
            source,
            way,
        });
    }

    /// The outline of everything that can be seen
    pub fn bounds(&self) -> Rect {
        let seen = self.vertices[..self.squares]
            .iter()
            .filter(|v| v.alpha > 0.0);
        let mut least = vec2(f32::INFINITY, f32::INFINITY);
        let mut most = vec2(f32::NEG_INFINITY, f32::NEG_INFINITY);
        for Vertex { at: [x, y], .. } in seen {
            least = vec2(least.x.min(*x), least.y.min(*y));
            most = vec2(most.x.max(*x), most.y.max(*y));
        }
        Rect {
            at: least,
            size: most - least,
        }
    }
}
