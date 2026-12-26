//! The quickest way to move a tower.

use std::collections::VecDeque;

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
    if disks == 0 {
        return 0;
    }
    let whole = (1 << disks) - 1;
    if pegs < 4 {
        return whole;
    }
    let plain = |disks, pegs| fewest_moves(disks, pegs, false);
    let split = |upper: u8| 2 * plain(upper, 4) + plain(disks - upper, 3);
    (1..disks).map(split).fold(whole, u32::min)
}

/// The same if disks only move to a peg next to theirs: `3^disks − 1` with three pegs.
/// With four there is no known formula, so these were found by trying every move.
fn fewest_near(disks: u8, pegs: u8) -> u32 {
    const FOUR: [u32; SEARCHABLE + 1] = [0, 3, 10, 19, 34, 57, 88, 123, 176];
    let four = FOUR.get(usize::from(disks)).filter(|_| pegs > 3);
    four.copied().unwrap_or_else(|| 3_u32.pow(disks.into()) - 1)
}

/// Every move for carrying a tower from the first peg to the last.
///
/// With four pegs this is the Frame–Stewart method: set some upper disks aside
/// using all the pegs, move the rest with three, then bring the upper disks over.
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
    let (&aside, rest) = spare.split_first().expect("a tower needs three pegs");
    let upper = if rest.is_empty() {
        disks - 1
    } else {
        (1..disks)
            .min_by_key(|&upper| {
                2 * fewest_moves(upper, 4, false) + fewest_moves(disks - upper, 3, false)
            })
            .expect("there are at least two disks")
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

/// Every position of this many disks on four pegs can still be searched quickly.
const SEARCHABLE: usize = 8;

/// The next move that brings every disk to the last peg, from any position. The
/// smallest disk comes first in `at`, which tells the peg each one is on. If `near`,
/// disks only move to a peg next to theirs.
///
/// This is the quickest way, except with four pegs and more than eight disks,
/// where it is only a good one.
pub fn next(at: &[u8], pegs: u8, near: bool) -> Option<Carry> {
    let last = pegs - 1;
    if at.iter().all(|&peg| peg == last) {
        return None;
    }
    if pegs > 3 && at.len() <= SEARCHABLE {
        return search(at, pegs, near);
    }
    // To move the largest disk that isn't home yet, all smaller ones must wait on
    // a third peg. The same goes for each of those in turn.
    let mut target = last;
    let mut step = None;
    for disk in (0..at.len()).rev() {
        let from = at[disk];
        if from != target {
            let to = match near {
                true if from < target => from + 1,
                true => from - 1,
                false => target,
            };
            step = Some(Carry { from, to });
            target = (0..pegs)
                .rev()
                .find(|&peg| peg != from && peg != to)
                .expect("there are at least three pegs");
        }
    }
    step
}

/// Looks outward from the finished tower until it meets the position.
fn search(at: &[u8], pegs: u8, near: bool) -> Option<Carry> {
    let code = |at: &[u8]| {
        let digits = at.iter().rev();
        digits.fold(0, |code, &peg| code * usize::from(pegs) + usize::from(peg))
    };
    let start = code(at);
    let mut position = vec![pegs - 1; at.len()];
    let mut seen = vec![false; usize::from(pegs).pow(at.len() as u32)];
    let mut queue = VecDeque::from([code(&position)]);
    seen[code(&position)] = true;
    while let Some(here) = queue.pop_front() {
        let mut rest = here;
        for peg in &mut position {
            *peg = (rest % usize::from(pegs)) as u8;
            rest /= usize::from(pegs);
        }
        for disk in 0..position.len() {
            let from = position[disk];
            let covered = |peg: u8| position[..disk].contains(&peg);
            if covered(from) {
                continue;
            }
            let reaches = |to: u8| to != from && (!near || to.abs_diff(from) == 1);
            for to in (0..pegs).filter(|&to| reaches(to) && !covered(to)) {
                let there = here - usize::from(from) * usize::from(pegs).pow(disk as u32)
                    + usize::from(to) * usize::from(pegs).pow(disk as u32);
                if there == start {
                    // The search runs backwards, so the move does too.
                    return Some(Carry { from: to, to: from });
                }
                if !std::mem::replace(&mut seen[there], true) {
                    queue.push_back(there);
                }
            }
        }
    }
    None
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
    fn four_pegs_need_far_fewer_moves() {
        let moves = |pegs| (1..=10).map(move |disks| fewest_moves(disks, pegs, false));
        assert!(moves(3).eq([1, 3, 7, 15, 31, 63, 127, 255, 511, 1023]));
        assert!(moves(4).eq([1, 3, 5, 9, 13, 17, 25, 33, 41, 49]));
    }
}
