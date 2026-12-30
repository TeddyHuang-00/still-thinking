//! Cuts the arms out: hands with fingers that bend, forearms, and sleeves that
//! follow. Hands and forearms are measured from the wrist.

use crate::{
    body::{Builder, Missing},
    dial::{Dial, Dials, Drawing},
    math::{Rect, Side, Vec2, ramp, smooth, vec2},
    mesh::{Binding, Mesh, Part, Shown, shown},
    skeleton::{Follow, Skeleton},
};

/// The tiles of arms fit a drawing whose eyes are this far apart.
const DRAWN: f32 = 150.0;
/// How far the wrist is from the lower edge of a hand's tile
const HEEL: f32 = 59.0;
/// From here on, the cloth of a sleeve is divided more finely.
const FOLDS: usize = 22;

/// The bones of an arm. None of them follows its parent: the whole arm is
/// placed at once, wherever the hand has to be.
#[derive(Clone, Copy, Debug)]
pub struct ArmBones {
    /// The sleeve at the shoulder, along the bone, and at the elbow
    pub cap: usize,
    pub shaft: usize,
    pub hem: usize,
    pub elbow: usize,
    pub cuff: usize,
    pub wrist: usize,
}

/// One of the drawings of a hand, as far as reaching is concerned
#[derive(Clone, Debug, Default)]
pub struct Grasp {
    pub lean: f32,
    pub fingers: Vec<Digit>,
}

#[derive(Clone, Copy, Debug)]
pub struct Digit {
    pub from: Vec2,
    pub to: Vec2,
    /// How far it is turned when bent
    pub bend: f32,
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
    /// How wide the sleeve is at its end when the arm is raised
    pub width: f32,
    /// The lengths of the upper arm and the forearm, how far the elbow points
    /// outwards, and the distance between the eyes that all these are given in
    pub upper: f32,
    pub lower: f32,
    pub pole: f32,
    pub span: f32,
    /// In the order of [`Drawing`]
    pub grasps: [Grasp; 4],
}

