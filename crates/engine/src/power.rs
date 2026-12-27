//! What Charge is for: driving whatever is plugged in, and surges.
//!
//! Both are priced by what the snakes make, whatever the other games earn.
//! Charge never adds to Charge. Otherwise it could pay for itself without end.

use serde::{Deserialize, Serialize};

use crate::{each::Each, shop::GameId};

/// Something to plug in.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Plug {
    /// The bots of a game.
    Mines,
    Merge,
    Tower,
    /// The boards that the player solves.
    Hand,
    Sudoku,
    Pipes,
    Nonogram,
    Arrows,
}

impl Plug {
    pub const ALL: [Self; 8] = [
        Self::Mines,
        Self::Merge,
        Self::Tower,
        Self::Hand,
        Self::Sudoku,
        Self::Pipes,
        Self::Nonogram,
        Self::Arrows,
    ];

    /// The plug on the bots of a game, if they have one.
    pub const fn crew(game: GameId) -> Option<Self> {
        match game {
            GameId::Mines => Some(Self::Mines),
            GameId::Merge => Some(Self::Merge),
            GameId::Tower => Some(Self::Tower),
            GameId::Snake => None,
            GameId::Sudoku => Some(Self::Sudoku),
            GameId::Pipes => Some(Self::Pipes),
            GameId::Nonogram => Some(Self::Nonogram),
            GameId::Arrows => Some(Self::Arrows),
        }
    }
}

/// How long to start a surge for. The same game can take several in a row.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Length {
    Short,
    Medium,
    Long,
}

impl Length {
    pub const ALL: [Self; 3] = [Self::Short, Self::Medium, Self::Long];

    pub const fn seconds(self) -> f64 {
        match self {
            Self::Short => 10.0,
            Self::Medium => 60.0,
            Self::Long => 300.0,
        }
    }
}

/// The most seconds of surge that a game can hold. Otherwise it would pay to
/// stock up on them while they are cheap.
pub const HOLDS: f64 = 600.0;

/// What a surge multiplies pay by at each level of the tool.
pub const SURGES: [f64; 4] = [1.0, 3.0, 4.0, 5.0];

/// How much faster whatever is plugged in works, at each level of the voltage.
pub const VOLTAGES: [f64; 4] = [0.5, 0.75, 1.0, 1.5];

/// The part of what the snakes make that each plug takes. All sockets together
/// must leave some.
pub const TAKE: f64 = 0.25;

/// How many seconds the snakes work for each second of a surge.
const WORK: f64 = 3.0;

/// The least Charge for each second of a surge.
const CHEAPEST: f64 = 1.0;

/// The price of a surge for snakes that make this much Charge in a second.
///
/// It doesn't depend on what the surge adds. The crews of the other games grow
/// at their own pace, and soon earn a million times as much as the snakes.
pub fn surge_price(length: Length, made: f64) -> f64 {
    round_up(length.seconds() * (WORK * made).max(CHEAPEST))
}

/// Keeps two digits, so that a price doesn't change all the time.
fn round_up(price: f64) -> f64 {
    let step = 10_f64.powf(price.log10().floor() - 1.0);
    // The first division is often a hair off a whole number.
    ((price / step - 1e-9).ceil() * step).round()
}

/// A surge in one game.
#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Surge {
    /// Seconds until it ends, or 0.
    pub left: f64,
    /// Seconds that were left when it last grew longer.
    pub lasts: f64,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Power {
    /// The newest comes last.
    plugged: Vec<Plug>,
    /// One for each game.
    surges: Each<Surge>,
}

impl Power {
    /// Plugs something in. If every socket is taken, what has been in for
    /// longest makes room.
    pub fn plug(&mut self, plug: Plug, sockets: u32) {
        self.unplug(plug);
        self.plugged.push(plug);
        let extra = self.plugged.len().saturating_sub(sockets as usize);
        self.plugged.drain(..extra);
    }

    pub fn unplug(&mut self, plug: Plug) {
        self.plugged.retain(|&other| other != plug);
    }

    /// The newest comes last.
    pub fn plugged(&self) -> &[Plug] {
        &self.plugged
    }

