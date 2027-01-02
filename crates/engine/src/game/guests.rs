//! Games that make nothing of their own and lean on all the others.

use super::{Game, MoveError, PlayerBoard};
use crate::{
    crew::Crews,
    feats::{Feat, Sheet},
    life::{self, Edge, LifeMove, LifeView},
    password::{self, PasswordMove, PasswordView, Prize},
    reversi::{self, ReversiMove, ReversiView},
    shop::{GameId, Upgrade},
    stock::Stock,
};

/// Discs that are a lot for a single move.
const MANY: usize = 10;

impl Game {
    /// The games with somebody who can win a board there.
    fn staffed(&self) -> Vec<GameId> {
        let staffed = |&game: &GameId| self.owned.is_open(game) && self.owned.crew(game) > 0;
        GameId::ALL.into_iter().filter(staffed).collect()
    }

    /// What the player has bought for each of these games.
    fn password_tools(&self) -> password::Tools {
        let assist = !self.playing_manually(PlayerBoard::Password);
        password::Tools {
            games: self.staffed(),
            size: self.owned.level(Upgrade::PasswordSizes) as usize,
            notes: assist && self.owned.has(Upgrade::PasswordNotes),
            sticky: assist && self.owned.has(Upgrade::PasswordSticky),
            fill: assist && self.owned.has(Upgrade::PasswordFill),
            helper: assist && self.owned.has(Upgrade::PasswordHelper),
            skill: self.owned.sudoku_skill().into(),
        }
    }

    fn reversi_tools(&self) -> reversi::Tools {
        let assist = !self.playing_manually(PlayerBoard::Reversi);
        reversi::Tools {
            edition: self.editions.number,
            hint: assist && self.owned.has(Upgrade::ReversiHint),
            undos: if assist {
                self.owned.total(Upgrade::ReversiUndo) as u32
            } else {
                0
            },
            wide: self.owned.has(Upgrade::ReversiBoard),
            corner: assist && self.owned.has(Upgrade::ReversiCorner),
            helper: assist && self.owned.has(Upgrade::ReversiHelper),
        }
    }

    fn life_tools(&self) -> life::Tools {
        let assist = !self.playing_manually(PlayerBoard::Life);
        life::Tools {
            edge: if self.feats.is_full(Sheet::Visiting) {
                Edge::Open
            } else {
                Edge::Fence
            },
            games: self.staffed(),
            sight: if assist {
                self.owned.total(Upgrade::LifeSight) as u32
            } else {
                0
            },
            memory: assist && self.owned.has(Upgrade::LifeMemory),
            pace: self.owned.total(Upgrade::LifePace),
            helper: assist && self.owned.has(Upgrade::LifeHelper),
        }
    }

    /// Brings their desks, once there is something to play on, and with them
    /// what can be bought there.
    fn open_guests(&mut self) {
        for (desk, is_there) in [
            (Upgrade::PasswordDesk, self.password.is_there()),
            (Upgrade::ReversiDesk, self.has_opponent()),
            (Upgrade::LifeDesk, self.is_alive()),
        ] {
            if is_there {
                self.owned.raise(desk, 1);
            }
        }
    }

    /// Puts something better on their desks if that was just bought, unless the
    /// player is busy there.
    pub(super) fn equip_guests(&mut self, upgrade: Upgrade) {
        match upgrade {
            Upgrade::PasswordSizes | Upgrade::PasswordSticky => {
                let tools = self.password_tools();
                self.password.equip(&tools, &mut self.rng);
            }
            Upgrade::ReversiBoard | Upgrade::ReversiCorner => {
                self.reversi.equip(self.reversi_tools(), &mut self.rng);
            }
            _ => {}
        }
    }

    pub(super) fn play_password(&mut self, action: PasswordMove) -> Result<(), MoveError> {
        if matches!(action, PasswordMove::Alone(_)) && self.playing_manually(PlayerBoard::Password)
        {
            return Err(MoveError::NotNow);
        }
        let tools = self.password_tools();
        self.password.play(action, &tools, &mut self.rng)
    }

    pub(super) fn password_view(&self) -> Option<PasswordView> {
        self.password.view(&self.password_tools())
    }

