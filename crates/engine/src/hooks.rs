//! Rules that do something whenever something else happens.
//!
//! What one of them does may be what another one waits for. Then the signal is
//! passed on, and gets stronger each time.

use serde::{Deserialize, Serialize};

use crate::{shop::GameId, stock::Stock};

/// Something that happens.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum HookEvent {
    /// The player solves a board of some game.
    Win,
    /// Every ten minutes.
    Clock,
    /// Bots finish boards of some game.
    Crew,
    /// The player wins five times without a mistake.
    Streak,
    /// A surge starts.
    Surge,
    /// Something is bought.
    Bought,
    /// The player comes back.
    Back,
    /// A new edition starts.
    Edition,
}

impl HookEvent {
    /// In the order in which players get to know them.
    pub const ALL: [Self; 8] = [
        Self::Win,
        Self::Clock,
        Self::Crew,
        Self::Streak,
        Self::Surge,
        Self::Bought,
        Self::Back,
        Self::Edition,
    ];

    /// How many are known from the start.
    pub const KNOWN: usize = 2;

    /// Whether it happens in some game.
    pub const fn has_game(self) -> bool {
        matches!(self, Self::Win | Self::Crew)
    }

    /// How strong a signal is that starts with it. Whatever is rare or takes
    /// some doing makes stronger ones.
    pub const fn strength(self) -> f64 {
        match self {
            Self::Win | Self::Crew | Self::Surge | Self::Bought => 1.0,
            Self::Clock => 3.0,
            Self::Streak => 5.0,
            // For each hour away.
            Self::Back => 6.0,
            Self::Edition => 10.0,
        }
    }

    /// Seconds until it can start another signal.
    const fn rest(self) -> f64 {
        match self {
            Self::Win | Self::Surge | Self::Bought => 60.0,
            Self::Crew => 300.0,
            Self::Clock | Self::Streak | Self::Back | Self::Edition => 0.0,
        }
    }
}

/// Something to do about it.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum HookEffect {
    /// The player's board of some game solves itself.
    Solve,
    /// The bots of a game do the work of some minutes at once.
    Work,
    /// A surge for some game, free of charge.
    Surge,
    /// Buys whatever there is enough for.
    Buy,
    /// The player's boards pay more for a while.
    Focus,
    /// Starts a new edition, if it is worth it.
    Edition,
}

impl HookEffect {
    pub const ALL: [Self; 6] = [
        Self::Solve,
        Self::Work,
        Self::Surge,
        Self::Buy,
        Self::Focus,
        Self::Edition,
    ];

    pub const KNOWN: usize = 1;

    pub const fn has_game(self) -> bool {
        matches!(self, Self::Solve | Self::Work | Self::Surge)
    }

    /// Whether it does anything in this game. Some games never end.
    pub const fn suits(self, game: GameId) -> bool {
        !matches!((self, game), (Self::Solve, GameId::Merge | GameId::Snake))
    }

    /// What it makes happen.
    pub const fn leads_to(self) -> Option<HookEvent> {
        match self {
            Self::Solve => Some(HookEvent::Win),
            Self::Work => Some(HookEvent::Crew),
            Self::Surge => Some(HookEvent::Surge),
            Self::Buy => Some(HookEvent::Bought),
            Self::Edition => Some(HookEvent::Edition),
            Self::Focus => None,
        }
    }

