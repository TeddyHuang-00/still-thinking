//! Tower of Hanoi.

pub mod plan;

use plan::{Carry, fewest_moves, quickest};
use serde::{Deserialize, Serialize};

use crate::{game::MoveError, rng::Rng};

/// Moves spent looking at a finished tower and setting up the next one.
pub const PAUSE: u32 = 2;

/// What a tower is made of, and how it may be moved.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Shape {
    pub disks: u8,
    pub pegs: u8,
    /// The most disks carried at once.
    pub grip: u8,
    /// Whether disks only move to a peg next to theirs.
    pub near: bool,
}

impl Shape {
    /// Disks are always carried in the same blocks, so a tower is as hard to
    /// move as one with a disk for each block.
    pub const fn blocks(self) -> u8 {
        self.disks.div_ceil(self.grip)
    }

    pub fn fewest_moves(self) -> u32 {
        fewest_moves(self.blocks(), self.pegs, self.near)
    }

    /// How many times more moves it takes than if disks could move to any peg.
    pub fn detour(self) -> f64 {
        let direct = fewest_moves(self.blocks(), self.pegs, false);
        f64::from(self.fewest_moves()) / f64::from(direct)
    }
}

/// Pegs and the disks on them, from the bottom up. Larger numbers are wider.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Tower {
    pub disks: u8,
    pub grip: u8,
    /// Whether disks only move to a peg next to theirs.
    pub near: bool,
    pub pegs: Vec<Vec<u8>>,
    pub moves: u32,
}

impl Tower {
    pub fn new(shape: Shape) -> Self {
        let Shape {
            disks,
            pegs,
            grip,
            near,
        } = shape;
        let mut tower = Self {
            disks,
            grip,
            near,
            pegs: vec![vec![]; usize::from(pegs)],
            moves: 0,
        };
        tower.pegs[0] = (1..=disks).rev().collect();
        tower
    }

    pub const fn shape(&self) -> Shape {
        Shape {
            disks: self.disks,
            pegs: self.pegs.len() as u8,
            grip: self.grip,
            near: self.near,
        }
    }

    /// The block that a disk belongs to, counting from the smallest.
    const fn block(&self, disk: u8) -> u8 {
        (disk - 1) / self.grip
    }

    /// Whether the rules allow a move. `loose` allows a disk on a smaller one.
    fn allows(&self, Carry { from, to }: Carry, loose: bool) -> bool {
        let peg = |index: u8| self.pegs.get(usize::from(index));
        let (Some(source), Some(target)) = (peg(from), peg(to)) else {
            return false;
        };
        if self.near && from.abs_diff(to) != 1 {
            return false;
        }
        match (source.last(), target.last()) {
            (Some(disk), Some(under)) => from != to && (loose || disk < under),
            (Some(_), None) => true,
            (None, _) => false,
        }
    }

    /// Returns whether the move was allowed.
    pub fn carry(&mut self, step: Carry) -> bool {
        let allowed = !self.is_done() && self.allows(step, false);
        if allowed {
            self.shift(step);
            self.moves += 1;
        }
        allowed
    }

    /// Moves the top block, whatever the rules say.
    fn shift(&mut self, Carry { from, to }: Carry) {
        let source = &self.pegs[usize::from(from)];
        let top = self.block(source[source.len() - 1]);
        let lifted = source.iter().rev().take_while(|&&d| self.block(d) == top);
        let stay = source.len() - lifted.count();
        let block = self.pegs[usize::from(from)].split_off(stay);
        self.pegs[usize::from(to)].extend(block);
    }

    pub fn is_done(&self) -> bool {
        self.pegs
            .last()
            .is_some_and(|peg| peg.len() == usize::from(self.disks) && is_stacked(peg))
    }

    pub fn fewest_moves(&self) -> u32 {
        self.shape().fewest_moves()
    }

    /// The best next move, if the tower isn't done.
    pub fn next(&self) -> Option<Carry> {
        // A disk that lies on a smaller one is in the way until it moves.
        for (from, peg) in self.pegs.iter().enumerate() {
            if !is_stacked(peg) {
                return (0..self.pegs.len() as u8)
                    .map(|to| Carry {
                        from: from as u8,
                        to,
                    })
                    .find(|&step| self.allows(step, false));
            }
        }
        plan::next(&self.positions(), self.pegs.len() as u8, self.near)
    }

