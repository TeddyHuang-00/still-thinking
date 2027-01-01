//! Cuts the arms out: hands with fingers that bend, forearms, and sleeves that
//! follow. Hands and forearms are measured from the wrist.

use crate::{
    body::{Builder, Missing},
    cloth::loose,
    dial::{Dial, Dials, Drawing},
    math::{Rect, Side, Vec2, mix, ramp, smooth, vec2},
    mesh::{Binding, Mesh, Part, Section, shown},
    rig::{Joint, Rest},
    tube::{Ring, Tube},
};

/// The tiles of arms fit a drawing whose eyes are this far apart.
const DRAWN: f32 = 150.0;
/// How far the wrist is from the lower edge of a hand's tile
const HEEL: f32 = 59.0;
/// From here on, the cloth of a sleeve is divided more finely.
const FOLDS: usize = 22;
/// The sleeve and the trim sewn to it bend together across this many strips.
const STRIPS: usize = 8;
/// How finely the sleeve of a forearm is divided around the arm
const AROUND: usize = 16;
/// Where a finger bends, as parts of its length, and how far each link turns
/// compared to the whole finger
const JOINTS: [f32; 4] = [0.0, 0.46, 0.75, 1.0];
const TURNS: [f32; 3] = [0.72, 1.1, 1.35];

/// How the forearm in front meets the upper sleeve. A second copy of the
/// forearm stays behind it, so there is always cloth under the hem.
#[derive(Clone, Debug)]
pub enum Elbow {
    /// The two halves of one garment share a soft seam.
    Seam(Vec<f32>),
    /// The arm comes out from under a short sleeve.
    Hem {
        straight: Dial,
        length: f32,
        radius: f32,
    },
}

impl Elbow {
    /// How much of a point is in front of the sleeve, from 0 to 1.
    pub fn front(&self, dials: &Dials, index: usize, at: Vec2) -> f32 {
        match *self {
            Self::Seam(ref weights) => weights[index],
            Self::Hem {
                straight,
                length,
                radius,
            } => {
                // Measure on the turned cloth. A point on the inside and one
                // on the outside must meet the hem at the same height.
                let across = at.x / radius;
                let down = (at.y - length) / radius;
                let edge = 1.18 - 2.2 * dials[straight] - 0.55 * across * across;
                ramp(edge + 0.088, edge, down)
            }
        }
    }
}

/// The bones of an arm. None of them follows its parent: the whole arm is
/// placed at once, wherever the hand has to be.
#[derive(Clone, Copy, Debug)]
pub struct ArmBones {
    /// The sleeve at the shoulder, along the bone, and at the elbow
    pub cap: usize,
    pub shaft: usize,
    pub hem: usize,
    /// The forearm, which gets shorter when it points at the viewer, and the
    /// round end of it, which doesn't
    pub elbow: usize,
    pub knob: usize,
    /// Its cloth, where that hangs free
    pub free: usize,
    pub cuff: usize,
    pub wrist: usize,
}

/// One of the drawings of a hand, as far as reaching is concerned
#[derive(Clone, Debug, Default)]
pub struct Grasp {
    pub lean: f32,
    /// Whether it shows the inner side of the arm
    pub inside: bool,
    pub fingers: Vec<Digit>,
}

impl Grasp {
    /// Which way a finger is drawn, compared to the arm
    pub fn axis(&self, finger: usize) -> f32 {
        let digit = self.fingers.get(finger);
        digit.map_or(0.0, |digit| digit.to.x.atan2(-digit.to.y))
    }
}

/// A finger with three links
#[derive(Clone, Copy, Debug)]
pub struct Digit {
    pub from: Vec2,
    pub to: Vec2,
    /// How far it turns on the picture when bent, and how far into it
    bend: f32,
    curl: f32,
    /// The bone of its first link
    pub bone: usize,
}

impl Digit {
    /// Where its joints and its tip are when it is straight
    pub fn straight(&self) -> [Vec2; 4] {
        JOINTS.map(|joint| self.from.towards(self.to, joint))
    }

