//! The main: one pipe that runs through the games. Every bot upstream of a stop
//! makes everything there pay more.

use serde::{Deserialize, Serialize};

use crate::{
    each::Each,
    shop::{GameId, Owned},
};

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Main {
    /// In the order of the water. May name more games than the pipe can reach
    /// now.
    stops: Vec<GameId>,
}

/// What the player sees of one stop.
#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct Stop {
    pub game: GameId,
    /// Bots in the games upstream.
    pub upstream: u32,
    /// What pay is multiplied by.
    pub pay: f64,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct MainView {
    pub stops: Vec<Stop>,
    /// How many stops there may be.
    pub length: u32,
    /// How much each bot upstream adds.
    pub strength: f64,
}

impl Main {
    pub fn through(games: impl IntoIterator<Item = GameId>) -> Self {
        let stops = games.into_iter().collect();
        Self { stops }
    }

    /// Puts a game at some place along the pipe, or takes it off. Returns
    /// whether there was room.
    pub fn place(&mut self, game: GameId, at: Option<usize>, owned: &Owned) -> bool {
        let mut now: Vec<GameId> = self.stops(owned, 0).iter().map(|stop| stop.game).collect();
        self.stops
            .retain(|stop| !now.contains(stop) && *stop != game);
        now.retain(|&stop| stop != game);
        let fits = owned.is_open(game) && now.len() < owned.main_length() as usize;
        if let Some(at) = at.filter(|_| fits) {
            now.insert(at.min(now.len()), game);
        }
        self.stops.extend(now);
        fits || at.is_none()
    }

    /// Where the water flows now. If the pipe is too short for every stop, the
    /// first ones have to wait, because the last ones matter the most.
    /// `more` counts bots before the first stop that nobody hired.
    pub fn stops(&self, owned: &Owned, more: u32) -> Vec<Stop> {
        let stops = self.stops.iter().copied();
        let open: Vec<GameId> = stops.filter(|&game| owned.is_open(game)).collect();
        let first = open.len().saturating_sub(owned.main_length() as usize);
        let mut upstream = more;
        let stops = open[first..].iter().map(|&game| {
            let pay = 1.0 + owned.main_strength() * f64::from(upstream);
            let stop = Stop {
                game,
                upstream,
                pay,
            };
            upstream += owned.crew(game);
            stop
        });
        stops.collect()
    }

    /// What the pipe multiplies the pay of each game by.
    pub fn pay(&self, owned: &Owned, more: u32) -> Each<f64> {
        let mut pay = Each::all(1.0);
        for stop in self.stops(owned, more) {
            pay[stop.game] = stop.pay;
        }
        pay
    }

    pub fn view(&self, owned: &Owned, more: u32) -> Option<MainView> {
        (owned.main_length() > 0).then(|| MainView {
            stops: self.stops(owned, more),
            length: owned.main_length(),
            strength: owned.main_strength(),
        })
    }

    pub fn is_valid(&self) -> bool {
        let mut stops = self.stops.iter().enumerate();
        stops.all(|(at, game)| !self.stops[..at].contains(game))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::shop::Upgrade;

    #[test]
    fn bots_upstream_raise_pay() {
        let mut owned = Owned::default();
        let mut main = Main::through([GameId::Merge, GameId::Mines, GameId::Tower]);
        assert!(!Main::through([GameId::Mines, GameId::Mines]).is_valid());
        assert_eq!(main.view(&owned, 0), None);
        assert_eq!(main.pay(&owned, 0), Each::all(1.0));

        for (upgrade, level) in [
            (Upgrade::MergeDesk, 1),
            (Upgrade::TowerDesk, 1),
            (Upgrade::MergeCrew, 3),
            (Upgrade::MinesCrew, 2),
            (Upgrade::Main, 1),
        ] {
            for _ in 0..level {
                owned.add(upgrade);
            }
        }
        let each = owned.main_strength();
        let pay = main.pay(&owned, 0);
        assert!((pay[GameId::Mines] - (1.0 + 3.0 * each)).abs() < 1e-12);
        assert!((pay[GameId::Tower] - (1.0 + 5.0 * each)).abs() < 1e-12);
        assert!(pay[GameId::Merge] < 1.0 + 1e-12);

        // Every place is taken.
        owned.add(Upgrade::SnakeDesk);
        assert_eq!(owned.main_length(), 3);
        let games = |main: &Main, owned: &Owned| -> Vec<GameId> {
            let stops = main.stops(owned, 0).into_iter();
            stops.map(|stop| stop.game).collect()
        };
        let before = games(&main, &owned);
        assert!(!main.place(GameId::Snake, Some(1), &owned));
        assert_eq!(games(&main, &owned), before);

        // But a stop may move, or make room for another one.
        assert!(main.place(GameId::Tower, Some(0), &owned));
        assert_eq!(
            games(&main, &owned),
            [GameId::Tower, GameId::Merge, GameId::Mines]
        );
        assert!(main.place(GameId::Merge, None, &owned));
        assert!(main.place(GameId::Snake, Some(9), &owned));
        let full = [GameId::Tower, GameId::Mines, GameId::Snake];
        assert_eq!(games(&main, &owned), full);

        // A pipe that gets shorter loses its beginning until there is room
        // again.
        owned.add(Upgrade::Main);
        assert!(main.place(GameId::Merge, Some(0), &owned) && main.is_valid());
        let mut shorter = Owned::default();
        for (upgrade, level) in owned.iter() {
            let level = if upgrade == Upgrade::Main { 1 } else { level };
            for _ in 0..level {
                shorter.add(upgrade);
            }
        }
        assert_eq!(games(&main, &shorter), full);
        assert_eq!(games(&main, &owned).len(), 4);
    }
}
