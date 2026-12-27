//! Reasoning about a single row or column.

/// One bit for each square of a line, the first in the lowest bit.
pub type Line = u16;

/// The lengths of the blocks in a line, in order.
pub fn clue(line: Line, length: u8) -> Vec<u8> {
    let mut blocks = vec![];
    let mut block = 0;
    for at in 0..=length {
        if at < length && line & 1 << at != 0 {
            block += 1;
        } else if block > 0 {
            blocks.push(block);
            block = 0;
        }
    }
    blocks
}

/// What is known about a line.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Known {
    pub filled: Line,
    pub empty: Line,
}

/// For each number of blocks, the starts of the line that can hold just those.
fn fits(blocks: &[u8], length: usize, known: Known) -> Vec<Vec<bool>> {
    let mut fits = vec![vec![false; length + 1]; blocks.len() + 1];
    fits[0][0] = true;
    for count in 0..=blocks.len() {
        for end in 1..=length {
            let open = known.filled & 1 << (end - 1) == 0 && fits[count][end - 1];
            let closed = count > 0 && {
                let block = usize::from(blocks[count - 1]);
                block <= end && is_free(end - block, end, known) && {
                    let start = end - block;
                    if start == 0 {
                        count == 1
                    } else {
                        known.filled & 1 << (start - 1) == 0 && fits[count - 1][start - 1]
                    }
                }
            };
            fits[count][end] = open || closed;
        }
    }
    fits
}

/// Whether no square of a stretch is known to be empty.
const fn is_free(start: usize, end: usize, known: Known) -> bool {
    let stretch = ((1_u32 << end) - (1_u32 << start)) as Line;
    known.empty & stretch == 0
}

fn mirrored(line: Line, length: usize) -> Line {
    let mirrored = (0..length).filter(|at| line & 1 << at != 0);
    mirrored.fold(0, |all, at| all | 1 << (length - 1 - at))
}

/// Everything that follows from the clue and from what is known already. It
/// holds in each way that the blocks can lie.
pub fn follow(blocks: &[u8], length: u8, known: Known) -> Known {
    let length = usize::from(length);
    let before = fits(blocks, length, known);
    let backwards: Vec<u8> = blocks.iter().rev().copied().collect();
    let mirror = Known {
        filled: mirrored(known.filled, length),
        empty: mirrored(known.empty, length),
    };
    let behind = fits(&backwards, length, mirror);
    // Whether the blocks from `count` on fit into the squares from `start` on.
    let after = |count: usize, start: usize| behind[blocks.len() - count][length - start];

    let (mut can_fill, mut can_empty): (Line, Line) = (0, 0);
    for at in 0..length {
        let open = known.filled & 1 << at == 0;
        let mut counts = before.iter().enumerate();
        if open && counts.any(|(count, fits)| fits[at] && after(count, at + 1)) {
            can_empty |= 1 << at;
        }
    }
    for (count, &block) in blocks.iter().enumerate() {
        let block = usize::from(block);
        for start in 0..=length.saturating_sub(block) {
            let end = start + block;
            let left = if start == 0 {
                count == 0
            } else {
                known.filled & 1 << (start - 1) == 0 && before[count][start - 1]
            };
            let right = if end == length {
                count + 1 == blocks.len()
            } else {
                known.filled & 1 << end == 0 && after(count + 1, end + 1)
            };
            if left && right && is_free(start, end, known) {
                can_fill |= ((1_u32 << end) - (1_u32 << start)) as Line;
            }
        }
    }
    Known {
        filled: known.filled | can_fill & !can_empty,
        empty: known.empty | can_empty & !can_fill,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::rng::Rng;

    #[test]
    fn clues_list_the_blocks() {
        assert_eq!(clue(0b0111_0110, 8), [2, 3]);
        assert_eq!(clue(0b1000_0001, 8), [1, 1]);
        assert_eq!(clue(0, 8), [0; 0]);
    }

    #[test]
    fn what_follows_is_what_every_arrangement_shares() {
        let mut rng = Rng::new(1);
        for _ in 0..3000 {
            let length = 1 + rng.below(10) as u8;
            let all = (1_u32 << length) - 1;
            let line = rng.next_u32() & all;
            let shown = rng.next_u32() & rng.next_u32() & all;
            let known = Known {
                filled: (line & shown) as Line,
                empty: (!line & shown) as Line,
            };
            let blocks = clue(line as Line, length);
            let (mut filled, mut touched) = (all, 0);
            for other in 0..=all {
                let other_line = other as Line;
                let agrees = known.filled & !other_line == 0 && known.empty & other_line == 0;
                if agrees && clue(other_line, length) == blocks {
                    filled &= other;
                    touched |= other;
                }
            }
            let expected = Known {
                filled: filled as Line,
                empty: (!touched & all) as Line,
            };
            assert_eq!(
                follow(&blocks, length, known),
                expected,
                "{blocks:?} {length} {known:?}"
            );
        }
    }
}
