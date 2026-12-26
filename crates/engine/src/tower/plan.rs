//! The quickest way to move a tower.

use serde::{Deserialize, Serialize};

/// Taller towers than this are never offered.
pub const TALLEST: u8 = 16;

/// Carries the top disk of one peg to another.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Carry {
    pub from: u8,
    pub to: u8,
}

/// The fewest moves for a tower: `2^disks − 1` with three pegs, and far fewer
/// with four.
pub fn fewest_moves(disks: u8, pegs: u8) -> u32 {
    if disks == 0 {
        return 0;
    }
    let whole = (1 << disks) - 1;
    if pegs < 4 {
        return whole;
    }
    let split = |upper: u8| 2 * fewest_moves(upper, 4) + fewest_moves(disks - upper, 3);
    (1..disks).map(split).fold(whole, u32::min)
}

/// Every move for carrying a tower from the first peg to the last.
///
/// With four pegs this is the Frame–Stewart method: set some upper disks aside
/// using all the pegs, move the rest with three, then bring the upper disks over.
pub fn quickest(disks: u8, pegs: u8) -> Vec<Carry> {
    let mut plan = Vec::with_capacity(fewest_moves(disks, pegs) as usize);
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
            .min_by_key(|&upper| 2 * fewest_moves(upper, 4) + fewest_moves(disks - upper, 3))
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn four_pegs_need_far_fewer_moves() {
        let three: Vec<u32> = (1..=10).map(|disks| fewest_moves(disks, 3)).collect();
        let four: Vec<u32> = (1..=10).map(|disks| fewest_moves(disks, 4)).collect();
        assert_eq!(three, [1, 3, 7, 15, 31, 63, 127, 255, 511, 1023]);
        assert_eq!(four, [1, 3, 5, 9, 13, 17, 25, 33, 41, 49]);
    }
}
