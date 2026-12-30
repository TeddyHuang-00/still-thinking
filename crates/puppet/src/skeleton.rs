//! Bones that carry each other, from the waist to the tips of the hair.

use std::{collections::HashMap, ops::Range};

use crate::{
    dial::{Dial, Dials},
    hang::Hang,
    math::{Affine, Vec2, vec2},
};

#[derive(Debug)]
pub struct Bone {
    pub parent: Option<usize>,
    pub pivot: Vec2,
    /// Where it is, even with all dials at 0
    pub angle: f32,
    pub rest: Vec2,
    pub follows: Vec<Follow>,
    pub hang: Option<Hang>,
}

/// What a bone does when a dial is turned.
#[derive(Clone, Copy, Debug)]
pub struct Follow {
    dial: Dial,
    how: Motion,
    /// For each 1 below 0, and above
    below: f32,
    above: f32,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Motion {
    Turn,
    Right,
    Down,
    Widen,
    Heighten,
}

impl Follow {
    const fn new(dial: Dial, how: Motion, much: f32) -> Self {
        Self {
            dial,
            how,
            below: much,
            above: much,
        }
    }

    pub const fn turn(dial: Dial, radians: f32) -> Self {
        Self::new(dial, Motion::Turn, radians)
    }

    pub const fn right(dial: Dial, by: f32) -> Self {
        Self::new(dial, Motion::Right, by)
    }

    pub const fn down(dial: Dial, by: f32) -> Self {
        Self::new(dial, Motion::Down, by)
    }

    pub const fn widen(dial: Dial, by: f32) -> Self {
        Self::new(dial, Motion::Widen, by)
    }

    pub const fn heighten(dial: Dial, by: f32) -> Self {
        Self::new(dial, Motion::Heighten, by)
    }

    /// Goes another way below 0 than above.
    #[must_use]
    pub const fn below(self, below: f32) -> Self {
        Self { below, ..self }
    }

    fn of(&self, dials: &Dials) -> f32 {
        let value = dials[self.dial];
        value * if value < 0.0 { self.below } else { self.above }
    }
}

/// Something that can be found by its name: a pivot and a tip on a bone
#[derive(Clone, Copy, Debug)]
pub struct Mark {
    pub bone: usize,
    pub pivot: Vec2,
    pub tip: Vec2,
}

#[derive(Debug, Default)]
pub struct Skeleton {
    pub bones: Vec<Bone>,
    /// Where each bone is now
    pub worlds: Vec<Affine>,
    pub marks: HashMap<String, Mark>,
}

impl Skeleton {
    pub fn add(&mut self, parent: Option<usize>, pivot: Vec2, follows: Vec<Follow>) -> usize {
        let bone = self.bones.len();
        self.bones.push(Bone {
            parent,
            pivot,
            angle: 0.0,
            rest: Vec2::ZERO,
            follows,
            hang: None,
        });
        self.worlds.push(Affine::IDENTITY);
        bone
    }

    /// Lets something on a bone be found again.
    pub fn name(&mut self, name: &str, bone: usize, pivot: Vec2, tip: Vec2) {
        self.marks
            .insert(name.to_owned(), Mark { bone, pivot, tip });
    }

    /// Where a bone is that has nothing on its mind.
    fn place(&self, bone: &Bone, dials: &Dials) -> Affine {
        let parent = self.mount(bone);
        let mut angle = bone.angle + bone.hang.as_ref().map_or(0.0, Hang::angle);
        let mut shift = bone.rest;
        let mut stretch = vec2(1.0, 1.0);
        for follow in &bone.follows {
            let much = follow.of(dials);
            match follow.how {
                Motion::Turn => angle += much,
                Motion::Right => shift.x += much,
                Motion::Down => shift.y += much,
                Motion::Widen => stretch.x += much,
                Motion::Heighten => stretch.y += much,
            }
        }
        parent.around(bone.pivot, bone.pivot + shift, angle, stretch)
    }

    fn mount(&self, bone: &Bone) -> Affine {
        bone.parent
            .map_or(Affine::IDENTITY, |parent| self.worlds[parent])
    }

    /// Moves some bones to where the dials want them.
    pub fn follow(&mut self, bones: Range<usize>, dials: &Dials) {
        for index in bones {
            self.worlds[index] = self.place(&self.bones[index], dials);
        }
    }

    /// Lets everything hang still.
    pub fn rest(&mut self) {
        for hang in self.bones.iter_mut().filter_map(|bone| bone.hang.as_mut()) {
            hang.rest();
        }
    }

    /// Lets time pass, for at most one step of a spring. What hangs is pulled
    /// along by what it hangs on.
    pub fn swing(&mut self, bones: Range<usize>, dials: &Dials, seconds: f32) {
        for index in bones {
            let mount = self.mount(&self.bones[index]);
            let pull = self.bones[index]
                .parent
                .and_then(|parent| self.bones[parent].hang.as_ref())
                .map_or(0.0, |hang| hang.flex);
            let bone = &mut self.bones[index];
            if let Some(hang) = &mut bone.hang {
                hang.swing(&mount, bone.pivot, pull, dials, seconds);
            }
            self.worlds[index] = self.place(&self.bones[index], dials);
        }
    }

    /// Where a mark is now, or its tip.
    pub fn find(&self, mark: &Mark, tip: bool) -> Vec2 {
        self.worlds[mark.bone].apply(if tip { mark.tip } else { mark.pivot })
    }
}
