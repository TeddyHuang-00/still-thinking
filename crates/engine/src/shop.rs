//! Everything that can be bought, and what it does.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::{merge, mines, stock::Stock, tower::plan::TALLEST};

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum GameId {
    Mines,
    Merge,
    Tower,
}

impl GameId {
    pub const ALL: [Self; 3] = [Self::Mines, Self::Merge, Self::Tower];
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Upgrade {
    /// More ore for each square.
    MinesYield,
    /// One more Minesweeper bot.
    MinesCrew,
    MinesPace,
    /// Better reasoning for the Minesweeper bots.
    MinesLogic,
    /// Lets the bots work on larger boards.
    MinesPlots,
    /// Opens 2048.
    MergeDesk,
    MergeYield,
    MergeCrew,
    MergePace,
    MergeLogic,
    /// Boards of 5 × 5.
    MergeGrid,
    /// Opens the Tower of Hanoi.
    TowerDesk,
    TowerCrew,
    TowerPace,
    /// One more disk.
    TowerDisks,
    /// A fourth peg.
    TowerPeg,
    /// Bots keep working for longer while the game is closed.
    Nights,
    /// Every bot works faster.
    Overtime,
    /// Everything pays more.
    Calendar,
}

/// Most bots a game can have.
const CREW: u32 = 8;
const PACES: u32 = 15;

impl Upgrade {
    pub const ALL: [Self; 19] = [
        Self::MinesYield,
        Self::MinesCrew,
        Self::MinesPace,
        Self::MinesLogic,
        Self::MinesPlots,
        Self::MergeDesk,
        Self::MergeYield,
        Self::MergeCrew,
        Self::MergePace,
        Self::MergeLogic,
        Self::MergeGrid,
        Self::TowerDesk,
        Self::TowerCrew,
        Self::TowerPace,
        Self::TowerDisks,
        Self::TowerPeg,
        Self::Nights,
        Self::Overtime,
        Self::Calendar,
    ];

    /// The highest level, or `None` if it never ends.
    pub fn highest(self) -> Option<u32> {
        match self {
            Self::MinesYield | Self::MergeYield | Self::Calendar => None,
            Self::MinesCrew | Self::MergeCrew | Self::TowerCrew => Some(CREW),
            Self::MinesPace | Self::MergePace | Self::TowerPace => Some(PACES),
            Self::MinesLogic => Some(mines::solver::Skill::ALL.len() as u32 - 1),
            Self::MergeLogic => Some(merge::bot::Skill::ALL.len() as u32 - 1),
            Self::MinesPlots => Some(mines::MinesSize::ALL.len() as u32 - 1),
            Self::MergeDesk | Self::MergeGrid | Self::TowerDesk | Self::TowerPeg => Some(1),
            Self::TowerDisks => Some(u32::from(TALLEST - SHORTEST)),
            Self::Nights => Some(NIGHTS.len() as u32 - 1),
            Self::Overtime => Some(10),
        }
    }

    /// What must be owned before this is on offer.
    pub fn needs(self) -> Option<Self> {
        match self {
            Self::MinesYield | Self::MinesCrew => None,
            Self::MinesPace | Self::MergeDesk => Some(Self::MinesCrew),
            Self::MinesLogic | Self::MergeYield | Self::MergeCrew | Self::TowerDesk => {
                Some(Self::MergeDesk)
            }
            Self::MinesPlots => Some(Self::MinesLogic),
            Self::MergePace | Self::MergeLogic => Some(Self::MergeCrew),
            Self::MergeGrid => Some(Self::MergeLogic),
            Self::TowerCrew | Self::TowerDisks | Self::Nights | Self::Calendar => {
                Some(Self::TowerDesk)
            }
            Self::TowerPace | Self::Overtime | Self::TowerPeg => Some(Self::TowerCrew),
        }
    }

    /// The price of the next level for someone who has `level` already.
    pub fn price(self, level: u32) -> Option<Stock> {
        if self.highest().is_some_and(|highest| level >= highest) {
            return None;
        }
        // Whole numbers are easier to read and compare.
        let grow = |base: f64, rate: f64| (base * rate.powi(level as i32)).ceil();
        Some(match self {
            Self::MinesYield => Stock::ore(grow(60.0, 1.6)),
            Self::MinesCrew => Stock::ore(grow(250.0, 8.0)),
            Self::MinesPace => Stock::ore(grow(300.0, 2.8)),
            Self::MinesLogic => Stock::alloy(grow(10.0, 10.0)),
            Self::MinesPlots => Stock::ore(grow(2e4, 40.0)),
            Self::MergeDesk => Stock::ore(2500.0),
            Self::MergeYield => Stock::alloy(grow(8.0, 1.6)),
            Self::MergeCrew => Stock::ore(grow(6000.0, 8.0)),
            Self::MergePace => Stock::alloy(grow(20.0, 2.8)),
            Self::MergeLogic => Stock::alloy(grow(40.0, 20.0)),
            Self::MergeGrid => Stock::alloy(1e6),
            Self::TowerDesk => Stock::alloy(60.0),
            Self::TowerCrew => Stock::alloy(grow(60.0, 8.0)),
            Self::TowerPace => Stock::hours(grow(1.0, 2.8)),
            Self::TowerDisks => Stock::alloy(grow(50.0, 4.0)),
            Self::TowerPeg => Stock::alloy(2e6),
            Self::Nights => Stock::hours(grow(2.0, 4.0)),
            Self::Overtime => Stock::hours(grow(10.0, 2.2)),
            Self::Calendar => Stock::hours(grow(5.0, 1.35)),
        })
    }
}

/// The shortest tower on offer.
pub const SHORTEST: u8 = 3;

/// Hours that bots keep working while the game is closed.
const NIGHTS: [f64; 5] = [4.0, 8.0, 12.0, 16.0, 24.0];

/// How many of each upgrade are owned, and what they add up to.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(transparent)]
pub struct Owned(BTreeMap<Upgrade, u32>);

impl Owned {
    pub fn level(&self, upgrade: Upgrade) -> u32 {
        self.0.get(&upgrade).copied().unwrap_or(0)
    }