    fn positions(&self) -> Vec<u8> {
        let mut at = vec![0; usize::from(self.shape().blocks())];
        for (peg, disks) in self.pegs.iter().enumerate() {
            for &disk in disks {
                at[usize::from(self.block(disk))] = peg as u8;
            }
        }
        at
    }

    /// Whether so many moves are enough to finish the tower.
    fn is_within(&self, moves: u32) -> bool {
        let mut tower = self.clone();
        (0..moves).any(|_| {
            if let Some(step) = tower.next() {
                tower.shift(step);
            }
            tower.is_done()
        })
    }

    /// Whether a loaded tower could have come from real play.
    pub fn is_valid(&self) -> bool {
        let mut disks: Vec<u8> = self.pegs.concat();
        disks.sort_unstable();
        (1..=plan::TALLEST).contains(&self.disks)
            && (1..=3).contains(&self.grip)
            && (3..=4).contains(&self.pegs.len())
            && disks.iter().copied().eq(1..=self.disks)
    }
}

fn is_stacked(peg: &[u8]) -> bool {
    peg.is_sorted_by(|under, over| under > over)
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum TowerMove {
    /// Puts away the current tower and sets up another.
    New { disks: u8 },
    /// Carries the top disk of one peg to another.
    Carry { from: u8, to: u8 },
    /// The same, but the disk may go on a smaller one.
    Force { from: u8, to: u8 },
    /// Takes back the last move.
    Undo,
}

/// What the player may see.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct TowerView {
    pub disks: u8,
    /// Disks that move together.
    pub grip: u8,
    /// Whether disks only move to a peg next to theirs.
    pub near: bool,
    /// The disks on each peg, from the bottom up. Larger numbers are wider.
    pub pegs: Vec<Vec<u8>>,
    /// The peg that the tower has to get to.
    pub target: u8,
    pub moves: u32,
    pub fewest: u32,
    pub done: bool,
    /// Counts every tower started, beginning at 1.
    pub number: u32,
    pub solved: u32,
    /// Whether there is a move to take back.
    pub can_undo: bool,
    /// Times that a disk may still go on a smaller one.
    pub loose: u8,
    /// Towers in a row without a wasted move.
    pub flawless: u32,
    /// What those multiply the next tower by.
    pub bonus: f64,
}

/// A move that can be taken back.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
struct Past {
    #[serde(flatten)]
    step: Carry,
    forced: bool,
}

/// The tower being moved by hand, and the record so far.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Desk {
    /// This one always goes from the first peg to the last.
    pub tower: Tower,
    /// Where the player sees each of its pegs, so that every tower takes
    /// another way.
    places: Vec<u8>,
    number: u32,
    solved: u32,
    loose: u8,
    flawless: u32,
    past: Vec<Past>,
    /// This tower has been played with No help since it was set up.
    pub(crate) solo: bool,
}

/// Each tower in a row without a wasted move adds this much to the next.
const FLAWLESS_STEP: f64 = 0.25;
const MOST_FLAWLESS: u32 = 8;
/// Older moves than this can't be taken back.
const MEMORY: usize = 100;
/// How far `done()` looks ahead for the end of a tower.
const FURTHEST: u32 = 30;

impl Desk {
    pub fn new(shape: Shape) -> Self {
        Self {
            tower: Tower::new(shape),
            places: (0..shape.pegs).collect(),
            number: 1,
            solved: 0,
            loose: 0,
            flawless: 0,
            past: vec![],
            solo: false,
        }
    }

    pub fn set_up(&mut self, shape: Shape, loose: u8, rng: &mut Rng) {
        self.tower = Tower::new(shape);
        self.places = places(shape, &self.places, rng);
        self.number += 1;
        self.loose = loose;
        self.solo = false;
        self.past.clear();
    }

    /// A helper may have started a tower with a wider grip while nobody
    /// was watching. Keep its position, but a past move of a whole block
    /// cannot be undone one disk at a time.
    pub(crate) fn separate_disks(&mut self) {
        if self.tower.grip != 1 {
            self.tower.grip = 1;
            self.past.clear();
        }
    }

