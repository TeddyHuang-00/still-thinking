//! A password that is an order of games. It has no board of its own: each game
//! in a guess has to win one of its boards before the lock says anything.

use serde::{Deserialize, Serialize};

use crate::{
    each::Each, game::MoveError, rng::Rng, shop::GameId, stock::Stock, sudoku::solver::Technique,
};

/// The volume that brings it.
pub const VOLUME: u32 = 3;
/// Slots, and the games to choose from, from the easiest kind of lock.
const LOCKS: [(usize, usize); 5] = [(3, 4), (3, 6), (4, 6), (4, 8), (5, 8)];
/// Guesses that a good player needs for each kind.
const PAR: [u8; 5] = [3, 4, 4, 5, 5];
/// Moves of every agent of its games that are behind each kind.
const PRIZE: [f64; 5] = [40.0, 60.0, 80.0, 110.0, 150.0];
/// How much more is behind a lock that the player cracks without help.
const ALONE: f64 = 4.0;
/// Fewer games than this make no riddle.
const FEWEST: usize = 4;

/// Seconds between two things that the codebreaker does.
const BEAT: f64 = 0.35;
/// Seconds that it waits after the lock has said something.
const THINK: f64 = 1.6;
/// Seconds that it leaves everything alone after the player did something.
const PATIENCE: f64 = 12.0;
/// Seconds for which all slots can be seen once they are won.
const LOOK: f64 = 0.8;
/// Seconds until the codebreaker gives up on a lock with a game that has no
/// bots.
const STUCK: f64 = 120.0;
/// Seconds for which a lock stays open while the codebreaker is at work.
const OPEN: f64 = 7.0;
/// Moves of an agent for a board, more or less. Only used while nobody is
/// there to see the real ones.
const MOVES: [f64; 8] = [25.0, 70.0, 10.0, 100.0, 60.0, 90.0, 40.0, 40.0];

pub type Code = Vec<GameId>;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum PasswordMove {
    /// Puts a game into a slot, or takes it out. A game that is in another slot
    /// already changes places.
    Put { at: usize, game: Option<GameId> },
    /// Fills the slots with a code that may still be the right one.
    Fill,
    /// Sends agents to win a board for each slot.
    Try,
    /// Goes on to the next lock.
    Next,
    /// Switches the codebreaker on or off.
    Alone(bool),
}

/// What the player has got for it.
#[derive(Clone, Debug, PartialEq, Eq)]
#[allow(clippy::struct_excessive_bools)]
pub struct Tools {
    /// The games with somebody who can win a board there.
    pub games: Vec<GameId>,
    /// The hardest kind of lock that there may be, counted from the easiest.
    pub size: usize,
    /// Whether codes that can't be right any more are struck out.
    pub notes: bool,
    /// Whether one game of every code is known from the start.
    pub sticky: bool,
    pub fill: bool,
    /// Whether there is a codebreaker.
    pub helper: bool,
    pub skill: Skill,
}

/// What a lock says about a guess.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Answer {
    /// Games in the right place.
    pub right: u8,
    /// Games that belong somewhere else.
    pub near: u8,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Guess {
    pub games: Vec<GameId>,
    #[serde(flatten)]
    pub answer: Answer,
}

/// How good the codebreaker is.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Skill {
    /// Remembers no more than two guesses.
    Careless,
    /// Only tries what may still be right.
    Careful,
    /// Tries what will tell the most.
    Clever,
}

impl From<Technique> for Skill {
    fn from(technique: Technique) -> Self {
        match technique {
            Technique::Singles => Self::Careless,
            Technique::Lines | Technique::Pairs => Self::Careful,
            Technique::Wings => Self::Clever,
        }
    }
}

