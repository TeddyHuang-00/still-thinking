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

/// Multiplies what the game with the latest twist pays, because it is harder.
pub const TWIST_PAY: f64 = 3.0;
/// The same for the games that had theirs before.
const OLD_TWIST_PAY: f64 = 1.5;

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
    /// The games that follow another rule, one more for every volume that is
    /// finished. The latest one comes last.
    twisted: Vec<GameId>,
}

impl Default for Volumes {
    fn default() -> Self {
        Self {
            number: 1,
            perks: BTreeSet::new(),
            twisted: vec![],
        }
    }
}

impl Volumes {
    pub fn has(&self, perk: Perk) -> bool {
        self.perks.contains(&perk)
    }

    pub fn is_twisted(&self, game: GameId) -> bool {
        self.twisted.contains(&game)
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

    /// The games that may be the next one with another rule. Arrows isn't there
    /// yet in the first volume.
    pub fn twists(&self) -> impl Iterator<Item = GameId> {
        let known = |game: &GameId| *game != GameId::Arrows || self.number > 1;
        let games = GameId::ALL.into_iter().filter(known);
        games.filter(|&game| !self.is_twisted(game))
    }

    /// Whether this is something to choose now. Once every game has a twist
    /// there is nothing left.
    pub fn can_twist(&self, game: Option<GameId>) -> bool {
        let mut twists = self.twists();
        twists.find(|&twist| game.is_none_or(|game| game == twist)) == game
    }

    pub fn turn(&mut self, perk: Option<Perk>, twist: Option<GameId>) {
        self.number += 1;
        self.perks.extend(perk);
        self.twisted.extend(twist);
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
        if self.twisted.last() == Some(&game) {
            TWIST_PAY
        } else if self.is_twisted(game) {
            OLD_TWIST_PAY
        } else {
            1.0
        }
    }

    pub fn is_valid(&self) -> bool {
        let finished = self.number.wrapping_sub(1) as usize;
        // More than anybody will ever finish.
        (1..=1_000_000).contains(&self.number)
            && self.perks.len() <= finished
            && self.twisted.len() <= finished
            && (1..self.twisted.len()).all(|at| !self.twisted[..at].contains(&self.twisted[at]))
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
    /// The games that follow another rule.
    pub twisted: Vec<GameId>,
    /// The games that may have the next twist.
    pub twists: Vec<GameId>,
    /// Multiplies what the game with the latest twist pays.
    pub twist_pay: f64,
    /// The same for the other ones that have a twist.
    pub old_twist_pay: f64,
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
            twisted: self.twisted.clone(),
            twists: self.twists().collect(),
            twist_pay: TWIST_PAY,
            old_twist_pay: OLD_TWIST_PAY,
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
            let twist = volumes.twists().next();
            assert!(volumes.can_twist(twist) && !volumes.can_twist(None));
            volumes.turn(Some(perk), twist);
            assert!(volumes.needs() > needs);
            assert!(volumes.has(perk) && !volumes.can_take(Some(perk)));
            assert!(volumes.is_valid());
        }
        assert!(volumes.can_take(None));
    }

    #[test]
    fn twists_pile_up_until_every_game_has_one() {
        let mut volumes = Volumes::default();
        assert!(!volumes.can_twist(Some(GameId::Arrows)), "unknown so far");
        for (turn, game) in GameId::ALL.into_iter().enumerate() {
            assert!(volumes.can_twist(Some(game)) && !volumes.can_twist(None));
            volumes.turn(None, Some(game));
            assert!(volumes.is_valid() && !volumes.can_twist(Some(game)));
            let twisted = GameId::ALL.map(|game| volumes.is_twisted(game));
            let count = twisted.iter().filter(|&&twisted| twisted).count();
            assert_eq!(count, turn + 1);
            assert_eq!(volumes.twist_pay(game), TWIST_PAY);
            if turn > 0 {
                let pay = volumes.twist_pay(GameId::ALL[turn - 1]);
                assert!(1.0 < pay && pay < TWIST_PAY);
            }
        }
        assert!(volumes.can_twist(None));
        volumes.turn(None, None);
        assert!(volumes.is_valid() && volumes.is_twisted(GameId::Mines));
    }
}
