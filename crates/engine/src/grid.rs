//! Rectangular grids whose cells are numbered row by row.

use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Direction {
    Left,
    Right,
    Up,
    Down,
}

impl Direction {
    pub const ALL: [Self; 4] = [Self::Down, Self::Left, Self::Right, Self::Up];

    /// Whether it is at right angles to another one.
    pub fn is_across(self, other: Self) -> bool {
        let upright = |direction| matches!(direction, Self::Up | Self::Down);
        upright(self) != upright(other)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Grid {
    pub width: u8,
    pub height: u8,
    /// Whether opposite edges touch.
    #[serde(default)]
    pub wraps: bool,
}

impl Grid {
    pub const fn new(width: u8, height: u8) -> Self {
        Self {
            width,
            height,
            wraps: false,
        }
    }

    #[must_use]
    pub const fn wrapping(self, wraps: bool) -> Self {
        Self { wraps, ..self }
    }

    pub const fn area(self) -> usize {
        self.width as usize * self.height as usize
    }

    /// The up to eight cells touching `cell`, including diagonals.
    pub fn neighbours(self, cell: usize) -> impl Iterator<Item = usize> {
        let (width, height) = (usize::from(self.width), usize::from(self.height));
        let (x, y) = (cell % width, cell / width);
        // One step back, none, and one ahead.
        let along = move |at: usize, side: usize| {
            (at..at + 3).filter_map(move |to| match to {
                0 => self.wraps.then_some(side - 1),
                to if to > side => self.wraps.then_some(0),
                to => Some(to - 1),
            })
        };
        along(y, height)
            .flat_map(move |ny| along(x, width).map(move |nx| ny * width + nx))
            .filter(move |&other| other != cell)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn around(cell: usize) -> Vec<usize> {
        Grid::new(4, 3).neighbours(cell).collect()
    }

    #[test]
    fn neighbours_stop_at_the_edges() {
        assert_eq!(around(0), [1, 4, 5]);
        assert_eq!(around(3), [2, 6, 7]);
        assert_eq!(around(11), [6, 7, 10]);
        assert_eq!(around(5), [0, 1, 2, 4, 6, 8, 9, 10]);
    }

    #[test]
    fn without_edges_every_cell_has_eight_neighbours() {
        let grid = Grid::new(4, 3).wrapping(true);
        let corner: Vec<usize> = grid.neighbours(0).collect();
        assert_eq!(corner, [11, 8, 9, 3, 1, 7, 4, 5]);
        for cell in 0..grid.area() {
            let mut near: Vec<usize> = grid.neighbours(cell).collect();
            assert!(near.iter().all(|&n| grid.neighbours(n).any(|c| c == cell)));
            near.sort_unstable();
            near.dedup();
            assert_eq!(near.len(), 8);
        }
    }
}
