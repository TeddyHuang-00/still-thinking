//! The build tree, and the form that hand play, bots and rest bring about.

use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::{each::Each, shop::GameId};

/// One group for everybody, and three branches in which each talent needs the
/// one before it.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Talent {
    /// Hand: every win in a row makes the next pay more.
    Streak,
    /// Hand: time away makes the next session far stronger.
    Rested,
    /// Hand: a mine costs only half the haul, and each win counts twice for the
    /// streak.
    Nerve,
    /// Hand: every tool that runs out works once more on each board.
    SecondNature,
    /// Hand: the streak goes on for twice as long.
    Virtuoso,
    /// Machine: bots earn more the longer they run without interruption.
    Momentum,
    /// Machine: every edition starts with all games open and bots in each.
    Veterans,
    /// Machine: whatever only raises a number is bought once it costs little.
    Foreman,
    /// Machine: bots keep working for twice as long while the game is closed.
    NightShift,
    /// Machine: momentum keeps building for a whole day.
    LongHaul,
    /// Binding: a board solved by hand trains that game's bots for a while.
    Apprentices,
    /// Binding: a win by hand also pays what that game's bots earn in a minute.
    SharedNotes,
    /// Binding: the first win after switching games pays more.
    Rounds,
    /// Binding: a win trains the bots of every game.
    OpenLessons,
    /// Binding: helpers earn full pay when nobody plays along.
    Duet,
    /// Everybody: new boards are as large as they can be.
    Growth,
    /// Everybody: one press buys all there is enough for.
    Bulk,
    /// Everybody: the next edition starts with the choices made in this one.
    Routine,
    /// Hand: the end of a board solves itself.
    Finish,
    /// Hand: surges start by themselves.
    Reflex,
    /// Hand: so does the start of a board.
    Opening,
    /// Machine: plugs go where they earn the most.
    Balance,
    /// Machine: new editions start by themselves while nobody is there.
    Printer,
    /// Machine: so do the pictures of the gallery.
    Curator,
    /// Binding: tools are bought as soon as there is enough for them.
    Buyer,
    /// Binding: boards are half solved after a break.
    HeadStart,
    /// Binding: what a win teaches lasts for twice as long.
    Diploma,
}

type Group = &'static [(Talent, u64)];

/// Every talent with the Acclaim to learn it. Only those of the first group can
/// be learnt in any order.
static GROUPS: [Group; 4] = [
    &[
        (Talent::Growth, 5),
        (Talent::Bulk, 30),
        (Talent::Routine, 150),
    ],
    &[
        (Talent::Streak, 3),
        (Talent::Rested, 15),
        (Talent::Nerve, 75),
        (Talent::SecondNature, 300),
        (Talent::Virtuoso, 1000),
        (Talent::Finish, 6000),
        (Talent::Reflex, 60_000),
        (Talent::Opening, 600_000),
    ],
    &[
        (Talent::Momentum, 3),
        (Talent::Veterans, 15),
        (Talent::Foreman, 75),
        (Talent::NightShift, 300),
        (Talent::LongHaul, 1000),
        (Talent::Balance, 6000),
        (Talent::Printer, 60_000),
        (Talent::Curator, 600_000),
    ],
    &[
        (Talent::Apprentices, 3),
        (Talent::SharedNotes, 15),
        (Talent::Rounds, 75),
        (Talent::OpenLessons, 300),
        (Talent::Duet, 1000),
        (Talent::Buyer, 6000),
        (Talent::HeadStart, 60_000),
        (Talent::Diploma, 600_000),
    ],
];

impl Talent {
    /// Group by group, from the cheapest to the dearest.
    pub fn all() -> impl Iterator<Item = Self> {
        let groups = GROUPS.iter().copied().flatten();
        groups.map(|&(talent, _)| talent)
    }

    /// The group that it belongs to, and its place there.
    fn place(self) -> (usize, usize) {
        let places = GROUPS.iter().enumerate().find_map(|(group, talents)| {
            let at = talents.iter().position(|&(talent, _)| talent == self)?;
            Some((group, at))
        });
        places.unwrap_or_default()
    }

    /// The first group is for everybody.
    pub fn group(self) -> usize {
        self.place().0
    }

    /// Acclaim to learn it.
    pub fn price(self) -> u64 {
        let (group, at) = self.place();
        GROUPS[group][at].1
    }

    pub fn needs(self) -> Option<Self> {
        let (group, at) = self.place();
        (group > 0 && at > 0).then(|| GROUPS[group][at - 1].0)
    }

    /// Whether it does something in the player's place, and can be told not to.
    pub const fn can_rest(self) -> bool {
        matches!(
            self,
            Self::Foreman
                | Self::Growth
                | Self::Routine
                | Self::Finish
                | Self::Reflex
                | Self::Opening
                | Self::Balance
                | Self::Printer
                | Self::Curator
                | Self::Buyer
                | Self::HeadStart
        )
    }
}

