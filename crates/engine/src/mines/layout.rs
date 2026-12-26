//! Placing mines.

use super::solver::{Knowledge, Skill};
use crate::{grid::Grid, rng::Rng};

/// Enough that a fair layout is found for every size we offer. The tests check
/// this, and running out only costs the player the guarantee.
const ATTEMPTS: usize = 2_000;

/// The number each cell shows when open. Meaningless for mined cells.
pub fn count_clues(grid: Grid, mined: &[bool]) -> Vec<u8> {
    (0..grid.area())
        .map(|cell| grid.neighbours(cell).filter(|&c| mined[c]).count() as u8)
        .collect()
}

/// Opens `cell` and, where no mine is near, everything around it.
/// Returns the cells that were newly opened.
pub fn flood(grid: Grid, clues: &[u8], open: &mut [bool], cell: usize) -> Vec<usize> {
    let mut opened = vec![];
    let mut queue = vec![cell];
    while let Some(next) = queue.pop() {
        if std::mem::replace(&mut open[next], true) {
            continue;
        }
        opened.push(next);
        if clues[next] == 0 {
            queue.extend(grid.neighbours(next).filter(|&c| !open[c]));
        }
    }
    opened
}

/// A random layout with no mine on or next to `first`.
pub fn random(grid: Grid, mines: usize, first: usize, rng: &mut Rng) -> Vec<bool> {
    let mut free: Vec<usize> = (0..grid.area())
        .filter(|&cell| cell != first && grid.neighbours(first).all(|c| c != cell))
        .collect();
    assert!(mines <= free.len(), "too many mines for this grid");
    rng.shuffle(&mut free);
    let mut mined = vec![false; grid.area()];
    for &cell in &free[..mines] {
        mined[cell] = true;
    }
    mined
}

/// A random layout that logic alone can finish from `first`, with no guessing.
pub fn fair(grid: Grid, mines: usize, first: usize, rng: &mut Rng) -> Vec<bool> {
    let mut mined = random(grid, mines, first, rng);
    for _ in 1..ATTEMPTS {
        if is_fair(grid, &mined, first) {
            break;
        }
        mined = random(grid, mines, first, rng);
    }
    mined
}

pub fn is_fair(grid: Grid, mined: &[bool], first: usize) -> bool {
    let clues = count_clues(grid, mined);
    let mines = mined.iter().filter(|&&m| m).count();
    let mut open = vec![false; grid.area()];
    let mut known = Knowledge {
        grid,
        mines,
        clues: vec![None; grid.area()],
        proved: vec![false; grid.area()],
    };
    let mut remaining = grid.area() - mines;
    let mut to_open = vec![first];
    loop {
        for cell in to_open.drain(..) {
            for opened in flood(grid, &clues, &mut open, cell) {
                known.clues[opened] = Some(clues[opened]);
                remaining -= 1;
            }
        }
        if remaining == 0 {
            return true;
        }
        let Some(found) = known.deduce_widely(Skill::Pairs) else {
            return false;
        };
        for cell in found.mines {
            known.proved[cell] = true;
        }
        to_open = found.safe;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_first_cell_and_its_neighbours_are_never_mined() {
        let grid = Grid::new(8, 8);
        for seed in 0..200 {
            let mut rng = Rng::new(seed);
            let first = rng.below(64) as usize;
            let mined = random(grid, 10, first, &mut rng);
            assert_eq!(mined.iter().filter(|&&m| m).count(), 10);
            assert!(!mined[first] && grid.neighbours(first).all(|c| !mined[c]));
        }
    }

    #[test]
    fn a_layout_that_needs_a_guess_is_not_fair() {
        // One mine is in the last column, and nothing says which row.
        let grid = Grid::new(4, 2);
        let mined = [false, false, false, true, false, false, false, false];
        assert!(!is_fair(grid, &mined, 0));
    }

    #[test]
    fn flooding_opens_a_blank_area_up_to_its_numbers() {
        let grid = Grid::new(5, 1);
        let clues = count_clues(grid, &[false, false, false, true, false]);
        let mut open = vec![false; 5];
        let mut opened = flood(grid, &clues, &mut open, 0);
        opened.sort_unstable();
        assert_eq!(opened, [0, 1, 2]);
    }
}
