//! Snake.
//!
//! Unlike the other games, it moves by itself while the player steers, at a
//! speed of the player's choice. [`Desk::crawl`] lets that time pass.

pub mod bot;
pub mod court;

use bot::Skill;
use court::{Court, Food};
use serde::{Deserialize, Serialize};

use crate::{game::MoveError, grid::Direction, pay, rng::Rng};

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Speed {
    /// Moves only when the player does.
    Own,
    Slow,
    Normal,
    Fast,
    Frantic,
}

impl Speed {
    pub const ALL: [Self; 5] = [
        Self::Own,
        Self::Slow,
        Self::Normal,
        Self::Fast,
        Self::Frantic,
    ];

    /// The fastest one without any tool.
    pub const PLAIN: Self = Self::Normal;

    /// Moves in a second.
    pub const fn pace(self) -> f64 {
        match self {
            Self::Own => 0.0,
            Self::Slow => 4.0,
            Self::Normal => 6.5,
            Self::Fast => 10.0,
            Self::Frantic => 13.0,
        }
    }

    /// Multiplies what every bite pays. Quick hands earn more bites as well.
    pub const fn pay(self) -> f64 {
        match self {
            Self::Own => 0.6,
            Self::Slow => 0.8,
            Self::Normal => 1.0,
            Self::Fast => 1.4,
            Self::Frantic => 2.0,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum SnakeMove {
    /// Gives up on the current run and gets another one ready.
    New,
    /// Steers, and sets off if the snake is waiting.
    Turn {
        direction: Direction,
    },
    /// Stops until the next turn.
    Pause,
    Speed {
        speed: Speed,
    },
}

/// What the player owns that changes the rules of the desk.
#[allow(clippy::struct_excessive_bools, reason = "independent tool switches")]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Tools {
    /// Charges are kept on the desk but cannot be used in No help.
    pub manual: bool,
    /// The side of the next court.
    pub side: u8,
    pub fastest: Speed,
    /// Plain food on the court at once.
    pub helpings: u8,
    /// Whether golden food turns up.
    pub golden: bool,
    /// Times that each run stops just before a crash.
    pub brakes: u8,
    /// Crashes that cost only half of the body.
    pub skins: u8,
    /// Whether walls lead to the other side.
    pub open: bool,
    /// Cells ahead from which food can be eaten.
    pub reach: u8,
    /// New runs start by themselves.
    pub next: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum SnakeStatus {
    /// Waiting for the first move of a run.
    Fresh,
    /// Moving by itself.
    Live,
    /// Waiting for the next turn.
    Waiting,
    /// Stopped just before a crash.
    Braked,
    /// Lost half its body instead of the run.
    Shed,
    Crashed,
    /// The court has no room left.
    Full,
}

impl SnakeStatus {
    pub const fn is_over(self) -> bool {
        matches!(self, Self::Crashed | Self::Full)
    }
}

/// What the player may see.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct SnakeView {
    pub side: u8,
    /// Whether walls lead to the other side.
    pub open: bool,
    /// Cells from the head to the tail.
    pub body: Vec<u16>,
    pub heading: Direction,
    pub food: Vec<Food>,
    /// Moves for which new golden food stays.
    pub golden_lasts: u16,
    pub status: SnakeStatus,
    pub speed: Speed,
    /// Moves in a second at that speed.
    pub pace: f64,
    /// Counts every move of this run.
    pub moves: u32,
    /// Bites in this run.
    pub bites: u32,
    /// How often a bite counts as a win.
    pub win_every: u32,
    /// Bites to the next win, including filling the court first.
    pub until_win: u32,
    /// The most bites in any run.
    pub best: u32,
    /// Counts every run, beginning at 1.
    pub number: u32,
    pub brakes: u8,
    pub skins: u8,
}

/// The run being played, and the record so far.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Desk {
    twisted: bool,
    court: Court,
    pub(crate) status: SnakeStatus,
    speed: Speed,
    /// Turns asked for but not yet made.
    turns: Vec<Direction>,
    /// The part of the next move that has already passed.
    due: f64,
    moves: u32,
    bites: u32,
    best: u32,
    number: u32,
    brakes: u8,
    skins: u8,
}

/// What some moves led to.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Played {
    /// Charge, before anything multiplies it.
    pub charge: f64,
    /// Times that the run passed a mark which counts as a win.
    pub wins: u32,
}