impl Builder<'_> {
    /// Adds an arm. The one that is used can change its drawing, and any other
    /// one has only `other`.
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
            cuff: add(),
            wrist: add(),
        };
        let hand = format!("hand{}", side as usize);
        self.skeleton
            .name(&hand, bones.wrist, Vec2::ZERO, Vec2::ZERO);
        let (hem, joint) = self.tailor(&piece, side, shoulder, &bones)?;
        let mut arm = Arm {
            side,
            other: other.is_some(),
            bones,
            sleeve,
            shoulder,
            hem,
            joint,
            width: rig.arms.drape.width,
            upper: rig.arms.upper,
            lower: rig.arms.lower,
            pole: rig.arms.elbow,
            span: self.span(),
            grasps: Default::default(),
        };
        for drawing in Drawing::ALL {
            if other.is_none_or(|only| only == drawing) {
                arm.grasps[drawing as usize] = self.hand(&arm, drawing)?;
            }
        }
        self.forearm(&arm)?;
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
        let drape = self.rig.arms.drape;
        let tile = self.tile(sleeve)?;
        let missing = || Missing(format!("part for {sleeve:?}"));
        let find = |part: &Part| part.tile == tile;
        let index = self.parts.iter().position(find).ok_or_else(missing)?;
        let rows = self.parts[index].mesh.heights();
        let (top, end) = (rows[0].0, rows[rows.len() - 1].0);
        let joint = (shoulder.y + drape.drop).max(top + 5.0);
        let hem = shoulder + vec2(side.sign() * drape.out, end - shoulder.y);
        let follow = |own: usize| {
            move |point: Vec2| -> Binding {
                let down = ramp(joint, end, point.y);
                if down == 0.0 {
                    return vec![(own, 1.0)];
                }
                // Both edges stay parallel until the cloth gets narrower.
                let arm = smooth(0.0, 0.42, down);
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
        let lower = Part::new(tile, divide(&cap.mesh, joint, end, FOLDS), own).bound(follow(own));
        cap.mesh = divide(&cap.mesh, top, joint, 1);
        self.parts.insert(index + 1, lower);
        for part in &mut self.parts {
            if self.skeleton.bones[part.bone].parent == Some(own) {
                let rows = part.mesh.heights();
                let mesh = divide(&part.mesh, rows[0].0, rows[rows.len() - 1].0, FOLDS);
                *part = Part::new(part.tile, mesh, part.bone).bound(follow(part.bone));
            }
        }
        Ok((hem, joint))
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
        let digits: Vec<_> = (hand.fingers.iter())
            .map(|finger| Digit {
                from: place(finger.0),
                to: place(finger.1),
                bend: finger.2 * mirror,
            })
            .collect();
        let mut joint = |pivot, bends| self.skeleton.add(Some(wrist), pivot, bends);
        let joints: Vec<_> = if digits.is_empty() {
            // A fist only gets a little tighter.
            let tighter = vec![
                Follow::turn(Dial::Fold, -0.064 * mirror),
                Follow::heighten(Dial::Fold, -0.058),
            ];
            vec![joint(vec2(0.0, -52.0) * scale, tighter)]
        } else {
            let bend = |digit: &Digit| vec![Follow::turn(Dial::Fold, digit.bend)];
            digits
                .iter()
                .map(|digit| joint(digit.from, bend(digit)))
                .collect()
        };
        let weigh = |point: Vec2| {
            let up = -point.y / scale;
            if up < 44.0 {
                let free = smooth(-31.0, 44.0, up);
                return vec![(cuff, 1.0 - free), (wrist, free)];
            }
            if digits.is_empty() {
                let tight = smooth(44.0, 87.0, up);
                return vec![(wrist, 1.0 - tight), (joints[0], tight)];
            }
            nearest(&digits, &joints, wrist, scale, point)
        };
        let grasp = Grasp {
            lean: hand.lean,
            fingers: digits.clone(),
        };
        let seen = (!arm.other).then(|| shown(drawing.dial(), 0.0, 1.0));
        let [columns, rows] = if hand.fingers.len() > 1 {
            [16, 16]
        } else {
            [5, 16]
        };
        let rect = Rect {
            at: vec2(-tile.size.x / 2.0, HEEL - tile.size.y) * scale,
            size: tile.size * scale,
        };
        let mesh = mirrored(Mesh::grid(rect, columns, rows), mirror);
        let mut put = |mesh: Mesh, seen: Option<Shown>| {
            let part = Part::new(tile, mesh, wrist).bound(weigh).shown(seen);
            self.parts.push(Part {
                shadow: Some(arm.side),
                ..part
            });
        };
        let Some(book) = self.book.filter(|_| !hand.thumb.is_empty()) else {
            put(mesh, seen);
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
        put(thumb, seen);
        put(rest, seen);
        let index = self.parts.len() - 2;
        let mut hidden = self.parts[index].clone();
        self.parts[index].shown.push(front);
        hidden.shown.push(behind);
        self.parts.insert(book, hidden);
        Ok(grasp)
    }

    /// The cuff keeps its shape, and the cloth below it gets shorter when the
    /// arm points towards the viewer. The end at the elbow is round.
    fn forearm(&mut self, arm: &Arm) -> Result<(), Missing> {
        let tile = self.tile("forearm")?;
        let arms = &self.rig.arms;
        let scale = arm.span / DRAWN;
        let wide = tile.size.x * arms.sleeve * scale;
        let length = arm.lower * arm.span;
        let trim = arms.cuff * scale;
        let (left, right) = arms.edges;
        let (middle, radius) = (f32::midpoint(left, right), (right - left) / 2.0);
        let end = |u: f32| {
            let across = ((u - middle) / radius).abs().min(1.0);
            let round = (1.0 - across * across).sqrt();
            length + wide * radius * (0.95 * round - 0.22)
        };
        let rect = Rect {
            at: vec2(-wide / 2.0, 0.0),
            size: vec2(wide, tile.size.y),
        };
        let mut mesh = Mesh::grid(rect, 20, 24);
        let mut bindings = Vec::with_capacity(mesh.points.len());
        for (point, texture) in mesh.points.iter_mut().zip(&mesh.texture) {
            let end = end(texture.x);
            let along = ramp(arms.cuff, tile.size.y, point.y);
            let down = point.y.min(arms.cuff) * scale
                + along * (length - trim)
                + along.powi(6) * (end - length);
            point.y = down;
            // This way, no row can overtake another when it gets shorter.
            let short = if down > trim {
                (ramp(trim, end, down) * end / down).min(1.0)
            } else {
                0.0
            };
            bindings.push(vec![
                (arm.bones.cuff, 1.0 - short),
                (arm.bones.elbow, short),
            ]);
        }
        let mesh = mirrored(mesh, -arm.side.sign());
        self.parts.push(Part {
            bindings,
            shadow: Some(arm.side),
            ..Part::new(tile, mesh, arm.bones.elbow)
        });
        Ok(())
    }
}

/// Turns a left hand into a right one.
fn mirrored(mut mesh: Mesh, mirror: f32) -> Mesh {
    for point in &mut mesh.points {
        point.x *= mirror;
    }
    mesh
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
    Mesh::rows(mesh.points[0].x, right, 8, &heights)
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
            // The heel is hidden in the cuff when the wrist turns.
            let below = texture.y * tile.y - (tile.y - HEEL);
            let narrow = 1.0 - 0.25 * smooth(14.0, 39.0, below);
            point.x = (u - 0.5) * rect.size.x * narrow * mirror;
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
fn nearest(digits: &[Digit], joints: &[usize], wrist: usize, scale: f32, point: Vec2) -> Binding {
    let mut near: Vec<_> = (digits.iter().zip(joints))
        .map(|(digit, &joint)| {
            let way = digit.to - digit.from;
            let along = ((point - digit.from).dot(way) / way.dot(way)).clamp(0.0, 1.0);
            let off = (point - digit.from - way * along) * (1.0 / scale);
            (off.dot(off), joint, smooth(0.0, 0.65, along))
        })
        .collect();
    near.sort_by(|a, b| a.0.total_cmp(&b.0));
    let (distance, joint, weight) = near[0];
    let Some(&(further, other, less)) = near.get(1) else {
        return vec![(wrist, 1.0 - weight), (joint, weight)];
    };
    let share = (distance + 12.0) / (distance + further + 24.0);
    let (weight, less) = (weight * (1.0 - share), less * share);
    vec![(wrist, 1.0 - weight - less), (joint, weight), (other, less)]
}

/// Bends the fingers, after the wrists are placed.
pub fn bend(skeleton: &mut Skeleton, arms: &[Arm], dials: &Dials) {
    let Some(first) = arms.first() else { return };
    for bone in first.bones.wrist..skeleton.bones.len() {
        if skeleton.bones[bone].parent.is_some() {
            skeleton.follow(bone..bone + 1, dials);
        }
    }
}