    /// Allows one more broken rule on this tower.
    pub const fn loosen(&mut self, more: u8) {
        self.loose += more;
    }

    /// The move of the tower that looks like this one to the player.
    pub fn meant(&self, Carry { from, to }: Carry) -> Option<Carry> {
        let peg = |place: u8| self.places.iter().position(|&at| at == place);
        let (from, to) = (peg(from)? as u8, peg(to)? as u8);
        Some(Carry { from, to })
    }

    /// How far the tower is, from 0 to 1, unless it is done. The last fifth
    /// only begins once it is in sight, however many moves there were.
    pub fn done(&self) -> Option<f64> {
        let fewest = self.tower.fewest_moves();
        let share = f64::from(self.tower.moves) / f64::from(fewest);
        let near = || self.tower.is_within((fewest / 5).clamp(1, FURTHEST));
        (!self.tower.is_done()).then(|| if near() { 0.9 } else { share.min(0.79) })
    }

    /// A twisted 16-disk tower can take over 43 million moves. Skip
    /// directly to the last part of Head Start, then play out enough moves
    /// normally to leave exactly the same undo history and stopping point.
    pub(crate) fn head_start(&mut self, fraction: f64) {
        let tower = &mut self.tower;
        let shape = tower.shape();
        if usize::from(shape.blocks()) <= plan::SEARCHABLE
            || tower.pegs.iter().any(|peg| !is_stacked(peg))
        {
            return;
        }
        let goal = (f64::from(shape.fewest_moves()) * fraction).ceil() as u32;
        let wanted = goal.saturating_sub(tower.moves);
        let tail = MEMORY as u32 + FURTHEST;
        if wanted <= tail {
            return;
        }
        let mut at = tower.positions();
        let possible = plan::advance(&mut at.clone(), shape.pegs, shape.near, wanted);
        if possible <= tail {
            return;
        }
        let skipped = plan::advance(&mut at, shape.pegs, shape.near, possible - tail);
        for peg in &mut tower.pegs {
            peg.clear();
        }
        for disk in (1..=tower.disks).rev() {
            let peg = at[usize::from(tower.block(disk))];
            tower.pegs[usize::from(peg)].push(disk);
        }
        tower.moves += skipped;
        self.past.clear();
        self.solo = false;
    }

    /// The best next move, as the player sees it.
    pub fn hint(&self) -> Option<Carry> {
        let place = |peg: u8| self.places[usize::from(peg)];
        self.tower.next().map(|Carry { from, to }| Carry {
            from: place(from),
            to: place(to),
        })
    }

    /// Returns whether this move finished the tower.
    pub fn carry(&mut self, step: Carry, force: bool) -> Result<bool, MoveError> {
        let forced = force && !self.tower.allows(step, false);
        if self.tower.is_done() || (forced && self.loose == 0) || !self.tower.allows(step, forced) {
            return Err(MoveError::NotNow);
        }
        self.tower.shift(step);
        self.tower.moves += 1;
        self.loose -= u8::from(forced);
        if self.past.len() == MEMORY {
            self.past.remove(0);
        }
        self.past.push(Past { step, forced });
        let done = self.tower.is_done();
        self.solved += u32::from(done);
        Ok(done)
    }

    pub fn undo(&mut self) -> Result<(), MoveError> {
        if self.tower.is_done() {
            return Err(MoveError::NotNow);
        }
        let Past { step, forced } = self.past.pop().ok_or(MoveError::NotNow)?;
        self.tower.shift(Carry {
            from: step.to,
            to: step.from,
        });
        self.tower.moves -= 1;
        self.loose += u8::from(forced);
        Ok(())
    }

    /// Notes how a finished tower went, and returns what the towers before it
    /// multiply its pay by.
    pub fn settle(&mut self) -> f64 {
        let bonus = self.bonus();
        if self.tower.moves <= self.tower.fewest_moves() {
            self.flawless = (self.flawless + 1).min(MOST_FLAWLESS);
        } else {
            self.flawless = 0;
        }
        bonus
    }

