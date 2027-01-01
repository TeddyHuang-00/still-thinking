//! Eyes that look, blink and cry, brows, cheeks, and a mouth that speaks.

use crate::{
    body::{Builder, Missing},
    dial::{Dial, Face},
    hang::Part as Hanging,
    math::{Rect, Side, Vec2, smooth, vec2},
    mesh::{Form, Mask, Mesh, Part, Section, shown},
    rig::{Eye, Feel, Kind},
    skeleton::Follow,
};

/// The sizes of tiles that are the same for everybody
const LID: Vec2 = vec2(174.0, 94.0);
const SHUT: Vec2 = vec2(160.0, 88.0);
const BROW: Vec2 = vec2(164.0, 40.0);
const TEAR: Vec2 = vec2(14.0, 21.0);
const MOUTH: Vec2 = vec2(136.0, 100.0);
/// Eyes that are shut are drawn a little less tilted than they should be.
const TILT: f32 = 0.085;
/// Above this, a lid is shut. The drawing of a shut eye replaces the others.
const CLOSED: f32 = 0.86;
/// The outer lashes are in front of the hair, from this column of the grid.
const LASH_TIPS: usize = 5;
const LID_COLUMNS: usize = 18;

impl Builder<'_> {
    pub fn face(&mut self) -> Result<(), Missing> {
        let head = self.bone("head")?;
        let centre = self.centre();
        let forelock = self.rig.body.forelock;
        let root = vec2(centre.x, forelock.y + 72.0);
        let bang = (Hanging::Piece(Kind::Bang), Feel::default());
        self.hang("bangs", bang, head, (root, centre), vec![], 0.0);
        let [left, right] = [self.eye(Side::Left)?, self.eye(Side::Right)?];
        // Both eyes at once, layer by layer, since they never overlap.
        let mut layers: Vec<_> = left.into_iter().zip(right).collect();
        let tips = layers.pop();
        self.parts
            .extend(layers.into_iter().flat_map(<[Part; 2]>::from));
        for side in Side::BOTH {
            self.temple(side)?;
        }
        // The outer lashes are in front of the hair.
        self.parts
            .extend(tips.into_iter().flat_map(<[Part; 2]>::from));
        self.tear()?;
        self.forelock()?;
        for piece in &self.rig.pieces {
            if piece.kind == Kind::Clip {
                self.cut(piece, Section::Whole)?;
            }
        }
        if let Some(rect) = self.rig.glasses {
            let face = self.bone("face")?;
            let bridge = rect.at(0.5, 0.0) + vec2(0.0, 26.0);
            let follows = vec![
                Follow::turn(Dial::Push, 0.011),
                Follow::down(Dial::Push, -1.8),
            ];
            let rim = rect.at + vec2(31.0, 52.0);
            let bone = self.skeleton.add(Some(face), bridge, follows);
            self.skeleton.name("glasses", bone, bridge, rim);
            let tile = self.tile("frames")?;
            self.parts
                .push(Part::new(tile, Mesh::grid(rect, 1, 1), bone));
        }
        self.mouth()
    }

    /// The layers of an eye, from the back to the front
    fn eye(&mut self, side: Side) -> Result<Vec<Part>, Missing> {
        let sign = side.sign();
        let eye = self.rig.eyes[side];
        let (at, size) = (eye.at, eye.size);
        let name = |of: &str| format!("{of}{}", side as usize);
        let dial = match side {
            Side::Left => Dial::LidLeft,
            Side::Right => Dial::LidRight,
        };
        let face = self.bone("face")?;
        let look = vec![
            Follow::right(Dial::GazeX, 0.52 * size.x),
            Follow::down(Dial::GazeY, 0.29 * size.y),
        ];
        let pupil = self.skeleton.add(Some(face), at, look);
        let raise = vec![
            Follow::turn(Dial::Slant, sign),
            Follow::down(Dial::Brow, -9.0),
            Follow::down(Dial::Quirk, 4.0 * sign),
        ];
        let brow = self.skeleton.add(Some(face), eye.brow, raise);

        let flat = |tile: &str, bone, centre, size| {
            let mesh = Mesh::grid(Rect::around(centre, size), 1, 1);
            Ok(Part::new(self.tile(tile)?, mesh, bone))
        };
        let cheek = at + vec2(0.0, 1.84 * size.y);
        let blush = vec2(4.6 * size.x, 2.52 * size.y);
        let blush = flat("blush", face, cheek, blush)?.shown([shown(Dial::Blush, 0.0, 1.0)]);
        let brow = flat(&name("brow"), brow, eye.brow, BROW)?;

        // White and lashes go down together, past an iris that stays round.
        let mesh = Mesh::grid(Rect::around(at, LID), LID_COLUMNS, 14);
        let open = shown(dial, CLOSED, 0.8);
        let lashes = shown(dial, 0.903, 0.837);
        let lid = |mesh: Mesh, tile, seen| {
            let form = blink(&eye, dial, &mesh.points);
            Part {
                forms: vec![form],
                ..Part::new(tile, mesh, face).shown([seen])
            }
        };
        let white = Part {
            mask: Mask::Outline,
            ..lid(mesh.clone(), self.tile(&name("white"))?, open)
        };
        let iris = vec2(2.08 * size.x, 2.2 * size.y);
        let iris = Part {
            mask: Mask::Inside,
            ..flat(&name("iris"), pupil, at, iris)?.shown([open])
        };
        let (inner, outer) = match side {
            Side::Left => (mesh.slice(LASH_TIPS, LID_COLUMNS), mesh.slice(0, LASH_TIPS)),
            Side::Right => {
                let seam = LID_COLUMNS - LASH_TIPS;
                (mesh.slice(0, seam), mesh.slice(seam, LID_COLUMNS))
            }
        };
        let ink = self.tile(&name("lid"))?;

        let middle = at + vec2(0.0, 0.31 * size.y);
        let mut shut = flat(&name("closed"), face, middle, SHUT)?;
        for point in &mut shut.mesh.points {
            *point = at + (*point - at).turned(TILT);
        }
        let shut = shut.shown([shown(dial, 0.784, 0.858)]);
        Ok(vec![
            blush,
            brow,
            white,
            iris,
            lid(inner, ink, lashes),
            shut,
            lid(outer, ink, lashes),
        ])
    }

    /// Falls from the left eye.
    fn tear(&mut self) -> Result<(), Missing> {
        let Eye { at, size, .. } = self.rig.eyes[Side::Left];
        let face = self.bone("face")?;
        let from = at + vec2(-size.x, size.y);
        let falls = vec![Follow::down(Dial::Tear, 1.35 * size.y)];
        let drop = self.skeleton.add(Some(face), from, falls);
        let mesh = Mesh::grid(Rect::around(from, TEAR), 1, 1);
        let seen = [shown(Dial::Tear, 0.0, 0.18), shown(Dial::Tear, 1.0, 0.74)];
        self.parts
            .push(Part::new(self.tile("tear")?, mesh, drop).shown(seen));
        Ok(())
    }

    /// The hair beside an eye. Its lower end moves more freely.
    fn temple(&mut self, side: Side) -> Result<(), Missing> {
        let sign = side.sign();
        let eye = self.rig.eyes[side].at;
        let name = format!("temple{}", side as usize);
        let tile = self.tile(&name)?;
        let head = self.bone("head")?;
        let feel = Feel::default();
        let root = eye + vec2(48.0 * sign, -124.0);
        let pivot = eye + vec2(32.0 * sign, -12.0);
        let bang = (Hanging::Piece(Kind::Bang), feel);
        let stem = self.hang(&name, bang, head, (root, pivot), vec![], 0.0);
        let end = eye + vec2(25.0 * sign, 84.0);
        let loose = (Hanging::Loose, feel);
        let free = self.hang(
            &format!("{name}End"),
            loose,
            stem,
            (pivot, end),
            vec![],
            0.0,
        );
        let rect = Rect {
            at: self.rig.body.temples[side],
            size: tile.size,
        };
        let part = Part::new(tile, Mesh::grid(rect, 14, 22), stem).bound(|point| {
            let edge = match side {
                Side::Left => point.x - rect.at.x,
                Side::Right => rect.end().x - point.x,
            };
            // The lowest curl meets a long lock, so it is held there.
            let held = smooth(115.0, 45.0, point.y - eye.y);
            let moves = smooth(30.0, 150.0, point.y - rect.at.y) * smooth(44.0, 125.0, edge) * held;
            let lower = moves * smooth(-52.0, 52.0, point.y - eye.y);
            vec![(head, 1.0 - moves), (stem, moves - lower), (free, lower)]
        });
        self.parts.push(part);
        Ok(())
    }

    /// The hair in front of the forehead ends in two halves.
    fn forelock(&mut self) -> Result<(), Missing> {
        let tile = self.tile("fringe")?;
        let (head, bangs) = (self.bone("head")?, self.bone("bangs")?);
        let mut halves = [bangs; 2];
        for side in Side::BOTH {
            let eye = self.rig.eyes[side].at;
            let ends = (eye - vec2(0.0, 98.0), eye + vec2(-31.0 * side.sign(), 20.0));
            let name = format!("bangs{}", side as usize);
            let fringe = (Hanging::Fringe, Feel::default());
            halves[side as usize] = self.hang(&name, fringe, bangs, ends, vec![], 0.0);
        }
        let centre = self.centre();
        let rect = Rect {
            at: self.rig.body.forelock,
            size: tile.size,
        };
        let part = Part::new(tile, Mesh::grid(rect, 14, 22), bangs).bound(|point| {
            let moves = smooth(30.0, 150.0, point.y - rect.at.y);
            let lower = moves * smooth(-124.0, -16.0, point.y - centre.y);
            let right = smooth(-42.0, 42.0, point.x - centre.x);
            vec![
                (head, 1.0 - moves),
                (bangs, moves - lower),
                (halves[0], lower * (1.0 - right)),
                (halves[1], lower * right),
            ]
        });
        self.parts.push(part);
        Ok(())
    }

    /// Every mouth that is a line is bent to the same curve, so that one can
    /// become another while the corners stay where they are.
    fn mouth(&mut self) -> Result<(), Missing> {
        let mouth = &self.rig.mouth;
        let (at, radius) = (mouth.at, mouth.radius);
        let face = self.bone("face")?;
        let jaw = vec![Follow::down(Dial::Jaw, 3.5)];
        let jaw = self.skeleton.add(Some(face), at, jaw);
        let lips = self.skeleton.add(Some(jaw), at, vec![]);
        let [left, right] = &self.rig.eyes.0;
        let line = right.at - left.at;
        self.skeleton.bones[lips].angle = line.y.atan2(line.x);
        let mut wide = vec![
            Follow::down(Dial::Open, 1.6),
            Follow::widen(Dial::Voice, mouth.stretch - 1.0),
            Follow::widen(Dial::Round, -0.34 * mouth.stretch),
            Follow::widen(Dial::Open, 0.129),
        ];
        for face in Face::ALL {
            if let Some(&(_, half, _)) = mouth.lines.get(&face) {
                wide.push(Follow::widen(face.mouth(), half / radius - 1.0));
            }
        }
        let speech = self.skeleton.add(Some(lips), at, wide);

        let mesh = Mesh::grid(Rect::around(at, vec2(2.5 * radius, 64.0)), 10, 1);
        let across = |point: Vec2| ((point.x - at.x) / radius).abs() * 4.0;
        let mut forms = vec![Form {
            below: smile(&mesh, across, 5.5),
            ..Form::new(Dial::Smile, &mesh.points, |point| arch(across(point), -7.5))
        }];
        for face in Face::ALL {
            if let Some((_, _, heights)) = mouth.lines.get(&face) {
                let line = |point| between(heights, across(point));
                forms.push(Form::new(face.mouth(), &mesh.points, line));
            }
        }
        let straight = |(middle, half): (f32, f32), heights: &[f32; 5]| {
            let mut mesh = mesh.clone();
            for (point, texture) in mesh.points.iter().zip(&mut mesh.texture) {
                let x = middle + (point.x - at.x) / radius * half;
                let y = point.y - at.y + between(heights, across(*point));
                *texture = vec2(0.5 + x / MOUTH.x, 0.5 + y / MOUTH.y);
            }
            mesh
        };
        for face in Face::ALL {
            let dial = face.mouth();
            let name = MOUTHS[face as usize];
            let seen = [shown(dial, 0.0, 1.0)];
            let part = if let Some(&(middle, half, heights)) = mouth.lines.get(&face) {
                let mesh = straight((middle, half), &heights);
                Part {
                    forms: forms.clone(),
                    ..Part::new(self.tile(name)?, mesh, speech)
                }
            } else {
                let mesh = Mesh::grid(Rect::around(at, MOUTH), 1, 1);
                Part::new(self.tile(name)?, mesh, lips)
            };
            self.parts.push(part.shown(seen));
        }
        // While speaking, the open mouth is as high as the voice wants it.
        let mut voice = straight((0.0, radius), &[0.0; 5]);
        let high = |point: Vec2| (point.y - at.y) * (1.245 - 0.075);
        forms.push(Form::new(Dial::Open, &voice.points, high));
        for point in &mut voice.points {
            point.y = at.y + (point.y - at.y) * 0.075;
        }
        let part = Part {
            forms,
            ..Part::new(self.tile("wow")?, voice, speech)
        };
        self.parts.push(part.shown([shown(Dial::Voice, 0.0, 1.0)]));
        Ok(())
    }
}

