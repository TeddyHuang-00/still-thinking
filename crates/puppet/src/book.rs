//! A book that can be held with both hands, with a page that turns.

use std::f32::consts::{FRAC_PI_2, PI};

use crate::{
    body::{Builder, Missing},
    dial::{Dial, Dials},
    math::{Rect, Vec2, mix, smooth, vec2},
    mesh::{Mesh, Part, Shown, Source, shown},
    reach::Hold,
    skeleton::{Follow, Skeleton},
};

/// Where the middle of the book is, and how large it is
const MIDDLE: Vec2 = vec2(468.0, 590.0);
const SCALE: f32 = 1.42;
/// As far up as this, somebody's hands are on it before it is lifted.
pub const GRASPED: f32 = 0.19;
/// How steep it is when it leaves the lap
const TIPPED: f32 = 0.85;
/// A page is bent at this many places, and is this wide and high.
const BENDS: usize = 4;
const PAGE: Vec2 = vec2(154.0, 131.0);

/// The bones of the page, from the spine to the corner
#[derive(Clone, Copy, Debug)]
pub struct Page {
    first: usize,
}

fn place(point: Vec2) -> Vec2 {
    MIDDLE + point * SCALE
}

impl Builder<'_> {
    /// Adds a book that lies below the picture until it is lifted.
    pub fn book(&mut self) -> Result<(Hold, Page), Missing> {
        let chest = self.bone("chest")?;
        let follows = vec![
            Follow::down(Dial::Book, -480.0),
            // It comes a little closer to the hand that turns a page.
            Follow::down(Dial::Grip, 36.0),
            Follow::right(Dial::Grip, -4.0),
            Follow::right(Dial::Brace, 2.0),
            Follow::turn(Dial::Brace, 0.03),
            Follow::turn(Dial::Grip, -0.012),
            Follow::widen(Dial::Narrow, -0.14),
        ];
        let book = self.skeleton.add(Some(chest), MIDDLE, follows);
        self.skeleton
            .name("book", book, MIDDLE, place(vec2(0.0, 145.0)));
        self.skeleton.bones[book].angle = -0.037;
        self.skeleton.bones[book].rest = vec2(0.0, 480.0);
        self.book = Some(self.parts.len());

        let open = shown(Dial::Book, 0.0, 0.01);
        let turning = [shown(Dial::Page, 0.0, 0.03), shown(Dial::Page, 1.0, 0.97)];
        let rect = |x, y, width, height| Rect {
            at: place(vec2(x, y)),
            size: vec2(width, height) * SCALE,
        };
        self.leaf("pages", rect(-174.0, -64.0, 348.0, 162.0), book, [open])?;

        let bone = |skeleton: &mut Skeleton, index| {
            let at = place(curl(index as f32 / BENDS as f32, 0.0));
            skeleton.add(Some(book), at, vec![])
        };
        let first = self.skeleton.bones.len();
        let last = (0..=BENDS)
            .map(|index| bone(&mut self.skeleton, index))
            .last()
            .unwrap_or(first);
        let mut mesh = Mesh::grid(rect(0.0, 0.0, 1.0, 1.0), 16, 1);
        for (point, texture) in mesh.points.iter_mut().zip(&mesh.texture) {
            *point = place(curl(texture.x, 0.0) + vec2(0.0, PAGE.y * texture.y));
        }
        let bindings = (mesh.texture.iter())
            .map(|texture| {
                let at = texture.x * BENDS as f32;
                let before = (at as usize).min(BENDS - 1);
                let part = at - before as f32;
                vec![(first + before, 1.0 - part), (first + before + 1, part)]
            })
            .collect();
        let part = Part::new(self.prop("page")?, mesh, book).shown(turning);
        self.parts.push(Part {
            source: Source::Props,
            bindings,
            ..part
        });

        self.leaf("cover", rect(-188.0, -50.0, 376.0, 296.0), book, [open])?;
        self.leaf("shine", rect(-180.0, -81.0, 52.0, 52.0), last, turning)?;
        for (x, peak) in [(-128.0, 0.29), (44.0, 0.71)] {
            // Light runs over the foil of each cover in turn.
            let shine = [
                shown(Dial::Page, peak - 0.21, peak),
                shown(Dial::Page, peak + 0.21, peak),
            ];
            self.leaf("shine", rect(x, 2.0, 84.0, 84.0), book, shine)?;
        }
        let hold = Hold {
            book,
            corner: last,
            corner_at: self.skeleton.bones[last].pivot,
            cover: vec2(190.0, 149.0) * SCALE,
            middle: MIDDLE,
        };
        Ok((hold, Page { first }))
    }

    fn leaf(
        &mut self,
        tile: &str,
        rect: Rect,
        bone: usize,
        seen: impl IntoIterator<Item = Shown>,
    ) -> Result<(), Missing> {
        let part = Part::new(self.prop(tile)?, Mesh::grid(rect, 1, 1), bone).shown(seen);
        self.parts.push(Part {
            source: Source::Props,
            ..part
        });
        Ok(())
    }

    fn prop(&self, name: &str) -> Result<Rect, Missing> {
        let tile = self.sheets.props.tiles.get(name);
        tile.copied()
            .ok_or_else(|| Missing(format!("prop {name:?}")))
    }
}

/// Where the upper edge of a page is, from the spine at 0 to the corner at 1.
/// The corner goes over first, and the middle still hangs back.
fn curl(along: f32, turned: f32) -> Vec2 {
    let (sin, cos) = (PI * turned).sin_cos();
    let rise = along * (1.88 - 0.88 * along);
    let back = 121.0 * along * (1.0 - along) * sin.powi(3);
    vec2(
        -PAGE.x * along * cos - back,
        3.0 - (58.0 + 17.0 * sin) * rise,
    )
}

impl Hold {
    /// Tips the book up from a lap, where it lies flat. Call it after the
    /// skeleton has moved.
    pub fn lift(&self, skeleton: &mut Skeleton, up: f32) {
        let lap = Self::lap(up);
        if lap == 0.0 {
            return;
        }
        let flat = smooth(0.22, 0.0, up);
        let book = &mut skeleton.worlds[self.book];
        let middle = book.apply(self.middle);
        let tipped = TIPPED * lap;
        let lower = book.y * (330.0 * lap * tipped.cos() + 146.0 * flat);
        book.y = book.y * mix(tipped, tipped + FRAC_PI_2 - TIPPED, flat).cos();
        book.origin += middle + lower - book.apply(self.middle);
    }

    /// How much of its weight is still on the lap
    pub fn lap(up: f32) -> f32 {
        smooth(0.55, 0.0, up)
    }
}

impl Page {
    /// Bends the page as far as it is turned.
    pub fn turn(self, skeleton: &mut Skeleton, dials: &Dials) {
        for index in 0..=BENDS {
            let along = index as f32 / BENDS as f32;
            let bone = self.first + index;
            let shift = curl(along, dials[Dial::Page]) - curl(along, 0.0);
            skeleton.bones[bone].rest = shift * SCALE;
            skeleton.follow(bone..bone + 1, dials);
        }
    }
}