    fn bonus(&self) -> f64 {
        1.0 + FLAWLESS_STEP * f64::from(self.flawless)
    }

    /// Clears the desk for a new edition, keeping the record.
    pub fn clear(&mut self, shape: Shape, rng: &mut Rng) {
        self.set_up(shape, 0, rng);
        self.flawless = 0;
    }

    pub fn view(&self) -> TowerView {
        let mut pegs = vec![vec![]; self.places.len()];
        for (disks, &place) in self.tower.pegs.iter().zip(&self.places) {
            pegs[usize::from(place)].clone_from(disks);
        }
        TowerView {
            disks: self.tower.disks,
            grip: self.tower.grip,
            near: self.tower.near,
            pegs,
            target: self.places[self.places.len() - 1],
            moves: self.tower.moves,
            fewest: self.tower.fewest_moves(),
            done: self.tower.is_done(),
            number: self.number,
            solved: self.solved,
            can_undo: !self.past.is_empty() && !self.tower.is_done(),
            loose: self.loose,
            flawless: self.flawless,
            bonus: self.bonus(),
        }
    }

    pub fn is_valid(&self) -> bool {
        let pegs = self.tower.pegs.len() as u8;
        // Taking everything back must never lift a disk from an empty peg.
        let mut replay = self.tower.clone();
        self.tower.is_valid()
            && (!self.solo || (self.tower.grip == 1 && !self.past.iter().any(|step| step.forced)))
            && is_seen_whole(&self.places, self.tower.shape())
            && self.flawless <= MOST_FLAWLESS
            && self.past.len() <= replay.moves as usize
            && self.past.iter().rev().all(|Past { step, .. }| {
                let fits = step.from < pegs && step.to < pegs && step.from != step.to;
                let possible = fits && !replay.pegs[usize::from(step.to)].is_empty();
                if possible {
                    replay.shift(Carry {
                        from: step.to,
                        to: step.from,
                    });
                }
                possible
            })
    }
}

/// Where to show the pegs of the next tower: in any order but the last one.
fn places(shape: Shape, last: &[u8], rng: &mut Rng) -> Vec<u8> {
    let mut places: Vec<u8> = (0..shape.pegs).collect();
    if shape.near {
        // Neighbours have to stay neighbours, so there are only two ways to go.
        if rng.below(2) == 0 {
            places.reverse();
        }
        return places;
    }
    loop {
        rng.shuffle(&mut places);
        if places != last {
            return places;
        }
    }
}

