//! The four resources, held or priced.

use std::ops::{Add, AddAssign, Mul, SubAssign};

use serde::{Deserialize, Serialize};

use crate::shop::GameId;

#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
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
}

const NOTHING: Stock = Stock {
    ore: 0.0,
    alloy: 0.0,
    hours: 0.0,
    charge: 0.0,
};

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

    /// An amount of what a game makes.
    pub fn from(game: GameId, amount: f64) -> Self {
        let mut stock = NOTHING;
        *match game {
            GameId::Mines => &mut stock.ore,
            GameId::Merge => &mut stock.alloy,
            GameId::Tower => &mut stock.hours,
            GameId::Snake => &mut stock.charge,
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
        }
    }

    pub fn covers(self, price: Self) -> bool {
        self.ore >= price.ore
            && self.alloy >= price.alloy
            && self.hours >= price.hours
            && self.charge >= price.charge
    }

    #[must_use]
    pub fn map(self, change: impl Fn(f64) -> f64) -> Self {
        Self {
            ore: change(self.ore),
            alloy: change(self.alloy),
            hours: change(self.hours),
            charge: change(self.charge),
        }
    }

    /// What it is worth in ore, for measuring a lifetime of work.
    pub fn value(self) -> f64 {
        self.ore + 2.0 * self.alloy + 5.0 * self.hours + 10.0 * self.charge
    }

    /// Whether a loaded stock could have come from real play.
    pub fn is_valid(self) -> bool {
        [self.ore, self.alloy, self.hours, self.charge]
            .iter()
            .all(|amount| amount.is_finite() && *amount >= 0.0)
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
        Self {
            ore: self.ore * times,
            alloy: self.alloy * times,
            hours: self.hours * times,
            charge: self.charge * times,
        }
    }
}
