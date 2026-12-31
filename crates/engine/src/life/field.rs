//! Conway's Game of Life on a small field, whose cells have the colour of a
//! game.

use serde::{Deserialize, Deserializer, Serialize, Serializer, de::Error};

use crate::{each::Each, shop::GameId};

pub const WIDTH: usize = 18;
pub const CELLS: usize = WIDTH * WIDTH;

/// What is beyond the edge of a field.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Edge {
    /// Nothing that lives.
    Fence,
    /// The other side of the same field.
    Open,
}

/// What lives where.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Field(pub Vec<Option<GameId>>);

impl Default for Field {
    fn default() -> Self {
        Self(vec![None; CELLS])
    }
}

/// Saved as a string with one digit for every cell: the number of its game, or
/// a dot.
impl Serialize for Field {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let digit = |cell: &Option<GameId>| {
            let game = cell.and_then(|game| GameId::ALL.iter().position(|&one| one == game));
            game.map_or('.', |game| char::from(b'1' + game as u8))
        };
        serializer.serialize_str(&self.0.iter().map(digit).collect::<String>())
    }
}

impl<'de> Deserialize<'de> for Field {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let cell = |digit: char| match digit {
            '.' => Ok(None),
            _ => digit
                .to_digit(10)
                .and_then(|game| GameId::ALL.get((game as usize).checked_sub(1)?))
                .map(|&game| Some(game))
                .ok_or_else(|| D::Error::custom("no game has this number")),
        };
        let text = String::deserialize(deserializer)?;
        let cells: Vec<_> = text.chars().map(cell).collect::<Result<_, _>>()?;
        if cells.len() != CELLS {
            return Err(D::Error::custom("a field has another size"));
        }
        Ok(Self(cells))
    }
}

/// The cells around one, as far as there are any.
fn around(cell: usize, edge: Edge) -> impl Iterator<Item = usize> {
    let near = move |at: usize| {
        let open = edge == Edge::Open;
        (at + WIDTH - 1..=at + WIDTH + 1)
            .filter(move |&next| open || (WIDTH..2 * WIDTH).contains(&next))
            .map(|next| next % WIDTH)
    };
    near(cell / WIDTH)
        .flat_map(move |row| near(cell % WIDTH).map(move |column| row * WIDTH + column))
        .filter(move |&other| other != cell)
}

impl Field {
    pub fn count(&self) -> usize {
        self.0.iter().flatten().count()
    }

    /// The living cells of every game.
    pub fn census(&self) -> Each<u32> {
        let mut census = Each::all(0);
        for &game in self.0.iter().flatten() {
            census[game] += 1;
        }
        census
    }

    /// The field a step later. A new cell takes after most of its three
    /// parents, or after the first of them.
    #[must_use]
    pub fn next(&self, edge: Edge) -> Self {
        let grow = |cell: usize| {
            let mut parents = [None; 3];
            let mut living = 0;
            for game in around(cell, edge).filter_map(|other| self.0[other]) {
                if living < 3 {
                    parents[living] = Some(game);
                }
                living += 1;
            }
            match (self.0[cell], living) {
                (Some(game), 2 | 3) => Some(game),
                (None, 3) if parents[1] == parents[2] => parents[1],
                (None, 3) => parents[0],
                _ => None,
            }
        };
        Self((0..CELLS).map(grow).collect())
    }
}

/// The same without colours, where a whole row is one number. That is quick
/// enough to try hundreds of fields at once.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) struct Shape([u32; WIDTH + 2]);

impl From<&Field> for Shape {
    fn from(field: &Field) -> Self {
        let mut rows = [0; WIDTH + 2];
        for (cell, _) in field
            .0
            .iter()
            .enumerate()
            .filter(|(_, game)| game.is_some())
        {
            // With an empty row and column all around.
            rows[cell / WIDTH + 1] |= 2 << (cell % WIDTH);
        }
        Self(rows)
    }
}

impl Shape {
    const INSIDE: u32 = ((1 << WIDTH) - 1) << 1;

    pub(super) fn count(&self) -> usize {
        self.0.iter().map(|row| row.count_ones() as usize).sum()
    }

    /// The same with a copy of the opposite side beyond each edge.
    fn wrap(mut self) -> Self {
        self.0[0] = self.0[WIDTH];
        self.0[WIDTH + 1] = self.0[1];
        for row in &mut self.0 {
            *row |= (*row >> WIDTH & 1) | (*row & 2) << WIDTH;
        }
        self
    }