/// What is behind a lock.
#[derive(Clone, Debug, PartialEq)]
pub struct Prize {
    pub games: Code,
    /// Moves of every agent of these games.
    pub moves: f64,
    pub guesses: usize,
    /// Whether nobody has helped, and it has taken no more guesses than usual.
    pub mastered: bool,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Desk {
    /// How many have been cracked. They stay cracked for good.
    pub cracked: u32,
    /// The games that the code is made of, among others.
    pub choices: Code,
    code: Code,
    pub slots: Vec<Option<GameId>>,
    /// The slot whose game is known from the start.
    sticky: Option<usize>,
    /// The slots whose boards are won, while a guess is being tried.
    won: Option<Vec<bool>>,
    pub guesses: Vec<Guess>,
    /// Whether the codebreaker has tried anything on this lock.
    helped: bool,
    pub open: bool,
    /// What was behind the last one.
    pub prize: Stock,
    /// Whether the codebreaker is at work, once there is one.
    pub alone: bool,
    /// Seconds until something happens by itself.
    wait: f64,
    /// Seconds for which one of its games had no bots.
    #[serde(skip)]
    stuck: f64,
    /// Every code that may still be the right one.
    #[serde(skip)]
    fitting: Vec<Code>,
    /// What the codebreaker is putting into the slots.
    #[serde(skip)]
    plan: Option<Code>,
}

impl Default for Desk {
    fn default() -> Self {
        Self {
            cracked: 0,
            choices: vec![],
            code: vec![],
            slots: vec![],
            sticky: None,
            won: None,
            guesses: vec![],
            helped: false,
            open: false,
            prize: Stock::default(),
            alone: true,
            wait: 0.0,
            stuck: 0.0,
            fitting: vec![],
            plan: None,
        }
    }
}

/// Compares a guess with a code. No game is in either of them twice.
pub fn compare(code: &[GameId], guess: &[GameId]) -> Answer {
    let right = code.iter().zip(guess).filter(|(a, b)| a == b).count();
    let known = guess.iter().filter(|game| code.contains(game)).count();
    Answer {
        right: right as u8,
        near: (known - right) as u8,
    }
}

/// Every order of some of these games.
fn orders(slots: usize, choices: &[GameId]) -> Vec<Code> {
    let mut all = vec![vec![]];
    for _ in 0..slots {
        let longer = |code: Code| {
            let left = choices.iter().filter(|game| !code.contains(game));
            left.map(|&game| [&code[..], &[game]].concat())
                .collect::<Vec<_>>()
        };
        all = all.into_iter().flat_map(longer).collect();
    }
    all
}

impl Desk {
    /// The kind of the lock, counted from the easiest.
    fn kind(&self) -> usize {
        let size = (self.code.len(), self.choices.len());
        LOCKS.iter().position(|&lock| lock == size).unwrap_or(0)
    }

    /// Whether nobody has done anything about this lock.
    fn is_fresh(&self) -> bool {
        self.guesses.is_empty()
            && !self.is_trying()
            && !self.open
            && self
                .slots
                .iter()
                .enumerate()
                .all(|(at, game)| game.is_none() || self.sticky == Some(at))
    }

    pub const fn is_there(&self) -> bool {
        !self.code.is_empty()
    }

    pub const fn is_trying(&self) -> bool {
        self.won.is_some()
    }

    /// Makes sure that there is a lock, once there are enough games for one.
    pub fn furnish(&mut self, tools: &Tools, rng: &mut Rng) {
        if !self.is_there() && tools.games.len() >= FEWEST {
            self.lay(tools, rng);
        }
    }

    /// Puts up another lock if new tools make a difference to it and nobody has
    /// begun with this one.
    pub fn equip(&mut self, tools: &Tools, rng: &mut Rng) {
        if self.is_there() && self.is_fresh() {
            self.lay(tools, rng);
        }
    }

    /// Takes the lock away. What has been cracked stays cracked.
    pub fn close(&mut self) {
        *self = Self {
            cracked: self.cracked,
            alone: self.alone,
            ..Self::default()
        };
    }

    /// Puts up a new lock.
    fn lay(&mut self, tools: &Tools, rng: &mut Rng) {
        let mut some = tools.games.clone();
        let fitting = LOCKS[..=tools.size]
            .iter()
            .rfind(|(_, count)| *count <= some.len());
        let Some(&(slots, count)) = fitting else {
            return self.close();
        };
        rng.shuffle(&mut some);
        some.truncate(count);
        self.code = some[..slots].to_vec();
        rng.shuffle(&mut self.code);
        some.sort_unstable();
        self.choices = some;
        self.slots = vec![None; self.code.len()];
        self.sticky = tools.sticky.then(|| rng.below(slots as u32) as usize);
        if let Some(at) = self.sticky {
            self.slots[at] = Some(self.code[at]);
        }
        self.won = None;
        self.guesses.clear();
        self.helped = false;
        self.open = false;
        self.wait = PATIENCE;
        self.stuck = 0.0;
        self.plan = None;
        self.remember();
    }

    /// Finds out again what isn't saved.
    pub fn remember(&mut self) {
        self.fitting = self.codes();
        for guess in &self.guesses {
            self.fitting
                .retain(|code| compare(code, &guess.games) == guess.answer);
        }
    }