    /// Lets some seconds pass in these games while the player is there.
    pub(super) fn host(&mut self, seconds: f64) {
        self.host_lock(seconds);
        if self.find_opponent() {
            let tools = self.reversi_tools();
            let discs = self.reversi.pass(seconds, tools, &mut self.rng);
            if let Some(discs) = discs {
                self.reward(discs as f64);
            }
        }
        if self.is_alive() {
            let tools = self.life_tools();
            self.life.pass(seconds, &tools, &mut self.rng);
        }
        self.open_guests();
    }

    fn host_lock(&mut self, seconds: f64) {
        if self.volumes.number < password::VOLUME {
            return;
        }
        let tools = self.password_tools();
        self.password.furnish(&tools, &mut self.rng);
        let prize = self.password.pass(seconds, &tools, &mut self.rng);
        if let Some(prize) = prize {
            self.open_lock(&prize);
        }
    }

    /// The same while nobody is there.
    pub(super) fn host_alone(&mut self, seconds: f64) {
        let before = self.stock;
        self.host_lock_alone(seconds);
        if self.find_opponent() {
            let discs = self.reversi.rest(seconds, self.reversi_tools());
            self.reward(discs);
        }
        self.open_guests();
        self.hooks.brought += self.stock;
        self.hooks.brought -= before;
    }

    fn host_lock_alone(&mut self, seconds: f64) {
        if self.volumes.number < password::VOLUME {
            return;
        }
        let tools = self.password_tools();
        self.password.furnish(&tools, &mut self.rng);
        let pace = Crews::pace(&self.owned, self.drive());
        let prizes = self.password.rest(seconds, &pace, &tools, &mut self.rng);
        for prize in &prizes {
            self.open_lock(prize);
        }
    }

    fn open_lock(&mut self, prize: &Prize) {
        self.achieve(Feat::Hunter2, prize.mastered);
        let pace = Crews::pace(&self.owned, self.drive());
        // The stock may be so large that it doesn't show any difference.
        self.password.prize = Stock::default();
        for &game in &prize.games {
            let made = self.work_ahead(game, prize.moves / pace[game].max(0.01));
            self.password.prize += made;
        }
    }

    pub(super) fn play_reversi(&mut self, action: ReversiMove) -> Result<(), MoveError> {
        if matches!(action, ReversiMove::Alone(_)) && self.playing_manually(PlayerBoard::Reversi) {
            return Err(MoveError::NotNow);
        }
        let turned = self.reversi.turns(action);
        let tools = self.reversi_tools();
        let end = self.reversi.play(action, tools, &mut self.rng)?;
        self.achieve(Feat::Move37, turned >= MANY);
        if let Some(discs) = end {
            self.reward(discs as f64);
        }
        Ok(())
    }

    pub(super) fn play_life(&mut self, action: LifeMove) -> Result<(), MoveError> {
        if matches!(action, LifeMove::Alone(_)) && self.playing_manually(PlayerBoard::Life) {
            return Err(MoveError::NotNow);
        }
        if !self.is_alive() {
            return Err(MoveError::NotNow);
        }
        self.life.play(action, &self.life_tools())?;
        let flies = action == LifeMove::Start && self.life.has_glider();
        self.achieve(Feat::Glider, flies);
        Ok(())
    }

    /// Lets the gardener work for all the time in which nobody was there.
    pub(super) fn grow_alone(&mut self, seconds: f64) {
        if self.is_alive() {
            let tools = self.life_tools();
            self.life.rest(seconds, &tools, &mut self.rng);
        }
    }

    /// Whether anything can live in this volume.
    const fn is_alive(&self) -> bool {
        self.volumes.number >= life::VOLUME
    }

    pub(super) fn life_view(&self) -> Option<LifeView> {
        let view = || self.life.view(&self.life_tools());
        self.is_alive().then(view)
    }

    /// Whether there is an edition to play against.
    const fn has_opponent(&self) -> bool {
        self.volumes.number >= reversi::VOLUME && self.editions.number > 1
    }

