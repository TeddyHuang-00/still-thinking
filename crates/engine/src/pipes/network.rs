//! Tiles that carry water once they are turned the right way.

use std::collections::VecDeque;

use serde::{Deserialize, Serialize};

use crate::{grid::Grid, rng::Rng};

/// The sides of a tile that its pipe leads to: up, right, down and left, from
/// the lowest bit.
pub type Ends = u8;

/// The same tile after a quarter turn clockwise.
pub fn turned(ends: Ends) -> Ends {
    (ends << 1 | ends >> 3) & 0b1111
}

/// The opposite side.
const fn back(side: usize) -> usize {
    (side + 2) % 4
}

/// The different ways in which a tile can lie.
pub fn ways(ends: Ends) -> impl Iterator<Item = Ends> {
    let all = std::iter::successors(Some(ends), |&ends| Some(turned(ends)));
    // A straight pipe looks the same after half a turn.
    all.take(if ends == turned(turned(ends)) { 2 } else { 4 })
}

fn middle(grid: Grid) -> usize {
    usize::from(grid.height / 2) * usize::from(grid.width) + usize::from(grid.width / 2)
}

/// A board of tiles that make up a single tree, so water from the source can
/// reach every tile and there is never one pipe too many.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Network {
    pub grid: Grid,
    pub tiles: Vec<Ends>,
    pub source: usize,
}

impl Network {
    pub fn grid(&self) -> Grid {
        self.grid
    }

    /// The cell next to another one, unless an edge is there. If the grid
    /// wraps, only the left and right edges touch: without any edge there would
    /// be no place to start.
    pub fn beside(&self, cell: usize, side: usize) -> Option<usize> {
        let (width, height) = (usize::from(self.grid.width), usize::from(self.grid.height));
        let (x, y) = (cell % width, cell / width);
        // One step back is as good as one less than a whole round.
        let (x, y) = match side {
            0 => (x, y + height - 1),
            1 => (x + 1, y),
            2 => (x, y + 1),
            _ => (x + width - 1, y),
        };
        let inside = match side {
            0 => y >= height,
            1 => x < width,
            2 => y < height,
            _ => x >= width,
        };
        let around = self.grid.wraps && side % 2 == 1;
        (inside || around).then_some(y % height * width + x % width)
    }

    /// Before any tiles are laid out.
    pub fn blank(grid: Grid) -> Self {
        Self {
            grid,
            tiles: vec![0; grid.area()],
            source: middle(grid),
        }
    }

    /// A finished network, grown at random from the middle.
    pub fn grow(grid: Grid, rng: &mut Rng) -> Self {
        let mut network = Self::blank(grid);
        let middle = network.source;
        // Growing from a random end makes for many short branches, and from the
        // newest for a few long ones. The best boards have some of both.
        let mut ends = vec![middle];
        while !ends.is_empty() {
            let at = if rng.below(3) == 0 {
                rng.below(ends.len() as u32) as usize
            } else {
                ends.len() - 1
            };
            let cell = ends[at];
            let free = |side: &usize| {
                let beside = network.beside(cell, *side);
                beside.is_some_and(|beside| network.tiles[beside] == 0 && beside != middle)
            };
            let sides: Vec<usize> = (0..4).filter(free).collect();
            // A crossing with four ends never needs a turn, so there are none.
            if sides.is_empty() || network.tiles[cell].count_ones() == 3 {
                ends.swap_remove(at);
                continue;
            }
            let side = sides[rng.below(sides.len() as u32) as usize];
            let next = network.beside(cell, side).expect("it was free");
            network.tiles[cell] |= 1 << side;
            network.tiles[next] |= 1 << back(side);
            ends.push(next);
        }
        network
    }

    /// Whether every cell got a tile.
    fn is_whole(&self) -> bool {
        !self.tiles.contains(&0)
    }