const STREAK_STEP: f64 = 0.05;
const LONGEST_STREAK: u32 = 20;
const VIRTUOSO_STREAK: u32 = 40;

const FOCUS_PAY: f64 = 4.0;
const MOST_FOCUS: f64 = 3600.0;
/// Seconds of rest for each second of focus.
const REST: f64 = 8.0;

const MOMENTUM_PAY: f64 = 8.0;
const FULL_MOMENTUM: f64 = 4.0 * 3600.0;
/// What a long haul adds after that, and when it ends.
const HAUL_PAY: f64 = 4.0;
const LONGEST_HAUL: f64 = 24.0 * 3600.0;

const TRAINING_PAY: f64 = 1.5;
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
    /// Those that the player has switched off.
    #[serde(default)]
    resting: BTreeSet<Talent>,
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
    pub training: Each<f64>,
    /// Time left until hand play counts as over.
    pub playing: f64,
    last_won: Option<GameId>,
}

impl Build {
    pub fn has(&self, talent: Talent) -> bool {
        self.talents.contains(&talent)
    }

    /// Whether a talent that does something by itself should do it now.
    pub fn uses(&self, talent: Talent) -> bool {
        self.has(talent) && !self.resting.contains(&talent)
    }

    /// Switches a talent on or off. Returns whether that is possible.
    pub fn switch(&mut self, talent: Talent, on: bool) -> bool {
        let possible = self.has(talent) && talent.can_rest();
        if on {
            self.resting.remove(&talent);
        } else if possible {
            self.resting.insert(talent);
        }
        possible
    }

    pub fn spent(&self) -> u64 {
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
            && within(momentum, self.longest_run())
            && training
                .iter()
                .all(|&time| within(time, 2.0 * MOST_TRAINING))
            && within(playing, STILL_PLAYING)
            && self.form.streak <= self.longest_streak()
            && self
                .talents
                .iter()
                .all(|talent| talent.needs().is_none_or(|needed| self.has(needed)))
    }

    fn longest_streak(&self) -> u32 {
        if self.has(Talent::Virtuoso) {
            VIRTUOSO_STREAK
        } else {
            LONGEST_STREAK
        }
    }

    /// Seconds until momentum stops building.
    fn longest_run(&self) -> f64 {
        if self.has(Talent::LongHaul) {
            LONGEST_HAUL
        } else {
            FULL_MOMENTUM
        }
    }

    /// Lets time pass.
    pub fn pass(&mut self, seconds: f64) {
        let longest = self.longest_run();
        let form = &mut self.form;
        let played = seconds.min(form.playing);
        let rested = seconds - played;
        form.playing -= played;
        form.focus = (form.focus - played).max(0.0);
        if self.talents.contains(&Talent::Rested) {
            form.focus = (form.focus + rested / REST).min(MOST_FOCUS);
        }
        if self.talents.contains(&Talent::Momentum) {
            form.momentum = (form.momentum + rested).min(longest);
        }
        for left in form.training.iter_mut() {
            *left = (*left - seconds).max(0.0);
        }
    }

    /// Lets time pass after the bots have stopped for the night. Only the
    /// player rests.
    pub fn pass_idle(&mut self, seconds: f64) {
        let momentum = self.form.momentum;
        self.pass(seconds);
        self.form.momentum = momentum;
    }

    /// Notes that the player made a move by hand.
    pub const fn moved(&mut self) {
        self.form.playing = STILL_PLAYING;
    }

    pub fn won(&mut self, game: GameId) {
        let longest = self.longest_streak();
        let form = &mut self.form;
        if self.talents.contains(&Talent::Streak) {
            let wins = if self.talents.contains(&Talent::Nerve) {
                2
            } else {
                1
            };
            form.streak = (form.streak + wins).min(longest);
        }
        if self.talents.contains(&Talent::Apprentices) {
            let everyone = self.talents.contains(&Talent::OpenLessons);
            let longer = if self.talents.contains(&Talent::Diploma) {
                2.0
            } else {
                1.0
            };
            for other in GameId::ALL {
                if everyone || other == game {
                    let left = &mut form.training[other];
                    *left = (*left + longer * TRAINING).min(longer * MOST_TRAINING);
                }
            }
        }
        form.last_won = Some(game);
    }

    pub const fn slipped(&mut self) {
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
        let trained = self.form.training[game] > 0.0;
        self.momentum() * if trained { 1.0 + TRAINING_PAY } else { 1.0 }
    }

