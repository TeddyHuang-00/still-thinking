//! Volumes: the big reset. Each one that is finished leaves a perk for good,
//! and each new one gives one game another rule.

use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::{game::MOST_ACCLAIM, shop::GameId};

/// All the acclaim that each volume must bring before it can end. This grows
/// faster than pay does, because perks add up as well.
const NEEDS: [f64; 11] = [
    10e6, 200e6, 450e6, 1.5e9, 9e9, 27e9, 90e9, 240e9, 700e9, 6e12, 14e12,
];
/// What every volume after those multiplies it by.
const LATER_NEEDS: f64 = 2.5;

/// Multiplies all pay for each finished volume.
const PAY: f64 = 3.0;
/// Numbers stay numbers, however long somebody plays.
const MOST_PAY: f64 = 1e100;

/// Multiplies what the twisted game pays, because it is harder.
pub const TWIST_PAY: f64 = 3.0;

/// A change of the rules that stays for good.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Perk {
    /// Tools stay at a new edition.
    Keepsakes,
    /// All games are open from the start.
    OpenDoors,
    /// Bots know everything as soon as they are hired.
    Masters,
    /// There is room for more bots in every crew.
    Guild,
    /// Focus never fades, and momentum is always full.
    InForm,
    /// Twice as much acclaim.
    Renown,
    /// Signals may pass every hook twice.
    Echo,
}

impl Perk {
    pub const ALL: [Self; 7] = [
        Self::Keepsakes,
        Self::OpenDoors,
        Self::Masters,
        Self::Guild,
        Self::InForm,
        Self::Renown,
        Self::Echo,
    ];
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Volumes {
    /// The first volume and those after it.
    pub number: u32,
    perks: BTreeSet<Perk>,
    /// The game that follows another rule. There is none in the first volume.
    pub twist: Option<GameId>,
    /// The games that have had their twist since each of them had one.
    twisted: BTreeSet<GameId>,
}

impl Default for Volumes {
    fn default() -> Self {
        Self {
            number: 1,
            perks: BTreeSet::new(),
            twist: None,
            twisted: BTreeSet::new(),
        }
    }
}

impl Volumes {
    pub fn has(&self, perk: Perk) -> bool {
        self.perks.contains(&perk)
    }

    pub fn is_twisted(&self, game: GameId) -> bool {
        self.twist == Some(game)
    }

    /// The perks to choose from. Nobody who has met no hooks gets to hear of
    /// them.
    pub fn choices(&self) -> impl Iterator<Item = Perk> {
        let known = |perk: &Perk| *perk != Perk::Echo || self.number > 1;
        let perks = Perk::ALL.into_iter().filter(known);
        perks.filter(|&perk| !self.has(perk))
    }

    /// Whether this is something to choose now. Once all perks are taken there
    /// is nothing left.
    pub fn can_take(&self, perk: Option<Perk>) -> bool {
        let mut choices = self.choices();
        choices.find(|&choice| perk.is_none_or(|perk| perk == choice)) == perk
    }

    /// Whether this game may be the next one with another rule. None has a
    /// second turn before every other one had its first. Arrows isn't there yet
    /// in the first volume.
    pub fn can_twist(&self, game: GameId) -> bool {
        if game == GameId::Arrows && self.number == 1 {
            return false;
        }
        self.twisted.len() == GameId::ALL.len() || !self.twisted.contains(&game)
    }

    pub fn turn(&mut self, perk: Option<Perk>, twist: GameId) {
        if self.twisted.len() == GameId::ALL.len() {
            self.twisted.clear();
        }
        self.number += 1;
        self.perks.extend(perk);
        self.twist = Some(twist);
        self.twisted.insert(twist);
    }

    /// All the acclaim that this volume must bring before it can end.
    pub fn needs(&self) -> u64 {
        let listed = (self.number as usize).min(NEEDS.len());
        let later = self.number as i32 - listed as i32;
        // Nobody can have more than the most.
        (NEEDS[listed - 1] * LATER_NEEDS.powi(later)).min(MOST_ACCLAIM) as u64
    }

    /// Multiplies all pay, thanks to the volumes before this one.
    pub fn pay(&self) -> f64 {
        PAY.powi(self.number as i32 - 1).min(MOST_PAY)
    }

    /// Multiplies what a game pays.
    pub fn twist_pay(&self, game: GameId) -> f64 {
        if self.is_twisted(game) {
            TWIST_PAY
        } else {
            1.0
        }
    }

    pub fn is_valid(&self) -> bool {
        let finished = self.number.wrapping_sub(1) as usize;
        // More than anybody will ever finish.
        (1..=1_000_000).contains(&self.number)
            && self.perks.len() <= finished
            && self.twist.is_none() == (self.number == 1)
            && self.twist.is_none_or(|game| self.twisted.contains(&game))
    }
}

/// What the player sees of volumes.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct VolumeView {
    pub number: u32,
    /// Acclaim that ends a volume.
    pub needs: u64,
    pub ready: bool,
    /// Those already chosen.
    pub perks: Vec<Perk>,
    /// Those that are left.
    pub choices: Vec<Perk>,
    pub twist: Option<GameId>,
    /// The games that may have the next twist.
    pub twists: Vec<GameId>,
    /// Multiplies what the twisted game pays.
    pub twist_pay: f64,
    /// Multiplies all pay, now and after one more volume.
    pub pay: f64,
    pub next_pay: f64,
}

impl Volumes {
    pub fn view(&self, acclaim: u64) -> VolumeView {
        VolumeView {
            number: self.number,
            needs: self.needs(),
            ready: acclaim >= self.needs(),
            perks: self.perks.iter().copied().collect(),
            choices: self.choices().collect(),
            twist: self.twist,
            twists: GameId::ALL
                .into_iter()
                .filter(|&game| self.can_twist(game))
                .collect(),
            twist_pay: TWIST_PAY,
            pay: self.pay(),
            next_pay: self.pay() * PAY,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_volume_leaves_a_perk_until_there_are_none() {
        let mut volumes = Volumes::default();
        assert!(volumes.is_valid());
        for perk in Perk::ALL {
            assert!(!volumes.can_take(None));
            assert!(volumes.can_take(Some(perk)));
            let needs = volumes.needs();
            volumes.turn(Some(perk), GameId::Snake);
            assert!(volumes.needs() > needs);
            assert!(volumes.has(perk) && !volumes.can_take(Some(perk)));
            assert!(volumes.is_valid());
        }
        assert!(volumes.can_take(None));
        volumes.turn(None, GameId::Mines);
        assert!(volumes.is_valid());
        assert!(volumes.is_twisted(GameId::Mines) && !volumes.is_twisted(GameId::Snake));
    }

    #[test]
    fn every_game_gets_its_twist_before_one_comes_back() {
        let mut volumes = Volumes::default();
        for round in 0..2 {
            for (turn, game) in GameId::ALL.into_iter().enumerate() {
                assert!(volumes.can_twist(game));
                volumes.turn(None, game);
                let last = turn + 1 == GameId::ALL.len();
                assert_eq!(volumes.can_twist(game), last, "{game:?} in round {round}");
            }
        }
    }
}