/// Whether every peg has a place of its own that fits the rules.
fn is_seen_whole(places: &[u8], shape: Shape) -> bool {
    let mut each = places.to_vec();
    each.sort_unstable();
    let apart = |pair: &[u8]| pair[0].abs_diff(pair[1]);
    each.into_iter().eq(0..shape.pegs)
        && (!shape.near || places.windows(2).all(|pair| apart(pair) == 1))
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
    pub fn new(shape: Shape) -> Self {
        Self {
            tower: Tower::new(shape),
            pause: 0,
            plan: vec![],
        }
    }

    /// Makes one move. Returns the finished tower's shape when it is done. The
    /// next tower has the given shape.
    pub fn step(&mut self, next: Shape) -> Option<Shape> {
        if self.pause > 0 {
            self.pause -= 1;
            if self.pause == 0 {
                *self = Self::new(next);
            }
            return None;
        }
        let shape = self.tower.shape();
        // Those plans would be long, and with neighbouring pegs there is little
        // choice.
        let step = if shape.near {
            self.tower.next()
        } else {
            if self.plan.is_empty() {
                self.plan = quickest(shape.blocks(), shape.pegs);
            }
            self.plan.get(self.tower.moves as usize).copied()
        };
        if let Some(step) = step {
            self.tower.carry(step);
        }
        self.tower.is_done().then(|| {
            self.pause = PAUSE;
            shape
        })
    }

    /// Whether a loaded bot is somewhere along its plan.
    pub fn is_valid(&self) -> bool {
        if !self.tower.is_valid() || self.pause > PAUSE {
            return false;
        }
        let shape = self.tower.shape();
        if shape.near {
            return self.tower.pegs.iter().all(|peg| is_stacked(peg));
        }
        let mut replay = Tower::new(shape);
        for step in quickest(shape.blocks(), shape.pegs)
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

    const fn shape(disks: u8, pegs: u8, grip: u8) -> Shape {
        Shape {
            disks,
            pegs,
            grip,
            near: false,
        }
    }

    const fn step(from: u8, to: u8) -> Carry {
        Carry { from, to }
    }

    #[test]
    fn a_head_start_matches_replay_including_undo_history() {
        fn finish_start(desk: &mut Desk) {
            while desk.done().is_some_and(|part| part < 0.6) {
                desk.carry(desk.tower.next().unwrap(), false).unwrap();
            }
        }
        for pegs in [3, 4] {
            for near in [true, false] {
                let mut replay = Desk::new(Shape {
                    near,
                    ..shape(9, pegs, 1)
                });
                for _ in 0..17 {
                    replay.carry(replay.tower.next().unwrap(), false).unwrap();
                }
                let mut fast = replay.clone();
                fast.head_start(0.6);
                finish_start(&mut fast);
                finish_start(&mut replay);
                assert_eq!(fast, replay);
                assert!(fast.is_valid());
            }
            let mut desk = Desk::new(Shape {
                near: true,
                ..shape(16, pegs, 1)
            });
            desk.solo = true;
            desk.head_start(0.6);
            assert!(!desk.solo);
            assert_eq!(desk.tower.moves, 25_828_032 - MEMORY as u32 - FURTHEST);
            finish_start(&mut desk);
            assert_eq!(desk.tower.moves, 25_828_032);
            assert!(desk.is_valid());
            for _ in 0..MEMORY {
                desk.undo().unwrap();
            }
            assert_eq!(desk.undo(), Err(MoveError::NotNow));
        }
    }

    #[test]
    fn plans_are_legal_and_as_short_as_possible() {
        for pegs in [3, 4] {
            for grip in 1..=3 {
                for disks in 1..=12 {
                    let shape = shape(disks, pegs, grip);
                    let mut tower = Tower::new(shape);
                    for step in quickest(shape.blocks(), pegs) {
                        assert!(!tower.is_done());
                        assert!(tower.carry(step), "{shape:?}");
                        assert!(tower.pegs.iter().all(|peg| is_stacked(peg)));
                    }
                    assert!(tower.is_done());
                    assert_eq!(tower.moves, tower.fewest_moves());
                }
            }
        }
    }

    #[test]
    fn a_disk_never_goes_on_a_smaller_one() {
        let mut tower = Tower::new(shape(3, 3, 1));
        assert!(tower.carry(step(0, 1)));
        assert!(!tower.carry(step(0, 1)));
        assert!(!tower.carry(step(2, 0)));
        assert!(!tower.carry(step(0, 9)));
        assert_eq!(tower.moves, 1);
        assert!(tower.is_valid());
    }

    #[test]
    fn a_stronger_grip_carries_blocks() {
        let mut tower = Tower::new(shape(5, 3, 2));
        assert_eq!(tower.fewest_moves(), 7);
        tower.carry(step(0, 2));
        assert_eq!(tower.pegs, [vec![5, 4, 3], vec![], vec![2, 1]]);
    }

    #[test]
    fn moves_can_be_taken_back() {
        let mut desk = Desk::new(shape(4, 3, 2));
        let before = desk.tower.clone();
        assert_eq!(desk.undo(), Err(MoveError::NotNow));
        desk.carry(step(0, 1), false).unwrap();
        desk.carry(step(0, 2), false).unwrap();
        assert!(desk.is_valid());
        desk.undo().unwrap();
        desk.undo().unwrap();
        assert_eq!(desk.tower, before);
    }

    #[test]
    fn the_loose_rule_saves_moves_and_is_spent() {
        let mut desk = Desk::new(shape(3, 3, 1));
        desk.set_up(shape(3, 3, 1), 1, &mut Rng::new(1));
        desk.carry(step(0, 1), true).unwrap();
        assert_eq!(desk.view().loose, 1, "that move broke no rule");
        assert_eq!(desk.carry(step(0, 1), false), Err(MoveError::NotNow));
        desk.carry(step(0, 1), true).unwrap();
        assert_eq!(desk.carry(step(2, 1), true), Err(MoveError::NotNow));
        desk.carry(step(0, 2), false).unwrap();
        desk.carry(step(1, 2), false).unwrap();
        assert_eq!(desk.carry(step(1, 2), false), Ok(true));
        assert_eq!((desk.tower.moves, desk.tower.fewest_moves()), (5, 7));
    }

    #[test]
    fn the_guide_finishes_any_tower_even_after_a_broken_rule() {
        for (disks, pegs, grip) in [(5, 3, 1), (7, 4, 1), (9, 3, 2), (12, 4, 1)] {
            let mut desk = Desk::new(shape(disks, pegs, grip));
            desk.set_up(shape(disks, pegs, grip), 1, &mut Rng::new(1));
            for step in [step(0, 1), step(0, 2), step(0, 1)] {
                desk.carry(step, true).unwrap();
            }
            let mut moves = 0;
            while let Some(step) = desk.tower.next() {
                desk.carry(step, false).unwrap();
                moves += 1;
                assert!(moves < 5000);
            }
            assert!(desk.tower.is_done());
        }
    }

    #[test]
    fn towers_without_a_wasted_move_pay_more_in_a_row() {
        let mut desk = Desk::new(shape(3, 3, 1));
        let mut finish = |detour: bool| {
            desk.set_up(shape(3, 3, 1), 0, &mut Rng::new(1));
            if detour {
                desk.carry(step(0, 1), false).unwrap();
            }
            while let Some(step) = desk.tower.next() {
                desk.carry(step, false).unwrap();
            }
            desk.settle()
        };
        assert_eq!(
            [finish(false), finish(false), finish(true)],
            [1.0, 1.25, 1.5]
        );
        assert_eq!(finish(false), 1.0);
    }

    #[test]
    fn every_tower_takes_another_way() {
        let mut rng = Rng::new(4);
        for pegs in [3, 4] {
            let mut desk = Desk::new(shape(3, pegs, 1));
            let mut ways = std::collections::BTreeSet::new();
            for _ in 0..200 {
                let last = desk.places.clone();
                desk.set_up(shape(3, pegs, 1), 0, &mut rng);
                assert_ne!(desk.places, last);
                let from = desk.view().pegs.iter().position(|peg| !peg.is_empty());
                ways.insert((from.unwrap() as u8, desk.view().target));
            }
            assert_eq!(ways.len(), usize::from(pegs * (pegs - 1)));
        }
    }

    #[test]
    fn the_player_and_the_guide_see_the_same_pegs() {
        let mut rng = Rng::new(5);
        for near in [false, true] {
            for round in 0..40 {
                let shape = Shape {
                    near,
                    ..shape(4, 3 + round % 2, 1)
                };
                let mut desk = Desk::new(shape);
                desk.set_up(shape, 0, &mut rng);
                while let Some(hint) = desk.hint() {
                    assert!(!near || hint.from.abs_diff(hint.to) == 1);
                    let before = desk.view().pegs;
                    let step = desk.meant(hint).unwrap();
                    desk.carry(step, false).unwrap();
                    let moved = before[usize::from(hint.from)].last();
                    assert_eq!(desk.view().pegs[usize::from(hint.to)].last(), moved);
                    assert!(desk.is_valid());
                }
                let view = desk.view();
                assert_eq!(view.pegs[usize::from(view.target)], [4, 3, 2, 1]);
                assert_eq!(view.moves, view.fewest);
                assert_eq!(desk.meant(step(0, 9)), None);
            }
        }
    }

    #[test]
    fn a_saved_bot_carries_on_where_it_stopped() {
        let shape = shape(5, 4, 1);
        let mut bot = Bot::new(shape);
        for _ in 0..7 {
            bot.step(shape);
        }
        let text = serde_json::to_string(&bot).unwrap();
        let mut loaded: Bot = serde_json::from_str(&text).unwrap();
        assert!(loaded.is_valid());
        let left = (1..100).find(|_| loaded.step(shape).is_some()).unwrap();
        assert_eq!(7 + left, shape.fewest_moves());
        loaded.tower.moves = 3;
        assert!(!loaded.is_valid());
    }
}