    /// The same when it is bent. At 2, it is as good as gone into the hand. A
    /// link that points into the picture looks shorter.
    pub fn bent(&self, fold: f32) -> [Vec2; 4] {
        let way = self.to - self.from;
        let mut points = [self.from; 4];
        let loose = fold.min(1.0);
        for link in 0..3 {
            let part = (link + 1) as f32 / 3.0;
            let into = self.curl * loose * part;
            let into = mix(into, 1.06 + 0.4 * part, smooth(1.0, 2.0, fold));
            let length = (JOINTS[link + 1] - JOINTS[link]) * into.cos();
            let turn = self.bend * loose * TURNS[link];
            points[link + 1] = points[link] + way.turned(turn) * length;
        }
        points
    }

    pub fn tip(&self, fold: f32) -> Vec2 {
        self.bent(fold)[3]
    }
}

#[derive(Clone, Debug)]
pub struct Arm {
    pub side: Side,
    /// Whether it is the one that joins in
    pub other: bool,
    pub bones: ArmBones,
    /// What it hangs on
    pub sleeve: usize,
    pub shoulder: Vec2,
    /// Where the sleeve ends, and where it begins to bend
    pub hem: Vec2,
    pub joint: f32,
    /// How far around the elbow the round end of the forearm goes
    pub radius: f32,
    pub rest: Rest,
    /// The lengths of the upper arm and the forearm, how far the elbow points
    /// outwards, and the distance between the eyes that all these are given in
    pub upper: f32,
    pub lower: f32,
    pub pole: f32,
    pub span: f32,
    /// How far the cloth of its sleeve can hang down
    pub slack: f32,
    /// In the order of [`Drawing`]
    pub grasps: [Grasp; 4],
}

/// How firmly the chest holds each point of a sleeve, and how far that pulls it
/// under the collar. The outer edge is free, and so is everything at its end.
fn inner_edge(
    side: Side,
    (from, to): (Vec2, Vec2),
    (start, full, reach): (f32, f32, f32),
    (width, end): (f32, f32),
) -> impl Fn(Vec2) -> (f32, Vec2) {
    let along = to - from;
    move |point| {
        let out = side.sign() * (point - from).cross(along) / along.length().max(1.0);
        let firm = smooth(0.68, 0.08, out / width) * smooth(end, full, point.y);
        let pull = side.sign() * reach * firm * smooth(start, full, point.y);
        (firm, vec2(-pull, 0.0))
    }
}

impl Arm {
    pub const fn dials(&self) -> ArmDials {
        if self.other {
            ArmDials {
                hand: Dial::OtherHand,
                straight: Dial::OtherStraight,
                inside: Dial::OtherInside,
                turns: [Dial::OtherCuff, Dial::OtherCloth],
            }
        } else {
            ArmDials {
                hand: Dial::Hand,
                straight: Dial::Straight,
                inside: Dial::Inside,
                turns: [Dial::Cuff, Dial::Cloth],
            }
        }
    }
}

/// What can be seen of an arm
#[derive(Clone, Copy, Debug)]
pub struct ArmDials {
    /// Which drawing of its hand
    pub hand: Dial,
    /// Whether upper arm and forearm go the same way
    pub straight: Dial,
    /// Whether the outline of the forearm is the one of its inner side
    pub inside: Dial,
    /// How far its sleeve is turned, at the cuff and at the elbow
    pub turns: [Dial; 2],
}