/// The sides of the courts, from the first to the last that can be earned.
pub const COURTS: [u8; 5] = [10, 12, 14, 16, 20];
const SMALLEST: u8 = COURTS[0];
/// Turns remembered at once, so that quick turns in a row aren't lost.
const FORESIGHT: usize = 3;
/// Free cells that a snake needs ahead to go on by itself after it was turned
/// around.
const HEAD_START: u8 = 3;
/// A run counts as won at every so many bites.
const WIN: u32 = 25;
/// Golden food turns up after every so many bites, and pays this many times
/// over.
const GOLDEN_EVERY: u32 = 5;
const GOLDEN_PAY: f64 = 5.0;

impl Default for Desk {
    fn default() -> Self {
        Self {
            twisted: false,
            court: Court::new(SMALLEST, false),
            status: SnakeStatus::Fresh,
            speed: Speed::Slow,
            turns: vec![],
            due: 0.0,
            moves: 0,
            bites: 0,
            best: 0,
            number: 1,
            brakes: 0,
            skins: 0,
        }
    }
}

impl Desk {
    pub fn play(
        &mut self,
        action: SnakeMove,
        tools: &Tools,
        rng: &mut Rng,
    ) -> Result<Played, MoveError> {
        match action {
            SnakeMove::New => {
                self.number += 1;
                self.get_ready(tools, rng);
            }
            SnakeMove::Turn { direction } => {
                return match self.status {
                    SnakeStatus::Crashed | SnakeStatus::Full => Err(MoveError::NotNow),
                    SnakeStatus::Live => {
                        self.plan(direction);
                        Ok(Played::default())
                    }
                    _ => Ok(self.set_off(direction, tools, rng)),
                };
            }
            SnakeMove::Pause => self.pause(),
            SnakeMove::Speed { speed } => {
                if speed > tools.fastest {
                    return Err(MoveError::NotNow);
                }
                self.speed = speed;
                if speed == Speed::Own {
                    self.pause();
                }
            }
        }
        Ok(Played::default())
    }

    /// Lays out a court for a run that waits for its first move.
    pub fn get_ready(&mut self, tools: &Tools, rng: &mut Rng) {
        self.court = Court::new(tools.side, tools.open).with_twist(self.twisted);
        self.court.feed(tools.helpings, rng);
        self.status = SnakeStatus::Fresh;
        self.turns.clear();
        self.due = 0.0;
        (self.moves, self.bites) = (0, 0);
        (self.brakes, self.skins) = (tools.brakes, tools.skins);
    }

    /// Remembers a turn for later, unless it leads straight on or back.
    fn plan(&mut self, direction: Direction) {
        let last = self.turns.last().copied();
        let heading = last.unwrap_or_else(|| self.court.heading());
        if self.turns.len() < FORESIGHT && direction.is_across(heading) {
            self.turns.push(direction);
        }
    }

    fn set_off(&mut self, direction: Direction, tools: &Tools, rng: &mut Rng) -> Played {
        if self.court.target(direction).is_none() && !self.court.is_stuck() {
            // Whoever has time to choose shouldn't crash by mistake.
            return Played::default();
        }
        if self.brake_before_trap(direction, tools) {
            return Played::default();
        }
        if self.speed == Speed::Own {
            self.status = SnakeStatus::Waiting;
            return self.step(direction, self.speed.pay(), tools, rng);
        }
        self.status = SnakeStatus::Live;
        // The first move comes at once.
        self.due = 0.0;
        self.step(direction, self.speed.pay(), tools, rng)
    }

    /// A legal step can seal the last exit. By the time the snake actually
    /// hits the wall it would be too late to offer a turn.
    fn brake_before_trap(&mut self, direction: Direction, tools: &Tools) -> bool {
        if tools.manual {
            return false;
        }
        let stopped = self.status == SnakeStatus::Braked;
        if !stopped && self.brakes == 0 {
            return false;
        }
        // Use the real move rules, including growth, reach and reversals.
        // No rewards, random food or time pass on a rejected step.
        let escapes = |way| {
            let mut next = self.court.clone();
            next.go(way, tools.reach).is_some() && (next.is_full() || !next.is_stuck())
        };
        if escapes(direction) {
            return false;
        }
        if stopped {
            // Ignore a repeated bad turn without spending another brake.
            // If no direction can save the run, let the player continue.
            return Direction::ALL.into_iter().any(escapes);
        }
        self.crash(tools);
        true
    }

