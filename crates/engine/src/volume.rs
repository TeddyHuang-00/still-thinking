//! Volumes: the big reset. Each one that is finished leaves a perk for good, and each
//! new one gives one game another rule.

use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::shop::GameId;

/// All the acclaim that a volume must bring before it can end.
pub const NEEDS: u64 = 1_000_000_000;

/// Multiplies all pay for each finished volume.
const PAY: f64 = 10.0;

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
}

impl Perk {
    pub const ALL: [Self; 6] = [
        Self::Keepsakes,
        Self::OpenDoors,
        Self::Masters,
        Self::Guild,
        Self::InForm,
        Self::Renown,
    ];
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Volumes {
    /// The first volume and those after it.
    pub number: u32,
    perks: BTreeSet<Perk>,
    /// The game that follows another rule. There is none in the first volume.
    pub twist: Option<GameId>,
}

impl Default for Volumes {
    fn default() -> Self {
        Self {
            number: 1,
            perks: BTreeSet::new(),
            twist: None,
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

    /// Whether this is something to choose now. Once all perks are taken there is
    /// nothing left.
    pub fn can_take(&self, perk: Option<Perk>) -> bool {
        match perk {
            Some(perk) => !self.has(perk),
            None => self.perks.len() == Perk::ALL.len(),
        }
    }

    pub fn turn(&mut self, perk: Option<Perk>, twist: GameId) {
        self.number += 1;
        self.perks.extend(perk);
        self.twist = Some(twist);
    }

    /// Multiplies all pay, thanks to the volumes before this one.
    pub fn pay(&self) -> f64 {
        PAY.powi(self.number as i32 - 1)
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
        (1..=100).contains(&self.number)
            && self.perks.len() == finished.min(Perk::ALL.len())
            && self.twist.is_none() == (self.number == 1)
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
    pub twist: Option<GameId>,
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
            needs: NEEDS,
            ready: acclaim >= NEEDS,
            perks: self.perks.iter().copied().collect(),
            twist: self.twist,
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
            volumes.turn(Some(perk), GameId::Snake);
            assert!(volumes.has(perk) && !volumes.can_take(Some(perk)));
            assert!(volumes.is_valid());
        }
        assert!(volumes.can_take(None));
        volumes.turn(None, GameId::Mines);
        assert!(volumes.is_valid());
        assert!(volumes.is_twisted(GameId::Mines) && !volumes.is_twisted(GameId::Snake));
    }
}
