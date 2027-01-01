//! A sleeve that turns along with the arm in it. Both of its sides are painted,
//! and each of them is half of a tube.

use std::f32::consts::{FRAC_PI_2, PI};

use crate::{
    dial::{Dial, Dials},
    math::{mix, smooth},
};

/// A tube that is turned less than this looks just like its painted side.
const STILL: f32 = 0.01;
/// The outline stays where it is painted. What turns ends before it, between
/// these parts of the way from the middle to the edge.
const INK: (f32, f32) = (0.985, 0.87);

/// One side of a sleeve, as a grid with a row for each of its rings
#[derive(Clone, Debug)]
pub struct Tube {
    /// How far it is turned at the cuff and at the elbow, up to half a circle
    pub turns: [Dial; 2],
    pub inner: bool,
    pub columns: usize,
    pub rings: Vec<Ring>,
}

#[derive(Clone, Copy, Debug)]
pub struct Ring {
    /// The painted edges, from 0 to 1 across the tile. What is on the first
    /// one comes to the front when the arm turns.
    pub edges: (f32, f32),
    /// Where the left and right edges of the tile itself are
    pub tile: (f32, f32),
    /// How much it listens to the elbow, and not to the cuff
    pub late: f32,
}

/// A point on a tube
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Spot {
    /// How far from the middle of the arm it is
    pub at: f32,
    /// What is painted there, from 0 to 1 across the tile
    pub paint: f32,
    /// How much can be seen of it
    pub alpha: f32,
}

impl Tube {
    /// Whether it looks any different from what is painted
    pub fn is_turned(&self, dials: &Dials) -> bool {
        self.turns.iter().any(|&dial| dials[dial].sin() > STILL)
    }

    /// Where all of its points are now, ring by ring
    pub fn spots(&self, dials: &Dials) -> impl Iterator<Item = Spot> {
        let [cuff, elbow] = self.turns.map(|dial| dials[dial]);
        self.rings.iter().flat_map(move |ring| {
            let turn = mix(cuff, elbow, ring.late);
            let part = |column| column as f32 / self.columns as f32;
            (0..=self.columns).map(move |column| ring.spot(self.inner, turn, part(column)))
        })
    }
}

impl Ring {
    /// Goes across what can be seen of one side. The outer one leaves over the
    /// second edge, while the inner one comes in over the first.
    fn spot(&self, inner: bool, turn: f32, part: f32) -> Spot {
        let seam = turn - FRAC_PI_2;
        let (seen, painted) = if inner {
            let seen = mix(-FRAC_PI_2, seam, part);
            (seen, seen + PI - turn)
        } else {
            let seen = mix(seam, FRAC_PI_2, part);
            (seen, seen - turn)
        };
        // The outline must not come to the front. And what is next to it is
        // painted from the side, so it must not get wider than that.
        let aside = turn.sin().abs();
        let within = 1.0 - 0.09 * smooth(0.0, 0.34, aside);
        let narrow = 1.0 - 0.44 * aside * painted.cos();
        let across = |way: f32| mix(self.edges.0, self.edges.1, 0.5 + 0.5 * way);
        Spot {
            at: mix(self.tile.0, self.tile.1, across(seen.sin())),
            paint: across(painted.sin() * within * narrow),
            alpha: smooth(INK.0, INK.1, seen.sin().abs()),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const RING: Ring = Ring {
        edges: (0.2, 0.8),
        tile: (-50.0, 50.0),
        late: 0.0,
    };

    fn near(a: f32, b: f32) -> bool {
        (a - b).abs() < 1e-4
    }

    #[test]
    fn it_looks_as_painted_before_and_after_a_turn() {
        for (inner, turn) in [(false, 0.0), (true, PI)] {
            for step in 0..=10 {
                let spot = RING.spot(inner, turn, step as f32 / 10.0);
                assert!(near(spot.at, 100.0 * (spot.paint - 0.5)), "{spot:?}");
            }
            let (from, to) = (RING.spot(inner, turn, 0.0), RING.spot(inner, turn, 1.0));
            assert!(near(from.at, -30.0) && near(to.at, 30.0));
        }
    }

    #[test]
    fn both_sides_share_a_seam_that_moves_across() {
        let mut before = -30.0;
        for step in 1..10 {
            let turn = PI * step as f32 / 10.0;
            let (inner, outer) = (RING.spot(true, turn, 1.0), RING.spot(false, turn, 0.0));
            assert!(near(inner.at, outer.at));
            assert!(outer.at > before);
            assert!(near(RING.spot(true, turn, 0.0).at, -30.0));
            assert!(near(RING.spot(false, turn, 1.0).at, 30.0));
            before = outer.at;
        }
    }
}
