//! The build tree, and the form that hand play, bots and rest bring about.

use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::shop::GameId;

/// Three branches of three. Each talent needs the one before it in its branch.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Talent {
    /// Hand: every win in a row makes the next pay more.
    Streak,
    /// Hand: time away makes the next session far stronger.
    Rested,
    /// Hand: a mine costs only half the haul, and each win counts twice for the streak.
    Nerve,
    /// Machine: bots earn more the longer they run without interruption.
    Momentum,
    /// Machine: bots keep working for twice as long while the game is closed.
    NightShift,
    /// Machine: every edition starts with all games open and bots in each.
    Veterans,
    /// Binding: a board solved by hand trains that game's bots for a while.
    Apprentices,
    /// Binding: a win by hand also pays what that game's bots earn in a minute.
    SharedNotes,
    /// Binding: the first win after switching games pays more.
    Rounds,
}

impl Talent {
    pub const ALL: [Self; 9] = [
        Self::Streak,
        Self::Rested,
        Self::Nerve,
        Self::Momentum,
        Self::NightShift,
        Self::Veterans,
        Self::Apprentices,
        Self::SharedNotes,
        Self::Rounds,
    ];

    fn tier(self) -> usize {
        self as usize % 3
    }

    /// Acclaim to learn it.
    pub fn price(self) -> u32 {
        [3, 15, 75][self.tier()]
    }

    pub fn needs(self) -> Option<Self> {
        (self.tier() > 0).then(|| Self::ALL[self as usize - 1])
    }
}

const STREAK_STEP: f64 = 0.1;
const LONGEST_STREAK: u32 = 20;

const FOCUS_PAY: f64 = 4.0;
const MOST_FOCUS: f64 = 3600.0;
/// Seconds of rest for each second of focus.
const REST: f64 = 8.0;

const MOMENTUM_PAY: f64 = 4.0;
const FULL_MOMENTUM: f64 = 8.0 * 3600.0;

const TRAINING_PAY: f64 = 1.0;
const TRAINING: f64 = 3600.0;
const MOST_TRAINING: f64 = 8.0 * 3600.0;

const ROUNDS_PAY: f64 = 2.0;

/// Seconds of bot income that shared notes add to a win.
pub const NOTES: f64 = 60.0;

/// Hand play counts as going on for this long after the last move.
const STILL_PLAYING: f64 = 60.0;

/// What has been learnt, and how much each part of it has built up.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Build {
    pub talents: BTreeSet<Talent>,
    pub form: Form,
}

/// All times are in seconds.
#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct Form {
    /// Wins by hand since the last mistake, up to a limit.
    pub streak: u32,
    /// How much longer rested focus will last.
    pub focus: f64,
    /// Time the bots have run without interruption.
    pub momentum: f64,
    /// How much longer each game's bots stay trained.
    pub training: [f64; GameId::ALL.len()],
    /// Time left until hand play counts as over.
    pub playing: f64,
    last_won: Option<GameId>,
}

impl Build {
    pub fn has(&self, talent: Talent) -> bool {
        self.talents.contains(&talent)
    }

    pub fn spent(&self) -> u32 {
        self.talents.iter().map(|talent| talent.price()).sum()
    }

    pub fn can_learn(&self, talent: Talent) -> bool {
        !self.has(talent) && talent.needs().is_none_or(|needed| self.has(needed))
    }

    pub fn is_valid(&self) -> bool {
        let Form {
            focus,
            momentum,
            training,
            playing,
            ..
        } = self.form;
        let within = |time: f64, most: f64| (0.0..=most).contains(&time);
        within(focus, MOST_FOCUS)
            && within(momentum, FULL_MOMENTUM)
            && training.iter().all(|&time| within(time, MOST_TRAINING))
            && within(playing, STILL_PLAYING)
            && self.form.streak <= LONGEST_STREAK
            && self
                .talents
                .iter()
                .all(|talent| talent.needs().is_none_or(|needed| self.has(needed)))
    }

    /// Lets time pass.
    pub fn pass(&mut self, seconds: f64) {
        let form = &mut self.form;
        let played = seconds.min(form.playing);
        let rested = seconds - played;
        form.playing -= played;
        form.focus = (form.focus - played).max(0.0);
        if self.talents.contains(&Talent::Rested) {
            form.focus = (form.focus + rested / REST).min(MOST_FOCUS);
        }
        if self.talents.contains(&Talent::Momentum) {
            form.momentum = (form.momentum + rested).min(FULL_MOMENTUM);
        }
        for left in &mut form.training {
            *left = (*left - seconds).max(0.0);
        }
    }

    /// Lets time pass after the bots have stopped for the night. Only the player
    /// rests.
    pub fn pass_idle(&mut self, seconds: f64) {
        let momentum = self.form.momentum;
        self.pass(seconds);
        self.form.momentum = momentum;
    }

    /// Notes that the player made a move by hand.
    pub fn moved(&mut self) {
        self.form.playing = STILL_PLAYING;
    }

