//! Puts the pieces of a drawing on a skeleton: spine, hair, ears and clothes.

use std::fmt;

use crate::{
    dial::Dial,
    hang::{Hang, Part as Hanging},
    math::{Rect, Side, Vec2, smooth, vec2},
    mesh::{Binding, Mesh, Part},
    rig::{Feel, Kind, Piece, Rig, Sheets},
    skeleton::{Follow, Skeleton},
};

/// The rig speaks of something that it doesn't have.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Missing(pub String);

impl fmt::Display for Missing {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "there is no {}", self.0)
    }
}

impl std::error::Error for Missing {}

#[derive(Debug)]
pub struct Builder<'a> {
    pub rig: &'a Rig,
    pub sheets: &'a Sheets,
    /// The side of the hand that is used
    pub side: f32,
    pub skeleton: Skeleton,
    /// From the back to the front
    pub parts: Vec<Part>,
    /// Where among them a book begins
    pub book: Option<usize>,
}

/// The rings of a strand of hair, as fractions of its length
const BEND: f32 = 0.34;
const END: f32 = 0.64;
/// Where an ear bends
const EAR: f32 = 0.59;

impl<'a> Builder<'a> {
    /// Everything that isn't a face or an arm
    pub fn body(rig: &'a Rig, sheets: &'a Sheets, side: f32) -> Result<Self, Missing> {
        let mut builder = Self {
            rig,
            sheets,
            side,
            skeleton: Skeleton::default(),
            parts: Vec::new(),
            book: None,
        };
        builder.spine();
        for piece in &rig.pieces {
            builder.mount(&piece.id)?;
        }
        for piece in &rig.pieces {
            if piece.kind != Kind::Clip {
                builder.cut(piece)?;
            }
        }
        Ok(builder)
    }

    pub fn tile(&self, name: &str) -> Result<Rect, Missing> {
        let tile = self.sheets.host.tiles.get(name);
        tile.copied()
            .ok_or_else(|| Missing(format!("tile {name:?}")))
    }

    pub fn bone(&self, name: &str) -> Result<usize, Missing> {
        let mark = self.skeleton.marks.get(name);
        mark.map(|mark| mark.bone)
            .ok_or_else(|| Missing(format!("piece {name:?}")))
    }

    /// The middle between the eyes
    pub fn centre(&self) -> Vec2 {
        let [left, right] = &self.rig.eyes.0;
        left.at.towards(right.at, 0.5)
    }

    /// The distance between the eyes, which everything is measured in
    pub fn span(&self) -> f32 {
        let [left, right] = &self.rig.eyes.0;
        right.at.x - left.at.x
    }

    /// How far down somebody can be seen, even while leaning or breathing in.
    pub fn foot(&self) -> Result<f32, Missing> {
        let bodice = self.tile("bodice")?;
        let parts = self.parts.iter().filter(|part| part.tile == bodice);
        let points = parts.flat_map(|part| &part.mesh.points);
        let end = points.map(|point| point.y).fold(f32::MIN, f32::max);
        Ok(0.25f32.mul_add(-self.span(), end))
    }

    /// The waist takes the weight first, and chest and shoulders follow. The
    /// head turns mostly by what is drawn on it, or the neck would show.
    fn spine(&mut self) {
        let body = &self.rig.body;
        let (chin, collar) = (body.chin, body.collar);
        let waist = vec2(collar.x, 1000.0);
        let chest = vec2(collar.x, body.shoulder + 110.0);
        let centre = self.centre();
        let mut bone = |name, parent, pivot, tip, follows: &[_]| {
            let bone = self.skeleton.add(parent, pivot, follows.to_vec());
            self.skeleton.name(name, bone, pivot, tip);
            Some(bone)
        };
        let eyes = &self.rig.eyes.0;
        let sway = 0.048 * (eyes[1].at.x - eyes[0].at.x);
        let follows = [
            Follow::turn(Dial::Lean, 0.015),
            Follow::right(Dial::Sway, sway),
        ];
        let below = bone("waist", None, waist, chest, &follows);
        let follows = [
            Follow::turn(Dial::Lean, 0.012),
            Follow::turn(Dial::Gather, -0.023 * self.side),
            Follow::turn(Dial::Support, 0.022 * self.side),
            Follow::down(Dial::Breath, -6.0),
            Follow::down(Dial::Lift, -8.0),
        ];
        let below = bone("chest", below, chest, collar, &follows);
        let follows = [
            Follow::turn(Dial::Roll, 0.25),
            Follow::right(Dial::TurnX, 6.0),
            // There is less room under the chin than above.
            Follow::down(Dial::TurnY, 4.23).below(2.77),
            Follow::down(Dial::Lift, -2.0),
            Follow::down(Dial::Bow, 15.0),
        ];
        let below = bone("neck", below, collar, chin, &follows);
        let follows = [Follow::turn(Dial::Roll, 0.75)];
        let below = bone("head", below, chin, centre, &follows);
        let follows = [
            Follow::right(Dial::TurnX, 4.0),
            Follow::down(Dial::TurnY, 2.0),
        ];
        bone("face", below, centre, centre, &follows);
    }

