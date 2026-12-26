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
}

impl Grid {
    pub const fn new(width: u8, height: u8) -> Self {
        Self { width, height }
    }

    pub const fn area(self) -> usize {
        self.width as usize * self.height as usize
    }

    /// The up to eight cells touching `cell`, including diagonals.
    pub fn neighbours(self, cell: usize) -> impl Iterator<Item = usize> {
        let width = usize::from(self.width);
        let (x, y) = (cell % width, cell / width);
        let rows = y.saturating_sub(1)..=(y + 1).min(usize::from(self.height) - 1);
        rows.flat_map(move |ny| {
            let columns = x.saturating_sub(1)..=(x + 1).min(width - 1);
            columns.map(move |nx| ny * width + nx)
        })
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
}