    /// Seconds that a signal of strength 1 brings, or a multiple of the pay.
    pub const fn amount(self) -> f64 {
        match self {
            Self::Buy | Self::Edition => 1.0,
            // Nobody had to think.
            Self::Solve => 0.5,
            Self::Work => 30.0,
            Self::Focus => 60.0,
            Self::Surge => 10.0,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Hook {
    pub event: HookEvent,
    /// The game in which it has to happen, for events that have one.
    pub from: GameId,
    pub effect: HookEffect,
    /// The game that it changes, for effects that have one.
    pub to: GameId,
    pub on: bool,
}

impl Hook {
    fn hears(self, event: HookEvent, game: GameId) -> bool {
        self.on && self.event == event && (!event.has_game() || self.from == game)
    }

    /// Whether the end of `self` starts `next`.
    pub fn sets_off(self, next: Self) -> bool {
        self.effect
            .leads_to()
            .is_some_and(|event| next.hears(event, self.to))
    }
}

/// The most hooks that anybody can have.
pub const MOST: usize = 5;

/// Seconds between two strikes of the clock.
pub const CLOCK: f64 = 600.0;

/// Something that has just happened, and how strong a signal it makes.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Happened {
    pub event: HookEvent,
    pub game: GameId,
    pub strength: f64,
}

/// Which hooks work, and how well.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Reach {
    pub slots: usize,
    /// How many events and effects are known.
    pub events: usize,
    pub effects: usize,
    /// Multiplies every signal.
    pub gain: f64,
    /// What each further hook adds.
    pub relay: f64,
    /// How often a signal may pass the same hook.
    pub passes: u32,
    /// The share of the usual rest that hooks need.
    pub rest: f64,
}

impl Reach {
    fn knows(&self, hook: Hook) -> bool {
        HookEvent::ALL[..self.events].contains(&hook.event)
            && HookEffect::ALL[..self.effects].contains(&hook.effect)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
struct Slot {
    hook: Hook,
    /// Seconds until it can start a signal again.
    rest: f64,
}

/// Hooks outlast everything else, once they are written.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Hooks {
    slots: Vec<Option<Slot>>,
    /// Seconds since the clock struck.
    clock: f64,
    /// Wins by hand without a mistake.
    wins: u32,
    /// The most hooks that a signal has passed.
    pub longest: u32,
    /// What nobody has looked at yet.
    #[serde(skip)]
    pub happened: Vec<Happened>,
    /// Counts the signals, so that the page can tell a new one.
    #[serde(skip)]
    number: u32,
    /// The way of the last one.
    #[serde(skip)]
    path: Vec<usize>,
    /// What a signal adds to the pay of a board that it solves.
    #[serde(skip)]
    pub bonus: f64,
    /// What they have earned since somebody last asked.
    #[serde(skip)]
    pub brought: Stock,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct HookView {
    pub hook: Option<Hook>,
    /// Whether its words are known. Those of an earlier edition may have to
    /// wait.
    pub known: bool,
    /// Seconds until it can start a signal again.
    pub rest: f64,
    /// Seconds that it brings, or a multiple of the pay, if it comes first.
    pub amount: f64,
    /// The hooks that it sets off.
    pub next: Option<usize>,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct HooksView {
    /// As many as there is room for.
    pub hooks: Vec<HookView>,
    pub events: Vec<HookEvent>,
    pub effects: Vec<HookEffect>,
    /// What each further hook adds to a signal.
    pub relay: f64,
    /// Counts the signals.
    pub number: u32,
    /// The way of the last signal, by the numbers of the hooks.
    pub path: Vec<usize>,
}

impl Hooks {
    fn get(&self, at: usize) -> Option<&Slot> {
        self.slots.get(at)?.as_ref()
    }

    /// Writes a hook, or removes it. Every event and every effect exists only
    /// once, so a hook that had one of them takes over what was here before.
    pub fn set(&mut self, at: usize, hook: Option<Hook>) {
        if self.slots.len() <= at {
            self.slots.resize(at + 1, None);
        }
        let old = self.slots[at].map(|slot| slot.hook);
        self.slots[at] = hook.map(|hook| Slot { hook, rest: 0.0 });
        let Some(new) = hook else {
            return;
        };
        for (other, slot) in self.slots.iter_mut().enumerate() {
            let Some(Slot { hook, .. }) = slot.as_mut().filter(|_| other != at) else {
                continue;
            };
            let (event, effect) = (hook.event == new.event, hook.effect == new.effect);
            if let Some(old) = old {
                if event {
                    (hook.event, hook.from) = (old.event, old.from);
                }
                if effect {
                    (hook.effect, hook.to) = (old.effect, old.to);
                }
            } else if event || effect {
                *slot = None;
            }
        }
    }

    /// Notes that something has happened.
    pub fn note(&mut self, event: HookEvent, game: GameId, times: f64) {
        self.happened.push(Happened {
            event,
            game,
            strength: event.strength() * times,
        });
    }

    /// Notes a win by hand.
    pub fn won(&mut self, game: GameId) {
        /// How many wins make a streak.
        const STREAK: u32 = 5;
        self.wins += 1;
        self.note(HookEvent::Win, game, 1.0);
        if self.wins.is_multiple_of(STREAK) {
            self.note(HookEvent::Streak, game, 1.0);
        }
    }

    pub const fn slipped(&mut self) {
        self.wins = 0;
    }

    /// Lets time pass. Bots are at work in the games for which `busy` is true.
    pub fn pass(&mut self, seconds: f64, busy: impl Fn(GameId) -> bool) {
        for slot in self.slots.iter_mut().flatten() {
            slot.rest = (slot.rest - seconds).max(0.0);
        }
        self.clock += seconds;
        if self.clock >= CLOCK {
            self.clock %= CLOCK;
            self.note(HookEvent::Clock, GameId::Mines, 1.0);
        }
        let crews = self.slots.iter().flatten().map(|slot| slot.hook);
        let crews: Vec<GameId> = crews
            .filter(|hook| hook.event == HookEvent::Crew && busy(hook.from))
            .map(|hook| hook.from)
            .collect();
        for game in crews {
            self.note(HookEvent::Crew, game, 1.0);
        }
    }

    /// The hook that hears of something, if it can start a signal now.
    pub fn start(&mut self, happened: Happened, reach: &Reach) -> Option<usize> {
        let at = self.listening(happened.event, happened.game, reach)?;
        let slot = self.slots[at].as_mut().filter(|slot| slot.rest == 0.0)?;
        slot.rest = happened.event.rest() * reach.rest;
        self.number = self.number.wrapping_add(1);
        self.path.clear();
        Some(at)
    }

    /// The hook that a signal comes to after an effect in some game.
    pub fn follow(&self, effect: HookEffect, game: GameId, reach: &Reach) -> Option<usize> {
        let at = self.listening(effect.leads_to()?, game, reach)?;
        let passed = self.path.iter().filter(|&&other| other == at).count();
        (passed < reach.passes as usize).then_some(at)
    }

    fn listening(&self, event: HookEvent, game: GameId, reach: &Reach) -> Option<usize> {
        (0..reach.slots.min(self.slots.len())).find(|&at| {
            let hook = self.get(at).map(|slot| slot.hook);
            hook.is_some_and(|hook| reach.knows(hook) && hook.hears(event, game))
        })
    }

    /// Lets a signal pass a hook, and returns what that does.
    pub fn enter(&mut self, at: usize) -> Option<Hook> {
        self.path.push(at);
        self.longest = self.longest.max(self.path.len() as u32);
        self.get(at).map(|slot| slot.hook)
    }

    /// How many hooks the last signal has passed.
    pub fn passed(&self) -> usize {
        let first = |(at, hook)| !self.path[..at].contains(hook);
        self.path
            .iter()
            .enumerate()
            .filter(|&each| first(each))
            .count()
    }

    pub const fn is_empty(&self) -> bool {
        self.slots.is_empty()
    }

    pub fn view(&self, reach: &Reach) -> Option<HooksView> {
        let hook = |at: usize| {
            let slot = self.get(at);
            let hook = slot.map(|slot| slot.hook);
            let strength = |hook: Hook| hook.event.strength() * reach.gain * hook.effect.amount();
            HookView {
                hook,
                known: hook.is_none_or(|hook| reach.knows(hook)),
                rest: slot.map_or(0.0, |slot| slot.rest),
                amount: hook.map_or(0.0, strength),
                next: hook.and_then(|hook| {
                    let event = hook.effect.leads_to()?;
                    self.listening(event, hook.to, reach)
                }),
            }
        };
        (reach.slots > 0).then(|| HooksView {
            hooks: (0..reach.slots).map(hook).collect(),
            events: HookEvent::ALL[..reach.events].to_vec(),
            effects: HookEffect::ALL[..reach.effects].to_vec(),
            relay: reach.relay,
            number: self.number,
            path: self.path.clone(),
        })
    }

    pub fn is_valid(&self) -> bool {
        let hooks: Vec<Hook> = self.slots.iter().flatten().map(|slot| slot.hook).collect();
        let once = |at: usize| {
            let same =
                |other: &Hook| other.event == hooks[at].event || other.effect == hooks[at].effect;
            !hooks[..at].iter().any(same)
        };
        self.slots.len() <= MOST
            && (0..hooks.len()).all(once)
            && hooks.iter().all(|hook| hook.effect.suits(hook.to))
            && self
                .slots
                .iter()
                .flatten()
                .all(|slot| (0.0..=600.0).contains(&slot.rest))
            && (0.0..CLOCK).contains(&self.clock)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const ALL: Reach = Reach {
        slots: MOST,
        events: HookEvent::ALL.len(),
        effects: HookEffect::ALL.len(),
        gain: 1.0,
        relay: 0.5,
        passes: 1,
        rest: 1.0,
    };

    fn hook(event: HookEvent, from: GameId, effect: HookEffect, to: GameId) -> Hook {
        Hook {
            event,
            from,
            effect,
            to,
            on: true,
        }
    }

    #[test]
    fn each_event_and_effect_exists_once() {
        let mut hooks = Hooks::default();
        let first = hook(
            HookEvent::Win,
            GameId::Mines,
            HookEffect::Work,
            GameId::Merge,
        );
        let second = hook(
            HookEvent::Clock,
            GameId::Mines,
            HookEffect::Buy,
            GameId::Mines,
        );
        hooks.set(0, Some(first));
        hooks.set(3, Some(second));
        // The two swap their events.
        hooks.set(
            0,
            Some(Hook {
                event: HookEvent::Clock,
                ..first
            }),
        );
        assert_eq!(
            hooks.get(3).unwrap().hook,
            Hook {
                event: HookEvent::Win,
                ..second
            }
        );
        assert!(hooks.is_valid());
        hooks.set(
            1,
            Some(hook(
                HookEvent::Win,
                GameId::Tower,
                HookEffect::Focus,
                GameId::Mines,
            )),
        );
        assert_eq!(hooks.get(3), None);
        assert!(hooks.is_valid());
    }

    #[test]
    fn a_signal_passes_every_hook_once_or_twice() {
        let mut hooks = Hooks::default();
        hooks.set(
            0,
            Some(hook(
                HookEvent::Win,
                GameId::Mines,
                HookEffect::Surge,
                GameId::Merge,
            )),
        );
        hooks.set(
            1,
            Some(hook(
                HookEvent::Surge,
                GameId::Mines,
                HookEffect::Solve,
                GameId::Mines,
            )),
        );
        for (passes, length) in [(1, 2), (2, 4)] {
            let reach = Reach { passes, ..ALL };
            hooks.won(GameId::Mines);
            let happened = hooks.happened.remove(0);
            let mut next = hooks.start(happened, &reach);
            while let Some(at) = next {
                let hook = hooks.enter(at).unwrap();
                next = hooks.follow(hook.effect, hook.to, &reach);
            }
            assert_eq!(hooks.path.len(), length);
            // It has to rest first.
            hooks.won(GameId::Mines);
            assert_eq!(hooks.start(hooks.happened[0], &reach), None);
            hooks.happened.clear();
            hooks.pass(60.0, |_| false);
        }
        assert_eq!(hooks.longest, 4);
    }

    #[test]
    fn the_clock_strikes_every_ten_minutes() {
        let mut hooks = Hooks::default();
        for _ in 0..31 {
            hooks.pass(120.0, |_| true);
        }
        assert_eq!(hooks.happened.len(), 6);
    }

    #[test]
    fn words_that_are_unknown_do_nothing() {
        let mut hooks = Hooks::default();
        hooks.set(
            0,
            Some(hook(
                HookEvent::Win,
                GameId::Mines,
                HookEffect::Work,
                GameId::Mines,
            )),
        );
        let reach = Reach { effects: 1, ..ALL };
        hooks.won(GameId::Mines);
        assert_eq!(hooks.start(hooks.happened[0], &reach), None);
        assert!(!hooks.view(&reach).unwrap().hooks[0].known);
        assert_eq!(hooks.view(&Reach { slots: 0, ..ALL }), None);
    }
}
