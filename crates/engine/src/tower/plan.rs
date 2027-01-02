//! The quickest way to move a tower.

use std::{collections::VecDeque, sync::OnceLock};

use serde::{Deserialize, Serialize};

/// Taller towers than this are never offered.
pub const TALLEST: u8 = 16;

/// Carries the top disk of one peg to another.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Carry {
    pub from: u8,
    pub to: u8,
}

/// The fewest moves for a tower: `2^disks − 1` with three pegs, and far fewer
/// with four.
pub fn fewest_moves(disks: u8, pegs: u8, near: bool) -> u32 {
    if near {
        return fewest_near(disks, pegs);
    }
    if pegs < 4 {
        return (1 << disks) - 1;
    }
    FOUR[usize::from(disks)]
}

// Compile the same split used by carry() once for each legal height.
// The game also looks up the target on every tick of a hand-played tower.
const FOUR: [u32; TALLEST as usize + 1] = {
    let mut moves = [0; TALLEST as usize + 1];
    let mut height = 1;
    while height < moves.len() {
        let mut best = (1 << height) - 1;
        let mut upper = 1;
        while upper < height {
            let split = 2 * moves[upper] + (1 << (height - upper)) - 1;
            if split < best {
                best = split;
            }
            upper += 1;
        }
        moves[height] = best;
        height += 1;
    }
    moves
};

/// The same if disks only move to a peg next to theirs: `3^disks − 1` with
/// three pegs. With four there is no known formula, so these were found by
/// trying every move.
fn fewest_near(disks: u8, pegs: u8) -> u32 {
    const NEAR: [u32; SEARCHABLE + 1] = [0, 3, 10, 19, 34, 57, 88, 123, 176];
    let four = NEAR.get(usize::from(disks)).filter(|_| pegs > 3);
    four.copied().unwrap_or_else(|| 3_u32.pow(disks.into()) - 1)
}

/// Every move for carrying a tower from the first peg to the last.
///
/// With four pegs this is the Frame–Stewart method: set some upper disks aside
/// using all the pegs, move the rest with three, then bring the upper disks
/// over.
pub fn quickest(disks: u8, pegs: u8) -> Vec<Carry> {
    let mut plan = Vec::with_capacity(fewest_moves(disks, pegs, false) as usize);
    let spare: Vec<u8> = (1..pegs - 1).collect();
    carry(disks, 0, pegs - 1, &spare, &mut plan);
    plan
}

fn carry(disks: u8, from: u8, to: u8, spare: &[u8], plan: &mut Vec<Carry>) {
    if disks == 0 {
        return;
    }
    if disks == 1 {
        plan.push(Carry { from, to });
        return;
    }
    // There are always at least three pegs.
    let Some((&aside, rest)) = spare.split_first() else {
        return;
    };
    let upper = if rest.is_empty() {
        disks - 1
    } else {
        (1..disks)
            .min_by_key(|&upper| {
                2 * fewest_moves(upper, 4, false) + fewest_moves(disks - upper, 3, false)
            })
            .unwrap_or(1)
    };
    let with = |peg: u8| -> Vec<u8> { rest.iter().copied().chain([peg]).collect() };
    carry(upper, from, aside, &with(to), plan);
    // The peg holding the upper disks can't be used by the larger ones below.
    if rest.is_empty() {
        plan.push(Carry { from, to });
    } else {
        carry(disks - upper, from, to, rest, plan);
    }
    carry(upper, aside, to, &with(from), plan);
}

/// Every position of this many disks on four pegs can still be searched
/// quickly.
pub(super) const SEARCHABLE: usize = 8;
const PEGS: usize = 4;