impl Builder<'_> {
    /// Adds an arm. The one that is used has all drawings of a hand, and any
    /// other one has only `other`, and the back that it shows at rest.
    pub fn arm(&mut self, side: Side, other: Option<Drawing>) -> Result<Arm, Missing> {
        let rig = self.rig;
        let piece = format!("sleeve{}", side as usize);
        let mark = self.skeleton.marks.get(&piece).copied();
        let mark = mark.ok_or_else(|| Missing(format!("piece {piece:?}")))?;
        let (shoulder, sleeve) = (mark.pivot, mark.bone);
        let mut add = || self.skeleton.add(None, Vec2::ZERO, vec![]);
        let bones = ArmBones {
            cap: add(),
            shaft: add(),
            hem: add(),
            elbow: add(),
            knob: add(),
            free: add(),
            cuff: add(),
            wrist: add(),
        };
        let hand = format!("hand{}", side as usize);
        self.skeleton
            .name(&hand, bones.wrist, Vec2::ZERO, Vec2::ZERO);
        let rest = rig.arms.rest[side];
        let (hem, joint) = self.tailor(&piece, side, shoulder, &bones)?;
        let mut arm = Arm {
            side,
            other: other.is_some(),
            bones,
            sleeve,
            shoulder,
            hem,
            joint,
            radius: 0.0,
            rest,
            upper: rig.arms.upper,
            lower: rig.arms.lower,
            pole: rig.arms.elbow,
            span: self.span(),
            slack: rig.arms.slack * self.span(),
            grasps: Default::default(),
        };
        for drawing in Drawing::ALL {
            if drawing == Drawing::Knuckles || other.is_none_or(|only| only == drawing) {
                arm.grasps[drawing as usize] = self.hand(&arm, drawing)?;
            }
        }
        arm.radius = self.forearm(&arm, &piece)?;
        Ok(arm)
    }

    /// Divides a sleeve and what is sewn to it: above the joint it stays on the
    /// shoulder, and below it goes along with the arm.
    fn tailor(
        &mut self,
        sleeve: &str,
        side: Side,
        shoulder: Vec2,
        bones: &ArmBones,
    ) -> Result<(Vec2, f32), Missing> {
        let arms = &self.rig.arms;
        let tile = self.tile(sleeve)?;
        let index = self.find(sleeve)?;
        let rows = self.parts[index].mesh.heights();
        let (top, end) = (rows[0].0, rows[rows.len() - 1].0);
        let joint = (shoulder.y + arms.drop).max(top + 5.0);
        let out = side.sign() * arms.rest[side].hem;
        let hem = shoulder + vec2(out, end - shoulder.y);
        let follow = |own: usize| {
            move |point: Vec2| -> Binding {
                let down = ramp(joint, end, point.y);
                if down == 0.0 {
                    return vec![(own, 1.0)];
                }
                // Both edges stay parallel until the cloth gets narrower.
                let arm = smooth(0.0, 0.61, down);
                let narrow = arm * smooth(0.24, 1.0, down);
                vec![
                    (bones.cap, 1.0 - arm),
                    (bones.shaft, arm - narrow),
                    (bones.hem, narrow),
                ]
            }
        };
        let cap = &mut self.parts[index];
        let own = cap.bone;
        let mut lower =
            Part::new(tile, divide(&cap.mesh, joint, end, FOLDS), own).bound(follow(own));
        cap.mesh = divide(&cap.mesh, top, joint, 1);
        if let Some(overlap) = arms.rest[side].overlap {
            let piece = self.rig.pieces.iter().find(|piece| piece.id == sleeve);
            let missing = || Missing(format!("seam of {sleeve:?}"));
            let seam = piece.and_then(|piece| piece.seam).ok_or_else(missing)?;
            let edge = inner_edge(side, seam, overlap, (tile.size.x, end));
            let chest = self.skeleton.bones[own].parent.ok_or_else(missing)?;
            cap.sew(chest, &edge);
            lower.sew(chest, &edge);
        }
        self.insert(index + 1, lower);
        for part in &mut self.parts {
            if self.skeleton.bones[part.bone].parent == Some(own) {
                // A pull may already be cut in two where it meets the lapel.
                part.bindings = part.mesh.bind(follow(part.bone));
            }
        }
        Ok((hem, joint))
    }

    /// Where the first part of a piece is among all parts
    fn find(&self, piece: &str) -> Result<usize, Missing> {
        let tile = self.tile(piece)?;
        let index = self.parts.iter().position(|part| part.tile == tile);
        index.ok_or_else(|| Missing(format!("part for {piece:?}")))
    }

    fn insert(&mut self, index: usize, part: Part) {
        self.parts.insert(index, part);
        if let Some(book) = self.book.as_mut().filter(|book| **book >= index) {
            *book += 1;
        }
    }

    fn hand(&mut self, arm: &Arm, drawing: Drawing) -> Result<Grasp, Missing> {
        let hand = self.rig.arms.hands.get(&drawing);
        let hand = hand.ok_or_else(|| Missing(format!("hand {drawing:?}")))?;
        let name = match drawing {
            Drawing::Palm => "palm",
            Drawing::Knuckles => "knuckles",
            Drawing::Point => "point",
            Drawing::Fist => "fist",
        };
        let tile = self.tile(name)?;
        let scale = self.rig.arms.hand * arm.span / DRAWN;
        // Everything is drawn for a left hand.
        let mirror = -arm.side.sign();
        let place = |point: Vec2| vec2(point.x * mirror, point.y) * scale;
        let (wrist, cuff) = (arm.bones.wrist, arm.bones.cuff);
        let skeleton = &mut self.skeleton;
        let mut digit = |from: Vec2, to: Vec2, bend: f32, curl: f32| {
            let (from, to) = (place(from), place(to));
            let mut joint = |at| skeleton.add(Some(wrist), from.towards(to, at), vec![]);
            let [bone, ..] = [JOINTS[0], JOINTS[1], JOINTS[2]].map(&mut joint);
            let bend = bend * mirror;
            Digit {
                from,
                to,
                bend,
                curl,
                bone,
            }
        };
        let digits: Vec<_> = if hand.fingers.is_empty() {
            // A fist only gets a little tighter, all of it at once.
            vec![digit(vec2(0.0, -52.0), vec2(0.0, -118.0), -0.064, 0.42)]
        } else {
            let fingers = hand.fingers.iter().enumerate();
            fingers
                .map(|(index, finger)| {
                    // The little finger bends most, and the thumb least.
                    let from_thumb = match drawing {
                        Drawing::Palm => hand.fingers.len() - 1 - index,
                        Drawing::Point => 1,
                        _ => index,
                    };
                    let curl = 0.59 + 0.09 * from_thumb as f32;
                    digit(finger.0, finger.1, finger.2, curl)
                })
                .collect()
        };
        let weigh = |point: Vec2| {
            let up = -point.y / scale;
            if up < 44.0 {
                let free = smooth(-31.0, 44.0, up);
                return vec![(cuff, 1.0 - free), (wrist, free)];
            }
            nearest(&digits, wrist, scale, point)
        };
        let grasp = Grasp {
            lean: hand.lean,
            inside: hand.inside,
            fingers: digits.clone(),
        };
        let dial = arm.dials().hand;
        let this = drawing as usize as f32;
        let seen = [shown(dial, this - 1.0, this), shown(dial, this + 1.0, this)];
        let [columns, rows] = match hand.fingers.len() {
            0 => [5, 16],
            1 => [12, 28],
            _ => [20, 28],
        };
        let rect = Rect {
            at: vec2(-tile.size.x / 2.0, HEEL - tile.size.y) * scale,
            size: tile.size * scale,
        };
        let mesh = mirrored(Mesh::grid(rect, columns, rows), mirror);
        let mut put = |mut mesh: Mesh| {
            // The heel is hidden in the cuff when the wrist turns.
            for point in &mut mesh.points {
                point.x *= 1.0 - 0.25 * smooth(14.0, 39.0, point.y / scale);
            }
            let part = Part::new(tile, mesh, wrist).bound(weigh).shown(seen);
            self.parts.push(Part {
                shadow: Some(arm.side),
                ..part
            });
        };
        let Some(book) = self.book.filter(|_| !hand.thumb.is_empty()) else {
            put(mesh);
            return Ok(grasp);
        };
        // The book is between the thumb and the other fingers. Only the hand
        // that turns a page puts its thumb in front.
        let [front, behind] = if arm.other {
            [shown(Dial::Grip, 0.0, 0.01), shown(Dial::Grip, 0.01, 0.0)]
        } else {
            [shown(Dial::Book, 0.01, 0.0), shown(Dial::Book, 0.0, 0.01)]
        };
        let [thumb, rest] = split(&hand.thumb, tile.size, rect, mirror);
        put(thumb);
        put(rest);
        let index = self.parts.len() - 2;
        let mut hidden = self.parts[index].clone();
        self.parts[index].shown.push(front);
        hidden.shown.push(behind);
        self.insert(book, hidden);
        Ok(grasp)
    }

    /// The cuff keeps its shape, and the cloth below it gets shorter when the
    /// arm points towards the viewer. The end at the elbow is painted round,
    /// and stays round.
    fn forearm(&mut self, arm: &Arm, sleeve: &str) -> Result<f32, Missing> {
        let tile = self.tile("forearm")?;
        let arms = &self.rig.arms;
        let scale = arm.span / DRAWN;
        let wide = tile.size.x * arms.sleeve * scale;
        let length = arm.lower * arm.span;
        let trim = arms.cuff * scale;
        let half = (arms.edges.1 - arms.edges.0) / 2.0;
        let middle = f32::midpoint(arms.edges.0, arms.edges.1);
        let (full, narrow) = arm.rest.cloth;
        let radius = wide * half * narrow;
        // The half circle begins this far down in the tile.
        let end = tile.size.y - tile.size.x * half;
        let shaft = |y: f32| trim + ramp(arms.cuff, end, y) * (length - trim);
        let heights = |from: f32, to: f32, rows: usize| {
            (0..rows).map(move |row| mix(from, to, row as f32 / rows as f32))
        };
        // A moving hem needs smaller triangles along the fold.
        let (along, around) = match arm.rest.joint {
            Joint::Under => (24, 12),
            _ => (16, 7),
        };
        let rows: Vec<_> = heights(0.0, arms.cuff, 5)
            .map(|y| (y * scale, y))
            .chain(heights(arms.cuff, end, along).map(|y| (shaft(y), y)))
            .chain(heights(end, tile.size.y, around).map(|y| {
                let down = ramp(end, tile.size.y, y);
                (length + down * radius, y)
            }))
            .chain([(length + radius, tile.size.y)])
            .map(|(at, y)| (at, y / tile.size.y))
            .collect();
        let mut mesh = Mesh::rows(-wide / 2.0, wide / 2.0, 14, &rows);
        for (point, texture) in mesh.points.iter_mut().zip(&mesh.texture) {
            let along = ramp(trim, length, point.y);
            let belly = mix(1.0, full, smooth(0.0, 0.36, along));
            // It is painted around the wrist, and turns around the elbow.
            point.x -= (middle - 0.5) * wide * along;
            point.x *= mix(belly, narrow, smooth(0.3, 0.6, along));
            point.x *= mix(arms.flare, 1.0, smooth(0.0, 0.42, texture.y));
        }
        let flip = if arm.rest.flipped { -1.0 } else { 1.0 };
        let mesh = mirrored(mesh, -arm.side.sign() * flip);
        let bones = arm.bones;
        let weigh = |point: Vec2| {
            if point.y > length {
                return vec![(bones.knob, 1.0)];
            }
            // This way, no row can overtake another when it gets shorter.
            let short = if point.y > trim {
                ramp(trim, length, point.y) * length / point.y
            } else {
                0.0
            };
            let free = short * loose(ramp(trim, length, point.y));
            vec![
                (bones.cuff, 1.0 - short),
                (bones.elbow, short - free),
                (bones.free, free),
            ]
        };
        let ArmDials { inside, turns, .. } = arm.dials();
        let rings = rings(&mesh, &self.sheets.host.outline, arm.rest.flipped)?;
        let tube = |tile, inner| {
            let mesh = Mesh::rows(0.0, 0.0, AROUND, &rows);
            let tube = Tube {
                turns,
                inner,
                columns: AROUND,
                rings: rings.clone(),
            };
            Part {
                tube: Some(tube),
                ..Part::new(tile, mesh, bones.elbow).bound(weigh)
            }
        };
        // Both sides have the same outline. What is between its lines turns on
        // top of that.
        let inner = self.tile("innerSleeve")?;
        let outer = Part::new(tile, mesh, bones.elbow).bound(weigh);
        let other = Part {
            tile: inner,
            ..outer.clone()
        };
        let other = other.shown([shown(inside, 0.0, 1.0)]);
        let sides = [outer, other, tube(inner, true), tube(tile, false)];
        self.join(arm, sleeve, sides, radius)?;
        Ok(radius)
    }

    /// Each side of the turning sleeve meets the upper arm in the same way.
    fn join(
        &mut self,
        arm: &Arm,
        sleeve: &str,
        sides: [Part; 4],
        radius: f32,
    ) -> Result<(), Missing> {
        let length = arm.lower * arm.span;
        let (left, right) = self.rig.arms.edges;
        let seam = |(point, texture): (&Vec2, &Vec2)| {
            // Hide the ink around the elbow only where it crosses the sleeve.
            let x = (texture.x - f32::midpoint(left, right)) / ((right - left) / 2.0);
            let y = (point.y - length) / radius;
            let out = x.hypot(y.max(0.0));
            1.0 - smooth(0.76, 0.93, out) * smooth(-0.9, 0.1, y)
        };
        let mut index = self.find(sleeve)?;
        for (number, mut side) in sides.into_iter().enumerate() {
            let elbow = match arm.rest.joint {
                Joint::Over => None,
                Joint::Under => Some(Elbow::Hem {
                    straight: arm.dials().straight,
                    length,
                    radius,
                }),
                Joint::Smooth => {
                    let points = side.mesh.points.iter().zip(&side.mesh.texture);
                    Some(Elbow::Seam(points.map(seam).collect()))
                }
            };
            if elbow.is_some() {
                self.insert(index, side.clone());
                index += 1;
            }
            side.elbow = elbow;
            side.shadow = (number == 0).then_some(arm.side);
            self.parts.push(side);
        }
        Ok(())
    }
}