    /// All that could be the code before anybody has tried anything.
    fn codes(&self) -> Vec<Code> {
        if !self.is_there() {
            return vec![];
        }
        let mut codes = orders(self.code.len(), &self.choices);
        if let Some(at) = self.sticky {
            codes.retain(|code| code[at] == self.code[at]);
        }
        codes
    }

    pub fn play(
        &mut self,
        action: PasswordMove,
        tools: &Tools,
        rng: &mut Rng,
    ) -> Result<(), MoveError> {
        match action {
            PasswordMove::Alone(on) => {
                self.alone = on;
                self.wait = if on { BEAT } else { 0.0 };
                self.plan = None;
                return Ok(());
            }
            PasswordMove::Put { at, game } => {
                if self.is_trying() || self.open {
                    return Err(MoveError::NotNow);
                }
                if at >= self.slots.len() || game.is_some_and(|game| !self.choices.contains(&game))
                {
                    return Err(MoveError::NoSuchCell(at));
                }
                // What is on the note stays where it is.
                if let Some(known) = self.sticky
                    && (at == known || game == self.slots[known])
                {
                    return Err(MoveError::NotNow);
                }
                self.put(at, game);
                self.plan = None;
            }
            PasswordMove::Fill => {
                if !tools.fill || self.is_trying() || self.open {
                    return Err(MoveError::NotNow);
                }
                self.fill(rng);
                self.plan = None;
            }
            PasswordMove::Try => self.begin()?,
            PasswordMove::Next => {
                if !self.open {
                    return Err(MoveError::NotNow);
                }
                self.lay(tools, rng);
            }
        }
        self.wait = PATIENCE;
        Ok(())
    }

    fn put(&mut self, at: usize, game: Option<GameId>) {
        let before = self.slots.iter().position(|&slot| slot == game);
        if let Some(before) = before.filter(|_| game.is_some()) {
            self.slots[before] = self.slots[at];
        }
        self.slots[at] = game;
    }

    /// Keeps what the player has put in, as long as that may be right.
    fn fill(&mut self, rng: &mut Rng) {
        let agrees = |code: &&Code| {
            let mut slots = self.slots.iter().zip(*code);
            slots.all(|(slot, game)| slot.is_none_or(|slot| slot == *game))
        };
        let begun = self.guess().is_none() && self.slots.contains(&None);
        let some: Vec<&Code> = self.fitting.iter().filter(agrees).collect();
        let code = if begun && !some.is_empty() {
            some[rng.below(some.len() as u32) as usize]
        } else {
            &self.fitting[rng.below(self.fitting.len() as u32) as usize]
        };
        self.slots = code.iter().copied().map(Some).collect();
    }

    /// Whether the codebreaker is at work.
    const fn is_helped(&self, tools: &Tools) -> bool {
        tools.helper && self.alone
    }

    /// The guess in the slots, if it is a whole one and a new one.
    fn guess(&self) -> Option<Code> {
        let guess: Code = self.slots.iter().copied().collect::<Option<_>>()?;
        let known = self.guesses.iter().any(|other| other.games == guess);
        (!known).then_some(guess)
    }

    fn begin(&mut self) -> Result<(), MoveError> {
        if self.is_trying() || self.open || self.guess().is_none() {
            return Err(MoveError::NotNow);
        }
        self.won = Some(vec![false; self.slots.len()]);
        Ok(())
    }

    /// Notes that a board has been won, by whomever.
    pub fn note(&mut self, game: GameId) {
        let at = self.slots.iter().position(|&slot| slot == Some(game));
        let (Some(at), Some(won)) = (at, &mut self.won) else {
            return;
        };
        // The same board may be won again while the others go on.
        if !std::mem::replace(&mut won[at], true) && won.iter().all(|&won| won) {
            self.wait = LOOK;
        }
    }

    /// Lets some seconds pass. Returns what is behind the lock if it opens.
    pub fn pass(&mut self, seconds: f64, tools: &Tools, rng: &mut Rng) -> Option<Prize> {
        if !self.is_there() {
            return None;
        }
        self.wait -= seconds;
        if self.is_stuck(seconds, tools) {
            self.lay(tools, rng);
        }
        if self.wait > 0.0 {
            return None;
        }
        if let Some(won) = &self.won {
            let all = won.iter().all(|&won| won);
            return all.then(|| self.judge(tools)).flatten();
        }
        if self.open {
            // Without the codebreaker, only the player goes on.
            if self.is_helped(tools) {
                self.lay(tools, rng);
            }
            return None;
        }
        if self.is_helped(tools) {
            self.do_one_thing(tools.skill, rng);
            self.wait = BEAT;
        }
        None
    }

