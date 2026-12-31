//! A bot that plays Minesweeper one square at a time.

use super::{
    Density, MinesSize,
    board::{Board, MinesStatus},
    solver::Skill,
};
use crate::rng::Rng;

/// Moves spent looking at a finished board and laying out the next one.
pub const PAUSE: u32 = 4;

/// Not saved: after a reload, bots simply lay out new boards.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Bot {
    pub size: MinesSize,
    density: Density,
    twisted: bool,
    board: Board,
    /// Squares already proved safe but not yet dug.
    safe: Vec<usize>,
    pause: u32,
}

/// How a board ended.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Outcome {
    pub size: MinesSize,
    pub density: Density,
    pub won: bool,
    /// Safe squares dug.
    pub dug: usize,
}

impl Bot {
    pub fn new((size, density): (MinesSize, Density), twisted: bool) -> Self {
        Self {
            size,
            density,
            twisted,
            board: size.board(density, twisted),
            safe: vec![],
            pause: 0,
        }
    }

    pub const fn board(&self) -> &Board {
        &self.board
    }

    /// Makes one move. Returns the outcome when that move ends a board. The
    /// next board is like `next`.
    pub fn step(
        &mut self,
        skill: Skill,
        next: (MinesSize, Density),
        rng: &mut Rng,
    ) -> Option<Outcome> {
        if self.pause > 0 {
            self.pause -= 1;
            if self.pause == 0 {
                *self = Self::new(next, self.twisted);
            }
            return None;
        }
        let cell = self.choose(skill, rng);
        self.board.dig_unaided(cell, rng);
        self.board.is_over().then(|| {
            self.pause = PAUSE;
            Outcome {
                size: self.size,
                density: self.density,
                won: self.board.status() == MinesStatus::Won,
                dug: self.board.dug(),
            }
        })
    }

    fn choose(&mut self, skill: Skill, rng: &mut Rng) -> usize {
        if self.board.status() == MinesStatus::Fresh {
            return self.board.middle();
        }
        loop {
            while let Some(cell) = self.safe.pop() {
                if self.board.is_covered(cell) {
                    return cell;
                }
            }
            let known = self.board.knowledge();
            let Some(found) = known.deduce(skill) else {
                let guess = known.guess(skill, rng);
                return guess.unwrap_or_else(|| self.board.middle());
            };
            for cell in found.mines {
                self.board.toggle_flag(cell);
            }
            self.safe = found.safe;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Share of boards won, and mean share of safe squares dug.
    fn play(skill: Skill, size: MinesSize, boards: u32) -> (f64, f64) {
        let mut rng = Rng::new(11);
        let mut bot = Bot::new((size, Density::Usual), false);
        let (mut won, mut dug, mut ended) = (0, 0, 0);
        while ended < boards {
            if let Some(outcome) = bot.step(skill, (size, Density::Usual), &mut rng) {
                won += u32::from(outcome.won);
                dug += outcome.dug;
                ended += 1;
            }
        }
        let boards = f64::from(boards);
        (
            f64::from(won) / boards,
            dug as f64 / boards / size.safe_squares(Density::Usual) as f64,
        )
    }

    #[test]
    fn each_skill_beats_the_one_below() {
        for size in MinesSize::ALL {
            let results = Skill::ALL.map(|skill| play(skill, size, 600));
            for pair in results.windows(2) {
                assert!(
                    pair[1].0 > pair[0].0 || pair[0].0 == 0.0,
                    "{size:?} {results:?}"
                );
                assert!(pair[1].1 > pair[0].1, "{size:?} {results:?}");
            }
        }
    }

    #[test]
    fn a_logical_bot_never_digs_a_square_it_proved_to_be_a_mine() {
        let mut rng = Rng::new(4);
        let mut bot = Bot::new((MinesSize::Medium, Density::Usual), false);
        for _ in 0..20_000 {
            bot.step(Skill::Pairs, (MinesSize::Medium, Density::Usual), &mut rng);
            assert!(!bot.board().picture().contains('W'));
        }
    }
}