    /// Pulls every other plug.
    pub fn plug_only(&mut self, plugs: Vec<Plug>) {
        self.plugged = plugs;
    }

    pub fn has(&self, plug: Plug) -> bool {
        self.plugged.contains(&plug)
    }

    pub fn surge(&self, game: GameId) -> Surge {
        self.surges[game]
    }

    pub fn is_surging(&self, game: GameId) -> bool {
        self.surge(game).left > 0.0
    }

    /// Whether a game has room for so much more. Nothing adds to Charge.
    pub fn can_surge(&self, game: GameId, length: Length) -> bool {
        game != GameId::Snake && self.surge(game).left + length.seconds() <= HOLDS
    }

    /// Adds seconds to a surge, as far as a game can hold them.
    pub fn add_surge(&mut self, game: GameId, seconds: f64) {
        let surge = &mut self.surges[game];
        surge.left = (surge.left + seconds).min(HOLDS);
        surge.lasts = surge.left;
    }

    pub fn start_surge(&mut self, game: GameId, length: Length) {
        let left = self.surge(game).left + length.seconds();
        self.surges[game] = Surge { left, lasts: left };
    }

    pub fn pass(&mut self, seconds: f64) {
        for surge in self.surges.iter_mut() {
            surge.left = (surge.left - seconds).max(0.0);
        }
    }

    pub fn is_valid(&self, sockets: u32) -> bool {
        let twice = |plug: &Plug| self.plugged.iter().filter(|&other| other == plug).count() > 1;
        self.plugged.len() <= sockets as usize
            && !self.plugged.iter().any(twice)
            && (self.surges.iter()).all(|surge| {
                (0.0..=HOLDS).contains(&surge.lasts) && (0.0..=surge.lasts).contains(&surge.left)
            })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_oldest_plug_makes_room() {
        let mut power = Power::default();
        power.plug(Plug::Mines, 2);
        power.plug(Plug::Tower, 2);
        power.plug(Plug::Mines, 2);
        assert!(power.has(Plug::Mines) && power.has(Plug::Tower));
        power.plug(Plug::Hand, 2);
        assert!(power.has(Plug::Mines) && power.has(Plug::Hand));
        assert!(!power.has(Plug::Tower));
        assert!(power.is_valid(2) && !power.is_valid(1));
    }

    #[test]
    fn every_socket_can_be_used_at_once() {
        let most = crate::shop::Upgrade::Plug.highest(0).unwrap();
        assert!(TAKE * f64::from(most) < 1.0);
    }

    #[test]
    fn surge_prices_have_two_digits_and_follow_the_snakes() {
        assert_eq!(surge_price(Length::Short, 0.0), 10.0);
        assert_eq!(surge_price(Length::Medium, 1000.0), 180e3);
        assert_eq!(surge_price(Length::Medium, 1234.5), 230e3);
        assert_eq!(surge_price(Length::Long, 1000.0), 900e3);
    }

    #[test]
    fn surges_add_up_and_run_out() {
        let mut power = Power::default();
        power.start_surge(GameId::Merge, Length::Short);
        power.pass(4.0);
        power.start_surge(GameId::Merge, Length::Medium);
        let (left, lasts) = (66.0, 66.0);
        assert_eq!(power.surge(GameId::Merge), Surge { left, lasts });
        assert!(!power.is_surging(GameId::Mines));
        power.pass(65.0);
        assert!(power.is_surging(GameId::Merge) && power.is_valid(0));
        power.pass(10.0);
        assert!(!power.is_surging(GameId::Merge) && power.is_valid(0));
    }

    #[test]
    fn nobody_can_stock_up_on_surges() {
        let mut power = Power::default();
        while power.can_surge(GameId::Tower, Length::Long) {
            power.start_surge(GameId::Tower, Length::Long);
        }
        assert_eq!(power.surge(GameId::Tower).left, HOLDS);
        assert!(!power.can_surge(GameId::Tower, Length::Short));
        assert!(!power.can_surge(GameId::Snake, Length::Short));
    }
}
