//! The resources, held or priced.

use std::{
    collections::BTreeMap,
    ops::{Add, AddAssign, Mul, SubAssign},
};

use serde::{Deserialize, Deserializer, Serialize};

use crate::shop::GameId;

#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Stock {
    /// Dug up in Minesweeper.
    pub ore: f64,
    /// Merged from ore in 2048.
    pub alloy: f64,
    /// Kept by the Tower of Hanoi.
    pub hours: f64,
    /// Made by Snake.
    pub charge: f64,
    /// Gained in Sudoku.
    pub insight: f64,
    /// Let through in Pipes.
    pub flow: f64,
    /// Printed in Nonogram.
    pub plates: f64,
}

const NOTHING: Stock = Stock {
    ore: 0.0,
    alloy: 0.0,
    hours: 0.0,
    charge: 0.0,
    insight: 0.0,
    flow: 0.0,
    plates: 0.0,
};

impl<'de> Deserialize<'de> for Stock {
    /// Saves from before a game existed lack what it makes.
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let amounts = BTreeMap::<String, f64>::deserialize(deserializer)?;
        let amount = |name: &str| amounts.get(name).copied().unwrap_or_default();
        Ok(Self {
            ore: amount("ore"),
            alloy: amount("alloy"),
            hours: amount("hours"),
            charge: amount("charge"),
            insight: amount("insight"),
            flow: amount("flow"),
            plates: amount("plates"),
        })
    }
}

impl Stock {
    pub const fn ore(ore: f64) -> Self {
        Self { ore, ..NOTHING }
    }

    pub const fn alloy(alloy: f64) -> Self {
        Self { alloy, ..NOTHING }
    }

    pub const fn hours(hours: f64) -> Self {
        Self { hours, ..NOTHING }
    }

    pub const fn charge(charge: f64) -> Self {
        Self { charge, ..NOTHING }
    }

    pub const fn insight(insight: f64) -> Self {
        Self { insight, ..NOTHING }
    }

    pub const fn flow(flow: f64) -> Self {
        Self { flow, ..NOTHING }
    }

    pub const fn plates(plates: f64) -> Self {
        Self { plates, ..NOTHING }
    }

    /// An amount of what a game makes.
    pub fn from(game: GameId, amount: f64) -> Self {
        let mut stock = NOTHING;
        *match game {
            GameId::Mines => &mut stock.ore,
            GameId::Merge => &mut stock.alloy,
            GameId::Tower => &mut stock.hours,
            GameId::Snake => &mut stock.charge,
            GameId::Sudoku => &mut stock.insight,
            GameId::Pipes => &mut stock.flow,
            GameId::Nonogram => &mut stock.plates,
        } = amount;
        stock
    }

    /// How much there is of what a game makes.
    pub fn made_in(self, game: GameId) -> f64 {
        match game {
            GameId::Mines => self.ore,
            GameId::Merge => self.alloy,
            GameId::Tower => self.hours,
            GameId::Snake => self.charge,
            GameId::Sudoku => self.insight,
            GameId::Pipes => self.flow,
            GameId::Nonogram => self.plates,
        }
    }

    pub fn covers(self, price: Self) -> bool {
        GameId::ALL
            .into_iter()
            .all(|game| self.made_in(game) >= price.made_in(game))
    }

    #[must_use]
    pub fn map(self, change: impl Fn(f64) -> f64) -> Self {
        Self {
            ore: change(self.ore),
            alloy: change(self.alloy),
            hours: change(self.hours),
            charge: change(self.charge),
            insight: change(self.insight),
            flow: change(self.flow),
            plates: change(self.plates),
        }
    }

    /// What it is worth in ore, for measuring a lifetime of work.
    pub fn value(self) -> f64 {
        self.ore
            + 2.0 * self.alloy
            + 5.0 * self.hours
            + 10.0 * self.charge
            + 20.0 * self.insight
            + 50.0 * self.flow
            + 100.0 * self.plates
    }

    /// Whether a loaded stock could have come from real play.
    pub fn is_valid(self) -> bool {
        let mut amounts = GameId::ALL.into_iter().map(|game| self.made_in(game));
        amounts.all(|amount| amount.is_finite() && amount >= 0.0)
    }
}

impl Add for Stock {
    type Output = Self;

    fn add(self, other: Self) -> Self {
        Self {
            ore: self.ore + other.ore,
            alloy: self.alloy + other.alloy,
            hours: self.hours + other.hours,
            charge: self.charge + other.charge,
            insight: self.insight + other.insight,
            flow: self.flow + other.flow,
            plates: self.plates + other.plates,
        }
    }
}

impl AddAssign for Stock {
    fn add_assign(&mut self, other: Self) {
        *self = *self + other;
    }
}

impl SubAssign for Stock {
    fn sub_assign(&mut self, other: Self) {
        *self += other * -1.0;
    }
}

impl Mul<f64> for Stock {
    type Output = Self;

    fn mul(self, times: f64) -> Self {
        self.map(|amount| amount * times)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_amount_survives_a_save() {
        let mut stock = NOTHING;
        for (at, game) in GameId::ALL.into_iter().enumerate() {
            stock += Stock::from(game, 1.5 + at as f64);
        }
        let saved = serde_json::to_string(&stock).unwrap();
        assert_eq!(serde_json::from_str::<Stock>(&saved).unwrap(), stock);
        assert_eq!(
            serde_json::from_str::<Stock>("{\"ore\": 2}").unwrap(),
            Stock::ore(2.0)
        );
    }
}
