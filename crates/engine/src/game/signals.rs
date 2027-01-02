//! What hooks do when something happens.

use super::{Game, MoveError};
use crate::{
    feats::{AWAKE, Feat, Sheet},
    hooks::{Hook, HookEffect, HookEvent, MOST, Reach},
    power::SURGES,
    shop::{GameId, Upgrade},
    stock::Stock,
    volume::Perk,
};

/// The most moves that a board takes when it solves itself.
const PATIENCE: u32 = 1500;

impl Game {
    pub(super) fn reach(&self) -> Reach {
        let level = |upgrade| self.owned.level(upgrade) as usize;
        Reach {
            slots: level(Upgrade::Hooks).min(MOST),
            events: (HookEvent::KNOWN + level(Upgrade::HookEvents)).min(HookEvent::ALL.len()),
            effects: (HookEffect::KNOWN + level(Upgrade::HookEffects)).min(HookEffect::ALL.len()),
            gain: self.owned.gain(),
            relay: self.owned.relay(),
            passes: if self.volumes.has(Perk::Echo) { 2 } else { 1 },
            rest: if self.feats.is_full(Sheet::Wiring) {
                AWAKE
            } else {
                1.0
            },
        }
    }

    /// Writes a hook, or removes it.
    pub(super) fn hook(&mut self, at: usize, hook: Option<Hook>) -> Result<(), MoveError> {
        let reach = self.reach();
        let known = hook.is_none_or(|hook| {
            HookEvent::ALL[..reach.events].contains(&hook.event)
                && HookEffect::ALL[..reach.effects].contains(&hook.effect)
                && hook.effect.suits(hook.to)
        });
        if at >= reach.slots || !known {
            return Err(MoveError::NotNow);
        }
        self.achieve(Feat::IfThisThenThat, hook.is_some());
        self.hooks.set(at, hook);
        Ok(())
    }

    /// Lets hooks hear of all that has happened. What they do themselves is
    /// passed on from one to the next instead.
    pub(super) fn send_signals(&mut self) {
        if self.hooks.happened.is_empty() {
            return;
        }
        let reach = self.reach();
        for happened in std::mem::take(&mut self.hooks.happened) {
            let mut next = self.hooks.start(happened, &reach);
            let mut strength = happened.strength * reach.gain;
            let growth = strength * reach.relay;
            while let Some(hook) = next.and_then(|at| self.hooks.enter(at)) {
                let done = self.answer(hook, strength);
                strength += growth;
                next = done
                    .then(|| self.hooks.follow(hook.effect, hook.to, &reach))
                    .flatten();
            }
            self.achieve(Feat::RubeGoldberg, self.hooks.passed() == MOST);
        }
        self.hooks.happened.clear();
    }

    /// Does what a hook says. Returns whether that changed anything.
    fn answer(&mut self, hook: Hook, strength: f64) -> bool {
        let game = hook.to;
        let amount = hook.effect.amount() * strength;
        let before = self.stock;
        let done = match hook.effect {
            HookEffect::Solve => self.solve(game, amount),
            HookEffect::Work => self.work_ahead(game, amount).made_in(game) > 0.0,
            HookEffect::Surge => self.surge_for(game, amount),
            HookEffect::Buy => {
                let before = self.records.edition.bought;
                // Only a broken price could stop it, and then nothing is
                // bought.
                let _ = self.buy_everything();
                self.records.edition.bought > before
            }
            HookEffect::Focus => {
                self.build.add_focus(amount);
                true
            }
            HookEffect::Edition => !self.is_busy() && self.start_edition(),
        };
        if hook.effect.has_game() {
            self.hooks.brought += self.stock;
            self.hooks.brought -= before;
        }
        done
    }

    /// Whether the player is in the middle of a board.
    fn is_busy(&self) -> bool {
        let endless = |game| matches!(game, GameId::Merge | GameId::Snake);
        let busy = |game| endless(game) || self.done(game).is_some();
        !self.away && self.build.is_playing() && self.hand.is_some_and(busy)
    }

    /// Solves the player's board, which then pays so many times as much.
    fn solve(&mut self, game: GameId, times: f64) -> bool {
        if self.manual(game) {
            return false;
        }
        if self.done(game).is_none() {
            self.start_over(game);
        }
        self.hooks.bonus = times - 1.0;
        for _ in 0..PATIENCE {
            if self.done(game).is_none() || !self.solve_on(game) {
                break;
            }
        }
        self.hooks.bonus = 0.0;
        self.owned.is_open(game) && self.done(game).is_none()
    }

    /// Pays what the bots of a game earn in some seconds.
    pub(super) fn work_ahead(&mut self, game: GameId, seconds: f64) -> Stock {
        let earned = Stock::from(game, self.rates().earned.made_in(game) * seconds);
        self.records.edition.by_bots += earned;
        self.earn(earned);
        earned
    }