    /// Stops until the next turn, if the snake is moving by itself.
    pub fn pause(&mut self) {
        if self.status == SnakeStatus::Live {
            self.status = SnakeStatus::Waiting;
            self.turns.clear();
            self.due = 0.0;
        }
    }

    /// Lets the snake move by itself for some seconds.
    pub fn crawl(&mut self, seconds: f64, tools: &Tools, rng: &mut Rng) -> Played {
        let mut played = Played::default();
        if self.status != SnakeStatus::Live {
            return played;
        }
        self.due += seconds * self.speed.pace();
        while self.due >= 1.0 && self.status == SnakeStatus::Live {
            self.due -= 1.0;
            let direction = if self.turns.is_empty() {
                self.court.heading()
            } else {
                self.turns.remove(0)
            };
            if self.brake_before_trap(direction, tools) {
                break;
            }
            let step = self.step(direction, self.speed.pay(), tools, rng);
            played.charge += step.charge;
            played.wins += step.wins;
        }
        if self.status != SnakeStatus::Live {
            self.due = 0.0;
        }
        played
    }

    /// Seconds until the snake moves by itself, if it does.
    pub fn next_step(&self) -> Option<f64> {
        let live = self.status == SnakeStatus::Live;
        live.then(|| (1.0 - self.due) / self.speed.pace())
    }

    /// Whether there is anything to do for a helper, who may own the next run.
    pub fn needs_help(&self, next: bool) -> bool {
        self.status != SnakeStatus::Live && (next || !self.status.is_over())
    }

    /// Makes one move for a player who isn't steering, or gets the next run
    /// ready if the player owns that. Returns `None` if there was nothing to
    /// do.
    pub fn help(&mut self, skill: Skill, tools: &Tools, rng: &mut Rng) -> Option<Played> {
        match self.status {
            SnakeStatus::Live => None,
            SnakeStatus::Crashed | SnakeStatus::Full => tools
                .next
                .then(|| self.play(SnakeMove::New, tools, rng).unwrap_or_default()),
            _ => {
                self.status = SnakeStatus::Waiting;
                Some(self.step(skill.choose(&self.court), 1.0, tools, rng))
            }
        }
    }

    fn step(&mut self, direction: Direction, pay: f64, tools: &Tools, rng: &mut Rng) -> Played {
        let Some(bites) = self.court.go(direction, tools.reach) else {
            self.crash(tools);
            return Played::default();
        };
        self.moves += 1;
        let mut played = Played::default();
        for (count, worth) in [(bites.plain, 1.0), (bites.golden, GOLDEN_PAY)] {
            for _ in 0..count {
                self.bites += 1;
                played.charge += pay * worth * pay::bite(self.bites, self.court.side);
                played.wins += u32::from(self.bites.is_multiple_of(WIN));
                if tools.golden && self.bites.is_multiple_of(GOLDEN_EVERY) {
                    self.court.treat(self.golden_lasts(), rng);
                }
            }
        }
        self.best = self.best.max(self.bites);
        // Nobody can tell where the snake will turn up, so it stops if it would
        // crash before the player finds it.
        if self.twisted && bites != court::Bites::default() {
            self.turns.clear();
            if !tools.manual && !self.court.is_clear(HEAD_START) {
                self.pause();
            }
        }
        if self.court.is_full() {
            self.status = SnakeStatus::Full;
            played.charge += pay * pay::full_court(self.bites, self.court.side);
            played.wins += 1;
        } else {
            self.court.feed(tools.helpings, rng);
        }
        played
    }

    /// Long enough to get there from anywhere, if the way is clear.
    fn golden_lasts(&self) -> u16 {
        3 * u16::from(self.court.side)
    }

    /// Something is in the way. That ends the run, unless a tool helps.
    fn crash(&mut self, tools: &Tools) {
        self.turns.clear();
        self.status = if !tools.manual && self.brakes > 0 && !self.court.is_stuck() {
            self.brakes -= 1;
            SnakeStatus::Braked
        } else if !tools.manual && self.skins > 0 {
            self.skins -= 1;
            self.court.shed();
            SnakeStatus::Shed
        } else {
            SnakeStatus::Crashed
        };
    }