    /// Whether the codebreaker should rather have another lock.
    fn is_stuck(&mut self, seconds: f64, tools: &Tools) -> bool {
        let staffed = self.choices.iter().all(|game| tools.games.contains(game));
        self.stuck = if staffed { 0.0 } else { self.stuck + seconds };
        self.is_helped(tools) && self.stuck > STUCK && tools.games.len() >= FEWEST
    }

    fn do_one_thing(&mut self, skill: Skill, rng: &mut Rng) {
        let plan = self.plan.take().unwrap_or_else(|| self.think(skill, rng));
        let wrong = (0..plan.len()).find(|&at| self.slots[at] != Some(plan[at]));
        if let Some(at) = wrong {
            self.put(at, Some(plan[at]));
            self.plan = Some(plan);
        } else {
            self.won = Some(vec![false; self.slots.len()]);
            self.helped = true;
        }
    }

    /// What somebody of this skill would try next.
    pub fn think(&self, skill: Skill, rng: &mut Rng) -> Code {
        /// Codes to compare, which is plenty to find a good one.
        const SOME: usize = 48;
        if skill == Skill::Careless {
            let mut all = self.codes();
            for guess in self.guesses.iter().rev().take(2) {
                all.retain(|code| compare(code, &guess.games) == guess.answer);
            }
            all.retain(|code| self.guesses.iter().all(|guess| guess.games != *code));
            return all.swap_remove(rng.below(all.len() as u32) as usize);
        }
        let any = |rng: &mut Rng| &self.fitting[rng.below(self.fitting.len() as u32) as usize];
        if skill == Skill::Careful || self.guesses.is_empty() || self.fitting.len() < 3 {
            return any(rng).clone();
        }
        let some: Vec<&Code> = (0..SOME).map(|_| any(rng)).collect();
        let left = |guess: &Code| -> u32 {
            let mut groups = [0; 64];
            for code in &some {
                let Answer { right, near } = compare(code, guess);
                groups[(8 * right + near) as usize] += 1;
            }
            groups.iter().map(|count| count * count).sum()
        };
        let best = some.iter().min_by_key(|guess| left(guess));
        best.map_or_else(Code::new, |&best| best.clone())
    }

    fn judge(&mut self, tools: &Tools) -> Option<Prize> {
        self.won = None;
        self.plan = None;
        let games: Code = self.slots.iter().flatten().copied().collect();
        let answer = compare(&self.code, &games);
        self.fitting.retain(|code| compare(code, &games) == answer);
        self.wait = if self.is_helped(tools) { THINK } else { 0.0 };
        self.guesses.push(Guess { games, answer });
        if usize::from(answer.right) < self.code.len() {
            return None;
        }
        let guesses = self.guesses.len();
        self.cracked += 1;
        self.open = true;
        self.wait = OPEN;
        Some(Prize {
            games: self.code.clone(),
            moves: self.worth(guesses),
            guesses,
            mastered: !self.helped && guesses <= PAR[self.kind()] as usize,
        })
    }

    /// Moves of every agent of its games that are behind this lock, if it opens
    /// after so many guesses.
    fn worth(&self, guesses: usize) -> f64 {
        let kind = self.kind();
        let quick = (f64::from(PAR[kind]) / guesses as f64).clamp(0.5, 2.0);
        PRIZE[kind] * quick * if self.helped { 1.0 } else { ALONE }
    }

    /// Lets the codebreaker work while nobody is there. `pace` is how many
    /// moves an agent of each game makes in a second.
    pub fn rest(
        &mut self,
        seconds: f64,
        pace: &Each<f64>,
        tools: &Tools,
        rng: &mut Rng,
    ) -> Vec<Prize> {
        let mut prizes = vec![];
        if !self.is_there() || !self.is_helped(tools) {
            return prizes;
        }
        if self.is_stuck(seconds, tools) {
            self.lay(tools, rng);
        }
        if self.stuck > 0.0 {
            return prizes;
        }
        self.wait -= seconds;
        while self.wait <= 0.0 {
            if self.open {
                self.lay(tools, rng);
            }
            if !self.is_trying() {
                let plan = self.think(tools.skill, rng);
                self.slots = plan.into_iter().map(Some).collect();
                self.helped = true;
            }
            let time = |game: &GameId| MOVES[*game as usize] / pace[*game].max(0.01);
            let slowest = self.slots.iter().flatten().map(time).fold(0.0, f64::max);
            let left = self.wait;
            prizes.extend(self.judge(tools));
            self.wait = left + slowest + THINK + LOOK;
        }
        prizes
    }