    #[must_use]
    pub(super) fn next(&self, edge: Edge) -> Self {
        let now = match edge {
            Edge::Fence => *self,
            Edge::Open => self.wrap(),
        };
        let mut rows = [0; WIDTH + 2];
        for at in 1..=WIDTH {
            let (above, own, below) = (now.0[at - 1], now.0[at], now.0[at + 1]);
            let (mut ones, mut twos, mut more) = (0, 0, 0);
            for side in [
                above << 1,
                above,
                above >> 1,
                own << 1,
                own >> 1,
                below << 1,
                below,
                below >> 1,
            ] {
                let carry = ones & side;
                ones ^= side;
                more |= twos & carry;
                twos ^= carry;
            }
            rows[at] = twos & !more & (ones | own) & Self::INSIDE;
        }
        Self(rows)
    }

    /// How many are alive after some steps.
    pub(super) fn after(mut self, steps: u32, edge: Edge) -> usize {
        for _ in 0..steps {
            let next = self.next(edge);
            // What doesn't change any more never will.
            if next == self {
                break;
            }
            self = next;
        }
        self.count()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::rng::Rng;

    fn field(cells: &[(usize, usize, GameId)]) -> Field {
        let mut field = Field::default();
        for &(row, column, game) in cells {
            field.0[row * WIDTH + column] = Some(game);
        }
        field
    }

    #[test]
    fn three_in_a_row_turn_round_and_take_after_most_of_their_parents() {
        use GameId::{Mines, Snake};
        let row = field(&[(5, 4, Mines), (5, 5, Snake), (5, 6, Snake)]);
        let turned = field(&[(4, 5, Snake), (5, 5, Snake), (6, 5, Snake)]);
        assert_eq!(row.next(Edge::Fence), turned);
        let mixed = field(&[(5, 4, Mines), (5, 5, GameId::Tower), (5, 6, GameId::Arrows)]);
        assert_eq!(mixed.next(Edge::Fence).census()[Mines], 2);
    }

    #[test]
    fn a_block_stays_even_in_the_corner_and_single_cells_die() {
        let block = |row: usize, column: usize| {
            let near: [(usize, usize); 4] = [(0, 0), (0, 1), (1, 0), (1, 1)];
            near.map(|(down, right)| (row + down, column + right, GameId::Mines))
        };
        for (row, column) in [(0, 0), (0, 16), (16, 0), (16, 16), (7, 7)] {
            let still = field(&block(row, column));
            assert_eq!(still.next(Edge::Fence), still);
            assert_eq!(still.next(Edge::Open), still);
        }
        let lonely = field(&[(0, 0, GameId::Mines), (17, 17, GameId::Mines)]);
        assert_eq!(lonely.next(Edge::Fence).count(), 0);
    }

    #[test]
    fn whoever_leaves_an_open_field_comes_back_on_the_other_side() {
        let three = |columns: [usize; 3]| {
            let cells = columns.map(|column| (0, column, GameId::Mines));
            field(&cells)
        };
        let row = three([16, 17, 0]);
        assert_eq!(row.next(Edge::Fence).count(), 0);
        let turned = [17, 0, 1].map(|row| (row, 17, GameId::Mines));
        assert_eq!(row.next(Edge::Open), field(&turned));
        assert_eq!(row.next(Edge::Open).next(Edge::Open), row);
    }

    #[test]
    fn a_shape_lives_exactly_like_its_field() {
        let mut rng = Rng::new(11);
        for _ in 0..40 {
            let mut field = Field::default();
            for _ in 0..90 {
                field.0[rng.below(CELLS as u32) as usize] = Some(GameId::Pipes);
            }
            let start = (Shape::from(&field), field);
            for edge in [Edge::Fence, Edge::Open] {
                let (shape, mut field) = start.clone();
                for steps in 1..60 {
                    field = field.next(edge);
                    let alive = shape.after(steps, edge);
                    assert_eq!(alive, field.count(), "after {steps} steps, {edge:?}");
                }
            }
        }
    }

    #[test]
    fn a_field_is_saved_as_digits() {
        let field = field(&[(0, 0, GameId::Mines), (0, 2, GameId::Arrows)]);
        let text = serde_json::to_string(&field).unwrap();
        assert!(text.starts_with("\"1.8...") && text.len() == CELLS + 2);
        assert_eq!(serde_json::from_str::<Field>(&text).unwrap(), field);
        for wrong in ["\"1\"", &text.replace('8', "9"), &text.replace('8', "0")] {
            assert!(serde_json::from_str::<Field>(wrong).is_err());
        }
    }
}