    /// Puts up a board as soon as there is one.
    fn find_opponent(&mut self) -> bool {
        let is_there = self.has_opponent();
        if is_there {
            // Nobody has written it down for an edition from before there was
            // this game.
            if self.reversi.last.value() <= 0.0 {
                self.reversi.last = self.earning();
            }
            self.reversi.furnish(self.reversi_tools(), &mut self.rng);
        }
        is_there
    }

    /// What the bots make in a second, without any Charge.
    fn earning(&self) -> Stock {
        self.crews.rates(&self.owned, self.plain_drive()).earned
    }

    /// Lets the next edition know what this one could do.
    pub(super) fn hand_over(&mut self) {
        if self.volumes.number >= reversi::VOLUME {
            self.reversi.last = self.earning();
        }
    }

    pub(super) fn reversi_view(&self) -> Option<ReversiView> {
        self.reversi.view(self.reversi_tools(), self.moments(1.0))
    }

    /// What discs are worth, in whatever the open games make.
    fn moments(&self, discs: f64) -> Stock {
        let moment = discs * reversi::MOMENT;
        let mut worth = Stock::default();
        for game in GameId::ALL
            .into_iter()
            .filter(|&game| self.owned.is_open(game))
        {
            worth += Stock::from(game, self.reversi.last.made_in(game) * moment);
        }
        worth
    }

    /// Pays for discs.
    fn reward(&mut self, discs: f64) {
        let prize = self.moments(discs);
        self.records.edition.by_bots += prize;
        self.earn(prize);
        self.reversi.prize = prize;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        game::Action, grid::Direction, merge::MergeMove, save, shop::Upgrade, volume::Perk,
    };