    pub fn won(&mut self, game: GameId) {
        let form = &mut self.form;
        if self.talents.contains(&Talent::Streak) {
            let wins = if self.talents.contains(&Talent::Nerve) {
                2
            } else {
                1
            };
            form.streak = (form.streak + wins).min(LONGEST_STREAK);
        }
        if self.talents.contains(&Talent::Apprentices) {
            let left = &mut form.training[game as usize];
            *left = (*left + TRAINING).min(MOST_TRAINING);
        }
        form.last_won = Some(game);
    }

    pub fn slipped(&mut self) {
        self.form.streak /= 2;
    }

    pub fn is_playing(&self) -> bool {
        self.form.playing > 0.0
    }

    /// Whether the player made a move just now, so that a helper should wait.
    pub fn is_busy(&self) -> bool {
        self.form.playing > STILL_PLAYING - 2.0
    }

    /// Multiplies what hand play in a game pays.
    pub fn hand(&self, game: GameId) -> f64 {
        let form = &self.form;
        let streak = 1.0 + STREAK_STEP * f64::from(form.streak);
        let switched = form.last_won.is_some_and(|last| last != game);
        let rounds = if switched && self.has(Talent::Rounds) {
            ROUNDS_PAY
        } else {
            1.0
        };
        streak * self.focus() * rounds
    }

    pub fn focus(&self) -> f64 {
        if self.form.focus > 0.0 {
            FOCUS_PAY
        } else {
            1.0
        }
    }

    /// Multiplies what the bots of a game earn.
    pub fn bots(&self, game: GameId) -> f64 {
        let trained = self.form.training[game as usize] > 0.0;
        self.momentum() * if trained { 1.0 + TRAINING_PAY } else { 1.0 }
    }

    /// The share of [`Build::bots`] that comes from running for long.
    pub fn momentum(&self) -> f64 {
        1.0 + MOMENTUM_PAY * self.form.momentum / FULL_MOMENTUM
    }

    /// The part of the haul that survives a mine.
    pub fn haul_kept(&self) -> f64 {
        if self.has(Talent::Nerve) { 0.5 } else { 0.0 }
    }

    pub fn night(&self) -> f64 {
        if self.has(Talent::NightShift) {
            2.0
        } else {
            1.0
        }
    }

    /// Starts a new edition. Streak and focus belong to the player and stay.
    pub fn turn_page(&mut self) {
        self.form.momentum = 0.0;
        self.form.training = Default::default();
    }

    /// Unlearns everything, and with it whatever had built up.
    pub fn forget(&mut self) {
        *self = Self::default();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn knowing(talents: &[Talent]) -> Build {
        Build {
            talents: talents.iter().copied().collect(),
            form: Form::default(),
        }
    }

    #[test]
    fn playing_pauses_momentum_and_never_resets_it() {
        let mut build = knowing(&[Talent::Momentum]);
        build.pass(4.0 * 3600.0);
        assert_eq!(build.bots(GameId::Mines), 3.0);
        build.moved();
        build.pass(30.0);
        assert_eq!(build.bots(GameId::Mines), 3.0);
        build.pass(8.0 * 3600.0);
        assert_eq!(build.bots(GameId::Mines), 5.0);
    }

    #[test]
    fn a_night_of_rest_gives_an_hour_of_focus_that_only_play_uses_up() {
        let mut build = knowing(&[Talent::Streak, Talent::Rested]);
        build.pass(10.0 * 3600.0);
        assert_eq!(build.form.focus, 3600.0);
        assert_eq!(build.hand(GameId::Tower), 4.0);
        for _ in 0..3600 {
            build.moved();
            build.pass(1.0);
        }
        assert_eq!(build.form.focus, 0.0);
        assert_eq!(build.hand(GameId::Tower), 1.0);
    }

    #[test]
    fn a_mistake_halves_the_streak() {
        let mut build = knowing(&[Talent::Streak]);
        for _ in 0..30 {
            build.won(GameId::Mines);
        }
        assert_eq!(build.hand(GameId::Mines), 3.0);
        build.slipped();
        assert_eq!(build.hand(GameId::Mines), 2.0);
    }

    #[test]
    fn training_helps_only_the_game_that_was_played() {
        let mut build = knowing(&[Talent::Apprentices]);
        build.won(GameId::Merge);
        assert_eq!(build.bots(GameId::Merge), 2.0);
        assert_eq!(build.bots(GameId::Mines), 1.0);
        build.pass(3600.0);
        assert_eq!(build.bots(GameId::Merge), 1.0);
    }

    #[test]
    fn rounds_reward_switching_games() {
        use Talent::{Apprentices, Rounds, SharedNotes};
        let mut build = knowing(&[Apprentices, SharedNotes, Rounds]);
        assert_eq!(build.hand(GameId::Mines), 1.0);
        build.won(GameId::Mines);
        assert_eq!(build.hand(GameId::Mines), 1.0);
        assert_eq!(build.hand(GameId::Tower), 2.0);
    }

    #[test]
    fn without_talents_nothing_builds_up() {
        let mut build = Build::default();
        build.won(GameId::Mines);
        build.pass(1e6);
        for game in GameId::ALL {
            assert_eq!((build.hand(game), build.bots(game)), (1.0, 1.0));
        }
    }
}