    /// Adds a bone that hangs from another one.
    pub fn hang(
        &mut self,
        name: &str,
        (part, feel): (Hanging, Feel),
        parent: usize,
        (pivot, tip): (Vec2, Vec2),
        follows: Vec<Follow>,
        level: f32,
    ) -> usize {
        let body = &self.rig.body;
        let side = Side::of(pivot.x - body.chin.x);
        let hang = Hang::new(part, feel, body.hair, side, tip - pivot).level(level);
        let bone = self.skeleton.add(Some(parent), pivot, follows);
        self.skeleton.name(name, bone, pivot, tip);
        self.skeleton.bones[bone].hang = Some(hang);
        bone
    }

    /// Gives a piece its bones, after those of whatever it is on. What is drawn
    /// in front may carry something behind it.
    fn mount(&mut self, id: &str) -> Result<usize, Missing> {
        if let Ok(bone) = self.bone(id) {
            return Ok(bone);
        }
        let rig = self.rig;
        let base = strand_of(id);
        let piece = rig.pieces.iter().find(|piece| piece.id == base);
        let piece = piece.ok_or_else(|| Missing(format!("piece {id:?}")))?;
        let parent = self.mount(&piece.on)?;
        let (pivot, tip) = (piece.pivot, piece.tip);
        let feel = piece.feel;
        let kind = Hanging::Piece(piece.kind);
        match piece.kind {
            Kind::Fixed | Kind::Clip | Kind::Neck => {
                self.skeleton.name(&piece.id, parent, pivot, tip);
            }
            Kind::Ear => {
                let middle = pivot.towards(tip, EAR);
                let side = Side::of(pivot.x - rig.body.chin.x).sign();
                let follows = vec![Follow::turn(Dial::Ears, -0.34 * side)];
                let ear = self.hang(
                    &piece.id,
                    (kind, feel),
                    parent,
                    (pivot, middle),
                    follows,
                    0.0,
                );
                let of_tip = Feel {
                    stiffness: feel.tip,
                    ..Feel::default()
                };
                let name = format!("{}Tip", piece.id);
                self.hang(
                    &name,
                    (Hanging::Tip, of_tip),
                    ear,
                    (middle, tip),
                    vec![],
                    0.0,
                );
            }
            Kind::Hinge => {
                let side = Side::of(pivot.x - rig.body.chin.x).sign();
                let follows = vec![Follow::turn(Dial::Ears, -0.19 * side)];
                self.hang(&piece.id, (kind, feel), parent, (pivot, tip), follows, 0.0);
            }
            Kind::Lock | Kind::Mane => self.strand(piece, parent),
            Kind::Sleeve => self.sleeve(piece, parent),
            _ => {
                self.hang(&piece.id, (kind, feel), parent, (pivot, tip), vec![], 0.0);
            }
        }
        self.bone(id)
    }