    /// How many tiles the water passes on its way to each one, or `None` for
    /// those that stay dry. A `loose` tile takes it in from any side, and
    /// passes it on to wherever another pipe meets it.
    pub fn reach(&self, loose: &[usize]) -> Vec<Option<u16>> {
        let mut reach = vec![None; self.tiles.len()];
        reach[self.source] = Some(0);
        let mut next = VecDeque::from([self.source]);
        while let Some(cell) = next.pop_front() {
            for side in 0..4 {
                let Some(beside) = self.beside(cell, side) else {
                    continue;
                };
                let out = loose.contains(&cell) || self.tiles[cell] & 1 << side != 0;
                let into = loose.contains(&beside) || self.tiles[beside] & 1 << back(side) != 0;
                if out && into && reach[beside].is_none() {
                    reach[beside] = reach[cell].map(|steps| steps + 1);
                    next.push_back(beside);
                }
            }
        }
        reach
    }

    /// The tiles that water reaches.
    pub fn wet(&self, loose: &[usize]) -> Vec<bool> {
        let reach = self.reach(loose).into_iter();
        reach.map(|steps| steps.is_some()).collect()
    }

    /// Turns every tile at random, except the source.
    fn scramble(&mut self, rng: &mut Rng) {
        for cell in (0..self.tiles.len()).filter(|&cell| cell != self.source) {
            let ends = &mut self.tiles[cell];
            for _ in 0..rng.below(4) {
                *ends = turned(*ends);
            }
        }
    }

    /// The ways in which a tile fits the edges and the water around it.
    pub fn snug(&self, cell: usize, wet: &[bool]) -> Vec<Ends> {
        let fits = |ends: &Ends| {
            (0..4).all(|side| {
                let out = ends & 1 << side != 0;
                match self.beside(cell, side) {
                    None => !out,
                    Some(beside) if wet[beside] => {
                        out == (self.tiles[beside] & 1 << back(side) != 0)
                    }
                    Some(_) => true,
                }
            })
        };
        ways(self.tiles[cell]).filter(fits).collect()
    }

    /// Whether a tile that carries water points at a dry one.
    pub fn is_next(&self, cell: usize, wet: &[bool]) -> bool {
        !wet[cell]
            && (0..4).any(|side| {
                let beside = self.beside(cell, side);
                beside
                    .is_some_and(|beside| wet[beside] && self.tiles[beside] & 1 << back(side) != 0)
            })
    }

    /// The ways in which each tile may lie on a finished board.
    pub fn possible(&self) -> Vec<Vec<Ends>> {
        let mut plan = Plan::new(self);
        plan.fit();
        plan.ways
    }

    /// Turns every dry tile that the water could flow into and that fits only
    /// one way, and goes on from there. Tiles to `keep` stay as they are. The
    /// water may come from a tile that lies wrong, so no tile turns to a way
    /// that isn't `possible`.
    pub fn settle(&mut self, loose: &[usize], keep: Option<usize>, possible: &[Vec<Ends>]) {
        loop {
            let wet = self.wet(loose);
            let turn = (0..self.tiles.len()).find_map(|cell| {
                let free = keep != Some(cell) && !loose.contains(&cell);
                let fits = if free && self.is_next(cell, &wet) {
                    self.snug(cell, &wet)
                } else {
                    vec![]
                };
                (fits.len() == 1 && possible[cell].contains(&fits[0])).then(|| (cell, fits[0]))
            });
            let Some((cell, ends)) = turn else { return };
            self.tiles[cell] = ends;
        }
    }
}

/// The fewest quarter turns from one way to lie to another. Turning left as
/// well can save some.
pub fn turns(from: Ends, to: Ends, both_ways: bool) -> u32 {
    let all = std::iter::successors(Some(from), |&ends| Some(turned(ends)));
    let right = all.take(4).position(|ends| ends == to).unwrap_or(0) as u32;
    if both_ways && right == 3 { 1 } else { right }
}

/// A new board and the solution that it was made from.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Works {
    pub network: Network,
    pub solution: Vec<Ends>,
}

pub fn make(grid: Grid, rng: &mut Rng) -> Works {
    loop {
        let mut network = Network::grow(grid, rng);
        if !network.is_whole() {
            continue;
        }
        let solution = network.tiles.clone();
        network.scramble(rng);
        if network.wet(&[]).contains(&false) {
            return Works { network, solution };
        }
    }
}

/// What is known about how each tile must lie.
#[derive(Clone, Debug)]
pub struct Plan<'a> {
    network: &'a Network,
    /// The ways still open to each tile.
    pub ways: Vec<Vec<Ends>>,
}

