//! What Charge is for: driving whatever is plugged in, and surges.
//!
//! Plugs are priced by what the snakes make, whatever the other games earn. Charge
//! never adds to Charge. Otherwise it could pay for itself without end.

use serde::{Deserialize, Serialize};

use crate::{shop::GameId, stock::Stock};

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
}

impl Plug {
    pub const ALL: [Self; 4] = [Self::Mines, Self::Merge, Self::Tower, Self::Hand];

    /// The plug on the bots of a game, if they have one.
    pub fn crew(game: GameId) -> Option<Self> {
        match game {
            GameId::Mines => Some(Self::Mines),
            GameId::Merge => Some(Self::Merge),
            GameId::Tower => Some(Self::Tower),
            GameId::Snake => None,
        }
    }
}

/// How long a surge lasts, in seconds.
pub const SURGE: f64 = 60.0;

/// What a surge multiplies pay by at each level of the tool.
pub const SURGES: [f64; 4] = [1.0, 3.0, 4.0, 5.0];

/// How much faster whatever is plugged in works, at each level of the voltage.
pub const VOLTAGES: [f64; 4] = [0.5, 0.75, 1.0, 1.5];

/// The part of what the snakes make that each plug takes. All sockets together
/// must leave some.
pub const TAKE: f64 = 0.25;

/// What a surge costs, compared with the value of what it adds. Below 1 it is a
/// bargain, which is the reason to make any Charge.
const COST: f64 = 0.5;

/// The least that a surge costs.
const CHEAPEST: f64 = 50.0;

/// The Charge that pays for something worth this much more.
fn cost(extra: Stock) -> f64 {
    COST * extra.value() / Stock::charge(1.0).value()
}

/// The price of a surge for crews that earn this much in a second. Better surges
/// cost the same as the first.
pub fn surge_price(earned: Stock) -> f64 {
    let extra = Stock {
        charge: 0.0,
        ..earned
    } * ((SURGES[1] - 1.0) * SURGE);
    round_up(cost(extra).max(CHEAPEST))
}

/// Keeps two digits, so that a price doesn't change all the time.
fn round_up(price: f64) -> f64 {
    let step = 10_f64.powf(price.log10().floor() - 1.0);
    // The first division is often a hair off a whole number.
    ((price / step - 1e-9).ceil() * step).round()
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Power {
    /// The newest comes last.
    plugged: Vec<Plug>,
    /// Seconds that the surge still lasts.
    surge: f64,
}

impl Power {
    /// Plugs something in. If every socket is taken, what has been in for longest
    /// makes room.
    pub fn plug(&mut self, plug: Plug, sockets: u32) {
        self.unplug(plug);
        self.plugged.push(plug);
        let extra = self.plugged.len().saturating_sub(sockets as usize);
        self.plugged.drain(..extra);
    }

    pub fn unplug(&mut self, plug: Plug) {
        self.plugged.retain(|&other| other != plug);
    }

    pub fn has(&self, plug: Plug) -> bool {
        self.plugged.contains(&plug)
    }

    pub fn is_surging(&self) -> bool {
        self.surge > 0.0
    }

    pub fn start_surge(&mut self) {
        self.surge = SURGE;
    }

    pub fn left(&self) -> f64 {
        self.surge
    }

    pub fn pass(&mut self, seconds: f64) {
        self.surge = (self.surge - seconds).max(0.0);
    }

    pub fn is_valid(&self, sockets: u32) -> bool {
        let twice = |plug: &Plug| self.plugged.iter().filter(|&other| other == plug).count() > 1;
        self.plugged.len() <= sockets as usize
            && !self.plugged.iter().any(twice)
            && (0.0..=SURGE).contains(&self.surge)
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
        let most = crate::shop::Upgrade::Plug.highest().unwrap();
        assert!(TAKE * f64::from(most) < 1.0);
    }

    #[test]
    fn charge_buys_twice_its_own_value() {
        let extra = Stock::ore(1000.0);
        assert_eq!(Stock::charge(cost(extra)).value(), 500.0);
    }

    #[test]
    fn surge_prices_have_two_digits_and_ignore_charge() {
        assert_eq!(surge_price(Stock::default()), 50.0);
        assert_eq!(surge_price(Stock::charge(1e6)), 50.0);
        assert_eq!(surge_price(Stock::ore(1000.0)), 6000.0);
        assert_eq!(surge_price(Stock::ore(1234.5)), 7500.0);
    }

    #[test]
    fn a_surge_runs_out() {
        let mut power = Power::default();
        power.start_surge();
        power.pass(59.0);
        assert!(power.is_surging());
        power.pass(10.0);
        assert!(!power.is_surging() && power.left() == 0.0);
    }
}