    /// Notes some guesses that weren't right.
    #[cfg(test)]
    pub fn miss(&mut self, times: usize) {
        let games: Code = self.code.iter().rev().copied().collect();
        let answer = compare(&self.code, &games);
        self.guesses = vec![Guess { games, answer }; times];
    }

    /// Tries the right code.
    #[cfg(test)]
    pub fn crack(&mut self, helped: bool) {
        self.slots = self.code.iter().copied().map(Some).collect();
        self.won = Some(vec![false; self.slots.len()]);
        self.helped = helped;
    }

    pub fn is_valid(&self) -> bool {
        let known = |code: &[GameId]| {
            code.len() == self.code.len()
                && code.iter().all(|game| self.choices.contains(game))
                && (1..code.len()).all(|at| !code[..at].contains(&code[at]))
        };
        let slots: Code = self.slots.iter().flatten().copied().collect();
        self.wait.is_finite()
            && self.slots.len() == self.code.len()
            && self
                .sticky
                .is_none_or(|at| at < self.code.len() && self.slots[at] == Some(self.code[at]))
            && self.code.len() <= 5
            && self.prize.is_valid()
            && known(&self.code)
            && (1..slots.len()).all(|at| !slots[..at].contains(&slots[at]))
            && slots.iter().all(|game| self.choices.contains(game))
            && self.guesses.iter().all(|guess| {
                known(&guess.games) && compare(&self.code, &guess.games) == guess.answer
            })
            && self.won.as_ref().is_none_or(|won| {
                !self.open && won.len() == slots.len() && slots.len() == self.code.len()
            })
            && (!self.open
                || self
                    .guesses
                    .last()
                    .is_some_and(|last| last.games == self.code))
    }

    /// The games that each slot may still hold.
    fn possible(&self) -> Vec<Vec<GameId>> {
        let possible = |at: usize| {
            let games = self.choices.iter().copied();
            games
                .filter(|&game| self.fitting.iter().any(|code| code[at] == game))
                .collect()
        };
        (0..self.code.len()).map(possible).collect()
    }

    pub fn view(&self, tools: &Tools) -> Option<PasswordView> {
        self.is_there().then(|| PasswordView {
            cracked: self.cracked,
            choices: self.choices.clone(),
            slots: self.slots.clone(),
            won: self.won.clone(),
            guesses: self.guesses.clone(),
            sticky: self.sticky,
            left: tools.notes.then_some(self.fitting.len() as u32),
            possible: tools.notes.then(|| self.possible()),
            par: PAR[self.kind()],
            worth: self.worth(self.guesses.len() + usize::from(!self.open)),
            helped: self.helped,
            skill: tools.skill,
            can_fill: tools.fill && !self.is_trying() && !self.open,
            can_try: !self.is_trying() && !self.open && self.guess().is_some(),
            prize: self.open.then_some(self.prize),
            alone: tools.helper.then_some(self.alone),
        })
    }
}

/// What the player sees of a lock.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct PasswordView {
    pub cracked: u32,
    pub choices: Vec<GameId>,
    pub slots: Vec<Option<GameId>>,
    /// The slots whose boards are won, while a guess is being tried.
    pub won: Option<Vec<bool>>,
    pub guesses: Vec<Guess>,
    /// The slot whose game has been known from the start.
    pub sticky: Option<usize>,
    /// How many codes may still be the right one, and what that leaves for each
    /// slot, for players who take notes.
    pub left: Option<u32>,
    pub possible: Option<Vec<Vec<GameId>>>,
    /// Guesses for which there is neither more nor less behind it.
    pub par: u8,
    /// Moves that every agent of its games makes at once, if it opens with the
    /// next guess.
    pub worth: f64,
    /// Whether the codebreaker has tried anything on this lock.
    pub helped: bool,
    pub skill: Skill,
    /// Whether the slots can fill themselves now.
    pub can_fill: bool,
    pub can_try: bool,
    /// What was behind the lock, once it is open.
    pub prize: Option<Stock>,
    /// Whether the codebreaker is at work, if there is one.
    pub alone: Option<bool>,
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Everything but the note, for locks of this size.
    fn tools(size: usize) -> Tools {
        Tools {
            games: GameId::ALL.to_vec(),
            size,
            notes: true,
            sticky: false,
            fill: true,
            helper: true,
            skill: Skill::Careful,
        }
    }