    /// Long hair goes with the head at its roots, lies on the shoulder, and
    /// hangs from there. So it takes back what the head would do to it.
    fn strand(&mut self, piece: &Piece, parent: usize) {
        let body = &self.rig.body;
        let (pivot, tip) = (piece.pivot, piece.tip);
        let reach = smooth(-34.0, 132.0, tip.y - body.shoulder);
        let drop = (body.shoulder - pivot.y).max(80.0);
        // The head tilts around the chin and the neck around the collar.
        let centre = body.chin.y.mul_add(0.75, body.collar.y * 0.25);
        let hold = ((body.shoulder - centre) / drop).clamp(0.23, 0.72);
        let turn = (4.2 / drop).min(0.019) * reach;
        let rest = (0.9 - hold) * reach;
        let [middle, lower] = [BEND, END].map(|part| pivot.towards(tip, part));
        let links = [
            (
                "",
                Hanging::Piece(piece.kind),
                pivot,
                middle,
                -hold * reach,
                turn,
            ),
            (
                "Bend",
                Hanging::Bend,
                middle,
                lower,
                -0.52 * rest,
                -0.52 * turn,
            ),
            ("End", Hanging::End, lower, tip, -0.48 * rest, -0.48 * turn),
        ];
        let mut above = parent;
        for (name, part, from, to, level, turn) in links {
            let name = format!("{}{name}", piece.id);
            let follows = vec![
                Follow::turn(Dial::Roll, level),
                Follow::turn(Dial::TurnX, turn),
            ];
            above = self.hang(&name, (part, piece.feel), above, (from, to), follows, level);
        }
    }

    /// The collarbone lifts the shoulder, and the garment hangs from it.
    fn sleeve(&mut self, piece: &Piece, parent: usize) {
        let pivot = piece.pivot;
        let collar = self.rig.body.collar;
        let side = Side::of(pivot.x - collar.x).sign();
        let active = side * self.side > 0.0;
        let by = |used: f32, other: f32| side * if active { used } else { other };
        let start = vec2(collar.x + 46.0 * side, pivot.y - 14.0);
        let mut follows = vec![
            Follow::turn(Dial::Gather, by(-0.051, 0.022)),
            Follow::right(Dial::Gather, by(-4.0, 2.0)),
        ];
        let mut hanging = vec![Follow::turn(Dial::Gather, by(0.041, -0.013))];
        if !active {
            follows.push(Follow::turn(Dial::Support, -0.081 * side));
            hanging.push(Follow::turn(Dial::Support, 0.071 * side));
        }
        let collarbone = self.skeleton.add(Some(parent), start, follows);
        let kind = (Hanging::Piece(Kind::Sleeve), piece.feel);
        self.hang(
            &piece.id,
            kind,
            collarbone,
            (pivot, piece.tip),
            hanging,
            0.0,
        );
    }

    /// Cuts a piece out and binds it to its bones.
    pub fn cut(&mut self, piece: &Piece) -> Result<(), Missing> {
        let tile = self.tile(&piece.id)?;
        let rect = Rect {
            at: piece.at,
            size: tile.size,
        };
        let bone = self.bone(&piece.id)?;
        let parent = self.bone(&piece.on)?;
        let (pivot, tip) = (piece.pivot, piece.tip);
        let part = |columns, rows| Part::new(tile, Mesh::grid(rect, columns, rows), bone);
        let part = match piece.kind {
            Kind::Neck => {
                let head = self.bone("head")?;
                part(6, 12).bound(|point| {
                    let down = smooth(pivot.y - 18.0, tip.y - 4.0, point.y);
                    vec![(head, 1.0 - down), (bone, down)]
                })
            }
            Kind::Lock | Kind::Mane => {
                let chain = self.chain(piece)?;
                part(5, 24).bound(|point| chain.at(point.y).to_vec())
            }
            Kind::Strand => {
                // Its root goes along with the lock that it comes out of.
                let lock = strand_of(&piece.on);
                let lock = self.rig.pieces.iter().find(|other| other.id == lock);
                let lock = lock.ok_or_else(|| Missing(format!("piece {:?}", piece.on)))?;
                let chain = self.chain(lock)?;
                let length = (tip.y - pivot.y).max(1.0);
                part(5, 12).bound(|point| {
                    let free = smooth(0.18, 0.84, (point.y - pivot.y) / length);
                    let mut binding = chain
                        .at(point.y)
                        .map(|(bone, much)| (bone, much * (1.0 - free)))
                        .to_vec();
                    binding.push((bone, free));
                    binding
                })
            }
            Kind::Ear
            | Kind::Hinge
            | Kind::Fin
            | Kind::Tail
            | Kind::Tuft
            | Kind::Loop
            | Kind::Feather
            | Kind::Silk
            | Kind::Ribbon
            | Kind::Bang
            | Kind::Wisp => {
                let end = self.bone(&format!("{}Tip", piece.id)).ok();
                part(12, 14).bound(sewn(piece, parent, bone, end))
            }
            _ => part(1, 1),
        };
        self.parts.push(part);
        Ok(())
    }