/// The next move that brings every disk to the last peg, from any position. The
/// smallest disk comes first in `at`, which tells the peg each one is on. If
/// `near`, disks only move to a peg next to theirs.
///
/// This is the quickest way, except with four pegs and more than eight disks,
/// where it is only a good one.
pub fn next(at: &[u8], pegs: u8, near: bool) -> Option<Carry> {
    let last = pegs - 1;
    if at.iter().all(|&peg| peg == last) {
        return None;
    }
    if usize::from(pegs) == PEGS && at.len() <= SEARCHABLE {
        return search(at, near);
    }
    // To move the largest disk that isn't home yet, all smaller ones must wait
    // on a third peg. The same goes for each of those in turn.
    let mut target = last;
    let mut step = None;
    for disk in (0..at.len()).rev() {
        let from = at[disk];
        if from != target {
            let (to, aside) = route(from, target, pegs, near)?;
            step = Some(Carry { from, to });
            target = aside;
        }
    }
    step
}

/// Where to take the next disk and where its smaller neighbours must wait.
fn route(from: u8, target: u8, pegs: u8, near: bool) -> Option<(u8, u8)> {
    let to = match near {
        true if from < target => from + 1,
        true => from - 1,
        false => target,
    };
    let aside = (0..pegs).rev().find(|&peg| peg != from && peg != to)?;
    Some((to, aside))
}

/// Follow `next()` on a large tower, jumping over complete stacks.
pub(super) fn advance(at: &mut [u8], pegs: u8, near: bool, steps: u32) -> u32 {
    fn move_to(at: &mut [u8], goal: u8, pegs: u8, near: bool, left: &mut u32) {
        let Some((largest, smaller)) = at.split_last_mut() else {
            return;
        };
        let from = *largest;
        if *left == 0 {
            return;
        }
        // With four neighbouring pegs the helper parks smaller disks on
        // the highest spare peg. Once clear of peg zero it uses three pegs.
        if (!near || pegs == 3 || (from > 0 && goal > 0)) && smaller.iter().all(|&peg| peg == from)
        {
            if from == goal {
                return;
            }
            let n = smaller.len() as u32 + 1;
            let cost = if near {
                u32::from(from.abs_diff(goal)) * ((3_u32.pow(n) - 1) / 2)
            } else {
                (1 << n) - 1
            };
            if cost <= *left {
                *left -= cost;
                at.fill(goal);
                return;
            }
        }
        while *largest != goal {
            let Some((to, aside)) = route(*largest, goal, pegs, near) else {
                return;
            };
            move_to(smaller, aside, pegs, near, left);
            if *left == 0 {
                return;
            }
            *largest = to;
            *left -= 1;
        }
        move_to(smaller, goal, pegs, near, left);
    }

    debug_assert!(at.len() > SEARCHABLE);
    let mut left = steps;
    move_to(at, pegs - 1, pegs, near, &mut left);
    steps - left
}

/// The quickest move with four pegs, found by looking at what is left after
/// each one.
fn search(at: &[u8], near: bool) -> Option<Carry> {
    let left = moves_left(at.len(), near);
    let here = code(at);
    let step = steps(at, near).find(|step| left[step.there] + 1 == left[here]);
    step.map(|step| step.carry)
}

/// The number of a position, counting the pegs of its disks as digits.
fn code(at: &[u8]) -> usize {
    let digits = at.iter().rev();
    digits.fold(0, |code, &peg| code * PEGS + usize::from(peg))
}

struct Step {
    carry: Carry,
    /// The number of the position it leads to.
    there: usize,
}

/// All moves with four pegs from some position.
fn steps(at: &[u8], near: bool) -> impl Iterator<Item = Step> {
    let here = code(at);
    let covered = |disk: usize, peg: u8| at[..disk].contains(&peg);
    let top = (0..at.len()).filter(move |&disk| !covered(disk, at[disk]));
    top.flat_map(move |disk| {
        let (from, worth) = (at[disk], PEGS.pow(disk as u32));
        let reaches = move |&to: &u8| to != from && (!near || to.abs_diff(from) == 1);
        let free = (0..PEGS as u8).filter(reaches);
        free.filter(move |&to| !covered(disk, to))
            .map(move |to| Step {
                carry: Carry { from, to },
                there: here - usize::from(from) * worth + usize::from(to) * worth,
            })
    })
}