    pub fn has(&self, upgrade: Upgrade) -> bool {
        self.level(upgrade) > 0
    }

    pub fn is_on_offer(&self, upgrade: Upgrade) -> bool {
        upgrade.needs().is_none_or(|needed| self.has(needed))
    }

    pub fn add(&mut self, upgrade: Upgrade) {
        *self.0.entry(upgrade).or_default() += 1;
    }

    pub fn is_valid(&self) -> bool {
        self.0.iter().all(|(upgrade, &level)| {
            level <= upgrade.highest().unwrap_or(10_000) && self.is_on_offer(*upgrade)
        })
    }

    pub fn is_open(&self, game: GameId) -> bool {
        match game {
            GameId::Mines => true,
            GameId::Merge => self.has(Upgrade::MergeDesk),
            GameId::Tower => self.has(Upgrade::TowerDesk),
        }
    }

    /// What an upgrade is worth at a level, in the unit that suits it.
    pub fn effect(upgrade: Upgrade, level: u32) -> f64 {
        let steps = f64::from(level);
        // Adds up steadily, and doubles at round numbers.
        let doubling = |every: u32| (1.0 + steps) * 2_f64.powi((level / every) as i32);
        match upgrade {
            Upgrade::MinesYield | Upgrade::MergeYield => doubling(10),
            Upgrade::MinesPace | Upgrade::MergePace | Upgrade::TowerPace => {
                0.5 * 1.2_f64.powi(level as i32)
            }
            Upgrade::TowerDisks => f64::from(SHORTEST) + steps,
            Upgrade::Nights => NIGHTS[(level as usize).min(NIGHTS.len() - 1)],
            Upgrade::Overtime | Upgrade::Calendar => 1.0 + 0.1 * steps,
            _ => steps,
        }
    }

    fn total(&self, upgrade: Upgrade) -> f64 {
        Self::effect(upgrade, self.level(upgrade))
    }

    pub fn crew(&self, game: GameId) -> u32 {
        self.level(match game {
            GameId::Mines => Upgrade::MinesCrew,
            GameId::Merge => Upgrade::MergeCrew,
            GameId::Tower => Upgrade::TowerCrew,
        })
    }

    /// Moves each bot makes in a second.
    pub fn pace(&self, game: GameId) -> f64 {
        let own = self.total(match game {
            GameId::Mines => Upgrade::MinesPace,
            GameId::Merge => Upgrade::MergePace,
            GameId::Tower => Upgrade::TowerPace,
        });
        own * self.total(Upgrade::Overtime)
    }

    /// Multiplies what boards pay, whoever solves them.
    pub fn pay(&self, game: GameId) -> f64 {
        let own = match game {
            GameId::Mines => self.total(Upgrade::MinesYield),
            GameId::Merge => self.total(Upgrade::MergeYield),
            GameId::Tower => 1.0,
        };
        own * self.total(Upgrade::Calendar)
    }

    /// Ore to lay out a 2048 board. Better moulds need more ore, though less than
    /// they give back.
    pub fn board_price(&self) -> f64 {
        crate::pay::board_price(self.side()) * self.total(Upgrade::MergeYield).powf(0.75)
    }

    pub fn side(&self) -> u8 {
        if self.has(Upgrade::MergeGrid) { 5 } else { 4 }
    }

    pub fn pegs(&self) -> u8 {
        if self.has(Upgrade::TowerPeg) { 4 } else { 3 }
    }

    pub fn tallest(&self) -> u8 {
        self.total(Upgrade::TowerDisks) as u8
    }

    /// Seconds that bots keep working while the game is closed.
    pub fn night(&self) -> f64 {
        self.total(Upgrade::Nights) * 3600.0
    }

    pub fn mines_skill(&self) -> mines::solver::Skill {
        mines::solver::Skill::at(self.level(Upgrade::MinesLogic))
    }

    pub fn merge_skill(&self) -> merge::bot::Skill {
        merge::bot::Skill::at(self.level(Upgrade::MergeLogic))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn everything_can_be_reached_and_costs_something() {
        for upgrade in Upgrade::ALL {
            let mut needed = Some(upgrade);
            for _ in 0..Upgrade::ALL.len() {
                needed = needed.and_then(Upgrade::needs);
            }
            assert_eq!(needed, None, "{upgrade:?} needs itself");
            assert_ne!(upgrade.price(0), Some(Stock::default()));
            let end = upgrade.highest().unwrap_or(500);
            assert_eq!(upgrade.price(end).is_none(), upgrade.highest().is_some());
            for level in 0..end {
                let effect = |level| Owned::effect(upgrade, level);
                assert!(effect(level + 1) > effect(level), "{upgrade:?} {level}");
            }
        }
    }
}