    /// Lets newly bought tools work on the run that is on the desk.
    pub fn equip(&mut self, old: &Tools, new: &Tools, rng: &mut Rng) {
        if self.status == SnakeStatus::Fresh {
            self.get_ready(new, rng);
            return;
        }
        self.brakes += new.brakes - old.brakes;
        self.skins += new.skins - old.skins;
        // Never close walls on a snake already spanning two edges.
        if !new.manual {
            self.court.open = new.open;
        }
        if !self.status.is_over() {
            self.court.feed(new.helpings, rng);
        }
    }

    /// Clears the desk for a new edition, keeping the record.
    pub fn clear(&mut self, twisted: bool) {
        *self = Self {
            twisted,
            number: self.number + 1,
            best: self.best,
            speed: self.speed.min(Speed::PLAIN),
            ..Self::default()
        };
    }

    pub const fn speed(&self) -> Speed {
        self.speed
    }

    /// Bites in this run.
    pub const fn bites(&self) -> u32 {
        self.bites
    }

    /// The most bites in any run.
    pub const fn best(&self) -> u32 {
        self.best
    }

    pub fn view(&self) -> SnakeView {
        SnakeView {
            side: self.court.side,
            open: self.court.open,
            body: self.court.body.iter().copied().collect(),
            heading: self.court.heading(),
            food: self.court.food.clone(),
            golden_lasts: self.golden_lasts(),
            status: self.status,
            speed: self.speed,
            pace: self.speed.pace(),
            moves: self.moves,
            bites: self.bites,
            win_every: WIN,
            until_win: if self.status.is_over() {
                WIN
            } else {
                (WIN - self.bites % WIN).min(self.court.room() as u32)
            },
            best: self.best,
            number: self.number,
            brakes: self.brakes,
            skins: self.skins,
        }
    }

    pub fn is_valid(&self) -> bool {
        self.court.is_valid() && self.turns.len() <= FORESIGHT && (0.0..1.0).contains(&self.due)
    }
}

#[cfg(test)]
mod tests {
    use Direction::{Down, Left, Right, Up};

    use super::*;

    const BARE: Tools = Tools {
        manual: false,
        side: SMALLEST,
        fastest: Speed::Normal,
        helpings: 1,
        golden: false,
        brakes: 0,
        skins: 0,
        open: false,
        reach: 0,
        next: false,
    };

    fn ready(tools: &Tools) -> (Desk, Rng) {
        let (mut desk, mut rng) = (Desk::default(), Rng::new(5));
        desk.get_ready(tools, &mut rng);
        (desk, rng)
    }

    fn turn(desk: &mut Desk, direction: Direction, tools: &Tools, rng: &mut Rng) {
        desk.play(SnakeMove::Turn { direction }, tools, rng)
            .unwrap();
    }

    #[test]
    fn a_run_waits_for_the_first_turn_and_then_goes_by_itself() {
        let (mut desk, mut rng) = ready(&BARE);
        assert_eq!(desk.next_step(), None);
        desk.crawl(10.0, &BARE, &mut rng);
        assert_eq!(desk.moves, 0);
        turn(&mut desk, Left, &BARE, &mut rng);
        assert_eq!(desk.status, SnakeStatus::Fresh, "it can't turn on the spot");
        turn(&mut desk, Up, &BARE, &mut rng);
        assert_eq!((desk.moves, desk.next_step()), (1, Some(0.25)));
        desk.crawl(0.55, &BARE, &mut rng);
        assert_eq!(desk.moves, 3);
        assert!((desk.next_step().unwrap() - 0.2).abs() < 1e-9);
        desk.play(SnakeMove::Pause, &BARE, &mut rng).unwrap();
        desk.crawl(10.0, &BARE, &mut rng);
        assert_eq!((desk.moves, desk.status), (3, SnakeStatus::Waiting));
    }

    #[test]
    fn quick_turns_are_made_one_after_the_other() {
        let (mut desk, mut rng) = ready(&BARE);
        turn(&mut desk, Up, &BARE, &mut rng);
        for direction in [Down, Left, Right, Down] {
            // Going straight back isn't possible, so only two of these count.
            turn(&mut desk, direction, &BARE, &mut rng);
        }
        assert_eq!(desk.turns, [Left, Down]);
        desk.crawl(0.5, &BARE, &mut rng);
        assert_eq!(desk.court.heading(), Down);
    }