/// Takes the rows of a grid that go around a sleeve.
fn rings(mesh: &Mesh, outline: &[(f32, f32)], flipped: bool) -> Result<Vec<Ring>, Missing> {
    if outline.len() < 2 {
        return Err(Missing("outline of the sleeves".into()));
    }
    let last = outline.len() - 1;
    let columns = mesh.columns();
    let ends = mesh.points.iter().skip(columns);
    let rows = mesh.points.iter().zip(&mesh.texture).zip(ends);
    let rings = rows.step_by(columns + 1).map(|((point, texture), end)| {
        let down = texture.y * last as f32;
        let row = (down as usize).min(last - 1);
        let [above, below] = [outline[row], outline[row + 1]];
        let part = down - row as f32;
        let (left, right) = (mix(above.0, below.0, part), mix(above.1, below.1, part));
        Ring {
            edges: if flipped {
                (right, left)
            } else {
                (left, right)
            },
            tile: (point.x, end.x),
            late: smooth(0.22, 0.87, texture.y),
        }
    });
    Ok(rings.collect())
}

/// Turns a left hand into a right one.
fn mirrored(mut mesh: Mesh, mirror: f32) -> Mesh {
    for point in &mut mesh.points {
        point.x *= mirror;
    }
    mesh
}

/// Sleeve decorations bend as finely as the cloth. Rectangular ones keep
/// the sleeve's interpolation of texture rows.
pub(crate) fn trim(rect: Rect, section: Section<'_>) -> Mesh {
    match section {
        Section::Whole => divide(&Mesh::grid(rect, 1, 1), rect.at.y, rect.end().y, FOLDS),
        _ => section.grid(rect, STRIPS, FOLDS),
    }
}