    fn desk(tools: &Tools, seed: u64) -> (Desk, Rng) {
        let mut rng = Rng::new(seed);
        let mut desk = Desk::default();
        desk.furnish(tools, &mut rng);
        (desk, rng)
    }

    fn play(desk: &mut Desk, action: PasswordMove, rng: &mut Rng) -> Result<(), MoveError> {
        desk.play(action, &tools(1), rng)
    }

    /// Fills the slots, wins all boards and waits for the answer.
    fn guess(desk: &mut Desk, games: &[GameId], rng: &mut Rng) -> Option<Prize> {
        for (at, &game) in games.iter().enumerate() {
            play(
                desk,
                PasswordMove::Put {
                    at,
                    game: Some(game),
                },
                rng,
            )
            .unwrap();
        }
        play(desk, PasswordMove::Try, rng).unwrap();
        assert_eq!(desk.pass(60.0, &tools(1), rng), None);
        for &game in games {
            desk.note(game);
        }
        desk.pass(LOOK + 0.1, &tools(1), rng)
    }

    #[test]
    fn an_answer_counts_right_places_and_right_games() {
        use GameId::{Merge, Mines, Pipes, Snake, Sudoku, Tower};
        let code = [Mines, Merge, Tower, Snake];
        let tell = |guess: [GameId; 4]| {
            let Answer { right, near } = compare(&code, &guess);
            (right, near)
        };
        assert_eq!(tell([Mines, Merge, Tower, Snake]), (4, 0));
        assert_eq!(tell([Merge, Mines, Snake, Tower]), (0, 4));
        assert_eq!(tell([Mines, Tower, Sudoku, Pipes]), (1, 1));
        assert_eq!(tell([Sudoku, Pipes, Mines, Snake]), (1, 1));
    }

    #[test]
    fn a_guess_is_judged_once_all_of_its_boards_are_won() {
        let (mut desk, mut rng) = desk(&tools(0), 1);
        assert_eq!((desk.code.len(), desk.choices.len()), (3, 4));
        assert_eq!(desk.fitting.len(), 24);
        assert_eq!(
            play(&mut desk, PasswordMove::Try, &mut rng),
            Err(MoveError::NotNow)
        );
        let mut wrong = desk.code.clone();
        wrong.rotate_left(1);
        assert_eq!(guess(&mut desk, &wrong, &mut rng), None);
        assert_eq!(desk.guesses.len(), 1);
        assert_eq!(desk.guesses[0].answer, Answer { right: 0, near: 3 });
        assert!(desk.fitting.contains(&desk.code) && desk.fitting.len() < 24);
        // The same again would tell nothing.
        assert_eq!(
            play(&mut desk, PasswordMove::Try, &mut rng),
            Err(MoveError::NotNow)
        );

        let right = desk.code.clone();
        let prize = guess(&mut desk, &right, &mut rng).expect("that was it");
        assert_eq!((prize.guesses, &prize.games), (2, &right));
        assert!(desk.open && desk.cracked == 1 && desk.is_valid());
        desk.alone = false;
        assert_eq!(desk.pass(100.0, &tools(1), &mut rng), None);
        assert!(desk.open);
        play(&mut desk, PasswordMove::Next, &mut rng).unwrap();
        assert!(!desk.open && desk.guesses.is_empty());
        assert_eq!((desk.code.len(), desk.choices.len()), (3, 6));
    }

    #[test]
    fn a_game_that_is_put_somewhere_else_changes_places() {
        let (mut desk, mut rng) = desk(&tools(0), 2);
        let [a, b] = [desk.choices[0], desk.choices[1]];
        let mut put = |desk: &mut Desk, at, game| {
            play(desk, PasswordMove::Put { at, game }, &mut rng).unwrap();
        };
        put(&mut desk, 0, Some(a));
        put(&mut desk, 1, Some(b));
        put(&mut desk, 0, Some(b));
        assert_eq!(desk.slots, [Some(b), Some(a), None]);
        put(&mut desk, 0, None);
        assert_eq!(desk.slots, [None, Some(a), None]);
        assert!(desk.is_valid());
    }