    /// Somebody in this volume with every tool of the other games, some bots,
    /// and somebody who plays these ones.
    fn guest_in(volume: u32) -> Game {
        let mut game = Game::new(7);
        for (perk, twist) in [
            (Perk::OpenDoors, GameId::Tower),
            (Perk::Masters, GameId::Snake),
            (Perk::Keepsakes, GameId::Mines),
            (Perk::Guild, GameId::Merge),
            (Perk::InForm, GameId::Sudoku),
            (Perk::Renown, GameId::Pipes),
        ]
        .into_iter()
        .take(volume as usize - 1)
        {
            game.editions.acclaim = game.volumes.needs();
            let (perk, twist) = (Some(perk), Some(twist));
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
        for helper in [
            Upgrade::PasswordHelper,
            Upgrade::ReversiHelper,
            Upgrade::LifeHelper,
        ] {
            game.owned.raise(helper, 1);
        }
        game.owned.fill_gaps();
        game
    }

    /// Hands the next edition over, whatever this one has earned.
    fn publish(game: &mut Game) {
        game.editions.lifetime += 1e18;
        game.act(Action::Publish).unwrap();
    }

    fn guest() -> Game {
        guest_in(password::VOLUME)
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
    fn whoever_wants_help_buys_it_from_everything_the_others_make() {
        let mut game = Game::new(7);
        for volume in 2..=reversi::VOLUME {
            game.editions.acclaim = game.volumes.needs();
            let perk = Perk::ALL[volume as usize];
            let twist = GameId::ALL[volume as usize];
            let (perk, twist) = (Some(perk), Some(twist));
            game.act(Action::Volume { perk, twist }).unwrap();
        }
        for crew in [
            Upgrade::MinesCrew,
            Upgrade::MergeCrew,
            Upgrade::TowerCrew,
            Upgrade::SnakeCrew,
            Upgrade::SudokuCrew,
            Upgrade::ArrowsCrew,
        ] {
            game.owned.raise(crew, 1);
        }
        game.owned.fill_gaps();
        game.hire();
        let mut now = 0.0;
        let offers = |game: &Game| -> Vec<Upgrade> {
            let offers = game.offers().into_iter();
            offers.map(|offer| offer.upgrade).collect()
        };
        assert!(!offers(&game).contains(&Upgrade::PasswordNotes));
        play(&mut game, &mut now, 30.0);
        // Nobody touches the lock.
        let view = game.view().password.unwrap();
        assert_eq!((view.cracked, view.guesses.len()), (0, 0));
        assert_eq!((view.alone, view.left, view.can_fill), (None, None, false));
        assert_eq!((view.slots.len(), view.choices.len()), (3, 4));
        // There is nobody to play against yet.
        assert!(offers(&game).contains(&Upgrade::PasswordNotes));
        assert!(!offers(&game).contains(&Upgrade::ReversiHint));
        game.stock = game.stock.map(|_| 1e40);
        for upgrade in [
            Upgrade::PasswordNotes,
            Upgrade::PasswordSizes,
            Upgrade::PasswordFill,
            Upgrade::PasswordHelper,
        ] {
            let price = game.price(upgrade).unwrap();
            let games = GameId::ALL.into_iter();
            let several = games.filter(|&id| price.made_in(id) > 0.0).count();
            assert!(several > 1, "{upgrade:?} costs {price:?}");
            game.act(Action::Buy(upgrade)).unwrap();
        }
        let view = game.view().password.unwrap();
        assert_eq!((view.slots.len(), view.choices.len()), (3, 6));
        assert_eq!((view.alone, view.left), (Some(true), Some(120)));
        play(&mut game, &mut now, 1200.0);
        assert!(game.password.cracked > 0);
        assert!(game.is_valid());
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
        assert!((0.02..0.4).contains(&share), "{share}");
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
    fn any_large_tile_is_a_win_for_the_lock() {
        let mut game = guest();
        play(&mut game, &mut 0.0, 0.2);
        game.act(Action::Password(PasswordMove::Alone(false)))
            .unwrap();
        let wins = |power: u8| {
            // Two tiles of this power, on a board that had a far larger one
            // long ago.
            let mut save = serde_json::to_value(&game).unwrap();
            let tile = |at: u8| serde_json::json!({ "id": at, "cell": at, "power": power });
            save["merge"]["tiles"] = serde_json::json!([tile(0), tile(1)]);
            save["merge"]["top"] = 10.into();
            save["password"]["choices"] = serde_json::json!(GameId::ALL);
            save["password"]["slots"] = serde_json::json!(["merge", "mines", "tower"]);
            save["password"]["won"] = serde_json::json!([false, false, false]);
            let mut game: Game = serde_json::from_value(save).unwrap();
            let direction = Direction::Left;
            game.act(Action::Merge(MergeMove::Slide { direction }))
                .unwrap();
            game.view().password.unwrap().won.unwrap()
        };
        assert_eq!(wins(6), [false, false, false]);
        assert_eq!(wins(7), [true, false, false]);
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
        let lock = |game: &Game| game.view().password.map(|lock| (lock.guesses, lock.slots));
        let before = lock(&game);
        game.act(Action::Publish).unwrap();
        assert_eq!(lock(&game), before);
        game.editions.acclaim = game.volumes.needs();
        let (perk, twist) = (Some(Perk::Renown), Some(GameId::Pipes));
        game.act(Action::Volume { perk, twist }).unwrap();
        assert_eq!(game.view().password, None);
        assert_eq!(game.password.cracked, cracked);
        assert!(game.is_valid());
    }

    #[test]
    fn the_last_edition_is_somebody_to_play_against() {
        let mut game = guest_in(reversi::VOLUME);
        let mut now = 0.0;
        play(&mut game, &mut now, 1.0);
        assert_eq!(game.view().reversi, None);
        let rates = game.earning();
        publish(&mut game);
        assert_eq!(game.reversi.last, rates);
        play(&mut game, &mut now, 0.1);
        game.act(Action::Reversi(ReversiMove::Alone(false)))
            .unwrap();
        // The others only answer.
        while let Some(view) = game.view().reversi.filter(|view| view.turn.is_some()) {
            if let Some(first) = view.moves.first() {
                let put = ReversiMove::Put { cell: first.cell };
                game.act(Action::Reversi(put)).unwrap();
            } else {
                play(&mut game, &mut now, 0.1);
            }
        }
        let view = game.view().reversi.unwrap();
        assert_eq!(view.played, 1);
        // Whoever has the most gets as much as if every disc were theirs.
        let own = view.discs.iter().flatten();
        let own = own.filter(|&&side| side == reversi::Side::You).count();
        let discs = if view.won == 1 { 36 } else { own };
        let worth = discs as f64 * reversi::MOMENT * rates.value();
        let prize = view.prize.unwrap().value();
        assert!(prize > 0.0 && (prize / worth - 1.0).abs() < 1e-9);
        assert!(game.stock.value() >= prize);
        // Nobody of the next volume remembers this one.
        game.editions.acclaim = game.volumes.needs();
        let (perk, twist) = (Some(Perk::Renown), Some(GameId::Pipes));
        game.act(Action::Volume { perk, twist }).unwrap();
        play(&mut game, &mut now, 1.0);
        assert_eq!(game.view().reversi, None);
        assert_eq!(game.reversi.last, Stock::default());
        assert!(game.is_valid());
    }

    #[test]
    fn no_help_keeps_guest_earnings_and_progress_while_away() {
        let mut normal = guest_in(life::VOLUME);
        publish(&mut normal);
        play(&mut normal, &mut 0.0, 1.0);
        let mut expected = normal.clone();
        let away = expected.leave(3600.0);
        for (board, toggle) in [
            (
                PlayerBoard::Password,
                Action::Password(PasswordMove::Alone(true)),
            ),
            (
                PlayerBoard::Reversi,
                Action::Reversi(ReversiMove::Alone(true)),
            ),
            (PlayerBoard::Life, Action::Life(LifeMove::Alone(true))),
        ] {
            let mut game = normal.clone();
            game.attend(Some(board));
            game.set_no_help(board, true).unwrap();
            assert_eq!(game.act(toggle), Err(MoveError::NotNow));
            match board {
                PlayerBoard::Password => {
                    let tools = game.password_tools();
                    assert!(!tools.helper && !tools.notes && !tools.sticky && !tools.fill);
                }
                PlayerBoard::Reversi => {
                    let tools = game.reversi_tools();
                    assert!(!tools.helper && !tools.hint && !tools.corner && tools.undos == 0);
                }
                PlayerBoard::Life => {
                    let tools = game.life_tools();
                    assert!(!tools.helper && !tools.memory && tools.sight == 0);
                }
                PlayerBoard::Game(_) => unreachable!(),
            }
            let actual = game.leave(3600.0);
            assert_eq!(actual.earned, away.earned);
            assert_eq!(game.reversi, expected.reversi);
            assert_eq!(game.password, expected.password);
            assert_eq!(game.life, expected.life);
            assert!(game.playing_manually(board));
            game.attend(None);
            assert!(!game.playing_manually(board));
        }
    }

    #[test]
    fn boards_against_oneself_go_on_while_nobody_is_there() {
        let mut game = guest_in(reversi::VOLUME);
        publish(&mut game);
        play(&mut game, &mut 0.0, 1.0);
        let absence = game.leave(3600.0);
        assert!(game.reversi.played > 30, "{}", game.reversi.played);
        assert!(absence.earned.value() > 1000.0 * game.reversi.last.value());
        assert!(game.is_valid());
    }

    #[test]
    fn whatever_lives_lends_a_hand_to_the_bots_of_its_colour() {
        let mut game = guest_in(life::VOLUME);
        let mut now = 0.0;
        play(&mut game, &mut now, 0.1);
        game.act(Action::Life(LifeMove::Alone(false))).unwrap();
        // A block stays as it is.
        for cell in [100, 101, 118, 119] {
            let put = LifeMove::Put {
                cell,
                game: Some(GameId::Tower),
            };
            game.act(Action::Life(put)).unwrap();
        }
        game.act(Action::Life(LifeMove::Start)).unwrap();
        while game.life.best == 0 {
            play(&mut game, &mut now, 0.1);
        }
        let view = game.view().life.unwrap();
        assert_eq!((view.best, view.step), (4, Some(life::STEPS)));
        let earning = game.earning();
        let mut idle = game.clone();
        idle.life.close();
        let help = |game: GameId| earning.made_in(game) / idle.earning().made_in(game);
        assert!((help(GameId::Tower) - 1.0 - 4.0 * life::HAND).abs() < 1e-9);
        assert_eq!(help(GameId::Mines), 1.0);
        // They stay for the next edition, but not for the next volume.
        publish(&mut game);
        assert_eq!(game.view().life.unwrap().crew[GameId::Tower], 4);
        game.act(Action::Life(LifeMove::Alone(true))).unwrap();
        game.cheat(1e9);
        for upgrade in Upgrade::ALL {
            let _ = game.act(Action::Buy(upgrade));
        }
        game.leave(3600.0);
        assert!(game.view().life.unwrap().fields > 200);
        assert!(game.is_valid());
        game.editions.acclaim = game.volumes.needs();
        let (perk, twist) = (Some(Perk::Echo), Some(GameId::Nonogram));
        game.act(Action::Volume { perk, twist }).unwrap();
        let view = game.view().life.unwrap();
        assert_eq!(view.crew.iter().sum::<u32>(), 0);
        assert!(view.best >= 4);
    }

    #[test]
    fn a_password_brings_a_stamp_and_a_quick_one_without_help_another() {
        let crack = |helped: bool, wrong: usize| {
            let mut game = guest();
            let mut now = 0.0;
            play(&mut game, &mut now, 0.2);
            game.act(Action::Password(PasswordMove::Alone(false)))
                .unwrap();
            assert!(!game.deserves(Feat::CorrectHorse));
            game.stock = game.stock.map(|_| 1e200);
            game.password.miss(wrong);
            game.password.crack(helped);
            while !game.password.open {
                for id in GameId::ALL {
                    game.win(id);
                }
                play(&mut game, &mut now, 0.1);
            }
            assert!(game.feats.has(Feat::CorrectHorse));
            assert!(
                game.password.prize.value() > 0.0,
                "however rich somebody is"
            );
            game.feats.has(Feat::Hunter2)
        };
        assert!(crack(false, 0) && crack(false, 2));
        assert!(!crack(true, 0) && !crack(false, 3));
    }

    #[test]
    fn many_discs_at_once_bring_a_stamp_if_the_player_turns_them() {
        // Ten of theirs are between two of the player's, or nine.
        for (third, stamp) in [("o.o...", true), ("o.x...", false)] {
            let mut game = guest_in(reversi::VOLUME);
            publish(&mut game);
            play(&mut game, &mut 0.0, 0.1);
            game.act(Action::Reversi(ReversiMove::Alone(false)))
                .unwrap();
            let rows = [".oooox", "oo....", third, "o..x..", "o.....", "x....."];
            game.reversi.arrange(&rows);
            game.act(Action::Reversi(ReversiMove::Put { cell: 0 }))
                .unwrap();
            assert_eq!(game.feats.has(Feat::Move37), stamp);
        }
    }

    #[test]
    fn a_glider_brings_a_stamp_and_a_full_sheet_takes_the_fence_away() {
        let mut game = guest_in(life::VOLUME);
        let mut now = 0.0;
        play(&mut game, &mut now, 0.1);
        game.act(Action::Life(LifeMove::Alone(false))).unwrap();
        for cell in [152, 171, 187, 188, 189] {
            assert!(!game.feats.has(Feat::Glider));
            let put = LifeMove::Put {
                cell,
                game: Some(GameId::Tower),
            };
            game.act(Action::Life(put)).unwrap();
        }
        // Where there is a fence, it breaks up there.
        let survivors = |game: &mut Game, now: &mut f64| {
            game.act(Action::Life(LifeMove::Start)).unwrap();
            let fields = game.life.fields;
            while game.life.fields == fields {
                play(game, now, 0.1);
            }
            game.view().life.unwrap().alive[GameId::Tower]
        };
        assert_eq!(survivors(&mut game, &mut now), 4);
        assert!(game.feats.has(Feat::Glider) && game.feats.has(Feat::ItsAlive));
        assert!(!game.view().life.unwrap().is_open);
        for feat in &Feat::ALL[6 * Sheet::Visiting as usize..][..6] {
            game.feats.add(*feat);
        }
        assert!(game.view().life.unwrap().is_open);
        assert_eq!(survivors(&mut game, &mut now), 5);
    }
}