impl<'a> Plan<'a> {
    pub fn new(network: &'a Network) -> Self {
        let ways = network.tiles.iter().map(|&ends| ways(ends).collect());
        Self {
            network,
            ways: ways.collect(),
        }
    }

    /// Whether a side of a cell must have a pipe, can't have one, or may.
    fn side(&self, cell: usize, side: usize) -> Option<bool> {
        let mut ways = self.ways[cell].iter().map(|ends| ends & 1 << side != 0);
        let first = ways.next()?;
        ways.all(|way| way == first).then_some(first)
    }

    /// Rules out whatever doesn't fit the neighbours of a cell. Returns whether
    /// that changed anything.
    fn narrow(&mut self, cell: usize) -> bool {
        let sides: [Option<bool>; 4] =
            std::array::from_fn(|side| match self.network.beside(cell, side) {
                Some(beside) => self.side(beside, back(side)),
                None => Some(false),
            });
        let before = self.ways[cell].len();
        self.ways[cell].retain(|ends| {
            let mut sides = sides.iter().enumerate();
            sides.all(|(side, known)| known.is_none_or(|known| known == (ends & 1 << side != 0)))
        });
        self.ways[cell].len() < before
    }

    /// Uses edges and neighbours until they tell no more.
    pub fn fit(&mut self) {
        let mut next: Vec<usize> = (0..self.ways.len()).rev().collect();
        while let Some(cell) = next.pop() {
            if self.narrow(cell) {
                next.extend((0..4).filter_map(|side| self.network.beside(cell, side)));
            }
        }
    }

    /// The only way that a tile can lie, if that is known.
    pub fn sure(&self, cell: usize) -> Option<Ends> {
        let ways = &self.ways[cell];
        (ways.len() == 1).then(|| ways[0])
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_board_can_be_finished_and_starts_unfinished() {
        let mut rng = Rng::new(2);
        for (width, height) in [(5, 5), (7, 9), (11, 15)] {
            for _ in 0..50 {
                let works = make(Grid::new(width, height), &mut rng);
                let mut network = works.network.clone();
                assert!(network.wet(&[]).contains(&false));
                for (tile, &right) in network.tiles.iter().zip(&works.solution) {
                    assert!(ways(*tile).any(|way| way == right));
                }
                network.tiles.clone_from(&works.solution);
                assert!(!network.wet(&[]).contains(&false));
                let ends: u32 = network.tiles.iter().map(|ends| ends.count_ones()).sum();
                assert_eq!(ends as usize, 2 * (network.tiles.len() - 1), "a tree");
            }
        }
    }

    #[test]
    fn plans_never_rule_out_the_solution() {
        let mut rng = Rng::new(3);
        let mut sure = 0;
        for _ in 0..40 {
            let Works { network, solution } = make(Grid::new(11, 15), &mut rng);
            let mut plan = Plan::new(&network);
            plan.fit();
            let mut ways = plan.ways.iter().zip(&solution);
            assert!(ways.all(|(ways, right)| ways.contains(right)));
            sure += (0..165).filter(|&cell| plan.sure(cell).is_some()).count();
        }
        assert!(sure > 40 * 150);
    }

    #[test]
    fn water_settles_only_what_can_lie_one_way() {
        let mut rng = Rng::new(3);
        let mut settled = 0;
        for _ in 0..50 {
            let Works { mut network, .. } = make(Grid::new(7, 9), &mut rng);
            let before = network.wet(&[]).iter().filter(|&&wet| wet).count();
            let possible = network.possible();
            network.settle(&[], None, &possible);
            let wet = network.wet(&[]);
            settled += wet.iter().filter(|&&wet| wet).count() - before;
            for cell in (0..63).filter(|&cell| network.is_next(cell, &wet)) {
                let fits = network.snug(cell, &wet);
                assert!(fits.len() != 1 || !possible[cell].contains(&fits[0]));
            }
        }
        assert!((50..1000).contains(&settled), "{settled}");
    }

    #[test]
    fn turning_left_saves_turns() {
        assert_eq!(
            (turns(0b0011, 0b1001, false), turns(0b0011, 0b1001, true)),
            (3, 1)
        );
        assert_eq!(
            (turns(0b0101, 0b1010, false), turns(0b0101, 0b0101, true)),
            (1, 0)
        );
    }
}
