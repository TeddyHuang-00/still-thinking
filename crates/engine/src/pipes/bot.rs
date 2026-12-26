//! A bot that turns one tile at a time.

use serde::{Deserialize, Serialize};

use super::{
    PipesPicture, PipesSize,
    network::{Ends, Network, Plan, Works, make, turned, turns},
};
use crate::{pay, rng::Rng};

/// Moves spent looking at a finished board and laying out the next one.
pub const PAUSE: u32 = 4;

/// How a bot finds the next tile, from worst to best. All of them can tell how a
/// tile lies once there is only one way left. Those that pick a tile too early turn
/// it for nothing.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Skill {
    /// Picks any tile.
    Tinker,
    /// Picks one at the edge or beside what is done.
    Neighbour,
    /// Picks only tiles that fit one way, and tries out the last few.
    Fitter,
    /// Knows the whole board before the first turn, and turns both ways.
    Planner,
}

impl Skill {
    pub const ALL: [Self; 4] = [Self::Tinker, Self::Neighbour, Self::Fitter, Self::Planner];

    pub fn at(level: u32) -> Self {
        Self::ALL[(level as usize).min(Self::ALL.len() - 1)]
    }
}

/// Not saved: after a reload, bots simply start new boards.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Bot {
    pub size: PipesSize,
    twisted: bool,
    pub network: Network,
    solution: Vec<Ends>,
    /// The tiles that the bot has worked out.
    done: Vec<bool>,
    turns: u32,
    fewest: u32,
    pause: u32,
}

impl Bot {
    /// Without a board. The first step lays one out.
    pub fn new(size: PipesSize, twisted: bool) -> Self {
        Self {
            size,
            twisted,
            network: Network::blank(size.grid()),
            solution: vec![],
            done: vec![],
            turns: 0,
            fewest: 0,
            pause: 1,
        }
    }

    fn lay_out(&mut self, skill: Skill, size: PipesSize, rng: &mut Rng) {
        let grid = size.grid().wrapping(self.twisted);
        let Works { network, solution } = make(grid, rng);
        let pairs = network.tiles.iter().zip(&solution);
        let mut plan = Plan::new(&network);
        match skill {
            Skill::Tinker | Skill::Neighbour => {}
            Skill::Fitter => plan.fit(),
            Skill::Planner => plan.ways = solution.iter().map(|&ends| vec![ends]).collect(),
        }
        let sure = |cell| plan.sure(cell).is_some();
        *self = Self {
            size,
            twisted: self.twisted,
            done: (0..solution.len()).map(sure).collect(),
            turns: 0,
            fewest: pairs.map(|(&from, &to)| turns(from, to, false)).sum(),
            pause: 0,
            network,
            solution,
        };
    }

    /// Makes one turn and returns the flow it brought. The next board is laid out in
    /// `size`.
    pub fn step(&mut self, skill: Skill, size: PipesSize, rng: &mut Rng) -> f64 {
        if self.pause > 0 {
            self.pause -= 1;
            if self.pause == 0 {
                self.lay_out(skill, size, rng);
            }
            return 0.0;
        }
        let cell = self.choose(skill, rng);
        let tile = &mut self.network.tiles[cell];
        // The best bots also turn left, which the others never think of.
        let left = skill == Skill::Planner && turned(self.solution[cell]) == *tile;
        *tile = if left {
            self.solution[cell]
        } else {
            turned(*tile)
        };
        self.turns += 1;
        if self.network.tiles != self.solution {
            return 0.0;
        }
        self.pause = PAUSE;
        pay::flow(self.size, self.fewest, self.turns, 1.0)
    }

    pub fn picture(&self) -> PipesPicture {
        let wet = self.network.wet(&[]).into_iter();
        let tiles = self.network.tiles.iter().zip(wet);
        PipesPicture {
            width: self.network.grid().width,
            tiles: tiles.map(|(ends, wet)| ends + 16 * u8::from(wet)).collect(),
        }
    }

    fn choose(&mut self, skill: Skill, rng: &mut Rng) -> usize {
        loop {
            // What is worked out comes first, starting where the water is.
            let wrong = |&cell: &usize| self.network.tiles[cell] != self.solution[cell];
            let known = (0..self.done.len())
                .filter(|&cell| self.done[cell])
                .filter(wrong);
            let wet = self.network.wet(&[]);
            if let Some(cell) =
                known.min_by_key(|&cell| !wet[cell] && !self.network.is_next(cell, &wet))
            {
                return cell;
            }
            let open: Vec<usize> = (0..self.done.len())
                .filter(|&cell| !self.done[cell])
                .collect();
            let beside = |&cell: &usize| {
                (0..4).any(|side| {
                    self.network
                        .beside(cell, side)
                        .is_none_or(|cell| self.done[cell])
                })
            };
            let near: Vec<usize> = open.iter().copied().filter(beside).collect();
            let pick =
                |cells: &[usize], rng: &mut Rng| cells[rng.below(cells.len() as u32) as usize];
            let cell = match skill {
                Skill::Tinker => pick(&open, rng),
                _ => pick(if near.is_empty() { &open } else { &near }, rng),
            };
            let decided = self.network.snug(cell, &self.done).len() == 1;
            // Trying out one that isn't decided works now and then.
            let odds = if skill == Skill::Tinker { 9 } else { 4 };
            if decided || rng.below(odds) == 0 {
                self.done[cell] = true;
            } else {
                return cell;
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_skill_beats_the_one_below() {
        for size in PipesSize::ALL {
            let mut rng = Rng::new(4);
            let earned = Skill::ALL.map(|skill| {
                let mut bot = Bot::new(size, false);
                let moves = (0..60_000).map(|_| bot.step(skill, size, &mut rng));
                moves.sum::<f64>() / 60_000.0
            });
            println!("{size:?} {earned:.3?}");
            assert!(
                earned.windows(2).all(|pair| pair[1] > 1.1 * pair[0]),
                "{size:?} {earned:?}"
            );
        }
    }
}