    /// Starts a surge that costs nothing. While nobody is there, bots get what
    /// it would have brought them.
    fn surge_for(&mut self, game: GameId, seconds: f64) -> bool {
        if !self.owned.is_open(game) {
            return false;
        }
        if self.away {
            let more = self.owned.surge().max(SURGES[1]) - 1.0;
            self.work_ahead(game, seconds * more);
        } else {
            self.power.add_surge(game, seconds);
        }
        true
    }

    /// Lets time pass for whatever happens by itself.
    pub(super) fn watch_hooks(&mut self, seconds: f64) {
        let owned = &self.owned;
        self.hooks.pass(seconds, |game| owned.crew(game) > 0);
        self.send_signals();
    }

    /// Tells hooks that the player is back after some seconds.
    pub(super) fn welcome(&mut self, seconds: f64) {
        /// Nobody was away for less than this.
        const BREAK: f64 = 600.0;
        /// Longer than that makes no difference.
        const LONGEST: f64 = 12.0 * 3600.0;
        if seconds >= BREAK {
            let hours = seconds.min(LONGEST) / 3600.0;
            self.hooks.note(HookEvent::Back, GameId::Mines, hours);
            self.send_signals();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        arrows::{ArrowsMove, Desk},
        game::Action,
        hooks::CLOCK,
        shop::Owned,
        volume::Volumes,
    };

    /// The start of the second volume, with some things bought.
    fn second(levels: &[(Upgrade, u32)]) -> Game {
        let mut game = Game::new(1);
        game.advance(0.0);
        game.editions.acclaim = game.volumes.needs();
        let perk = Some(Perk::OpenDoors);
        let twist = Some(GameId::Snake);
        game.act(Action::Volume { perk, twist }).unwrap();
        for &(upgrade, level) in levels {
            game.owned.raise(upgrade, level);
        }
        game.owned.fill_gaps();
        game.hire();
        game
    }

    fn write(game: &mut Game, at: usize, event: HookEvent, effect: HookEffect, to: GameId) {
        let hook = Some(Hook {
            event,
            from: GameId::Arrows,
            effect,
            to,
            on: true,
        });
        assert_eq!(game.act(Action::Hook { at, hook }), Ok(()));
    }

    /// Solves the board of Arrows by hand.
    fn win(game: &mut Game) {
        let size = game.arrows.size;
        game.act(Action::Arrows(ArrowsMove::New { size })).unwrap();
        let solved = game.records.edition.solved[GameId::Arrows];
        while game.records.edition.solved[GameId::Arrows] == solved {
            let arrows = game.view().arrows.unwrap().arrows;
            let free = arrows.iter().find(|arrow| arrow.free == Some(true));
            let cell = free.unwrap().cells[0];
            game.act(Action::Arrows(ArrowsMove::Launch { cell }))
                .unwrap();
        }
    }

    #[test]
    fn arrows_come_with_the_second_volume() {
        let mut game = Game::new(1);
        game.advance(0.0);
        game.editions.acclaim = game.volumes.needs();
        let act = game.act(Action::Arrows(ArrowsMove::Launch { cell: 0 }));
        assert_eq!(act, Err(MoveError::NotNow));
        assert!(game.view().arrows.is_none());
        let (perk, twist) = (Some(Perk::Masters), Some(GameId::Snake));
        game.act(Action::Volume { perk, twist }).unwrap();
        let view = game.view();
        assert!(view.arrows.is_some() && view.merge.is_none() && view.hooks.is_none());
        assert_eq!(game.volumes.number, 2);
        game.act(Action::Publish).unwrap_err();
    }

    #[test]
    fn a_win_solves_a_board_somewhere_else() {
        let mut game = second(&[(Upgrade::ArrowsTrace, 1), (Upgrade::Hooks, 1)]);
        write(
            &mut game,
            0,
            HookEvent::Win,
            HookEffect::Solve,
            GameId::Mines,
        );
        win(&mut game);
        let solved = game.records.edition.solved;
        assert_eq!((solved[GameId::Arrows], solved[GameId::Mines]), (1, 1));
        assert!(game.stock.ore > 0.0);
        // It rests for a minute.
        win(&mut game);
        assert_eq!(game.records.edition.solved[GameId::Mines], 1);
        assert!(game.is_valid());
    }

    #[test]
    fn signals_go_on_and_get_stronger() {
        let known = [
            (Upgrade::ArrowsTrace, 1),
            (Upgrade::Hooks, 5),
            (Upgrade::HookEvents, 6),
            (Upgrade::HookEffects, 5),
            (Upgrade::MergeCrew, 2),
        ];
        let mut game = second(&known);
        write(
            &mut game,
            0,
            HookEvent::Win,
            HookEffect::Surge,
            GameId::Merge,
        );
        write(
            &mut game,
            1,
            HookEvent::Surge,
            HookEffect::Focus,
            GameId::Merge,
        );
        win(&mut game);
        assert!((game.power.surge(GameId::Merge).left - 10.0).abs() < 1e-9);
        assert!((game.build.form.focus - 72.0).abs() < 1e-9);
        assert_eq!(game.view().hooks.unwrap().path, [0, 1]);
        assert_eq!(game.hooks.longest, 2);
        // With a signal of its own, it is weaker.
        let mut alone = second(&known);
        write(
            &mut alone,
            1,
            HookEvent::Win,
            HookEffect::Focus,
            GameId::Merge,
        );
        win(&mut alone);
        assert!((alone.build.form.focus - 60.0).abs() < 1e-9);
    }

    #[test]
    fn hooks_work_while_nobody_is_there() {
        let known = [
            (Upgrade::ArrowsTrace, 1),
            (Upgrade::Hooks, 2),
            (Upgrade::HookEffects, 2),
            (Upgrade::ArrowsCrew, 2),
        ];
        let earned = |hooked: bool| {
            let mut game = second(&known);
            if hooked {
                write(
                    &mut game,
                    0,
                    HookEvent::Clock,
                    HookEffect::Work,
                    GameId::Arrows,
                );
            }
            game.advance(6.0 * CLOCK * 1000.0);
            game.stock.signals
        };
        // A minute and a half of work every ten minutes.
        let more = earned(true) / earned(false);
        assert!((1.1..1.2).contains(&more), "{more}");
    }

    #[test]
    fn hooks_outlast_everything_but_need_room() {
        let mut game = second(&[(Upgrade::ArrowsTrace, 1), (Upgrade::Hooks, 1)]);
        write(
            &mut game,
            0,
            HookEvent::Win,
            HookEffect::Solve,
            GameId::Mines,
        );
        game.editions.lifetime = 1e15;
        game.act(Action::Publish).unwrap();
        assert!(game.view().hooks.is_none());
        game.owned.raise(Upgrade::ArrowsTrace, 1);
        win(&mut game);
        assert_eq!(game.records.edition.solved[GameId::Mines], 0);
        game.owned.raise(Upgrade::Hooks, 1);
        game.owned.fill_gaps();
        win(&mut game);
        assert_eq!(game.records.edition.solved[GameId::Mines], 1);
    }

    #[test]
    fn a_loop_goes_round_twice_for_whoever_may() {
        let known = [
            (Upgrade::ArrowsTrace, 1),
            (Upgrade::Hooks, 2),
            (Upgrade::HookEvents, 3),
            (Upgrade::HookEffects, 2),
        ];
        let mut game = second(&known);
        write(
            &mut game,
            0,
            HookEvent::Win,
            HookEffect::Surge,
            GameId::Mines,
        );
        write(
            &mut game,
            1,
            HookEvent::Surge,
            HookEffect::Solve,
            GameId::Arrows,
        );
        win(&mut game);
        assert_eq!(game.view().hooks.unwrap().path, [0, 1]);
        let mut volumes = Volumes::default();
        volumes.turn(Some(Perk::Echo), Some(GameId::Tower));
        game.volumes = volumes;
        game.power.pass(600.0);
        game.hooks.pass(60.0, |_| false);
        win(&mut game);
        assert_eq!(game.view().hooks.unwrap().path, [0, 1, 0, 1]);
    }

    #[test]
    fn a_full_sheet_lets_hooks_rest_less() {
        let rest = |full: bool| {
            let mut game = second(&[(Upgrade::ArrowsTrace, 1), (Upgrade::Hooks, 1)]);
            for feat in &Feat::ALL[6 * Sheet::Wiring as usize..][..6 * usize::from(full)] {
                game.feats.add(*feat);
            }
            let (event, effect) = (HookEvent::Win, HookEffect::Solve);
            write(&mut game, 0, event, effect, GameId::Mines);
            assert!(game.feats.has(Feat::IfThisThenThat));
            win(&mut game);
            game.view().hooks.unwrap().hooks[0].rest
        };
        assert!((rest(true) / rest(false) - AWAKE).abs() < 1e-9);
    }

    #[test]
    fn a_save_from_before_arrows_gets_the_game_at_once() {
        let mut game = second(&[]);
        game.owned = Owned::default();
        game.arrows = Desk::default();
        game.wake();
        assert_ne!(game.view().arrows.unwrap().arrows.len(), 0);
        let mut first = Game::new(1);
        first.wake();
        assert!(first.view().arrows.is_none());
    }
}