    fn chain(&self, lock: &Piece) -> Result<Chain, Missing> {
        let id = &lock.id;
        Ok(Chain {
            bones: [
                self.bone(&lock.on)?,
                self.bone(id)?,
                self.bone(&format!("{id}Bend"))?,
                self.bone(&format!("{id}End"))?,
            ],
            from: lock.pivot.y,
            to: lock.tip.y,
        })
    }

    /// Makes everything longer that ends before the picture does.
    pub fn lengthen(&mut self) {
        let Some((from, to, more)) = self.rig.body.hem else {
            return;
        };
        let longer = |point: &mut Vec2| point.y += (point.y - from).max(0.0) * more / (to - from);
        for part in &mut self.parts {
            // A stiff piece bends where it begins to get longer.
            if let [(top, _), (bottom, _)] = part.mesh.heights()[..]
                && top < from
                && bottom > from
            {
                let rows = [
                    (top, 0.0),
                    (from, (from - top) / (bottom - top)),
                    (bottom, 1.0),
                ];
                let [left, right] = [part.mesh.points[0].x, part.mesh.points[1].x];
                part.mesh = Mesh::rows(left, right, 1, &rows);
            }
            part.mesh.points.iter_mut().for_each(longer);
        }
        for bone in &mut self.skeleton.bones {
            let tip = bone.hang.as_ref().map(|hang| bone.pivot + hang.lever());
            longer(&mut bone.pivot);
            if let (Some(hang), Some(mut tip)) = (&mut bone.hang, tip) {
                longer(&mut tip);
                hang.fit(tip - bone.pivot);
            }
        }
        for mark in self.skeleton.marks.values_mut() {
            longer(&mut mark.pivot);
            longer(&mut mark.tip);
        }
    }
}

/// The lock that some part of a lock belongs to
fn strand_of(id: &str) -> &str {
    let id = id.strip_suffix("Bend").unwrap_or(id);
    id.strip_suffix("End").unwrap_or(id)
}

/// The four bones along a lock
struct Chain {
    bones: [usize; 4],
    from: f32,
    to: f32,
}

impl Chain {
    fn at(&self, y: f32) -> [(usize, f32); 4] {
        let down = (y - self.from) / (self.to - self.from);
        let root = smooth(-0.02, 0.18, down);
        let bend = smooth(0.21, 0.47, down);
        let end = smooth(0.51, 0.77, down);
        let much = [1.0 - root, root - bend, bend - end, end];
        std::array::from_fn(|link| (self.bones[link], much[link]))
    }
}

/// Something wide is fastened along its whole width, not only at its pivot.
fn sewn(piece: &Piece, parent: usize, bone: usize, end: Option<usize>) -> impl Fn(Vec2) -> Binding {
    let (pivot, lever) = (piece.pivot, piece.tip - piece.pivot);
    let curls = piece.kind == Kind::Tuft;
    // How far it is from the seam, where the tip is at 1
    let seam = piece.seam.map(|(from, to)| {
        let line = to - from;
        let tip = line.cross(piece.tip - from);
        move |point: Vec2| line.cross(point - from) / tip
    });
    move |point| {
        let arm = point - pivot;
        // A curl can come back to where it began.
        let along = if curls {
            arm.length() / lever.length()
        } else {
            arm.dot(lever) / lever.dot(lever)
        };
        let free = seam.as_ref().map_or_else(
            || smooth(0.1, 0.62, along),
            |distance| smooth(0.19, 0.68, distance(point)),
        );
        let Some(end) = end else {
            return vec![(parent, 1.0 - free), (bone, free)];
        };
        let bend = free * smooth(0.49, 0.93, along);
        vec![(parent, 1.0 - free), (bone, free - bend), (end, bend)]
    }
}