/// Takes the rows between two heights and adds more. Both pieces of a cut have
/// the same points where they meet.
fn divide(mesh: &Mesh, from: f32, to: f32, rows: usize) -> Mesh {
    let known = mesh.heights();
    let mut heights: Vec<_> = (0..=rows)
        .map(|row| from + (to - from) * row as f32 / rows as f32)
        .chain(
            known
                .iter()
                .map(|&(y, _)| y)
                .filter(|y| (from..to).contains(y)),
        )
        .collect();
    heights.sort_by(f32::total_cmp);
    heights.dedup();
    let texture = |y: f32| {
        let next = known
            .partition_point(|&(at, _)| at < y)
            .clamp(1, known.len() - 1);
        let [(above, from), (below, to)] = [known[next - 1], known[next]];
        from + (to - from) * (y - above) / (below - above)
    };
    let heights: Vec<_> = heights.into_iter().map(|y| (y, texture(y))).collect();
    let right = mesh.points[mesh.points.len() - 1].x;
    Mesh::rows(mesh.points[0].x, right, STRIPS, &heights)
}

/// Cuts a hand along the edge of its thumb, which is the first piece.
fn split(edge: &[Vec2], tile: Vec2, rect: Rect, mirror: f32) -> [Mesh; 2] {
    let edge = |v: f32| {
        let y = v * tile.y;
        let next = edge.partition_point(|point| point.y < y);
        let next = next.clamp(1, edge.len() - 1);
        let [above, below] = [edge[next - 1], edge[next]];
        above.towards(below, ramp(above.y, below.y, y)).x / tile.x
    };
    let piece = |columns, across: &dyn Fn(f32, f32) -> f32| {
        let mut mesh = Mesh::grid(rect, columns, 32);
        for (point, texture) in mesh.points.iter_mut().zip(&mut mesh.texture) {
            let u = across(texture.x, edge(texture.y));
            point.x = (u - 0.5) * rect.size.x * mirror;
            texture.x = u;
        }
        mesh
    };
    [
        piece(6, &|u, edge| u * edge),
        piece(14, &|u, edge| edge + (1.0 - edge) * u),
    ]
}