    /// The share of [`Build::bots`] that comes from running for long.
    pub fn momentum(&self) -> f64 {
        let first = (self.form.momentum / FULL_MOMENTUM).min(1.0);
        let more = (self.form.momentum - FULL_MOMENTUM).max(0.0) / (LONGEST_HAUL - FULL_MOMENTUM);
        1.0 + MOMENTUM_PAY * first + HAUL_PAY * more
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

    /// Adds seconds of rested focus.
    pub const fn add_focus(&mut self, seconds: f64) {
        self.form.focus = (self.form.focus + seconds).min(MOST_FOCUS);
    }

    /// Brings focus and momentum to their most.
    pub fn fill_up(&mut self) {
        self.form.focus = MOST_FOCUS;
        self.form.momentum = self.longest_run();
    }

    /// Starts a new edition. Streak and focus belong to the player and stay.
    pub fn turn_page(&mut self) {
        self.form.momentum = 0.0;
        self.form.training = Each::default();
    }

    /// Unlearns everything, and with it whatever had built up. What was
    /// switched off stays so once it is learnt again.
    pub fn forget(&mut self) {
        self.talents.clear();
        self.form = Form::default();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn knowing(talents: &[Talent]) -> Build {
        Build {
            talents: talents.iter().copied().collect(),
            ..Build::default()
        }
    }

    #[test]
    fn playing_pauses_momentum_and_never_resets_it() {
        let mut build = knowing(&[Talent::Momentum]);
        build.pass(2.0 * 3600.0);
        assert_eq!(build.bots(GameId::Mines), 5.0);
        build.moved();
        build.pass(30.0);
        assert_eq!(build.bots(GameId::Mines), 5.0);
        build.pass(4.0 * 3600.0);
        assert_eq!(build.bots(GameId::Mines), 9.0);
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
        assert_eq!(build.hand(GameId::Mines), 2.0);
        build.slipped();
        assert_eq!(build.hand(GameId::Mines), 1.5);
    }

    #[test]
    fn training_helps_only_the_game_that_was_played() {
        let mut build = knowing(&[Talent::Apprentices]);
        build.won(GameId::Merge);
        assert_eq!(build.bots(GameId::Merge), 2.5);
        assert_eq!(build.bots(GameId::Mines), 1.0);
        build.pass(3600.0);
        assert_eq!(build.bots(GameId::Merge), 1.0);
    }

    #[test]
    fn the_last_talents_go_further() {
        use Talent::{Apprentices, LongHaul, Momentum, OpenLessons, Streak, Virtuoso};
        let mut build = knowing(&[Momentum, LongHaul]);
        build.pass(4.0 * 3600.0);
        assert_eq!(build.momentum(), 9.0);
        build.pass(10.0 * 3600.0);
        assert_eq!(build.momentum(), 11.0);
        build.pass(80.0 * 3600.0);
        assert_eq!(build.momentum(), 13.0);

        let mut build = knowing(&[Streak, Virtuoso, Apprentices, OpenLessons]);
        for _ in 0..50 {
            build.won(GameId::Merge);
        }
        assert_eq!(build.hand(GameId::Mines), 3.0);
        assert_eq!(build.bots(GameId::Tower), 2.5);
    }

    #[test]
    fn each_talent_needs_the_one_before_it_in_its_branch() {
        let all: Vec<Talent> = Talent::all().collect();
        assert_eq!(all.len(), 27);
        for (at, &talent) in all.iter().enumerate() {
            assert!(!all[..at].contains(&talent));
            let before = at.checked_sub(1).map(|before| all[before]);
            let needed = before.filter(|before| before.group() == talent.group());
            let cheaper = needed.is_none_or(|needed| needed.price() < talent.price());
            assert!(cheaper, "{talent:?} should cost more");
            let needed = needed.filter(|_| talent.group() > 0);
            assert_eq!(talent.needs(), needed);
        }
    }

    #[test]
    fn what_works_by_itself_can_be_switched_off() {
        let mut build = knowing(&[Talent::Streak, Talent::Growth]);
        assert!(build.uses(Talent::Growth) && !build.uses(Talent::Foreman));
        assert!(!build.switch(Talent::Streak, false) && build.uses(Talent::Streak));
        assert!(!build.switch(Talent::Foreman, false));
        assert!(build.switch(Talent::Growth, false) && !build.uses(Talent::Growth));
        build.forget();
        build.talents.insert(Talent::Growth);
        assert!(!build.uses(Talent::Growth), "that was a choice");
        assert!(build.switch(Talent::Growth, true) && build.uses(Talent::Growth));
    }

    #[test]
    fn a_diploma_makes_lessons_last_longer() {
        let mut build = knowing(&[Talent::Apprentices, Talent::Diploma]);
        for (wins, hours) in [(1, 2.0), (20, 16.0)] {
            for _ in 0..wins {
                build.won(GameId::Merge);
            }
            assert_eq!(build.form.training[GameId::Merge], hours * 3600.0);
        }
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
