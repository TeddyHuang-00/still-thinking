//! A bot that sends off one arrow at a time.

use serde::{Deserialize, Serialize};

use super::{
    ArrowsPicture, ArrowsSize, Links,
    board::{Board, Order},
};
use crate::{pay, rng::Rng};

/// Moves spent looking at an empty board and laying out the next one.
pub const PAUSE: u32 = 4;

/// How a bot chooses an arrow, from worst to best.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Skill {
    /// Taps any arrow, whatever is in its way.
    Tapper,
    /// Looks whether the way is clear.
    Looker,
    /// Carries on a chain whenever one of the arrows does.
    Follower,
    /// Clears the way for a long chain before starting it.
    Planner,
}

impl Skill {
    pub const ALL: [Self; 4] = [Self::Tapper, Self::Looker, Self::Follower, Self::Planner];

    pub fn at(level: u32) -> Self {
        Self::ALL[(level as usize).min(Self::ALL.len() - 1)]
    }

    /// Picks the next arrow. It may be one that can't leave yet.
    pub fn choose(self, board: &Board, order: &Order, links: &Links, rng: &mut Rng) -> usize {
        let mut any = |from: &[usize]| from[rng.below(from.len() as u32) as usize];
        if self == Self::Tapper {
            let left: Vec<usize> = (0..board.gone.len())
                .filter(|&arrow| !board.gone[arrow])
                .collect();
            return any(&left);
        }
        let mut free = order.free(&board.gone);
        if self >= Self::Follower {
            let chained: Vec<usize> = links.iter().filter(|link| free.contains(link)).collect();
            if !chained.is_empty() {
                free = chained;
            } else if self == Self::Planner {
                // Whatever leads nowhere goes first, because it may be in the
                // way of a longer chain.
                let mut tries = TRIES;
                let next = free
                    .iter()
                    .map(|&arrow| (chain(board, order, arrow, &mut tries), arrow))
                    .collect::<Vec<_>>();
                let nowhere = next.iter().find(|&&(length, _)| length == 1);
                let longest = next.iter().max();
                return nowhere.or(longest).map_or(free[0], |&(_, arrow)| arrow);
            }
        }
        if self == Self::Planner {
            let mut tries = TRIES;
            let next = free
                .iter()
                .max_by_key(|&&arrow| chain(board, order, arrow, &mut tries));
            return next.copied().unwrap_or(free[0]);
        }
        any(&free)
    }
}

/// The most launches that a planner thinks through for one move.
const TRIES: u32 = 60;

/// How long a chain can get that starts with an arrow, as far as one can see
/// with some tries.
fn chain(board: &Board, order: &Order, arrow: usize, tries: &mut u32) -> u32 {
    if *tries == 0 {
        return 1;
    }
    *tries -= 1;
    let mut board = board.clone();
    let freed = board.launch(arrow, order);
    let rest = freed
        .into_iter()
        .map(|next| chain(&board, order, next, tries));
    1 + rest.max().unwrap_or(0)
}

/// Not saved: after a reload, bots simply start new boards.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Bot {
    size: ArrowsSize,
    twisted: bool,
    board: Board,
    order: Order,
    links: Links,
    chain: u32,
    pause: u32,
}

impl Bot {
    /// Without a board. The first step lays one out.
    pub fn new(size: ArrowsSize, twisted: bool) -> Self {
        Self {
            size,
            twisted,
            board: Board::blank(size.grid()),
            order: Order::default(),
            links: Links::default(),
            chain: 0,
            pause: 1,
        }
    }

    /// Taps one arrow and returns the signals it brought. The next board is
    /// laid out in `size`.
    pub fn step(&mut self, skill: Skill, size: ArrowsSize, rng: &mut Rng) -> f64 {
        if self.pause > 0 {
            self.pause -= 1;
            if self.pause == 0 {
                let board = Board::make(size.grid(), size.longest(), self.twisted, rng);
                *self = Self {
                    order: board.order(),
                    board,
                    pause: 0,
                    ..Self::new(size, self.twisted)
                };
            }
            return 0.0;
        }
        let arrow = skill.choose(&self.board, &self.order, &self.links, rng);
        if !self.order.is_free(arrow, &self.board.gone) {
            self.chain = 0;
            self.links = Links::default();
            return 0.0;
        }
        self.chain = if self.links.contains(arrow) {
            self.chain + 1
        } else {
            1
        };
        let freed = self.board.launch(arrow, &self.order);
        self.links = Links::default();
        self.links.add(freed);
        let count = self.board.arrows.len();
        let arrows = self.board.size(arrow);
        let mut signals = pay::launch(self.size, count, arrows, self.chain, pay::LINK);
        if self.board.is_empty() {
            self.pause = PAUSE;
            signals += pay::cleared(self.size);
        }
        signals
    }

    /// Whether nothing is left on the board.
    pub fn wins(&self) -> bool {
        self.board.is_empty()
    }

    pub fn picture(&self) -> ArrowsPicture {
        ArrowsPicture::from(&self.board)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Signals for each move over many boards.
    fn earns(skill: Skill, size: ArrowsSize, twisted: bool) -> f64 {
        const MOVES: u32 = 6000;
        let (mut bot, mut rng) = (Bot::new(size, twisted), Rng::new(5));
        let signals: f64 = (0..MOVES).map(|_| bot.step(skill, size, &mut rng)).sum();
        signals / f64::from(MOVES)
    }

    #[test]
    fn better_bots_earn_more_on_every_board() {
        for size in ArrowsSize::ALL {
            for twisted in [false, true] {
                let pay = Skill::ALL.map(|skill| earns(skill, size, twisted));
                assert!(pay.is_sorted(), "{size:?}: {pay:?}");
            }
        }
    }
}