/// Fingers can be close to each other, so each point listens to the two that
/// are next to it.
fn nearest(digits: &[Digit], wrist: usize, scale: f32, point: Vec2) -> Binding {
    let mut near: Vec<_> = digits
        .iter()
        .map(|digit| {
            let way = digit.to - digit.from;
            let along = ((point - digit.from).dot(way) / way.dot(way)).clamp(0.0, 1.0);
            let off = (point - digit.from - way * along) * (1.0 / scale);
            (off.dot(off), digit.bone, along)
        })
        .collect();
    near.sort_by(|a, b| a.0.total_cmp(&b.0));
    near.truncate(2);
    // Only half of what is between two fingers belongs to either of them.
    let all: f32 = near.iter().map(|&(off, ..)| 1.0 / (off + 12.0)).sum();
    let mut binding = Vec::with_capacity(8);
    for (off, bone, along) in near {
        let share = 1.0 / (off + 12.0) / all;
        let begins = |joint: f32, soft: f32| smooth(joint - soft, joint + soft, along);
        let reached = [
            1.0,
            begins(0.12, 0.12),
            begins(JOINTS[1], 0.12),
            begins(JOINTS[2], 0.12),
            0.0,
        ];
        let bones = [wrist, bone, bone + 1, bone + 2];
        let links = bones.into_iter().zip(reached.windows(2));
        binding.extend(links.map(|(bone, part)| (bone, share * (part[0] - part[1]))));
    }
    binding
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_hem_moves_from_the_elbow_towards_the_wrist() {
        let hem = Elbow::Hem {
            straight: Dial::OtherStraight,
            length: 300.0,
            radius: 80.0,
        };
        let mut dials = Dials::default();
        let visible = |dials: &Dials, at| hem.front(dials, 0, at);
        let centre = vec2(0.0, 300.0);
        let edge = vec2(64.0, 300.0);
        dials[Dial::Straight] = 1.0;
        assert_eq!(visible(&dials, centre), 1.0);
        dials[Dial::OtherStraight] = 0.45;
        // The curve has passed the edges but not the middle.
        assert_eq!(visible(&dials, edge), 0.0);
        assert_eq!(visible(&dials, vec2(-64.0, 300.0)), 0.0);
        assert_eq!(visible(&dials, centre), 1.0);
        dials[Dial::OtherStraight] = 1.0;
        assert_eq!(visible(&dials, centre), 0.0);
        assert_eq!(visible(&dials, Vec2::ZERO), 1.0);
        dials[Dial::OtherStraight] = 0.0;
        assert_eq!(visible(&dials, edge), 1.0);
    }
}