    #[test]
    fn a_better_codebreaker_needs_fewer_guesses() {
        let average = |skill, size| {
            let mut total = 0;
            let tools = Tools {
                skill,
                ..tools(size)
            };
            for seed in 0..60 {
                let (mut desk, mut rng) = desk(&tools, seed);
                while !desk.open {
                    let plan = desk.think(skill, &mut rng);
                    desk.slots = plan.into_iter().map(Some).collect();
                    desk.judge(&tools);
                }
                total += desk.guesses.len();
            }
            total as f64 / 60.0
        };
        let [careless, careful, clever] =
            [Skill::Careless, Skill::Careful, Skill::Clever].map(|skill| average(skill, 2));
        assert!(careless > 1.15 * careful, "{careless} and {careful}");
        assert!(careless < 2.0 * careful, "{careless} and {careful}");
        for (size, par) in PAR.into_iter().enumerate() {
            let guesses = average(Skill::Clever, size);
            assert!(
                (guesses - f64::from(par)).abs() < 0.5,
                "{size} takes {guesses}"
            );
        }
        assert!(clever <= careful + 0.1, "{clever} and {careful}");
    }

    #[test]
    fn the_codebreaker_cracks_locks_by_itself_unless_it_is_off() {
        let tools = tools(2);
        let (mut desk, mut rng) = desk(&tools, 3);
        let mut seconds = 0.0;
        while desk.cracked < 3 {
            if let Some(slots) = desk.won.is_some().then(|| desk.slots.clone()) {
                slots.into_iter().flatten().for_each(|game| desk.note(game));
            }
            desk.pass(0.1, &tools, &mut rng);
            assert!(desk.is_valid());
            seconds += 0.1;
            assert!(seconds < 300.0, "it hangs");
        }
        let nobody = Tools {
            helper: false,
            ..tools.clone()
        };
        let mut off = desk.clone();
        play(&mut off, PasswordMove::Alone(false), &mut rng).unwrap();
        for (mut desk, tools) in [(off, tools), (desk, nobody)] {
            let before = desk.clone();
            for _ in 0..1000 {
                desk.pass(0.1, &tools, &mut rng);
            }
            assert_eq!(
                (desk.cracked, desk.guesses),
                (before.cracked, before.guesses)
            );
        }
    }

    #[test]
    fn it_goes_on_while_nobody_is_there() {
        let tools = Tools {
            skill: Skill::Clever,
            ..tools(4)
        };
        let (mut desk, mut rng) = desk(&tools, 4);
        let mut away = |desk: &mut Desk, seconds| {
            let pace = Each::all(5.0);
            let mut prizes = 0;
            for _ in 0..30 {
                prizes += desk.rest(seconds / 30.0, &pace, &tools, &mut rng).len();
                assert!(desk.is_valid());
            }
            prizes
        };
        let prizes = away(&mut desk, 3600.0);
        // About six guesses, each as long as the slowest board.
        assert!((12..40).contains(&prizes), "{prizes} in an hour");
        desk.alone = false;
        assert_eq!(away(&mut desk, 3600.0), 0);
    }

    #[test]
    fn a_lock_with_a_game_that_has_no_bots_is_given_up_after_a_while() {
        let (mut desk, mut rng) = desk(&tools(4), 6);
        assert_eq!(desk.choices, GameId::ALL);
        let left = |few: usize| Tools {
            games: GameId::ALL[8 - few..].to_vec(),
            ..tools(4)
        };
        for _ in 0..119 {
            desk.pass(1.0, &left(7), &mut rng);
        }
        assert_eq!(desk.choices, GameId::ALL);
        desk.pass(2.0, &left(7), &mut rng);
        // Too few for the hardest kind.
        assert_eq!((desk.code.len(), desk.choices.len()), (4, 6));
        assert!(!desk.choices.contains(&GameId::Mines));

        // The player may want to win that board without bots.
        desk.alone = false;
        let choices = desk.choices.clone();
        for _ in 0..300 {
            desk.pass(1.0, &left(3), &mut rng);
        }
        assert_eq!(desk.choices, choices);
    }

    #[test]
    fn there_is_no_lock_without_enough_games() {
        let mut rng = Rng::new(5);
        let mut desk = Desk::default();
        let first = |games: usize| Tools {
            games: GameId::ALL[..games].to_vec(),
            ..tools(4)
        };
        desk.furnish(&first(3), &mut rng);
        assert_eq!(desk.view(&first(3)), None);
        assert!(desk.is_valid());
        desk.furnish(&first(4), &mut rng);
        assert_eq!((desk.code.len(), desk.choices.len()), (3, 4));
        let code = desk.code.clone();
        desk.furnish(&first(8), &mut rng);
        assert_eq!(desk.code, code);
        // Better tools make a difference until somebody has tried something.
        desk.equip(&first(8), &mut rng);
        assert_eq!((desk.code.len(), desk.choices.len()), (5, 8));
        let code = desk.code.clone();
        desk.miss(1);
        desk.equip(&first(8), &mut rng);
        assert_eq!(desk.code, code);
        desk.close();
        assert!(desk.view(&first(8)).is_none() && desk.is_valid());
    }

