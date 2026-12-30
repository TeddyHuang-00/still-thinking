//! Games that make nothing of their own and lean on all the others.

use super::{Game, MoveError};
use crate::{
    crew::Crews,
    password::{self, PasswordMove, Prize, Skill},
    shop::GameId,
};

impl Game {
    /// The games with somebody who can win a board there.
    fn staffed(&self) -> Vec<GameId> {
        let staffed = |&game: &GameId| self.owned.is_open(game) && self.owned.crew(game) > 0;
        GameId::ALL.into_iter().filter(staffed).collect()
    }

    pub(super) fn play_password(&mut self, action: PasswordMove) -> Result<(), MoveError> {
        let games = self.staffed();
        self.password.play(action, &games, &mut self.rng)
    }

    /// Lets some seconds pass in these games while the player is there.
    pub(super) fn host(&mut self, seconds: f64) {
        if self.volumes.number < password::VOLUME {
            return;
        }
        let (games, skill) = (self.staffed(), self.codebreaker());
        self.password.furnish(&games, &mut self.rng);
        let prize = self.password.pass(seconds, skill, &games, &mut self.rng);
        if let Some(prize) = prize {
            self.open_lock(&prize);
        }
    }

    /// The same while nobody is there.
    pub(super) fn host_alone(&mut self, seconds: f64) {
        if self.volumes.number < password::VOLUME {
            return;
        }
        let (games, skill) = (self.staffed(), self.codebreaker());
        self.password.furnish(&games, &mut self.rng);
        let pace = Crews::pace(&self.owned, self.drive());
        let prizes = self
            .password
            .rest(seconds, &pace, skill, &games, &mut self.rng);
        let before = self.stock;
        for prize in &prizes {
            self.open_lock(prize);
        }
        self.hooks.brought += self.stock;
        self.hooks.brought -= before;
    }

    fn codebreaker(&self) -> Skill {
        self.owned.sudoku_skill().into()
    }

    fn open_lock(&mut self, prize: &Prize) {
        let before = self.stock;
        let pace = Crews::pace(&self.owned, self.drive());
        for &game in &prize.games {
            self.work_ahead(game, prize.moves / pace[game].max(0.01));
        }
        self.password.prize = self.stock;
        self.password.prize -= before;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{game::Action, save, shop::Upgrade, volume::Perk};

    /// Somebody in the third volume with every tool and some bots.
    fn guest() -> Game {
        let mut game = Game::new(7);
        for (perk, twist) in [
            (Perk::OpenDoors, GameId::Tower),
            (Perk::Masters, GameId::Snake),
        ] {
            game.editions.acclaim = game.volumes.needs();
            let perk = Some(perk);
            game.act(Action::Volume { perk, twist }).unwrap();
        }
        game.cheat(1e15);
        for _ in 0..4 {
            for upgrade in Upgrade::ALL {
                let _ = game.act(Action::Buy(upgrade));
            }
            game.cheat(1e15);
        }
        game.act(Action::Queue {
            upgrade: Upgrade::MinesCrew,
            on: false,
        })
        .unwrap();
        game
    }

    /// Plays for some seconds. Returns what the bots have earned meanwhile, and
    /// what was behind the locks.
    fn play(game: &mut Game, now: &mut f64, seconds: f64) -> (f64, f64) {
        let (mut earned, mut found, mut cracked) = (0.0, 0.0, game.password.cracked);
        for _ in 0..(10.0 * seconds) as u32 {
            *now += 100.0;
            earned += 0.1 * game.rates().earned.value();
            game.advance(*now);
            if game.password.cracked > cracked {
                cracked = game.password.cracked;
                found += game.password.prize.value();
            }
        }
        (earned, found)
    }

    #[test]
    fn real_boards_open_locks_and_the_bots_bring_what_is_behind() {
        let mut game = guest();
        assert_eq!(game.volumes.number, password::VOLUME);
        assert_eq!(game.view().password, None);
        let mut now = 0.0;
        let (earned, found) = play(&mut game, &mut now, 1200.0);
        assert!(game.password.cracked >= 3, "{}", game.password.cracked);
        let share = found / earned;
        assert!((0.05..0.4).contains(&share), "{share}");
        assert!(game.is_valid());
        let text = save::write(&game).unwrap();
        assert_eq!(save::write(&save::read(&text).unwrap()).unwrap(), text);
    }

    #[test]
    fn a_lock_that_the_player_cracks_alone_has_more_behind_it() {
        let crack = |helped: bool| {
            let mut game = guest();
            let mut now = 0.0;
            play(&mut game, &mut now, 0.2);
            let alone = Action::Password(PasswordMove::Alone(false));
            game.act(alone).unwrap();
            game.password.crack(helped);
            while !game.password.open {
                for id in GameId::ALL {
                    game.win(id);
                }
                play(&mut game, &mut now, 0.1);
            }
            game.password.prize.value()
        };
        let (alone, helped) = (crack(false), crack(true));
        assert!(alone > 3.0 * helped, "{alone} and {helped}");
    }

    #[test]
    fn locks_open_while_nobody_is_there_as_long_as_it_is_allowed() {
        let mut game = guest();
        play(&mut game, &mut 0.0, 1.0);
        let mut off = game.clone();
        let alone = Action::Password(PasswordMove::Alone(false));
        off.act(alone).unwrap();
        game.leave(3600.0);
        off.leave(3600.0);
        assert!(game.password.cracked >= 5, "{}", game.password.cracked);
        assert_eq!(off.password.cracked, 0);
        assert!(game.stock.value() > off.stock.value());
        assert!(game.is_valid() && off.is_valid());
    }

    #[test]
    fn a_lock_outlasts_versions_but_not_volumes() {
        let mut game = guest();
        play(&mut game, &mut 0.0, 600.0);
        let cracked = game.password.cracked;
        assert!(cracked > 0 && game.view().password.is_some());
        let lock = game.view().password;
        game.act(Action::Publish).unwrap();
        assert_eq!(game.view().password, lock);
        game.editions.acclaim = game.volumes.needs();
        let (perk, twist) = (Some(Perk::Renown), GameId::Pipes);
        game.act(Action::Volume { perk, twist }).unwrap();
        assert_eq!(game.view().password, None);
        assert_eq!(game.password.cracked, cracked);
        assert!(game.is_valid());
    }
}
