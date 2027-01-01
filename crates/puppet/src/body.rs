//! Puts the pieces of a drawing on a skeleton: spine, hair, ears and clothes.

use std::fmt;

use crate::{
    dial::Dial,
    hang::{Hang, Part as Hanging},
    math::{Rect, Side, Vec2, smooth, vec2},
    mesh::{Binding, Mesh, Part, Section},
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
/// Where an ear bends, and the skin of a wing or a fin
const EAR: f32 = 0.59;
const SKIN: f32 = 0.55;
const FIN: f32 = 0.62;

/// Clips wait for the face. Put the hidden part of a fold just below its
/// neighbour, in the same order as the visible ends when several meet there.
fn layers(pieces: &[Piece]) -> Result<Vec<(&Piece, Section<'_>)>, Missing> {
    let mut order: Vec<(&Piece, Section<'_>)> = Vec::with_capacity(pieces.len());
    for piece in pieces {
        if let Some(fold) = &piece.tuck {
            if !fold.ordered() || matches!(piece.kind, Kind::Sleeve | Kind::Clip) {
                return Err(Missing(format!("usable fold on {:?}", piece.id)));
            }
            let at = order
                .iter()
                .position(|(other, section)| {
                    other.id == fold.behind && matches!(section, Section::Whole)
                })
                .ok_or_else(|| {
                    Missing(format!(
                        "whole piece {:?} behind {:?}",
                        fold.behind, piece.id
                    ))
                })?;
            order.insert(at, (piece, Section::Under(fold)));
            order.push((piece, Section::Over(fold)));
        } else if piece.kind != Kind::Clip {
            order.push((piece, Section::Whole));
        }
    }
    Ok(order)
}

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
        for (piece, section) in layers(&rig.pieces)? {
            builder.cut(piece, section)?;
        }
        Ok(builder)
    }

    pub fn tile(&self, name: &str) -> Result<Rect, Missing> {
        let tile = self.sheets.host.tiles.get(name);
        tile.copied()
            .ok_or_else(|| Missing(format!("tile {name:?}")))
    }

    /// The tile of a piece, and whether it has to be mirrored
    fn tile_of(&self, piece: &Piece) -> Result<(Rect, bool), Missing> {
        let tile = self.tile(&piece.id);
        let Some(pair) = piece.id.strip_suffix('1') else {
            return Ok((tile?, false));
        };
        tile.map(|tile| (tile, false))
            .or_else(|_| Ok((self.tile(&format!("{pair}0"))?, true)))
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
        // A tail begins behind its owner, and is on the side that it points to.
        let end = if part.is_tail() { tip } else { pivot };
        let side = Side::of(end.x - body.chin.x);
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
                let mut bone = parent;
                if let Some(held) = piece.holds {
                    bone = self.skeleton.add(Some(parent), pivot, vec![]);
                    let (drawn, wanted) = (tip - pivot, held - pivot);
                    self.skeleton.bones[bone].angle = drawn.cross(wanted).atan2(drawn.dot(wanted));
                }
                self.skeleton.name(&piece.id, bone, pivot, tip);
            }
            Kind::Ear => self.flexible(piece, parent, EAR, Hanging::Tip),
            Kind::Wing => self.flexible(piece, parent, SKIN, Hanging::Skin),
            Kind::Fin => self.flexible(piece, parent, FIN, Hanging::Skin),
            Kind::Tail => self.tail(piece, parent, Hanging::Whip),
            Kind::Fluke => self.tail(piece, parent, Hanging::Paddle),
            Kind::Lock | Kind::Mane | Kind::Pony => self.strand(piece, parent),
            Kind::Sleeve => self.sleeve(piece, parent),
            _ => {
                self.hang(&piece.id, (kind, feel), parent, (pivot, tip), vec![], 0.0);
            }
        }
        self.bone(id)
    }

    /// Something that bends at some part of its length. Its root moves by
    /// itself, and carries the lighter end along.
    fn flexible(&mut self, piece: &Piece, parent: usize, bend: f32, end: Hanging) {
        let middle = piece.pivot.towards(piece.tip, bend);
        let root = (Hanging::Piece(piece.kind), piece.feel);
        let ends = (piece.pivot, middle);
        let root = self.hang(&piece.id, root, parent, ends, vec![], 0.0);
        let feel = Feel {
            stiffness: piece.feel.tip,
            ..Feel::default()
        };
        let name = format!("{}Tip", piece.id);
        self.hang(&name, (end, feel), root, (middle, piece.tip), vec![], 0.0);
    }

    fn tail(&mut self, piece: &Piece, parent: usize, end: Hanging) {
        let Feel {
            stiffness,
            tip,
            curl,
            ..
        } = piece.feel;
        let soft = |factor, travel| Feel {
            stiffness: factor * stiffness,
            travel,
            ..Feel::default()
        };
        let links = [
            ("", Hanging::Piece(piece.kind), piece.feel),
            ("Bend", Hanging::Swish, soft(1.0, curl.map(|curl| curl.0))),
            ("End", end, soft(tip, curl.map(|curl| curl.1))),
        ];
        let mut above = parent;
        for ((name, part, feel), ends) in links.into_iter().zip(spine(piece).windows(2)) {
            let name = format!("{}{name}", piece.id);
            above = self.hang(&name, (part, feel), above, (ends[0], ends[1]), vec![], 0.0);
        }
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
        // Hair in front of a shoulder is carried along when that one goes up.
        let used = (pivot.x - body.chin.x) * self.side > 0.0;
        let shoulder = if used { Dial::Gather } else { Dial::Support };
        let lies = piece.kind == Kind::Lock && lower.y > body.shoulder;
        let mut above = parent;
        for (name, part, from, to, level, turn) in links {
            let name = format!("{}{name}", piece.id);
            let follows = vec![
                Follow::turn(Dial::Roll, level),
                Follow::turn(Dial::TurnX, turn),
            ];
            let mut feel = piece.feel;
            if piece.kind == Kind::Pony && part != Hanging::Piece(Kind::Pony) {
                // No shoulder holds it, so it is softer, and goes further.
                feel.stiffness *= 0.78;
                feel.travel
                    .get_or_insert(if part == Hanging::End { 0.103 } else { 0.077 });
            }
            above = self.hang(&name, (part, feel), above, (from, to), follows, level);
            if part == Hanging::Bend
                && lies
                && let Some(hang) = &mut self.skeleton.bones[above].hang
            {
                hang.lie_on(shoulder);
            }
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
    pub(crate) fn cut(&mut self, piece: &Piece, section: Section<'_>) -> Result<(), Missing> {
        let (tile, mirrored) = self.tile_of(piece)?;
        let rect = Rect {
            at: piece.at,
            size: piece.size.unwrap_or(tile.size),
        };
        let bone = self.bone(&piece.id)?;
        let parent = self.bone(&piece.on)?;
        let (pivot, tip) = (piece.pivot, piece.tip);
        let wear = |mut mesh: Mesh| {
            if mirrored {
                mesh.texture.iter_mut().for_each(|at| at.x = 1.0 - at.x);
            }
            Part::new(tile, mesh, bone)
        };
        let part = |columns, rows| wear(section.grid(rect, columns, rows));
        let part = match piece.kind {
            Kind::Neck => {
                let head = self.bone("head")?;
                part(6, 12).bound(|point| {
                    let down = smooth(pivot.y - 18.0, tip.y - 4.0, point.y);
                    vec![(head, 1.0 - down), (bone, down)]
                })
            }
            Kind::Lock | Kind::Mane | Kind::Pony => {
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
            Kind::Tail | Kind::Fluke => {
                let bones = self.links(piece)?;
                let spine = spine(piece);
                part(18, 18).bound(|point| {
                    let along = along(&spine, point);
                    // Each joint bends over most of the pieces beside it.
                    let past = |joint: f32| smooth(joint - 0.5, joint + 0.5, along);
                    let much = [smooth(0.02, 0.34, along), past(1.0), past(2.0)];
                    vec![
                        (bones[0], 1.0 - much[0]),
                        (bones[1], much[0] - much[1]),
                        (bones[2], much[1] - much[2]),
                        (bones[3], much[2]),
                    ]
                })
            }
            Kind::Ear
            | Kind::Fin
            | Kind::Wing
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
            _ if self
                .rig
                .pieces
                .iter()
                .any(|p| p.kind == Kind::Sleeve && p.id == piece.on) =>
            {
                wear(crate::arm::trim(rect, section))
            }
            _ => part(1, 1),
        };
        self.parts.push(part);
        Ok(())
    }

    /// What a lock or a tail is on, and its three bones
    fn links(&self, piece: &Piece) -> Result<[usize; 4], Missing> {
        let id = &piece.id;
        Ok([
            self.bone(&piece.on)?,
            self.bone(id)?,
            self.bone(&format!("{id}Bend"))?,
            self.bone(&format!("{id}End"))?,
        ])
    }

    fn chain(&self, lock: &Piece) -> Result<Chain, Missing> {
        Ok(Chain {
            bones: self.links(lock)?,
            from: lock.pivot.y,
            to: lock.tip.y,
        })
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

/// Root, both bends and tip of a tail
fn spine(tail: &Piece) -> [Vec2; 4] {
    let (root, tip) = (tail.pivot, tail.tip);
    let third = |part: f32| root.towards(tip, part / 3.0);
    let (first, second) = tail.bends.unwrap_or_else(|| (third(1.0), third(2.0)));
    [root, first, second, tip]
}

/// How far along a spine something is, where each joint counts 1. Fur inside
/// of a curl is close to several parts of it and goes along with all of them.
fn along(spine: &[Vec2; 4], point: Vec2) -> f32 {
    let (mut total, mut sum) = (0.0, 0.0);
    for (joint, ends) in spine.windows(2).enumerate() {
        let (offset, lever) = (point - ends[0], ends[1] - ends[0]);
        let long = lever.dot(lever).max(1.0);
        let part = (offset.dot(lever) / long).clamp(0.0, 1.0);
        let away = offset - lever * part;
        let near = (away.dot(away) / long + 0.03).powi(-2);
        total += near;
        sum += near * (joint as f32 + part);
    }
    sum / total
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_locks_can_pass_behind_one_sleeve() {
        let mut pieces: Vec<Piece> = serde_json::from_str(
            r#"[
            {"id":"sleeve","kind":"sleeve","on":"chest","at":[0,0],"pivot":[0,0],"tip":[0,1]},
            {"id":"lock","kind":"lock","on":"head","at":[0,0],"pivot":[0,0],"tip":[0,1],
             "tuck":{"behind":"sleeve","side":"left","edge":[[3,1],[1,3]]}}
        ]"#,
        )
        .unwrap();
        pieces.push(Piece {
            id: "curl".into(),
            ..pieces[1].clone()
        });
        let order = layers(&pieces).unwrap();
        let names: Vec<_> = order.iter().map(|(p, _)| p.id.as_str()).collect();
        assert_eq!(names, ["lock", "curl", "sleeve", "lock", "curl"]);
        assert!(matches!(order[0].1, Section::Under(_)));
        assert!(matches!(order[3].1, Section::Over(_)));

        pieces[2].tuck.as_mut().unwrap().behind = "lock".into();
        assert!(layers(&pieces).is_err());
        pieces.pop();
        pieces.swap(0, 1);
        assert!(layers(&pieces).is_err());
        pieces.swap(0, 1);
        pieces[1].tuck.as_mut().unwrap().edge.reverse();
        assert!(layers(&pieces).is_err());
    }

    /// A tail that curls back to where it came from
    const CURL: [Vec2; 4] = [
        vec2(0.0, 0.0),
        vec2(200.0, 60.0),
        vec2(260.0, -140.0),
        vec2(80.0, -220.0),
    ];

    #[test]
    fn a_tail_is_followed_from_its_root_to_its_tip() {
        let mut before = -1.0;
        for ends in CURL.windows(2) {
            for step in 0..20 {
                let here = along(&CURL, ends[0].towards(ends[1], step as f32 / 20.0));
                assert!(here > before, "{here} after {before}");
                before = here;
            }
        }
        assert!(along(&CURL, CURL[0]) < 0.1);
        assert!(along(&CURL, CURL[3]) > 2.9);
    }

    #[test]
    fn fur_between_two_parts_of_a_tail_is_not_torn() {
        // From the root straight to the tip, past the inside of the curl
        let places =
            (0..=200).map(|step| along(&CURL, CURL[0].towards(CURL[3], step as f32 / 200.0)));
        let places: Vec<_> = places.collect();
        for pair in places.windows(2) {
            assert!((pair[1] - pair[0]).abs() < 0.06, "{pair:?}");
        }
    }
}
