//! Tower of Hanoi.

pub mod plan;

use serde::{Deserialize, Serialize};

use crate::game::MoveError;
use plan::{Carry, fewest_moves, quickest};

/// Moves spent looking at a finished tower and setting up the next one.
pub const PAUSE: u32 = 2;

/// Pegs and the disks on them, from the bottom up. Larger numbers are wider.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Tower {
    pub disks: u8,
    pub pegs: Vec<Vec<u8>>,
    pub moves: u32,
}

impl Tower {
    pub fn new(disks: u8, pegs: u8) -> Self {
        let mut tower = Self {
            disks,
            pegs: vec![vec![]; usize::from(pegs)],
            moves: 0,
        };
        tower.pegs[0] = (1..=disks).rev().collect();
        tower
    }

    /// Returns whether the move was allowed.
    pub fn carry(&mut self, Carry { from, to }: Carry) -> bool {
        let peg = |index: u8| self.pegs.get(usize::from(index));
        let (Some(source), Some(target)) = (peg(from), peg(to)) else {
            return false;
        };
        let allowed = match (source.last(), target.last()) {
            (Some(disk), Some(under)) => disk < under,
            (Some(_), None) => true,
            (None, _) => false,
        };
        if allowed && !self.is_done() {
            let disk = self.pegs[usize::from(from)].pop();
            self.pegs[usize::from(to)].extend(disk);
            self.moves += 1;
        }
        allowed
    }

    pub fn is_done(&self) -> bool {
        self.pegs.last().map(Vec::len) == Some(usize::from(self.disks))
    }

    pub fn fewest_moves(&self) -> u32 {
        fewest_moves(self.disks, self.pegs.len() as u8)
    }

    /// Whether a loaded tower could have come from real play.
    pub fn is_valid(&self) -> bool {
        let mut disks: Vec<u8> = self.pegs.concat();
        disks.sort_unstable();
        let stacked = |peg: &Vec<u8>| peg.is_sorted_by(|under, over| under > over);
        (1..=plan::TALLEST).contains(&self.disks)
            && (3..=4).contains(&self.pegs.len())
            && disks.iter().copied().eq(1..=self.disks)
            && self.pegs.iter().all(stacked)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum TowerMove {
    /// Puts away the current tower and sets up another.
    New { disks: u8 },
    /// Carries the top disk of one peg to another.
    Carry { from: u8, to: u8 },
}

/// What the player may see.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct TowerView {
    pub disks: u8,
    /// The disks on each peg, from the bottom up. Larger numbers are wider.
    pub pegs: Vec<Vec<u8>>,
    pub moves: u32,
    pub fewest: u32,
    pub done: bool,
    /// Counts every tower started, beginning at 1.
    pub number: u32,
    pub solved: u32,
}

/// The tower being moved by hand, and the record so far.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Desk {
    pub tower: Tower,
    number: u32,
    solved: u32,
}

impl Desk {
    pub fn new(disks: u8, pegs: u8) -> Self {
        Self {
            tower: Tower::new(disks, pegs),
            number: 1,
            solved: 0,
        }
    }

    pub fn set_up(&mut self, disks: u8, pegs: u8) {
        self.tower = Tower::new(disks, pegs);
        self.number += 1;
    }

    /// Returns whether this move finished the tower.
    pub fn carry(&mut self, step: Carry) -> Result<bool, MoveError> {
        if self.tower.is_done() || !self.tower.carry(step) {
            return Err(MoveError::NotNow);
        }
        let done = self.tower.is_done();
        self.solved += u32::from(done);
        Ok(done)
    }

    pub fn view(&self) -> TowerView {
        TowerView {
            disks: self.tower.disks,
            pegs: self.tower.pegs.clone(),
            moves: self.tower.moves,
            fewest: self.tower.fewest_moves(),
            done: self.tower.is_done(),
            number: self.number,
            solved: self.solved,
        }
    }

    pub fn is_valid(&self) -> bool {
        self.tower.is_valid()
    }
}

/// A bot that moves towers without a wasted move.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Bot {
    pub tower: Tower,
    pause: u32,
    /// Worked out again after loading, since it follows from the tower.
    #[serde(skip)]
    plan: Vec<Carry>,
}

impl Bot {
    pub fn new(disks: u8, pegs: u8) -> Self {
        Self {
            tower: Tower::new(disks, pegs),
            pause: 0,
            plan: vec![],
        }
    }

    /// Makes one move. Returns the finished tower's disks when it is done. The
    /// next tower has the given shape.
    pub fn step(&mut self, disks: u8, pegs: u8) -> Option<u8> {
        if self.pause > 0 {
            self.pause -= 1;
            if self.pause == 0 {
                *self = Self::new(disks, pegs);
            }
            return None;
        }
        if self.plan.is_empty() {
            self.plan = quickest(self.tower.disks, self.tower.pegs.len() as u8);
        }
        if let Some(&next) = self.plan.get(self.tower.moves as usize) {
            self.tower.carry(next);
        }
        self.tower.is_done().then(|| {
            self.pause = PAUSE;
            self.tower.disks
        })
    }

    /// Whether a loaded bot is somewhere along its plan.
    pub fn is_valid(&self) -> bool {
        if !self.tower.is_valid() || self.pause > PAUSE {
            return false;
        }
        let pegs = self.tower.pegs.len() as u8;
        let mut replay = Tower::new(self.tower.disks, pegs);
        for step in quickest(self.tower.disks, pegs)
            .into_iter()
            .take(self.tower.moves as usize)
        {
            replay.carry(step);
        }
        replay == self.tower
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plans_are_legal_and_as_short_as_possible() {
        for pegs in [3, 4] {
            for disks in 1..=12 {
                let mut tower = Tower::new(disks, pegs);
                for step in quickest(disks, pegs) {
                    assert!(!tower.is_done());
                    assert!(tower.carry(step), "{disks} disks, {pegs} pegs");
                }
                assert!(tower.is_done());
                assert_eq!(tower.moves, tower.fewest_moves());
            }
        }
    }

    #[test]
    fn a_disk_never_goes_on_a_smaller_one() {
        let mut tower = Tower::new(3, 3);
        assert!(tower.carry(Carry { from: 0, to: 1 }));
        assert!(!tower.carry(Carry { from: 0, to: 1 }));
        assert!(!tower.carry(Carry { from: 2, to: 0 }));
        assert!(!tower.carry(Carry { from: 0, to: 9 }));
        assert_eq!(tower.moves, 1);
        assert!(tower.is_valid());
    }

    #[test]
    fn a_saved_bot_carries_on_where_it_stopped() {
        let mut bot = Bot::new(5, 4);
        for _ in 0..7 {
            bot.step(5, 4);
        }
        let text = serde_json::to_string(&bot).unwrap();
        let mut loaded: Bot = serde_json::from_str(&text).unwrap();
        assert!(loaded.is_valid());
        let left = (1..100).find(|_| loaded.step(5, 4).is_some()).unwrap();
        assert_eq!(7 + left, fewest_moves(5, 4));
        loaded.tower.moves = 3;
        assert!(!loaded.is_valid());
    }
}