/// The fewest moves from every position with four pegs to the finished tower.
/// Each table is made only once.
fn moves_left(disks: usize, near: bool) -> &'static [u8] {
    type Table = OnceLock<Vec<u8>>;
    static TABLES: [[Table; SEARCHABLE + 1]; 2] =
        [const { [const { OnceLock::new() }; SEARCHABLE + 1] }; 2];
    TABLES[usize::from(near)][disks].get_or_init(|| {
        const UNKNOWN: u8 = u8::MAX;
        let mut left = vec![UNKNOWN; PEGS.pow(disks as u32)];
        let end = left.len() - 1;
        left[end] = 0;
        // Every move can be taken back, so this looks outward from the end.
        let mut queue = VecDeque::from([end]);
        let mut position = vec![0; disks];
        while let Some(here) = queue.pop_front() {
            let mut rest = here;
            for peg in &mut position {
                *peg = (rest % PEGS) as u8;
                rest /= PEGS;
            }
            for Step { there, .. } in steps(&position, near) {
                if left[there] == UNKNOWN {
                    left[there] = left[here] + 1;
                    queue.push_back(there);
                }
            }
        }
        left
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Follows [`next`] from a position and counts the moves.
    fn finish(mut at: Vec<u8>, pegs: u8, near: bool) -> u32 {
        let mut moves = 0;
        while let Some(Carry { from, to }) = next(&at, pegs, near) {
            let disk = at.iter().position(|&peg| peg == from).unwrap();
            assert!(!at[..disk].contains(&to), "a disk lands on a smaller one");
            assert!(!near || from.abs_diff(to) == 1, "a disk skips a peg");
            at[disk] = to;
            moves += 1;
            assert!(moves < 100_000);
        }
        moves
    }

    #[test]
    fn a_whole_tower_is_finished_in_the_fewest_moves() {
        for (pegs, near, tallest) in [(3, false, 10), (4, false, 8), (3, true, 8), (4, true, 8)] {
            for disks in 1..=tallest {
                let moves = finish(vec![0; disks], pegs, near);
                assert_eq!(moves, fewest_moves(disks as u8, pegs, near));
            }
        }
    }

    #[test]
    fn any_position_can_be_finished() {
        let mut rng = crate::rng::Rng::new(3);
        for round in 0..60 {
            let pegs = 3 + (round % 2) as u8;
            let disks = 1 + round % 11;
            let mut at = || (0..disks).map(|_| rng.below(pegs.into()) as u8).collect();
            assert!(finish(at(), pegs, false) < 1 << disks);
            if pegs == 3 {
                assert!(finish(at(), pegs, true) < 3_u32.pow(disks as u32));
            }
        }
    }

    #[test]
    fn skipping_stacks_matches_each_guided_move_from_arbitrary_positions() {
        let mut rng = crate::rng::Rng::new(11);
        for pegs in [3, 4] {
            for near in [true, false] {
                for n in SEARCHABLE + 1..=usize::from(TALLEST) {
                    for step_limit in [1, 50, 1_000, 20_000] {
                        let mut at: Vec<_> = (0..n).map(|_| rng.below(pegs.into()) as u8).collect();
                        let mut jump = at.clone();
                        let skipped = advance(&mut jump, pegs, near, step_limit);
                        for _ in 0..skipped {
                            let Carry { from, to } = next(&at, pegs, near).unwrap();
                            *at.iter_mut().find(|peg| **peg == from).unwrap() = to;
                        }
                        assert_eq!(jump, at, "{n} disks, {pegs} pegs, near {near}");
                        assert!(skipped == step_limit || next(&at, pegs, near).is_none());
                    }
                }
            }
        }
    }

    #[test]
    fn four_pegs_need_far_fewer_moves() {
        let moves = |pegs| (1..=10).map(move |disks| fewest_moves(disks, pegs, false));
        assert!(moves(3).eq([1, 3, 7, 15, 31, 63, 127, 255, 511, 1023]));
        assert!(moves(4).eq([1, 3, 5, 9, 13, 17, 25, 33, 41, 49]));
    }
}