    #[test]
    fn a_crash_ends_the_run_and_the_next_one_starts_afresh() {
        let (mut desk, mut rng) = ready(&BARE);
        turn(&mut desk, Right, &BARE, &mut rng);
        desk.crawl(10.0, &BARE, &mut rng);
        assert_eq!((desk.status, desk.moves), (SnakeStatus::Crashed, 4));
        let turn = SnakeMove::Turn { direction: Up };
        assert_eq!(
            desk.play(turn, &BARE, &mut rng),
            Err(MoveError::NotNow),
            "a late key press must not start the next run"
        );
        desk.play(SnakeMove::New, &BARE, &mut rng).unwrap();
        assert_eq!((desk.status, desk.number), (SnakeStatus::Fresh, 2));
    }

    #[test]
    fn at_your_own_pace_nothing_moves_by_itself_and_nothing_crashes_by_mistake() {
        let (mut desk, mut rng) = ready(&BARE);
        let own = SnakeMove::Speed { speed: Speed::Own };
        desk.play(own, &BARE, &mut rng).unwrap();
        for _ in 0..20 {
            turn(&mut desk, Right, &BARE, &mut rng);
            desk.crawl(5.0, &BARE, &mut rng);
        }
        assert_eq!((desk.moves, desk.status), (4, SnakeStatus::Waiting));
        let frantic = SnakeMove::Speed {
            speed: Speed::Frantic,
        };
        assert_eq!(
            desk.play(frantic, &BARE, &mut rng),
            Err(MoveError::NotNow),
            "faster speeds have to be earned"
        );
    }

    #[test]
    fn a_long_snake_brakes_before_the_last_way_out_closes() {
        let tools = Tools {
            fastest: Speed::Fast,
            brakes: 1,
            skins: 1,
            ..BARE
        };
        let (mut desk, mut rng) = ready(&tools);
        desk.speed = Speed::Fast;
        desk.status = SnakeStatus::Live;
        // The head is on the top wall. Eating at 8 would keep the tail
        // at 9 and leave the head boxed in by 7, 9, 18 and the wall.
        desk.court.body = [7, 6, 5, 15, 25, 26, 27, 28, 18, 19, 9].into();
        desk.court.growing = 1;
        desk.court.food = vec![Food {
            cell: 8,
            left: None,
        }];
        assert!(desk.is_valid());
        let before = desk.court.clone();

        assert_eq!(desk.crawl(1.0, &tools, &mut rng), Played::default());
        assert_eq!(desk.status, SnakeStatus::Braked);
        assert_eq!((desk.brakes, desk.skins), (0, 1));
        assert_eq!(desk.court, before);
        assert_eq!((desk.moves, desk.bites, desk.due), (0, 0, 0.0));
        turn(&mut desk, Right, &tools, &mut rng);
        assert_eq!(desk.status, SnakeStatus::Braked);
        turn(&mut desk, Down, &tools, &mut rng);
        assert_eq!(desk.court.head(), 17);
        assert_eq!(desk.status, SnakeStatus::Live);
    }

    #[test]
    fn brakes_let_the_snake_follow_its_tail_and_fill_the_last_cell() {
        let tools = Tools { brakes: 1, ..BARE };
        let (mut desk, mut rng) = ready(&tools);
        desk.court.body = [7, 6, 5, 15, 25, 26, 27, 28, 18, 19, 9].into();
        desk.court.growing = 1;
        desk.court.food.clear();
        turn(&mut desk, Right, &tools, &mut rng);
        desk.crawl(0.25, &tools, &mut rng);
        assert_eq!(desk.court.head(), 9);
        assert_eq!(desk.brakes, 1);

        desk.get_ready(&tools, &mut rng);
        desk.court.body = (1..100)
            .map(|i| {
                if i / 10 % 2 == 0 {
                    i
                } else {
                    i / 10 * 10 + 9 - i % 10
                }
            })
            .collect();
        desk.court.food = vec![Food {
            cell: 0,
            left: None,
        }];
        assert!(desk.is_valid());
        assert_eq!(desk.view().until_win, 1);
        turn(&mut desk, Left, &tools, &mut rng);
        assert_eq!(desk.status, SnakeStatus::Full);
        assert_eq!(desk.view().until_win, WIN, "a new run starts from scratch");
        assert_eq!(desk.brakes, 1);
    }