/// The tiles of the mouths
const MOUTHS: [&str; 8] = [
    "calm", "smile", "laugh", "wow", "sad", "shy", "pout", "serious",
];

/// A parabola that keeps its area, from the middle to the corner at 4
fn arch(across: f32, by: f32) -> f32 {
    by * ((across.min(4.0) / 4.0).powi(2) - 0.32)
}

fn smile(mesh: &Mesh, across: impl Fn(Vec2) -> f32, by: f32) -> Vec<f32> {
    // Below 0, the dial counts downwards.
    let height = |&point: &Vec2| -arch(across(point), by);
    mesh.points.iter().map(height).collect()
}

/// The height at some distance from the middle, given for each quarter
fn between(heights: &[f32; 5], across: f32) -> f32 {
    let across = across.min(4.0);
    let before = across as usize;
    let after = (before + 1).min(4);
    let part = across - before as f32;
    heights[before] + (heights[after] - heights[before]) * part
}

/// How lids close: the ink of the lashes moves down as thick as it is, and what
/// is below gets lower until both lids meet.
fn blink(eye: &Eye, dial: Dial, points: &[Vec2]) -> Form {
    let size = eye.size;
    let way = |point: Vec2, shut: bool| {
        let Vec2 { x, y } = point - eye.at;
        let meet = size.y * (0.15 + 0.38 * (x / (1.8 * size.x)).powi(2).min(1.0)) - 0.085 * x;
        let line = if shut {
            parabola(eye.shut, x.clamp(-38.0, 38.0))
        } else {
            0.0
        };
        let upper = parabola(eye.lash, x).min(0.28 * size.y);
        meet + line - y.max(upper)
    };
    let each = |shut, much| {
        points
            .iter()
            .map(|&point| much * way(point, shut))
            .collect()
    };
    Form {
        dial,
        // Eyes that open wide lift their lids by a quarter at most.
        below: each(false, 0.96),
        above: each(true, 0.988 / CLOSED),
        until: CLOSED,
    }
}

fn parabola((height, slope, bend): (f32, f32, f32), x: f32) -> f32 {
    height + slope * x + bend * x * x
}
