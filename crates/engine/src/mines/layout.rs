//! Placing mines.

use crate::{grid::Grid, rng::Rng};

/// Enough that a fair layout is found for every size we offer. The tests check
/// this, and running out only costs the player the guarantee.
const ATTEMPTS: usize = 2_000;
/// Attempts without any progress before starting over.
const PATIENCE: usize = 30;

/// The number each cell shows when open. Meaningless for mined cells.
pub fn count_clues(grid: Grid, mined: &[bool]) -> Vec<u8> {
    (0..grid.area())
        .map(|cell| grid.neighbours(cell).filter(|&c| mined[c]).count() as u8)
        .collect()
}

/// Opens `cell` and, where no mine is near, everything around it.
/// Returns the cells that were newly opened.
pub fn flood(grid: Grid, clue: impl Fn(usize) -> u8, open: &mut [bool], cell: usize) -> Vec<usize> {
    let mut opened = vec![];
    let mut queue = vec![cell];
    while let Some(next) = queue.pop() {
        if std::mem::replace(&mut open[next], true) {
            continue;
        }
        opened.push(next);
        if clue(next) == 0 {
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
///
/// Trying whole layouts until one is fair takes hundreds of them on a large
/// grid. So only the part that logic cannot finish is laid out anew, as long as
/// that helps.
pub fn fair(grid: Grid, mines: usize, first: usize, rng: &mut Rng) -> Vec<bool> {
    let around = Around::new(grid);
    let start = |rng: &mut Rng| {
        let mined = random(grid, mines, first, rng);
        Trial::new(&around, mined).play(first)
    };
    let mut best = start(rng);
    let mut patience = PATIENCE;
    for _ in 1..ATTEMPTS {
        if best.is_done() {
            break;
        }
        if patience == 0 {
            (best, patience) = (start(rng), PATIENCE);
            continue;
        }
        let next = Trial::new(&around, best.reshuffled(first, rng)).play(first);
        patience = if next.left < best.left {
            PATIENCE
        } else {
            patience - 1
        };
        if next.left <= best.left {
            best = next;
        }
    }
    best.mined
}

/// The neighbours of every cell. Looking them up is much quicker than working
/// them out for each of many layouts.
struct Around(Vec<([u16; 8], usize)>);

impl Around {
    fn new(grid: Grid) -> Self {
        let list = |cell| {
            let mut near = ([0; 8], 0);
            for other in grid.neighbours(cell) {
                near.0[near.1] = other as u16;
                near.1 += 1;
            }
            near
        };
        Self((0..grid.area()).map(list).collect())
    }

    fn of(&self, cell: usize) -> impl Iterator<Item = usize> {
        let (near, count) = &self.0[cell];
        near[..*count].iter().map(|&cell| usize::from(cell))
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Known {
    Nothing,
    Open,
    Mine,
}

/// Plays a layout with the same logic as [`Skill::Pairs`](super::solver::Skill),
/// but looks again only at the numbers near something new.
struct Trial<'a> {
    around: &'a Around,
    mined: Vec<bool>,
    known: Vec<Known>,
    /// Unknown cells next to each cell, and the mines among them.
    unknown: Vec<u8>,
    mines: Vec<u8>,
    /// Safe cells that are not open yet.
    left: usize,
    /// Mines that are not known yet.
    hidden: usize,
    /// Open cells to look at.
    queue: Vec<usize>,
}

impl<'a> Trial<'a> {
    fn new(around: &'a Around, mined: Vec<bool>) -> Self {
        let mines = |cell| around.of(cell).filter(|&other| mined[other]).count() as u8;
        let hidden = mined.iter().filter(|&&mined| mined).count();
        Self {
            around,
            known: vec![Known::Nothing; mined.len()],
            unknown: around.0.iter().map(|near| near.1 as u8).collect(),
            mines: (0..mined.len()).map(mines).collect(),
            left: mined.len() - hidden,
            hidden,
            queue: vec![],
            mined,
        }
    }

    /// Goes as far as logic leads.
    fn play(mut self, first: usize) -> Self {
        self.learn(first);
        loop {
            while let Some(cell) = self.queue.pop() {
                self.settle(cell);
            }
            if self.is_done() || !(0..self.known.len()).any(|cell| self.compare(cell)) {
                return self;
            }
        }
    }

    /// Without a mine left, everything else is safe.
    fn is_done(&self) -> bool {
        self.left == 0 || self.hidden == 0
    }

    /// The same layout, but with the mines moved about where nothing is known,
    /// and next to there. The surroundings of `first` stay clear.
    fn reshuffled(&self, first: usize, rng: &mut Rng) -> Vec<bool> {
        let unknown = |cell: usize| self.known[cell] == Known::Nothing;
        let is_clear = |cell: usize| cell == first || self.around.of(cell).any(|c| c == first);
        let mut free: Vec<usize> = (0..self.known.len())
            .filter(|&cell| unknown(cell) || self.around.of(cell).any(unknown))
            .filter(|&cell| !is_clear(cell))
            .collect();
        let mines = free.iter().filter(|&&cell| self.mined[cell]).count();
        rng.shuffle(&mut free);
        let mut mined = self.mined.clone();
        for (at, &cell) in free.iter().enumerate() {
            mined[cell] = at < mines;
        }
        mined
    }

    /// Opens a cell that is safe, or marks one that is not.
    fn learn(&mut self, cell: usize) {
        if self.known[cell] != Known::Nothing {
            return;
        }
        let mined = self.mined[cell];
        if mined {
            self.known[cell] = Known::Mine;
            self.hidden -= 1;
        } else {
            self.known[cell] = Known::Open;
            self.left -= 1;
            self.queue.push(cell);
        }
        for near in self.around.of(cell) {
            self.unknown[near] -= 1;
            self.mines[near] -= u8::from(mined);
            if self.known[near] == Known::Open {
                self.queue.push(near);
            }
        }
    }

    /// Learns what a single number tells.
    fn settle(&mut self, cell: usize) {
        if self.mines[cell] == 0 || self.mines[cell] == self.unknown[cell] {
            for near in self.around.of(cell) {
                self.learn(near);
            }
        }
    }

    /// Learns what a number tells together with one that sees only some of the
    /// same unknown cells. Returns whether that was anything.
    fn compare(&mut self, whole: usize) -> bool {
        if self.known[whole] != Known::Open || self.unknown[whole] == 0 {
            return false;
        }
        let around = self.around;
        let rest = |part: usize| {
            let unknown = self.unknown[whole].checked_sub(self.unknown[part])?;
            let mines = self.mines[whole].checked_sub(self.mines[part])?;
            let tells = unknown > 0 && (mines == 0 || mines == unknown);
            let inside = |cell| around.of(whole).any(|near| near == cell);
            (tells && self.unknown_near(part).all(inside)).then_some(part)
        };
        let part = self
            .unknown_near(whole)
            .flat_map(|cell| around.of(cell))
            .filter(|&part| self.known[part] == Known::Open)
            .find_map(rest);
        let Some(part) = part else {
            return false;
        };
        let outside = |&cell: &usize| around.of(part).all(|near| near != cell);
        let new: Vec<usize> = self.unknown_near(whole).filter(outside).collect();
        for cell in new {
            self.learn(cell);
        }
        true
    }

    fn unknown_near(&self, cell: usize) -> impl Iterator<Item = usize> {
        let near = self.around.of(cell);
        near.filter(|&near| self.known[near] == Known::Nothing)
    }
}

#[cfg(test)]
mod tests {
    use super::{
        super::solver::{Knowledge, Skill},
        *,
    };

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

    fn is_fair(grid: Grid, mined: &[bool], first: usize) -> bool {
        let around = Around::new(grid);
        Trial::new(&around, mined.to_vec()).play(first).is_done()
    }

    /// The same question, put to the solver that the bots use.
    fn can_be_solved(grid: Grid, mined: &[bool], first: usize) -> bool {
        let clues = count_clues(grid, mined);
        let mut open = vec![false; grid.area()];
        let mut known = Knowledge {
            grid,
            mines: mined.iter().filter(|&&mined| mined).count(),
            clues: vec![None; grid.area()],
            proved: vec![false; grid.area()],
        };
        let mut safe = vec![first];
        loop {
            for cell in safe.drain(..) {
                for opened in flood(grid, |cell| clues[cell], &mut open, cell) {
                    known.clues[opened] = Some(clues[opened]);
                }
            }
            let Some(found) = known.deduce(Skill::Pairs) else {
                return open.iter().zip(mined).all(|(open, mined)| open != mined);
            };
            for cell in found.mines {
                known.proved[cell] = true;
            }
            safe = found.safe;
        }
    }

    #[test]
    fn a_layout_is_fair_exactly_if_bots_can_solve_it() {
        let mut rng = Rng::new(3);
        let mut fair = 0;
        for (grid, mines) in [
            (Grid::new(8, 8), 10),
            (Grid::new(12, 12), 20),
            (Grid::new(12, 12).wrapping(true), 20),
            (Grid::new(30, 16), 80),
        ] {
            for _ in 0..200 {
                let first = rng.below(grid.area() as u32) as usize;
                let mined = random(grid, mines, first, &mut rng);
                let solved = can_be_solved(grid, &mined, first);
                assert_eq!(is_fair(grid, &mined, first), solved);
                fair += u32::from(solved);
            }
        }
        assert!((200..600).contains(&fair), "{fair}");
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
        let mut opened = flood(grid, |cell| clues[cell], &mut open, 0);
        opened.sort_unstable();
        assert_eq!(opened, [0, 1, 2]);
    }
}