    #[test]
    fn wins_count_bites_on_this_run_only() {
        let (mut desk, _) = ready(&BARE);
        desk.bites = WIN - 2;
        assert_eq!(desk.view().until_win, 2);
        desk.status = SnakeStatus::Crashed;
        assert_eq!(desk.view().until_win, WIN);
    }

    #[test]
    fn brakes_and_skins_save_a_run() {
        let tools = Tools {
            brakes: 1,
            skins: 1,
            ..BARE
        };
        let (mut desk, mut rng) = ready(&tools);
        for saved in [SnakeStatus::Braked, SnakeStatus::Shed, SnakeStatus::Crashed] {
            let away = Direction::ALL
                .into_iter()
                .find(|&way| desk.court.target(way).is_some());
            turn(&mut desk, away.unwrap(), &tools, &mut rng);
            desk.crawl(60.0, &tools, &mut rng);
            assert_eq!(desk.status, saved);
            desk.crawl(60.0, &tools, &mut rng);
            assert_eq!(desk.status, saved, "it waits for the player");
        }
    }

    #[test]
    fn longer_runs_and_higher_speeds_pay_more() {
        let earn = |speed: Speed, helpings: u8| {
            let tools = Tools {
                fastest: Speed::Frantic,
                helpings,
                ..BARE
            };
            let (mut desk, mut rng) = ready(&tools);
            desk.speed = speed;
            let (mut charge, mut wins) = (0.0, 0);
            while desk.bites < 25 {
                let step = desk.step(
                    Skill::Circuit.choose(&desk.court),
                    speed.pay(),
                    &tools,
                    &mut rng,
                );
                charge += step.charge;
                wins += step.wins;
            }
            assert_eq!(wins, 1);
            (charge, desk.moves)
        };
        assert!((earn(Speed::Normal, 1).0 - 32.5).abs() < 1e-9);
        assert!((earn(Speed::Frantic, 1).0 - 65.0).abs() < 1e-9);
        assert!(earn(Speed::Normal, 3).1 < earn(Speed::Normal, 1).1);
    }

    #[test]
    fn golden_food_turns_up_now_and_then() {
        let tools = Tools {
            golden: true,
            ..BARE
        };
        let (mut desk, mut rng) = ready(&tools);
        let mut seen = 0;
        while desk.bites < 30 {
            let step = desk.step(Skill::Patient.choose(&desk.court), 1.0, &tools, &mut rng);
            let expected = pay::bite(desk.bites, SMALLEST);
            seen += u32::from(step.charge > 4.0 * expected);
        }
        assert!(seen >= 3, "{seen}");
    }

    #[test]
    fn a_helper_plays_whole_runs_with_every_tool() {
        let tools = Tools {
            manual: false,
            side: 12,
            fastest: Speed::Frantic,
            helpings: 3,
            golden: true,
            brakes: 3,
            skins: 2,
            open: true,
            reach: 2,
            next: true,
        };
        let (mut desk, mut rng) = ready(&tools);
        let mut best = 0;
        for _ in 0..60_000 {
            desk.help(Skill::Circuit, &tools, &mut rng).unwrap();
            assert!(desk.is_valid(), "{desk:?}");
            best = best.max(desk.court.body.len());
        }
        assert!(desk.number > 5 && best > 100, "{} {best}", desk.number);
        let last = Tools {
            next: false,
            ..tools
        };
        while desk.help(Skill::Chase, &last, &mut rng).is_some() {}
        assert!(desk.status.is_over());
    }

    #[test]
    fn new_tools_work_at_once() {
        let (mut desk, mut rng) = ready(&BARE);
        let better = Tools {
            side: 12,
            brakes: 1,
            helpings: 2,
            ..BARE
        };
        desk.equip(&BARE, &better, &mut rng);
        assert_eq!(desk.court.side, 12, "nobody has moved on this court yet");
        turn(&mut desk, Up, &better, &mut rng);
        let best = Tools {
            side: 14,
            brakes: 2,
            helpings: 3,
            open: true,
            ..better
        };
        desk.equip(&better, &best, &mut rng);
        assert_eq!((desk.court.side, desk.brakes), (12, 2));
        assert_eq!((desk.court.food.len(), desk.court.open), (3, true));
    }
}