    #[test]
    fn upgrading_a_lock_keeps_the_players_unsubmitted_guess() {
        for sticky in [false, true] {
            let kit = Tools { sticky, ..tools(0) };
            let (mut desk, mut rng) = desk(&kit, 7);
            // The sticky note alone does not count as a guess.
            desk.equip(&Tools { sticky, ..tools(1) }, &mut rng);
            assert_eq!(desk.choices.len(), 6);
            let at = desk.slots.iter().position(Option::is_none).unwrap();
            let game = Some(desk.code[at]);
            play(&mut desk, PasswordMove::Put { at, game }, &mut rng).unwrap();
            let before = desk.clone();
            desk.equip(&tools(2), &mut rng);
            assert_eq!(desk, before);
        }
    }

    #[test]
    fn a_note_tells_one_game_and_stays_where_it_is() {
        let tools = Tools {
            sticky: true,
            ..tools(2)
        };
        for seed in 0..20 {
            let (mut desk, mut rng) = desk(&tools, seed);
            let at = desk.sticky.unwrap();
            assert_eq!(desk.slots[at], Some(desk.code[at]));
            assert_eq!(desk.fitting.len(), 5 * 4 * 3);
            let other = (at + 1) % 4;
            for (at, game) in [(at, None), (other, desk.slots[at])] {
                let put = PasswordMove::Put { at, game };
                let moved = desk.play(put, &tools, &mut rng);
                assert_eq!(moved, Err(MoveError::NotNow));
            }
            for skill in [Skill::Careless, Skill::Clever] {
                assert_eq!(desk.think(skill, &mut rng)[at], desk.code[at]);
            }
            assert!(desk.is_valid());
        }
    }

    #[test]
    fn slots_fill_themselves_with_what_may_be_right() {
        let (mut desk, mut rng) = desk(&tools(2), 5);
        let mut fill = |desk: &mut Desk, tools: &Tools| {
            let filled = desk.play(PasswordMove::Fill, tools, &mut rng);
            filled.map(|()| desk.slots.iter().flatten().copied().collect::<Code>())
        };
        let without = Tools {
            fill: false,
            ..tools(2)
        };
        assert_eq!(fill(&mut desk, &without), Err(MoveError::NotNow));
        // What is there already stays there.
        desk.slots[1] = Some(desk.choices[3]);
        assert_eq!(fill(&mut desk, &tools(2)).unwrap()[1], desk.choices[3]);
        while !desk.open {
            let guess = fill(&mut desk, &tools(2)).unwrap();
            assert!(desk.fitting.contains(&guess));
            let before = desk.fitting.len();
            desk.judge(&tools(2));
            assert!(desk.open || desk.fitting.len() < before);
        }
        assert_eq!(fill(&mut desk, &tools(2)), Err(MoveError::NotNow));
    }

    #[test]
    fn notes_tell_what_each_slot_may_still_hold() {
        let (mut desk, _) = desk(&tools(0), 1);
        let view = desk.view(&tools(0)).unwrap();
        assert_eq!(view.left, Some(24));
        assert_eq!(view.possible, Some(vec![desk.choices.clone(); 3]));
        // All of these games are right, but none is where it belongs.
        desk.miss(1);
        let mut wrong = desk.code.clone();
        wrong.rotate_left(1);
        desk.guesses[0] = Guess {
            answer: compare(&desk.code, &wrong),
            games: wrong.clone(),
        };
        desk.remember();
        let view = desk.view(&tools(0)).unwrap();
        assert_eq!(view.left, Some(2));
        for (at, possible) in view.possible.unwrap().iter().enumerate() {
            assert!(!possible.contains(&wrong[at]) && possible.contains(&desk.code[at]));
            assert_eq!(possible.len(), 2);
        }
        let without = Tools {
            notes: false,
            ..tools(0)
        };
        let view = desk.view(&without).unwrap();
        assert_eq!((view.left, view.possible), (None, None));
    }
}
