//! The whole game: every desk, the bots, the shop and the editions.

mod errands;
mod feats;
mod guests;
mod manual;
mod routine;
mod signals;

use std::{collections::BTreeMap, fmt};

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::{
    arrows,
    build::{Build, Form, NOTES, Talent},
    crew::{CrewBoards, Crews, Drive, Orders, Rates},
    each::Each,
    feats::{
        BULK, EAGER, Feat, Feats, FeatsView, MORE_SLOTS, PATRON, POCKET_MONEY, PRESSURE, Sheet,
    },
    gallery::{Gallery, GalleryView, Set},
    grid::Direction,
    hooks::{Hook, HookEvent, Hooks, HooksView},
    lean, life,
    mains::{Main, MainView},
    merge, mines, nonogram, password, pay, pipes,
    power::{self, Length, Plug, Power, SURGES, Surge},
    records::{Bests, Records, RecordsView},
    reversi,
    rng::Rng,
    save,
    settings::{Controls, NextBoards, Pick, PlayerBoard, Settings},
    shop::{GameId, Owned, SHORTEST, Upgrade},
    snake,
    stock::Stock,
    sudoku,
    tower::{self, plan::Carry},
    volume::{Perk, VolumeView, Volumes},
};

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Action {
    Mines(mines::MinesMove),
    Merge(merge::MergeMove),
    Tower(tower::TowerMove),
    Snake(snake::SnakeMove),
    Sudoku(sudoku::SudokuMove),
    Pipes(pipes::PipesMove),
    Nonogram(nonogram::NonogramMove),
    Arrows(arrows::ArrowsMove),
    Password(password::PasswordMove),
    Reversi(reversi::ReversiMove),
    Life(life::LifeMove),
    /// Writes a rule for what happens, or removes it.
    Hook {
        at: usize,
        hook: Option<Hook>,
    },
    /// Buys the next picture of a set and puts it on the easel.
    Frame(Set),
    /// Puts a game at some place along the main, or takes it off.
    Lay {
        game: GameId,
        at: Option<usize>,
    },
    /// Plugs something in, or pulls the plug.
    Plug {
        plug: Plug,
        on: bool,
    },
    /// Makes a game pay more for a while.
    Surge {
        game: GameId,
        length: Length,
    },
    Buy(Upgrade),
    /// Buys whatever there is enough for, for players who may.
    BuyAll,
    /// Buys something as soon as there is enough for it, or no longer does.
    Queue {
        upgrade: Upgrade,
        on: bool,
    },
    /// Changes what the next board of a game is like, for the player and for
    /// the bots. The one on the desk stays.
    Next(Pick),
    /// Changes what the bots do.
    Order(Orders),
    /// Switches the helper of one game on or off.
    Help {
        game: GameId,
        on: bool,
    },
    Learn(Talent),
    /// Learns whatever there is enough for, the cheapest first.
    LearnAll,
    /// Switches a talent that works by itself on or off.
    Use {
        talent: Talent,
        on: bool,
    },
    /// Unlearns every talent. Possible once in each edition.
    Forget,
    /// Starts a new edition: trades this one's stock and upgrades for acclaim.
    Publish,
    /// Starts a new volume: trades everything but the gallery for a perk. One
    /// more game has another rule from then on.
    Volume {
        perk: Option<Perk>,
        twist: Option<GameId>,
    },
    /// Which board is visible. No board while the page is hidden.
    Attend {
        board: Option<PlayerBoard>,
    },
    /// Changes the preference for the desk being played.
    NoHelp {
        board: PlayerBoard,
        on: bool,
    },
    /// Replaces custom keyboard bindings in one action, including a reset.
    Bind(Vec<[String; 2]>),
    /// Notes an achievement that only the page could notice.
    Achieve(Feat),
    /// Notes that the player has read all news up to this version.
    Read(u32),
}

impl Action {
    /// Reads an action from JSON. Going through a [`Value`] looks like a
    /// detour, but it shares all its code with loading saves, which makes the
    /// download smaller.
    pub fn read(json: &str) -> Result<Self, lean::Error> {
        let value: Value = serde_json::from_str(json).unwrap_or_default();
        lean::from_value(value)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum MoveError {
    NoSuchCell(usize),
    /// Allowed at another time, but not now.
    NotNow,
    /// Not enough in stock.
    TooExpensive,
}

impl fmt::Display for MoveError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::NoSuchCell(cell) => write!(f, "there is no cell {cell} on this board"),
            Self::NotNow => write!(f, "that isn't possible right now"),
            Self::TooExpensive => write!(f, "there isn't enough in stock"),
        }
    }
}

impl std::error::Error for MoveError {}

/// How much each bot adds to what boards solved by hand pay, compared with a
/// bot that has no upgrades.
const fn from_each_bot(game: GameId) -> f64 {
    match game {
        GameId::Mines => 0.5,
        GameId::Merge => 0.2,
        GameId::Tower
        | GameId::Snake
        | GameId::Sudoku
        | GameId::Pipes
        | GameId::Nonogram
        | GameId::Arrows => 0.25,
    }
}

/// The share of the pay for a board that helpers play while nobody is there.
const ALONE: f64 = 0.25;

/// What each point of acclaim adds to all pay.
const ACCLAIM_PAY: f64 = 0.05;
/// Lifetime earnings, in ore, for the first point of acclaim.
const FIRST_ACCLAIM: f64 = 4e7;
/// The most that JavaScript can count exactly.
pub const MOST_ACCLAIM: f64 = 9e15;

/// For how long bots leave a picture to a player who paints, in seconds. Some
/// lines take a while to think about.
const PATIENCE: f64 = 60.0;

/// Longer gaps than this count as time away, in seconds.
const AWAY: f64 = 15.0;

/// What happened while the game was closed.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct Absence {
    pub seconds: f64,
    /// The part of the time that the bots worked.
    pub worked: f64,
    /// Production net of sand used for 2048, before shopping or resets.
    pub earned: Stock,
    /// Sand already deducted from production to start new boards.
    pub ore_used: f64,
    /// Every level that was bought in that time.
    pub bought: Vec<Upgrade>,
    /// How many editions began by themselves.
    pub editions: u32,
}

/// The first edition and those after it.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
struct Editions {
    number: u32,
    /// All acclaim ever received, spent or not.
    acclaim: u64,
    /// The value in ore of everything ever earned.
    lifetime: f64,
    can_forget: bool,
    /// The highest level of each tool in earlier editions, which is cheap to
    /// get back.
    known: BTreeMap<Upgrade, u32>,
}

impl Default for Editions {
    fn default() -> Self {
        Self {
            number: 1,
            acclaim: 0,
            lifetime: 0.0,
            can_forget: false,
            known: BTreeMap::new(),
        }
    }
}

impl Editions {
    fn total_for(lifetime: f64) -> u64 {
        (lifetime / FIRST_ACCLAIM).cbrt().min(MOST_ACCLAIM) as u64
    }

    fn pending(&self) -> u64 {
        Self::total_for(self.lifetime).saturating_sub(self.acclaim)
    }
}

/// The helpers on the player's own boards. They work only while the game is
/// open.
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
pub struct Helpers {
    pub on: Each<bool>,
    /// Moves earned but not yet made.
    pub due: Each<f64>,
}

/// What hand play earned last, for showing.
#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Paid {
    /// Goes up with every payment.
    pub number: u32,
    pub earned: Stock,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Game {
    pub rng: Rng,
    /// The time of the last update, in milliseconds since 1970.
    pub clock: Option<f64>,
    pub stock: Stock,
    pub owned: Owned,
    pub crews: Crews,
    pub build: Build,
    editions: Editions,
    pub volumes: Volumes,
    pub mines: mines::Desk,
    pub merge: merge::Desk,
    pub tower: tower::Desk,
    pub snake: snake::Desk,
    pub sudoku: sudoku::Desk,
    pub pipes: pipes::Desk,
    pub main: Main,
    pub nonogram: nonogram::Desk,
    pub arrows: arrows::Desk,
    pub password: password::Desk,
    pub reversi: reversi::Desk,
    pub life: life::Desk,
    /// They stay as they were written.
    pub hooks: Hooks,
    /// Stays for good.
    pub gallery: Gallery,
    pub helpers: Helpers,
    pub power: Power,
    /// What to buy as soon as there is enough for it.
    pub queue: Vec<Upgrade>,
    #[serde(default)]
    pub settings: Settings,
    pub controls: Controls,
    #[serde(skip)]
    active: Option<PlayerBoard>,
    pub records: Records,
    /// Achievements. They stay as well.
    pub feats: Feats,
    /// The version of the game whose news the player has read.
    news: u32,
    #[serde(skip)]
    paid: Paid,
    /// Seconds of play without a break, or of watching if this is negative.
    #[serde(skip)]
    sitting: f64,
    /// The game in which the player made the last move.
    #[serde(skip)]
    hand: Option<GameId>,
    /// Seconds for which the bots still leave the picture on the easel to the
    /// player.
    #[serde(skip)]
    painting: f64,
    /// Seconds until plugs are looked at again.
    #[serde(skip)]
    settled: f64,
    /// Whether time is passing without anybody.
    #[serde(skip)]
    away: bool,
}

/// The tower that every edition starts with.
const FIRST_TOWER: tower::Shape = tower::Shape {
    disks: SHORTEST,
    pegs: 3,
    grip: 1,
    near: false,
};

impl Game {
    pub fn new(seed: u64) -> Self {
        Self {
            rng: Rng::new(seed),
            clock: None,
            stock: Stock::default(),
            owned: Owned::default(),
            crews: Crews::default(),
            build: Build::default(),
            editions: Editions::default(),
            volumes: Volumes::default(),
            mines: mines::Desk::default(),
            merge: merge::Desk::default(),
            tower: tower::Desk::new(FIRST_TOWER),
            snake: snake::Desk::default(),
            sudoku: sudoku::Desk::default(),
            pipes: pipes::Desk::default(),
            main: Main::default(),
            nonogram: nonogram::Desk::default(),
            arrows: arrows::Desk::default(),
            password: password::Desk::default(),
            reversi: reversi::Desk::default(),
            life: life::Desk::default(),
            hooks: Hooks::default(),
            gallery: Gallery::default(),
            helpers: Helpers {
                on: Each::all(true),
                due: Each::all(0.0),
            },
            power: Power::default(),
            queue: vec![],
            settings: Settings::default(),
            controls: Controls::default(),
            active: None,
            records: Records::default(),
            feats: Feats::default(),
            // Everything is new to a new player.
            news: save::VERSION,
            paid: Paid::default(),
            sitting: 0.0,
            hand: None,
            painting: 0.0,
            settled: 0.0,
            away: false,
        }
    }

    pub fn act(&mut self, action: Action) -> Result<(), MoveError> {
        match action {
            Action::Mines(action) => self.play_mines(action, true)?,
            Action::Merge(action) => self.play_merge(action)?,
            Action::Tower(action) => self.play_tower(action)?,
            Action::Snake(action) => self.play_snake(action)?,
            Action::Sudoku(action) => self.play_sudoku(action, true)?,
            Action::Pipes(action) => self.play_pipes(action, true)?,
            Action::Nonogram(action) => self.play_nonogram(action, true)?,
            Action::Arrows(action) => self.play_arrows(action, true)?,
            Action::Password(action) => self.play_password(action)?,
            Action::Reversi(action) => self.play_reversi(action)?,
            Action::Life(action) => self.play_life(action)?,
            Action::Hook { at, hook } => self.hook(at, hook)?,
            Action::Frame(set) => {
                self.frame(set)?;
                self.painting = PATIENCE;
            }
            Action::Lay { game, at } => self.lay(game, at)?,
            Action::Plug { .. } if self.is_balanced() => return Err(MoveError::NotNow),
            Action::Plug { plug, on: true } => {
                if self.owned.sockets() == 0 {
                    return Err(MoveError::NotNow);
                }
                self.power.plug(plug, self.owned.sockets());
            }
            Action::Plug { plug, on: false } => self.power.unplug(plug),
            Action::Surge { game, length } => {
                if !self.owned.has(Upgrade::Surge) || !self.power.can_surge(game, length) {
                    return Err(MoveError::NotNow);
                }
                let price = power::surge_price(length, self.made());
                self.spend(Stock::charge(price))?;
                self.power.start_surge(game, length);
                self.hooks.note(HookEvent::Surge, game, 1.0);
                self.feats.add(Feat::UnlimitedPower);
            }
            Action::Buy(upgrade) => self.buy(upgrade)?,
            Action::BuyAll => self.buy_all()?,
            Action::Queue { upgrade, on: true } => self.enqueue(upgrade)?,
            Action::Queue { upgrade, on: false } => self.dequeue(upgrade),
            Action::Next(pick) => {
                if !self.can_pick(pick) {
                    return Err(MoveError::NotNow);
                }
            }
            Action::Order(orders) => self.crews.orders = orders,
            Action::Attend { board } => {
                self.attend(board);
                return Ok(());
            }
            Action::NoHelp { board, on } => return self.set_no_help(board, on),
            Action::Help { game, on } => {
                if self.manual(game) {
                    return Err(MoveError::NotNow);
                }
                self.helpers.on[game] = on;
                self.helpers.due[game] = 0.0;
            }
            Action::Learn(talent) => self.learn(talent)?,
            Action::LearnAll => self.learn_all(),
            Action::Use { talent, on } => {
                if !self.build.switch(talent, on) {
                    return Err(MoveError::NotNow);
                }
                self.settled = 0.0;
                if talent == Talent::Growth && on {
                    self.grow();
                }
            }
            Action::Forget => {
                if self.refund().is_none() {
                    return Err(MoveError::NotNow);
                }
                self.editions.can_forget = false;
                self.build.forget();
            }
            Action::Publish => self.publish()?,
            Action::Volume { perk, twist } => self.turn_volume(perk, twist)?,
            Action::Bind(bindings) => {
                if !Controls::valid_bindings(&bindings) {
                    return Err(MoveError::NotNow);
                }
                self.controls.bindings = bindings;
                // A preference change must not count as a move or trigger a
                // hook.
                return Ok(());
            }
            Action::Achieve(feat) => {
                if !feat.is_seen_by_page() {
                    return Err(MoveError::NotNow);
                }
                self.feats.add(feat);
            }
            Action::Read(version) => self.news = version.clamp(self.news, save::VERSION),
        }
        self.note(&action);
        self.send_signals();
        self.grant_wishes();
        self.take_stock();
        Ok(())
    }

    fn learn_all(&mut self) {
        let next = |game: &Self| {
            let open = Talent::all().filter(|&talent| game.build.can_learn(talent));
            open.min_by_key(|talent| talent.price())
        };
        // The others still have to wait.
        while let Some(talent) = next(self)
            && self.learn(talent).is_ok()
        {}
    }

    fn learn(&mut self, talent: Talent) -> Result<(), MoveError> {
        if !self.build.can_learn(talent) {
            return Err(MoveError::NotNow);
        }
        if talent.price() > self.unspent() {
            return Err(MoveError::TooExpensive);
        }
        self.refit(|game| {
            game.build.talents.insert(talent);
        });
        match talent {
            Talent::Veterans => self.set_up_desks(Self::call_veterans),
            Talent::Growth => self.grow(),
            Talent::Balance => self.settled = 0.0,
            _ => {}
        }
        Ok(())
    }

    /// Notes a move by hand.
    pub const fn moved(&mut self, game: GameId) {
        self.hand = Some(game);
        if matches!(game, GameId::Nonogram) {
            self.painting = PATIENCE;
        }
        self.records.edition.moves += 1;
        self.build.moved();
    }

    fn refund(&self) -> Option<Refund> {
        if self.build.talents.is_empty() {
            return None;
        }
        let repeat = self.feats.is_full(Sheet::Shipping);
        (self.editions.can_forget || repeat).then(|| Refund {
            points: self.build.spent(),
            repeat,
        })
    }

    /// Adds one use to a tool that runs out, for players to whom it is second
    /// nature.
    fn with_practice(&self, uses: u8) -> u8 {
        let more = [
            self.build.has(Talent::SecondNature),
            self.gallery.has_all(Set::Animals),
        ];
        uses + more.into_iter().filter(|&more| uses > 0 && more).count() as u8
    }

    pub fn mines_tools(&self) -> mines::Tools {
        let tools = self.owned.mines_tools();
        let manual = self.manual(GameId::Mines);
        mines::Tools {
            manual,
            chord: !manual && tools.chord,
            flags: !manual && tools.flags,
            sweep: !manual && tools.sweep,
            openings: if manual { 0 } else { tools.openings },
            fuses: self.with_practice(tools.fuses),
            blasts: self.with_practice(tools.blasts),
            ..tools
        }
    }

    pub fn merge_tools(&self) -> merge::Tools {
        let tools = self.owned.merge_tools();
        let manual = self.manual(GameId::Merge);
        merge::Tools {
            manual,
            wild: !manual && tools.wild,
            undos: self.with_practice(tools.undos),
            hammers: self.with_practice(tools.hammers),
            rescues: self.with_practice(tools.rescues),
            ..tools
        }
    }

    pub fn snake_tools(&self) -> snake::Tools {
        let tools = self.owned.snake_tools();
        let manual = self.manual(GameId::Snake);
        snake::Tools {
            manual,
            open: !manual && tools.open,
            helpings: if manual { 1 } else { tools.helpings },
            reach: if manual { 0 } else { tools.reach },
            brakes: self.with_practice(tools.brakes),
            skins: self.with_practice(tools.skins),
            ..tools
        }
    }

    pub fn sudoku_tools(&self) -> sudoku::Tools {
        let tools = self.owned.sudoku_tools();
        let manual = self.manual(GameId::Sudoku);
        sudoku::Tools {
            manual,
            marks: !manual && tools.marks,
            last: !manual && tools.last,
            dominoes: !manual && tools.dominoes,
            erasers: self.with_practice(tools.erasers),
            stamps: self.with_practice(tools.stamps),
            ..tools
        }
    }

    pub fn pipes_tools(&self) -> pipes::Tools {
        let tools = self.owned.pipes_tools();
        let manual = self.manual(GameId::Pipes);
        pipes::Tools {
            manual,
            both_ways: !manual && tools.both_ways,
            snug: !manual && tools.snug,
            patches: if manual { 0 } else { tools.patches },
            rubber: self.with_practice(tools.rubber),
            ..tools
        }
    }

    pub fn arrows_tools(&self) -> arrows::Tools {
        let tools = self.owned.arrows_tools();
        let manual = self.manual(GameId::Arrows);
        arrows::Tools {
            manual,
            trace: !manual && tools.trace,
            flush: !manual && tools.flush,
            buffer: if manual { 0 } else { tools.buffer },
            grace: self.with_practice(tools.grace),
            force: self.with_practice(tools.force),
            ..tools
        }
    }

    pub fn nonogram_tools(&self) -> nonogram::Tools {
        let tools = self.owned.nonogram_tools();
        let manual = self.manual(GameId::Nonogram);
        nonogram::Tools {
            manual,
            crosses: !manual && tools.crosses,
            running: !manual && tools.running,
            starts: if manual { 0 } else { tools.starts },
            erasers: self.with_practice(tools.erasers),
            rollers: self.with_practice(tools.rollers),
            ..tools
        }
    }

    /// How often a tower may bend its rule.
    fn loose(&self) -> u8 {
        self.with_practice(self.owned.level(Upgrade::TowerLoose) as u8)
    }

    /// Makes a move, whether the player made it or something else did.
    fn play_mines(&mut self, action: mines::MinesMove, by_hand: bool) -> Result<(), MoveError> {
        let tools = self.mines_tools();
        let (digs, fuses) = (
            matches!(action, mines::MinesMove::Dig { .. }),
            self.mines.fuses,
        );
        let rash = self.mines.has_just_begun() && self.mines.density == mines::Density::Many;
        let played = self.mines.play(action, &tools, &mut self.rng)?;
        let lost = played.ended.is_some_and(|outcome| !outcome.won);
        let hit = lost || digs && self.mines.fuses < fuses;
        self.achieve(Feat::SkillIssue, hit);
        self.achieve(Feat::Leeroy, hit && rash);
        if by_hand {
            self.moved(GameId::Mines);
        }
        self.settle_mines(played);
        Ok(())
    }

    fn settle_mines(&mut self, played: mines::Played) {
        let worth = self.worth(GameId::Mines);
        let glitter = f64::from(played.veins) * self.mines.vein() * worth;
        let mut safe = played.banked + glitter;
        if let Some(outcome) = played.ended {
            self.judge_mines(outcome);
            let chain = self.owned.has(Upgrade::MinesChain);
            let kept = self.build.haul_kept();
            let ore = pay::ore(outcome) * worth;
            safe += self.mines.settle(outcome.won, ore, chain, kept);
            if outcome.won {
                self.win(GameId::Mines);
            } else {
                self.slip();
            }
        }
        self.pay(Stock::ore(safe));
    }

    fn play_merge(&mut self, action: merge::MergeMove) -> Result<(), MoveError> {
        if !self.owned.is_open(GameId::Merge) {
            return Err(MoveError::NotNow);
        }
        match action {
            merge::MergeMove::New => self.deal()?,
            merge::MergeMove::Slide { direction } => self.slide(direction)?,
            merge::MergeMove::Undo | merge::MergeMove::Smash { .. }
                if self.manual(GameId::Merge) =>
            {
                return Err(MoveError::NotNow);
            }
            merge::MergeMove::Undo => self.merge.undo()?,
            merge::MergeMove::Smash { cell } => self.merge.smash(cell)?,
        }
        self.moved(GameId::Merge);
        Ok(())
    }

    fn deal(&mut self) -> Result<(), MoveError> {
        self.spend(Stock::ore(self.owned.board_price()))?;
        self.merge.deal(self.merge_tools(), &mut self.rng);
        Ok(())
    }

    fn slide(&mut self, direction: Direction) -> Result<(), MoveError> {
        let tools = self.merge_tools();
        let played = self.merge.slide(direction, tools, &mut self.rng)?;
        let alloy: f64 = played.merged.iter().map(pay::alloy).sum();
        let alloy = alloy * played.combo * self.worth(GameId::Merge);
        let alloy = self.merge.paid(alloy);
        self.pay(Stock::alloy(alloy));
        if played.new_top.is_some_and(|top| top >= merge::FIRST_WIN) {
            self.win(GameId::Merge);
        } else if played.merged.iter().any(merge::is_large) {
            // The lock is content with any large tile, as it is with agents.
            self.password.note(GameId::Merge);
        }
        let stuck = !self.feats.has(Feat::MergeConflict) && self.merge.tiles().is_stuck();
        self.achieve(Feat::MergeConflict, stuck);
        Ok(())
    }

    fn play_tower(&mut self, action: tower::TowerMove) -> Result<(), MoveError> {
        if !self.owned.is_open(GameId::Tower) {
            return Err(MoveError::NotNow);
        }
        match action {
            tower::TowerMove::New { disks } => {
                if !(SHORTEST..=self.owned.tallest()).contains(&disks) {
                    return Err(MoveError::NotNow);
                }
                self.set_up(disks);
            }
            tower::TowerMove::Carry { from, to } => {
                let step = self.tower.meant(Carry { from, to });
                self.carry(step.ok_or(MoveError::NotNow)?, false)?;
            }
            tower::TowerMove::Force { .. } | tower::TowerMove::Undo
                if self.manual(GameId::Tower) =>
            {
                return Err(MoveError::NotNow);
            }
            tower::TowerMove::Force { from, to } => {
                let step = self.tower.meant(Carry { from, to });
                self.carry(step.ok_or(MoveError::NotNow)?, true)?;
            }
            tower::TowerMove::Undo => {
                if !self.owned.has(Upgrade::TowerUndo) {
                    return Err(MoveError::NotNow);
                }
                self.tower.undo()?;
            }
        }
        self.moved(GameId::Tower);
        Ok(())
    }

    pub fn set_up(&mut self, disks: u8) {
        let mut shape = tower::Shape {
            disks,
            ..self
                .owned
                .tower_shape(self.volumes.is_twisted(GameId::Tower))
        };
        let solo = self.manual(GameId::Tower);
        if solo {
            shape.grip = 1;
        }
        self.tower.set_up(shape, self.loose(), &mut self.rng);
        self.tower.solo = solo;
    }

    fn carry(&mut self, step: Carry, force: bool) -> Result<(), MoveError> {
        let finished = self.tower.carry(step, force)?;
        self.tower.solo &= self.manual(GameId::Tower);
        if finished {
            let tower = &self.tower.tower;
            let hours = pay::hours(tower.shape(), tower.moves) * self.worth(GameId::Tower);
            let bonus = if self.owned.has(Upgrade::TowerFlawless) {
                self.tower.settle()
            } else {
                1.0
            };
            self.pay(Stock::hours(hours * bonus));
            self.judge_tower();
            self.win(GameId::Tower);
        }
        Ok(())
    }

    fn play_snake(&mut self, action: snake::SnakeMove) -> Result<(), MoveError> {
        if !self.owned.is_open(GameId::Snake) {
            return Err(MoveError::NotNow);
        }
        let tools = self.snake_tools();
        let played = self.snake.play(action, &tools, &mut self.rng)?;
        // Pausing often means that the player is about to do something else.
        if action != snake::SnakeMove::Pause {
            self.moved(GameId::Snake);
        }
        self.settle_snake(played);
        Ok(())
    }

    fn settle_snake(&mut self, played: snake::Played) {
        self.pay(Stock::charge(played.charge * self.worth(GameId::Snake)));
        for _ in 0..played.wins {
            self.win(GameId::Snake);
        }
        self.judge_snake();
    }

    fn play_sudoku(&mut self, action: sudoku::SudokuMove, by_hand: bool) -> Result<(), MoveError> {
        if !self.owned.is_open(GameId::Sudoku) {
            return Err(MoveError::NotNow);
        }
        let tools = self.sudoku_tools();
        let played = self.sudoku.play(action, &tools, &mut self.rng)?;
        if by_hand {
            self.moved(GameId::Sudoku);
        }
        self.settle_sudoku(played);
        Ok(())
    }

    fn settle_sudoku(&mut self, played: sudoku::Played) {
        self.pay(Stock::insight(played.insight * self.worth(GameId::Sudoku)));
        match played.won {
            Some(true) => {
                self.judge_sudoku();
                self.win(GameId::Sudoku);
            }
            Some(false) => self.slip(),
            None => {}
        }
    }

    fn play_pipes(&mut self, action: pipes::PipesMove, by_hand: bool) -> Result<(), MoveError> {
        if !self.owned.is_open(GameId::Pipes) {
            return Err(MoveError::NotNow);
        }
        let tools = self.pipes_tools();
        let played = self.pipes.play(action, tools, &mut self.rng)?;
        if by_hand {
            self.moved(GameId::Pipes);
        }
        self.settle_pipes(played);
        Ok(())
    }

    fn settle_pipes(&mut self, played: pipes::Played) {
        self.pay(Stock::flow(played.flow * self.worth(GameId::Pipes)));
        if played.won {
            self.judge_pipes();
            self.win(GameId::Pipes);
        }
    }

    fn play_nonogram(
        &mut self,
        action: nonogram::NonogramMove,
        by_hand: bool,
    ) -> Result<(), MoveError> {
        if !self.owned.is_open(GameId::Nonogram) {
            return Err(MoveError::NotNow);
        }
        let (easel, tools) = (self.gallery.easel(), self.nonogram_tools());
        let played = self.nonogram.play(action, &easel, tools, &mut self.rng)?;
        if by_hand {
            self.moved(GameId::Nonogram);
        }
        self.settle_nonogram(played);
        Ok(())
    }

    fn settle_nonogram(&mut self, played: nonogram::Played) {
        self.pay(Stock::plates(played.plates * self.worth(GameId::Nonogram)));
        match played.won {
            Some(true) => {
                self.judge_nonogram();
                self.win(GameId::Nonogram);
            }
            Some(false) => self.slip(),
            None => {}
        }
        if let Some(number) = played.hung {
            self.hang(number);
        }
    }

    fn play_arrows(&mut self, action: arrows::ArrowsMove, by_hand: bool) -> Result<(), MoveError> {
        if !self.owned.is_open(GameId::Arrows) {
            return Err(MoveError::NotNow);
        }
        let tools = self.arrows_tools();
        let played = self.arrows.play(action, tools, &mut self.rng)?;
        self.achieve(Feat::ForcePush, played.forced);
        if by_hand {
            self.moved(GameId::Arrows);
        }
        self.settle_arrows(played);
        Ok(())
    }

    fn settle_arrows(&mut self, played: arrows::Played) {
        self.pay(Stock::signals(played.signals * self.worth(GameId::Arrows)));
        self.judge_arrows(played.won);
        if played.won {
            self.win(GameId::Arrows);
        }
    }

    fn frame(&mut self, set: Set) -> Result<(), MoveError> {
        let largest = self.owned.pictures();
        let open = self.owned.is_open(GameId::Nonogram);
        if !open || !self.gallery.is_on_offer(set, largest) {
            return Err(MoveError::NotNow);
        }
        let price = self.picture_price().ok_or(MoveError::NotNow)?;
        self.spend(Stock::plates(price))?;
        self.gallery.set_up(set);
        Ok(())
    }

    fn picture_price(&self) -> Option<f64> {
        let share = if self.feats.is_full(Sheet::Painting) {
            PATRON
        } else {
            1.0
        };
        self.gallery.price().map(|price| (price * share).ceil())
    }

    /// Hangs a picture that somebody has finished. What it does begins at once.
    pub fn hang(&mut self, number: u8) {
        self.refit(|game| {
            game.gallery.hang(number);
        });
    }

    /// Whether mistakes leave the streak alone.
    fn is_steady(&self) -> bool {
        self.gallery.has_all(Set::Odds)
    }

    /// A mistake that ended a board.
    pub fn slip(&mut self) {
        self.records.edition.lost += 1;
        if !self.is_steady() {
            self.build.slipped();
            self.hooks.slipped();
        }
    }

    fn lay(&mut self, game: GameId, at: Option<usize>) -> Result<(), MoveError> {
        if self.main.place(game, at, &self.owned) {
            Ok(())
        } else {
            Err(MoveError::NotNow)
        }
    }

    /// Lets some seconds pass on the player's own desks: helpers make their
    /// moves, and a snake keeps going. Time that passes in [`Game::advance`]
    /// includes this.
    pub fn play_on(&mut self, seconds: f64) {
        let taken = self.taken() * seconds;
        self.stock.charge = (self.stock.charge - taken).max(0.0);
        self.help(seconds);
        let tools = self.snake_tools();
        let played = self.snake.crawl(seconds, &tools, &mut self.rng);
        self.settle_snake(played);
    }

    /// Seconds until a snake moves without the player and should be shown.
    pub fn next_step(&self) -> Option<f64> {
        let helped = || {
            let pace = self.snake_help()?;
            Some((1.0 - self.helpers.due[GameId::Snake]).max(0.0) / pace)
        };
        self.snake.next_step().or_else(helped)
    }

    /// Moves that the helper makes in a second.
    pub fn helper(&self, game: GameId) -> f64 {
        if self.manual(game) {
            return 0.0;
        }
        let eager = if self.feats.is_full(Sheet::Learning) {
            EAGER
        } else {
            1.0
        };
        self.owned.helper(game) * self.gallery.effect(Set::Animals) * eager
    }

    /// The same for the snake, unless the helper has to wait.
    fn snake_help(&self) -> Option<f64> {
        let game = GameId::Snake;
        let pace = self.helper(game);
        let next = self.owned.has(Upgrade::SnakeNext);
        let helps = self.helpers.on[game] && !self.build.is_busy() && self.snake.needs_help(next);
        (pace > 0.0 && helps).then_some(pace)
    }

    /// Moving tiles or disks at the same time as the player would only get in
    /// the way, so helpers wait. Minesweeper is the exception.
    pub fn waits(&self, game: GameId) -> bool {
        game != GameId::Mines && self.build.is_busy()
    }

    fn help(&mut self, seconds: f64) {
        for game in GameId::ALL {
            if self.hurry(game, seconds) {
                continue;
            }
            let rate = self.helper(game);
            if rate == 0.0 || !self.helpers.on[game] || self.waits(game) {
                continue;
            }
            self.helpers.due[game] += seconds * rate;
            while self.helpers.due[game] >= 1.0 {
                self.helpers.due[game] -= 1.0;
                self.help_once(game);
            }
        }
    }

    /// Lets the helper of a game make one move. Returns whether there was one.
    pub fn help_once(&mut self, game: GameId) -> bool {
        if self.manual(game) {
            return false;
        }
        match game {
            GameId::Mines => self.help_mines(self.mines_helper()),
            GameId::Merge => self.help_merge(),
            GameId::Tower => self.help_tower(),
            GameId::Snake => self.help_snake(),
            GameId::Sudoku => self.help_sudoku(self.owned.sudoku_skill()),
            GameId::Pipes => self.help_pipes(self.owned.pipes_skill()),
            GameId::Nonogram => self.help_nonogram(self.owned.nonogram_skill()),
            GameId::Arrows => {
                self.help_arrows(self.owned.arrows_skill().max(arrows::bot::Skill::Looker))
            }
        }
    }

    /// Helpers know what the bots know, but never less than the basics and
    /// never how to guess.
    pub fn mines_helper(&self) -> mines::solver::Skill {
        use mines::solver::Skill;
        self.owned.mines_skill().clamp(Skill::Single, Skill::Pairs)
    }

    pub fn merge_helper(&self) -> merge::bot::Skill {
        use merge::bot::Skill;
        self.owned.merge_skill().clamp(Skill::Corner, Skill::Search)
    }

    pub fn snake_helper(&self) -> snake::bot::Skill {
        self.owned.snake_skill().max(snake::bot::Skill::Careful)
    }

    fn help_mines(&mut self, skill: mines::solver::Skill) -> bool {
        let (next, tools) = (self.next_boards(), self.mines_tools());
        let next = (next.mines, next.density);
        let played = self.mines.help(skill, next, &tools, &mut self.rng);
        played.map(|played| self.settle_mines(played)).is_some()
    }

    fn help_merge(&mut self) -> bool {
        let tiles = self.merge.tiles();
        // Neither can fail in a way that matters: the helper simply waits.
        if let Some(direction) = self.merge_helper().choose(&tiles, &mut self.rng) {
            self.slide(direction).is_ok()
        } else {
            let may = self.owned.has(Upgrade::MergeNext) && self.crews.orders.merging;
            may && self.deal().is_ok()
        }
    }

    fn help_tower(&mut self) -> bool {
        if let Some(step) = self.tower.tower.next() {
            return self.carry(step, false).is_ok();
        }
        let next = self.owned.has(Upgrade::TowerNext);
        if next {
            self.set_up(self.next_boards().disks);
        }
        next
    }

    fn help_snake(&mut self) -> bool {
        let (skill, tools) = (self.snake_helper(), self.snake_tools());
        let played = self.snake.help(skill, &tools, &mut self.rng);
        played.map(|played| self.settle_snake(played)).is_some()
    }

    fn help_sudoku(&mut self, technique: sudoku::solver::Technique) -> bool {
        let (next, tools) = (self.next_boards(), self.sudoku_tools());
        let next = (next.sudoku, next.grade);
        let played = self.sudoku.help(technique, next, &tools, &mut self.rng);
        played.map(|played| self.settle_sudoku(played)).is_some()
    }

    fn help_pipes(&mut self, skill: pipes::bot::Skill) -> bool {
        let (next, tools) = (self.next_boards().pipes, self.pipes_tools());
        let played = self.pipes.help(skill, next, tools, &mut self.rng);
        played.map(|played| self.settle_pipes(played)).is_some()
    }

    fn help_arrows(&mut self, skill: arrows::bot::Skill) -> bool {
        let (next, tools) = (self.next_boards().arrows, self.arrows_tools());
        let played = self.arrows.help(skill, next, tools, &mut self.rng);
        played.map(|played| self.settle_arrows(played)).is_some()
    }

    fn help_nonogram(&mut self, skill: nonogram::bot::Skill) -> bool {
        let (size, easel) = (self.next_boards().nonogram, self.gallery.easel());
        let tools = self.nonogram_tools();
        let rng = &mut self.rng;
        let played = self.nonogram.help(skill, size, &easel, tools, rng);
        played.map(|played| self.settle_nonogram(played)).is_some()
    }

    pub fn win(&mut self, game: GameId) {
        if self.build.is_playing() {
            self.hooks.won(game);
        }
        if self.build.has(Talent::SharedNotes) {
            let earned = Stock::from(game, self.rates().earned.made_in(game) * NOTES);
            self.records.edition.by_hand += earned;
            self.earn(earned);
        }
        self.build.won(game);
        self.password.note(game);
        self.records.edition.solved[game] += 1;
        let streak = self.build.form.streak;
        self.records.longest_streak = self.records.longest_streak.max(streak);
        self.try_luck(game);
    }

    /// Earns something by hand.
    pub fn pay(&mut self, mut earned: Stock) {
        if self.power.has(Plug::Hand) {
            let charge = earned.charge;
            earned = earned * self.owned.voltage();
            earned.charge = charge;
        }
        if earned.value() > 0.0 {
            self.paid.number += 1;
            self.paid.earned = earned;
            self.records.edition.by_hand += earned;
            self.earn(earned);
        }
    }

    fn earn(&mut self, earned: Stock) {
        self.stock += earned;
        self.count(earned);
    }

    /// Counts what was earned towards Acclaim.
    fn count(&mut self, earned: Stock) {
        let twice = f64::from(u8::from(self.gallery.has_all(Set::Sky)));
        // Acclaim follows the cube root of this.
        let renown = if self.volumes.has(Perk::Renown) {
            8.0
        } else {
            1.0
        };
        self.editions.lifetime += earned.value() * (1.0 + twice) * renown;
    }

    pub fn spend(&mut self, price: Stock) -> Result<(), MoveError> {
        if !self.stock.covers(price) {
            return Err(MoveError::TooExpensive);
        }
        self.stock -= price;
        Ok(())
    }

    fn buy(&mut self, upgrade: Upgrade) -> Result<(), MoveError> {
        if !self.owned.is_on_offer(upgrade, self.editions.number) {
            return Err(MoveError::NotNow);
        }
        let price = self.price(upgrade).ok_or(MoveError::NotNow)?;
        self.spend(price)?;
        self.records.edition.bought += 1;
        let before = self.largest_boards();
        self.refit(|game| {
            game.owned.add(upgrade);
            game.move_up(before);
            game.hire();
            if upgrade == Upgrade::MergeDesk {
                game.merge.deal(game.merge_tools(), &mut game.rng);
            }
        });
        self.cross_off(upgrade);
        self.equip_guests(upgrade);
        self.hooks.note(HookEvent::Bought, GameId::Mines, 1.0);
        if upgrade == Upgrade::Main && self.main == Main::default() {
            // The richest come last. Alloy is worth the most by far.
            self.main = Main::through([GameId::Sudoku, GameId::Mines, GameId::Merge]);
        }
        if upgrade == Upgrade::SnakeDesk {
            let tools = self.snake_tools();
            self.snake.equip(&tools, &tools, &mut self.rng);
        }
        Ok(())
    }

    /// Makes a change that may bring better tools. They work at once, also on
    /// the boards already on the desk.
    fn refit(&mut self, change: impl FnOnce(&mut Self)) {
        let (mines, merge) = (self.mines_tools(), self.merge_tools());
        let (snake, loose) = (self.snake_tools(), self.loose());
        let (sudoku, pipes) = (self.sudoku_tools(), self.pipes_tools());
        let (nonogram, arrows) = (self.nonogram_tools(), self.arrows_tools());
        change(self);
        self.merge.equip(merge, self.merge_tools());
        self.tower.loosen(self.loose() - loose);
        let tools = self.snake_tools();
        if tools != snake {
            self.snake.equip(&snake, &tools, &mut self.rng);
        }
        let tools = self.sudoku_tools();
        if tools != sudoku && self.owned.is_open(GameId::Sudoku) {
            let played = self.sudoku.equip(&sudoku, &tools, &mut self.rng);
            self.settle_sudoku(played);
        }
        let tools = self.pipes_tools();
        if tools != pipes && self.owned.is_open(GameId::Pipes) {
            let played = self.pipes.equip(pipes, tools, &mut self.rng);
            self.settle_pipes(played);
        }
        let tools = self.nonogram_tools();
        if tools != nonogram && self.owned.is_open(GameId::Nonogram) {
            let played = self.nonogram.equip(nonogram, tools, &mut self.rng);
            self.settle_nonogram(played);
        }
        let tools = self.arrows_tools();
        if tools != arrows && self.owned.is_open(GameId::Arrows) {
            self.arrows.equip(arrows, tools, &mut self.rng);
        }
        let tools = self.mines_tools();
        if tools != mines {
            let played = self.mines.equip(&mines, &tools, &mut self.rng);
            self.settle_mines(played);
        }
    }

    fn price(&self, upgrade: Upgrade) -> Option<Stock> {
        let (level, known) = (self.owned.level(upgrade), self.known(upgrade));
        let price = upgrade.price(level, known, self.room())?;
        let free = level < known && self.gallery.has_all(Set::Town);
        let bulk = !upgrade.terms().tool && self.feats.is_full(Sheet::Scaling);
        Some(match (free, bulk) {
            (true, _) => Stock::default(),
            (_, true) => (price * BULK).map(f64::ceil),
            _ => price,
        })
    }

    /// Opens every game that the Acclaim so far brings by itself, and lays out
    /// a first board where there is none.
    fn open_games(&mut self) {
        for game in GameId::ALL {
            let opens = self.volumes.has(Perk::OpenDoors)
                || (game == GameId::Arrows && self.volumes.number > 1)
                || game
                    .opens_at()
                    .is_some_and(|at| self.editions.acclaim >= at);
            if let Some(desk) = game.desk().filter(|_| opens && !self.owned.is_open(game)) {
                self.owned.add(desk);
            }
        }
        if self.owned.is_open(GameId::Sudoku) && self.sudoku.is_blank() {
            let tools = self.sudoku_tools();
            let played = self.sudoku.equip(&tools, &tools, &mut self.rng);
            self.settle_sudoku(played);
        }
        if self.owned.is_open(GameId::Pipes) && self.pipes.is_blank() {
            let tools = self.pipes_tools();
            let played = self.pipes.equip(tools, tools, &mut self.rng);
            self.settle_pipes(played);
        }
        if self.owned.is_open(GameId::Nonogram) && self.nonogram.is_blank() {
            let tools = self.nonogram_tools();
            let played = self.nonogram.equip(tools, tools, &mut self.rng);
            self.settle_nonogram(played);
        }
        if self.owned.is_open(GameId::Arrows) && self.arrows.is_blank() {
            let tools = self.arrows_tools();
            self.arrows.equip(tools, tools, &mut self.rng);
        }
    }

    /// How many more bots each crew has room for.
    fn room(&self) -> u32 {
        let garden = 2 * u32::from(self.gallery.has_all(Set::Garden));
        let guild = 4 * u32::from(self.volumes.has(Perk::Guild));
        self.owned.room() + garden + guild
    }

    fn known(&self, upgrade: Upgrade) -> u32 {
        self.editions.known.get(&upgrade).copied().unwrap_or(0)
    }

    /// Gives an edition what its veterans bring, if there are any.
    fn call_veterans(&mut self) {
        if !self.build.has(Talent::Veterans) {
            return;
        }
        for (game, crew) in [
            (GameId::Sudoku, Upgrade::SudokuCrew),
            (GameId::Pipes, Upgrade::PipesCrew),
            (GameId::Nonogram, Upgrade::NonogramCrew),
            (GameId::Arrows, Upgrade::ArrowsCrew),
        ] {
            while self.owned.is_open(game) && self.owned.level(crew) < 2 {
                self.owned.add(crew);
            }
        }
        for (upgrade, level) in [
            (Upgrade::MinesCrew, 2),
            (Upgrade::MinesLogic, 1),
            (Upgrade::MergeDesk, 1),
            (Upgrade::MergeCrew, 2),
            (Upgrade::MergeLogic, 1),
            (Upgrade::TowerDesk, 1),
            (Upgrade::TowerCrew, 2),
            (Upgrade::SnakeDesk, 1),
            (Upgrade::SnakeCrew, 2),
            (Upgrade::SnakeLogic, 1),
        ] {
            self.owned.raise(upgrade, level);
        }
    }

    /// Gives every owned bot a board, and what it should know.
    fn hire(&mut self) {
        if self.volumes.has(Perk::Masters) {
            self.owned.teach();
        }
        let drive = self.plain_drive();
        self.crews.hire(&self.owned, &drive);
    }

    /// Makes a change that may open games, and gets their desks ready.
    fn set_up_desks(&mut self, change: impl FnOnce(&mut Self)) {
        let was_open = [GameId::Merge, GameId::Snake].map(|game| self.owned.is_open(game));
        change(self);
        self.owned.fill_gaps();
        self.hire();
        let now = [GameId::Merge, GameId::Snake].map(|game| self.owned.is_open(game));
        if now[0] && !was_open[0] {
            self.merge.deal(self.merge_tools(), &mut self.rng);
        }
        if now[1] && !was_open[1] {
            self.snake.get_ready(&self.snake_tools(), &mut self.rng);
        }
    }

    fn tool_return(&self) -> ToolReturn {
        if self.volumes.has(Perk::Keepsakes) {
            ToolReturn::Keep
        } else if self.gallery.has_all(Set::Town) {
            ToolReturn::Free
        } else {
            ToolReturn::Discount
        }
    }

    fn publish(&mut self) -> Result<(), MoveError> {
        let gained = self.editions.pending();
        if gained == 0 {
            return Err(MoveError::NotNow);
        }
        self.hand_over();
        self.judge_edition(gained);
        self.records.finish_edition(self.editions.number, gained);
        self.editions.acclaim += gained;
        self.editions.number += 1;
        self.editions.can_forget = true;
        for (upgrade, level) in self.owned.iter() {
            if upgrade.terms().tool {
                let known = self.editions.known.entry(upgrade).or_default();
                *known = level.max(*known);
            }
        }
        let habits = self.owned.has(Upgrade::Habits);
        let kept = self.remember();
        self.build.turn_page();
        self.clear();
        if let Some((settings, merging)) = kept {
            self.settings = settings;
            self.crews.orders.merging = merging;
        }
        if habits {
            self.owned.add(Upgrade::Habits);
        }
        if self.tool_return() == ToolReturn::Keep {
            self.set_up_desks(|game| {
                for (&tool, &level) in &game.editions.known {
                    game.owned.raise(tool, level);
                }
            });
        }
        self.begin();
        self.hooks.note(HookEvent::Edition, GameId::Mines, 1.0);
        Ok(())
    }

    fn turn_volume(&mut self, perk: Option<Perk>, twist: Option<GameId>) -> Result<(), MoveError> {
        let ready = self.received() >= self.volumes.needs();
        if !ready || !self.volumes.can_take(perk) || !self.volumes.can_twist(twist) {
            return Err(MoveError::NotNow);
        }
        let acclaim = self.received();
        self.records.finish_volume(self.volumes.number, acclaim);
        self.volumes.turn(perk, twist);
        self.editions = Editions::default();
        self.build.forget();
        self.main = Main::default();
        self.password.close();
        self.reversi.close();
        self.life.close();
        self.clear();
        self.begin();
        Ok(())
    }

    /// All the acclaim of this volume, with what a new edition would bring now.
    fn received(&self) -> u64 {
        self.editions.acclaim + self.editions.pending()
    }

    /// Puts away everything that doesn't outlast an edition.
    fn clear(&mut self) {
        self.clear_desks();
        self.stock = Stock::default();
        self.owned = Owned::default();
        self.queue.clear();
        self.settings = Settings::default();
        self.crews = Crews::default();
        self.power = Power::default();
        self.settled = 0.0;
    }

    pub fn clear_desks(&mut self) {
        let twisted = |game| self.volumes.is_twisted(game);
        self.mines.clear(twisted(GameId::Mines));
        self.merge.clear(twisted(GameId::Merge));
        let shape = tower::Shape {
            near: twisted(GameId::Tower),
            ..FIRST_TOWER
        };
        self.tower.clear(shape, &mut self.rng);
        self.snake.clear(twisted(GameId::Snake));
        self.sudoku.clear(twisted(GameId::Sudoku));
        self.pipes.clear(twisted(GameId::Pipes));
        self.nonogram.clear(twisted(GameId::Nonogram));
        self.arrows.clear(twisted(GameId::Arrows));
    }

    /// Opens a new edition with whatever the player has earned the right to.
    fn begin(&mut self) {
        self.set_up_desks(|game| {
            game.open_games();
            game.call_veterans();
        });
        if self.feats.is_full(Sheet::Basics) {
            self.stock.ore += POCKET_MONEY;
        }
        self.keep_in_form();
    }

    fn keep_in_form(&mut self) {
        if self.volumes.has(Perk::InForm) {
            self.build.fill_up();
        }
    }

    fn unspent(&self) -> u64 {
        self.editions.acclaim - self.build.spent()
    }

    fn acclaim_pay(&self) -> f64 {
        let each = ACCLAIM_PAY * self.owned.reviews() * self.gallery.effect(Set::Sky);
        (1.0 + each * self.editions.acclaim as f64) * self.volumes.pay()
    }

    /// Multiplies everything that anybody earns.
    fn all_pay(&self) -> f64 {
        self.acclaim_pay() * self.feats.pay() * self.gallery.effect(Set::Town)
    }

    /// Bots that the main counts before its first stop.
    fn pressure(&self) -> u32 {
        if self.feats.is_full(Sheet::Plumbing) {
            PRESSURE
        } else {
            0
        }
    }

    /// Places on the shopping list.
    fn slots(&self) -> usize {
        let more = if self.feats.is_full(Sheet::Thinking) {
            MORE_SLOTS
        } else {
            0
        };
        match self.owned.slots() {
            0 => 0,
            slots => slots + more,
        }
    }

    /// Multiplies what a board on the player's desk pays right now, whether the
    /// player or a helper finishes it.
    pub fn worth(&self, game: GameId) -> f64 {
        self.worth_now(game) * (1.0 + self.hooks.bonus)
    }

    fn worth_now(&self, game: GameId) -> f64 {
        if self.build.is_playing() {
            self.hand_pay(game)
        } else {
            let share = if self.build.has(Talent::Duet) {
                1.0
            } else {
                ALONE
            };
            // Focus waits for the player.
            share * self.hand_pay(game) / self.build.focus()
        }
    }

    /// Multiplies what a board solved by hand pays.
    fn hand_pay(&self, game: GameId) -> f64 {
        let faster = self.owned.pace(game) / Owned::default().pace(game);
        let help = 1.0 + from_each_bot(game) * f64::from(self.owned.crew(game)) * faster;
        let build = self.build.hand(game) * self.surge(game) * self.owned.practice();
        let main = self.main.pay(&self.owned, self.pressure())[game];
        let pictures = self.gallery.effect(Set::Odds);
        let twist = self.volumes.twist_pay(game);
        self.owned.pay(game) * self.all_pay() * help * build * main * pictures * twist
    }

    /// What a surge multiplies the pay of a game by, if there is one now.
    fn surge(&self, game: GameId) -> f64 {
        if self.power.is_surging(game) {
            // Luck can start one before the player can.
            self.owned.surge().max(SURGES[1])
        } else {
            1.0
        }
    }

    /// How the bots do without any Charge.
    fn plain_drive(&self) -> Drive {
        let main = self.main.pay(&self.owned, self.pressure());
        let pictures = self.gallery.effect(Set::Garden);
        let all = self.all_pay() * self.feats.bot_pay();
        Drive {
            pay: Each::new(|game| {
                let learnt = self.owned.example(game) * self.owned.reasoning(game);
                let twist = self.volumes.twist_pay(game);
                let hands = self.life.help(game);
                all * learnt * self.build.bots(game) * main[game] * pictures * twist * hands
            }),
            speed: Each::all(self.feats.hurry()),
            twisted: Each::new(|game| self.volumes.is_twisted(game)),
            boards: self.crew_boards(),
        }
    }

    /// The Charge that the snakes make in a second, before any plug takes some.
    fn made(&self) -> f64 {
        let rates = self.crews.rates(&self.owned, self.plain_drive());
        rates.earned.charge
    }

    /// The Charge that the player's own boards take in a second. They take none
    /// while the player is away.
    fn taken(&self) -> f64 {
        if self.power.has(Plug::Hand) {
            power::TAKE * self.made()
        } else {
            0.0
        }
    }

    /// How the bots do with the help of all Charge at work now.
    fn drive(&self) -> Drive {
        let mut drive = self.plain_drive();
        let mut left = 1.0;
        for game in GameId::ALL {
            if Plug::crew(game).is_some_and(|plug| self.power.has(plug)) {
                drive.speed[game] *= self.owned.voltage();
                left -= power::TAKE;
            }
            drive.pay[game] *= self.surge(game);
        }
        drive.pay[GameId::Snake] *= left;
        drive
    }

    fn rates(&self) -> Rates {
        self.crews.rates(&self.owned, self.drive())
    }

    /// Lets time pass until `now`, in milliseconds since 1970. After a long gap
    /// this returns what the bots did in the meantime.
    pub fn advance(&mut self, now: f64) -> Option<Absence> {
        let before = self.clock.replace(now).unwrap_or(now);
        // A clock that was set back must not take anything away.
        let seconds = ((now - before) / 1000.0).max(0.0);
        if seconds > AWAY {
            return Some(self.leave(seconds));
        }
        let drive = self.drive();
        let easel = self.gallery.easel().filter(|_| self.painting <= 0.0);
        self.painting = (self.painting - seconds).max(0.0);
        let (stock, rng) = (&mut self.stock, &mut self.rng);
        let worked = self
            .crews
            .work(seconds, &self.owned, drive, &easel, stock, rng);
        self.records.edition.by_bots += worked.earned;
        self.count(worked.earned);
        for game in GameId::ALL.into_iter().filter(|&game| worked.won[game]) {
            self.password.note(game);
        }
        if let Some(number) = worked.hung {
            self.hang(number);
        }
        self.power.pass(seconds);
        self.do_chores(seconds);
        self.react();
        self.play_on(seconds);
        self.watch(seconds);
        self.print_unseen();
        self.watch_hooks(seconds);
        self.host(seconds);
        self.take_stock();
        self.keep_in_form();
        None
    }

    /// Lets time pass while nobody is there.
    pub fn leave(&mut self, seconds: f64) -> Absence {
        // Nobody has been steering.
        self.snake.pause();
        self.records.edition.away += seconds;
        // Away bonuses, including Head Start and welcome hooks, use the
        // usual tools. No help is a rule for the visible desk only.
        let active = self.active.take();
        let absence = self.rest(seconds);
        self.sitting = 0.0;
        self.judge_absence(seconds, absence.worked);
        self.feats.welcome(seconds);
        self.lay_the_table(seconds);
        self.welcome(seconds);
        self.attend(active);
        self.take_stock();
        absence
    }

    /// Lets some seconds count for the player who is there.
    fn watch(&mut self, seconds: f64) {
        let tally = &mut self.records.edition;
        tally.open += seconds;
        tally.played += seconds.min(self.build.form.playing);
        self.sit(seconds);
        self.build.pass(seconds);
        self.feats.pass(seconds);
    }

    /// Sums up a long time in which the bots worked alone.
    pub fn rest(&mut self, seconds: f64) -> Absence {
        /// Short enough to follow changes in form, in seconds.
        const SLICE: f64 = 120.0;
        /// Two weeks. Whoever is away for longer shouldn't have to wait.
        const MOST: f64 = 10_080.0;
        // Keep the simulation bound even if the player has removed the
        // ordinary time limit.
        const ALWAYS: f64 = 1e9;
        let worked = seconds.min(self.night().unwrap_or(ALWAYS));
        let slices = (worked / SLICE).ceil().min(MOST);
        let slice = worked / slices.max(1.0);
        let mut total = Stock::default();
        let mut ore_used = 0.0;
        let mut bought = vec![];
        let first = self.editions.number;
        // Nobody is there to make use of it.
        self.power.pass(seconds);
        self.away = true;
        self.hooks.brought = Stock::default();
        for _ in 0..slices as u32 {
            let flow = self.rates().over(slice, self.stock.ore);
            self.records.edition.by_bots += flow.earned;
            self.earn(flow.earned);
            let used = Stock::ore(flow.ore_used);
            self.stock -= used;
            // Rounding must not leave a debt.
            self.stock = self.stock.map(|amount| amount.max(0.0));
            total += flow.earned;
            total -= used;
            ore_used += flow.ore_used;
            self.build.pass(slice);
            self.feats.pass(slice);
            bought.extend(self.do_chores(slice));
            self.print();
            self.watch_hooks(slice);
            self.host_alone(slice);
        }
        self.grow_alone(worked);
        self.away = false;
        total += self.hooks.brought;
        self.build.pass_idle(seconds - worked);
        self.keep_in_form();
        self.paint_alone(worked);
        Absence {
            seconds,
            worked,
            earned: total,
            ore_used,
            bought,
            editions: self.editions.number - first,
        }
    }

    /// Seconds that bots go on without the player.
    fn night(&self) -> Option<f64> {
        self.night_with(self.owned.night())
    }

    fn night_with(&self, seconds: f64) -> Option<f64> {
        (!self.gallery.has_all(Set::Sea))
            .then(|| (seconds + self.gallery.effect(Set::Sea)) * self.build.night())
    }

    /// Lets a bot finish the picture on the easel, if it had the time.
    fn paint_alone(&mut self, seconds: f64) {
        /// Moves for each square, more or less.
        const MOVES: f64 = 2.0;
        let Some((number, picture)) = self.gallery.easel() else {
            return;
        };
        let game = GameId::Nonogram;
        let moves = seconds * self.owned.pace(game) * f64::from(self.owned.crew(game).min(1));
        if moves >= MOVES * picture.cells.len() as f64 {
            self.hang(number);
        }
    }

    pub fn view(&self) -> View {
        let flow = self.rates().over(1.0, self.stock.ore);
        View {
            stock: self.stock,
            rates: Stock {
                ore: flow.earned.ore - flow.ore_used,
                charge: flow.earned.charge - self.taken(),
                ..flow.earned
            },
            ore_used: flow.ore_used,
            power: self.power_view(),
            queue: self.owned.has(Upgrade::Queue).then(|| QueueView {
                slots: self.slots(),
                upgrades: self.queue.clone(),
            }),
            offers: self.offers(),
            crews: CrewView {
                boards: self.crews.boards(self.owned.seeds()),
                orders: self.crews.orders,
            },
            solved: self.records.all().solved,
            hand_pay: Each::new(|game| self.hand_pay(game)),
            examples: Each::new(|game| self.owned.example(game)),
            build: BuildView {
                edition: self.editions.number,
                acclaim: self.editions.acclaim,
                unspent: self.unspent(),
                pending: self.editions.pending(),
                progress: self.progress(),
                refund: self.refund(),
                tools: self.tool_return(),
                talents: Talent::all()
                    .map(|talent| {
                        let known = self.build.has(talent);
                        let (price, group) = (talent.price(), talent.group());
                        let can_learn = self.build.can_learn(talent) && price <= self.unspent();
                        let switch = known && talent.can_rest();
                        TalentView {
                            talent,
                            group,
                            price,
                            known,
                            can_learn,
                            on: switch.then(|| self.build.uses(talent)),
                        }
                    })
                    .collect(),
                pay: self.acclaim_pay(),
                momentum: self.build.momentum(),
                form: self.build.form,
                coming: Upgrade::ALL
                    .into_iter()
                    .filter(|upgrade| upgrade.terms().edition == self.editions.number + 1)
                    .collect(),
            },
            night: self.night(),
            mines: self.mines_desk(),
            merge: self.merge_desk(),
            tower: self.tower_desk(),
            snake: self.snake_desk(),
            sudoku: self.sudoku_desk(),
            pipes: self.pipes_desk(),
            main: self.main.view(&self.owned, self.pressure()),
            nonogram: self.nonogram_desk(),
            arrows: self.arrows_desk(),
            password: self.password_view(),
            cracked: self.password.cracked,
            reversi: self.reversi_view(),
            life: self.life_view(),
            hooks: self.hooks.view(&self.reach()),
            gallery: self.gallery_view(),
            volume: self.volume_view(),
            opening: GameId::ALL.into_iter().find_map(|game| {
                let at = game.opens_at().filter(|_| !self.owned.is_open(game))?;
                Some(Opening { game, at })
            }),
            helping: Each::new(|game| self.helpers.on[game] && !self.manual(game)),
            risky: Each::new(|game| game.can_be_lost() && !self.is_steady()),
            next: self.next_boards(),
            bulk: self.bulk(),
            feats: self.feats.view(),
            news: self.news,
            controls: self.controls.clone(),
            paid: self.paid,
        }
    }

    pub fn records(&self) -> RecordsView {
        self.records.view(Bests {
            tile: self.merge.best,
            bites: self.snake.best(),
            signal: self.hooks.longest,
            cracked: self.password.cracked,
            outplayed: self.reversi.won,
            rematches: self.reversi.played,
            alive: self.life.best,
        })
    }

    fn gallery_view(&self) -> Option<GalleryView> {
        let begun = self.owned.is_open(GameId::Nonogram) || self.gallery.total() > 0;
        begun.then(|| {
            let price = self.picture_price();
            self.gallery
                .view(self.owned.pictures(), price, self.stock.plates)
        })
    }

    /// Nobody needs to know before the last game of the act is open.
    fn volume_view(&self) -> Option<VolumeView> {
        let known = self.volumes.number > 1 || self.owned.is_open(GameId::Nonogram);
        known.then(|| self.volumes.view(self.received()))
    }

    fn power_view(&self) -> Option<PowerView> {
        if !self.owned.has(Upgrade::Plug) {
            return None;
        }
        let made = self.made();
        Some(PowerView {
            sockets: self.owned.sockets(),
            voltage: self.owned.voltage(),
            plugged: Plug::ALL.map(|plug| self.power.has(plug)),
            balanced: self.is_balanced(),
            takes: power::TAKE,
            surge: self.owned.has(Upgrade::Surge).then(|| SurgeView {
                pay: self.owned.surge(),
                choices: Length::ALL.map(|length| {
                    let price = power::surge_price(length, made);
                    SurgeChoice {
                        length,
                        seconds: length.seconds(),
                        price,
                        affordable: self.stock.charge >= price,
                    }
                }),
                holds: power::HOLDS,
                running: Each::new(|game| {
                    let Surge { left, lasts } = self.power.surge(game);
                    let left = left.ceil();
                    Surge { left, lasts }
                }),
            }),
        })
    }

    pub fn mines_desk(&self) -> mines::MinesView {
        self.mines.view(&self.mines_tools())
    }

    pub fn merge_desk(&self) -> Option<MergeDesk> {
        self.owned.is_open(GameId::Merge).then(|| MergeDesk {
            board: {
                let mut board = self.merge.view(self.owned.seeds());
                if self.manual(GameId::Merge) {
                    board.undos = 0;
                    board.hammers = 0;
                    board.rescues = 0;
                }
                board
            },
            price: self.owned.board_price(),
        })
    }

    pub fn tower_desk(&self) -> Option<TowerDesk> {
        let manual = self.manual(GameId::Tower);
        let guide = !manual && self.owned.has(Upgrade::TowerGuide);
        self.owned.is_open(GameId::Tower).then(|| TowerDesk {
            board: {
                let mut board = self.tower.view();
                if manual {
                    board.loose = 0;
                    board.can_undo = false;
                }
                board
            },
            shortest: SHORTEST,
            tallest: self.owned.tallest(),
            hint: guide.then(|| self.tower.hint()).flatten(),
        })
    }

    pub fn sudoku_desk(&self) -> Option<sudoku::SudokuView> {
        let open = self.owned.is_open(GameId::Sudoku);
        open.then(|| self.sudoku.view(&self.sudoku_tools()))
    }

    pub fn pipes_desk(&self) -> Option<pipes::PipesView> {
        let open = self.owned.is_open(GameId::Pipes);
        open.then(|| self.pipes.view(self.pipes_tools()))
    }

    pub fn arrows_desk(&self) -> Option<arrows::ArrowsView> {
        let open = self.owned.is_open(GameId::Arrows);
        open.then(|| self.arrows.view(self.arrows_tools()))
    }

    pub fn nonogram_desk(&self) -> Option<nonogram::NonogramView> {
        let open = self.owned.is_open(GameId::Nonogram);
        open.then(|| {
            let mut board = self.nonogram.view();
            if self.manual(GameId::Nonogram) {
                board.erasers = 0;
                board.rollers = 0;
            }
            board
        })
    }

    pub fn snake_desk(&self) -> Option<SnakeDesk> {
        self.owned.is_open(GameId::Snake).then(|| {
            let fastest = self.snake_tools().fastest;
            let speeds = snake::Speed::ALL.into_iter();
            SnakeDesk {
                board: {
                    let mut board = self.snake.view();
                    if self.manual(GameId::Snake) {
                        board.brakes = 0;
                        board.skins = 0;
                    }
                    board
                },
                helped: self.snake_help(),
                paid: self.paid,
                speeds: speeds
                    .filter(|&speed| speed <= fastest)
                    .map(|speed| SpeedOffer {
                        speed,
                        pay: speed.pay(),
                    })
                    .collect(),
            }
        })
    }

    pub const fn paid(&self) -> Paid {
        self.paid
    }

    pub const fn feats(&self) -> &Feats {
        &self.feats
    }

    pub fn has(&self, upgrade: Upgrade) -> bool {
        self.owned.has(upgrade)
    }

    pub fn is_twisted(&self, game: GameId) -> bool {
        self.volumes.is_twisted(game)
    }

    pub fn offers(&self) -> Vec<Offer> {
        let on_offer = Upgrade::ALL
            .into_iter()
            .filter(|&upgrade| self.owned.is_on_offer(upgrade, self.editions.number));
        on_offer
            .map(|upgrade| {
                let level = self.owned.level(upgrade);
                let price = self.price(upgrade);
                let terms = upgrade.terms();
                let effect = |level| {
                    let base = Owned::effect(upgrade, level);
                    // Uptime is shown in effective hours. With the full set
                    // there is no longer a cap at either level.
                    if upgrade == Upgrade::Nights {
                        self.night_with(base * 3600.0).unwrap_or_default() / 3600.0
                    } else {
                        base
                    }
                };
                Offer {
                    upgrade,
                    level,
                    highest: upgrade.highest(self.room()),
                    tool: terms.tool,
                    known: level < self.known(upgrade),
                    price,
                    affordable: price.is_some_and(|price| self.stock.covers(price)),
                    now: effect(level),
                    next: effect(level + 1),
                }
            })
            .collect()
    }

    /// How far along the next point of acclaim is, from 0 to 1.
    fn progress(&self) -> f64 {
        let reached = (self.editions.acclaim + self.editions.pending()) as f64;
        let value = |points: f64| points.powi(3) * FIRST_ACCLAIM;
        let (from, to) = (value(reached), value(reached + 1.0));
        ((self.editions.lifetime - from) / (to - from)).clamp(0.0, 1.0)
    }

    pub fn is_valid(&self) -> bool {
        self.clock.is_none_or(f64::is_finite)
            && self.stock.is_valid()
            && self.owned.is_valid(self.editions.number, self.room())
            && self.crews.is_valid(&self.owned)
            && self.build.is_valid()
            && self.volumes.is_valid()
            && self.build.spent() <= self.editions.acclaim
            && self.editions.lifetime.is_finite()
            && self.editions.lifetime >= 0.0
            && self.mines.is_valid()
            && self.merge.is_valid()
            && self.tower.is_valid()
            && (!self.tower.solo || self.controls.no_help.games[GameId::Tower])
            && self.snake.is_valid()
            && self.sudoku.is_valid()
            && self.pipes.is_valid()
            && self.main.is_valid()
            && self.nonogram.is_valid()
            && self.arrows.is_valid()
            && self.password.is_valid()
            && self.reversi.is_valid()
            && self.life.is_valid()
            && self.hooks.is_valid()
            && self.gallery.is_valid()
            && self.power.is_valid(self.owned.sockets())
            && self.is_queue_valid()
            && self.settings.is_valid()
            && Controls::valid_bindings(&self.controls.bindings)
            && self.records.is_valid()
            && self.feats.is_valid()
            && (1..=save::VERSION).contains(&self.news)
            && self.helpers.due.iter().all(|due| (0.0..1.0).contains(due))
    }

    /// Adds to the stock without earning it. For tests.
    pub fn cheat(&mut self, amount: f64) {
        self.stock += Stock {
            ore: amount,
            alloy: amount,
            hours: amount,
            charge: amount,
            insight: amount,
            flow: amount,
            plates: amount,
            signals: amount,
        };
    }

    /// Restores what isn't saved. Call it once after loading.
    pub fn wake(&mut self) {
        self.hire();
        self.password.remember();
        // A new version of the game may have brought another one.
        self.open_games();
    }
}

/// Everything the interface needs to draw the game.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct View {
    pub stock: Stock,
    /// The change in stock each second from the bots, on average.
    pub rates: Stock,
    /// Ore that 2048 bots use each second. `rates` already has it taken off.
    pub ore_used: f64,
    pub offers: Vec<Offer>,
    pub crews: CrewView,
    /// Lifetime wins on the player's desk, in the order of [`GameId`].
    pub solved: Each<u32>,
    /// What hand-solved boards are multiplied by, in the order of [`GameId`].
    pub hand_pay: Each<f64>,
    /// What the player's tools multiply the pay of each game's bots by.
    pub examples: Each<f64>,
    pub build: BuildView,
    /// Seconds that bots work while the game is closed, or no limit.
    pub night: Option<f64>,
    pub mines: mines::MinesView,
    /// Missing until 2048 is open.
    pub merge: Option<MergeDesk>,
    /// Missing until the Tower of Hanoi is open.
    pub tower: Option<TowerDesk>,
    /// Missing until Snake is open.
    pub snake: Option<SnakeDesk>,
    /// Missing until Sudoku is open.
    pub sudoku: Option<sudoku::SudokuView>,
    /// Missing until Pipes is open.
    pub pipes: Option<pipes::PipesView>,
    /// Missing until there is a pipe to lay.
    pub main: Option<MainView>,
    /// Missing until Nonogram is open.
    pub nonogram: Option<nonogram::NonogramView>,
    /// Missing until Arrows is open.
    pub arrows: Option<arrows::ArrowsView>,
    /// Missing until there is a lock.
    pub password: Option<password::PasswordView>,
    /// Locks that have ever been opened, whether there is one now or not.
    pub cracked: u32,
    pub reversi: Option<reversi::ReversiView>,
    pub life: Option<life::LifeView>,
    /// Missing until there is a hook to write.
    pub hooks: Option<HooksView>,
    /// Missing until a picture hangs or could.
    pub gallery: Option<GalleryView>,
    /// Missing until a new volume is in sight.
    pub volume: Option<VolumeView>,
    /// The next game that opens by itself.
    pub opening: Option<Opening>,
    /// Whether each helper is switched on, in the order of [`GameId`].
    pub helping: Each<bool>,
    /// Whether losing a board of each game halves the streak.
    pub risky: Each<bool>,
    /// What the next board of each game is like.
    pub next: NextBoards,
    /// How many things on sale one press would buy. Missing until that is
    /// possible.
    pub bulk: Option<u32>,
    /// Missing until something can be plugged in.
    pub power: Option<PowerView>,
    /// Missing until there is a queue.
    pub queue: Option<QueueView>,
    pub feats: FeatsView,
    /// The version of the game whose news the player has read.
    pub news: u32,
    pub controls: Controls,
    pub paid: Paid,
}

/// A game that opens at some Acclaim.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Opening {
    pub game: GameId,
    pub at: u64,
}

/// What is bought as soon as there is enough for it.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct QueueView {
    /// How many things can wait at once.
    pub slots: usize,
    /// In the order in which they were chosen.
    pub upgrades: Vec<Upgrade>,
}

/// What is plugged in, and what more could be.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct PowerView {
    pub sockets: u32,
    /// Multiplies the speed of what is plugged in.
    pub voltage: f64,
    /// Whether each [`Plug`] is in, in their order.
    pub plugged: [bool; Plug::ALL.len()],
    /// Whether that is out of the player's hands.
    pub balanced: bool,
    /// The part of what the snakes make that each plug takes.
    pub takes: f64,
    /// Missing until surges are possible.
    pub surge: Option<SurgeView>,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct SurgeView {
    /// Multiplies what a game pays.
    pub pay: f64,
    /// From the shortest to the longest.
    pub choices: [SurgeChoice; 3],
    /// The most seconds that a game can have left.
    pub holds: f64,
    /// The surge of each game, in the order of [`GameId`]. What is left of it
    /// is rounded up to whole seconds.
    pub running: Each<Surge>,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct SurgeChoice {
    pub length: Length,
    pub seconds: f64,
    /// In Charge.
    pub price: f64,
    pub affordable: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    pub upgrade: Upgrade,
    pub level: u32,
    /// Missing if it can be bought without end.
    pub highest: Option<u32>,
    /// Whether it changes how a game is played, instead of raising a number.
    pub tool: bool,
    /// Whether it is cheap because an earlier edition had this level.
    pub known: bool,
    /// Missing at the highest level.
    pub price: Option<Stock>,
    pub affordable: bool,
    /// What the current level is worth, in the unit that suits the upgrade.
    pub now: f64,
    pub next: f64,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct CrewView {
    pub boards: CrewBoards,
    pub orders: Orders,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum ToolReturn {
    Discount,
    Free,
    Keep,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct Refund {
    pub points: u64,
    /// Whether skills can be unlearnt again in this edition.
    pub repeat: bool,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct BuildView {
    pub edition: u32,
    /// All acclaim ever received, spent or not.
    pub acclaim: u64,
    pub unspent: u64,
    /// Acclaim that a new edition would bring now.
    pub pending: u64,
    /// How far along the next point is, from 0 to 1.
    pub progress: f64,
    pub refund: Option<Refund>,
    /// What happens to tools when training a new edition.
    pub tools: ToolReturn,
    pub talents: Vec<TalentView>,
    /// Multiplies everything, thanks to acclaim.
    pub pay: f64,
    /// Multiplies what bots earn, thanks to running for long.
    pub momentum: f64,
    pub form: Form,
    /// What the next edition puts on sale for the first time.
    pub coming: Vec<Upgrade>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct TalentView {
    pub talent: Talent,
    /// Which part of the tree it is in. The first one is for everybody.
    pub group: usize,
    pub price: u64,
    pub known: bool,
    pub can_learn: bool,
    /// Whether it is switched on. Missing if there is no switch.
    pub on: Option<bool>,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct MergeDesk {
    pub board: merge::MergeView,
    /// Ore for a new board.
    pub price: f64,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct TowerDesk {
    pub board: tower::TowerView,
    pub shortest: u8,
    pub tallest: u8,
    /// The best next move, for players with a guide.
    pub hint: Option<Carry>,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct SnakeDesk {
    pub board: snake::SnakeView,
    /// Moves in a second, while a helper is making them.
    pub helped: Option<f64>,
    /// The same as in [`View`], since a snake is shown more often than the
    /// rest.
    pub paid: Paid,
    /// The speeds that the player may choose from, slowest first.
    pub speeds: Vec<SpeedOffer>,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct SpeedOffer {
    pub speed: snake::Speed,
    /// Multiplies what every bite pays.
    pub pay: f64,
}

#[cfg(test)]
mod tests {
    use mines::{Density, MinesMove, MinesSize};

    use super::*;
    use crate::mines::solver::Skill;

    const HOUR: f64 = 3_600_000.0;

    fn with_everything() -> Game {
        with_everything_of(1)
    }

    fn with_everything_of(edition: u32) -> Game {
        let mut game = Game::new(1);
        game.editions.number = edition;
        game.advance(0.0);
        game.cheat(1e12);
        while let Some(offer) = game.offers().iter().find(|offer| offer.level == 0) {
            game.act(Action::Buy(offer.upgrade)).unwrap();
        }
        game.stock = Stock::ore(1e5);
        game
    }

    /// Digs until the board is over, stepping on mines if `careless`.
    fn finish_board(game: &mut Game, careless: bool) {
        for cell in 0..64 {
            let mine = game.mines.is_mine(cell);
            if cell == 0 || mine == careless {
                game.act(Action::Mines(MinesMove::Dig { cell })).unwrap();
            }
        }
    }

    #[test]
    fn the_same_seed_and_actions_give_the_same_game() {
        let play = |seed| {
            let mut game = Game::new(seed);
            game.cheat(1e5);
            game.act(Action::Buy(Upgrade::MinesChord)).unwrap();
            game.act(Action::Buy(Upgrade::MinesCrew)).unwrap();
            game.act(Action::Mines(MinesMove::Dig { cell: 27 }))
                .unwrap();
            for second in 0..100 {
                game.advance(f64::from(second) * 1000.0);
            }
            game.view()
        };
        assert_eq!(play(1), play(1));
        assert_ne!(play(1), play(2));
    }

    #[test]
    fn bindings_travel_with_the_game_and_outlive_editions() {
        let mut game = Game::new(11);
        let keys = Action::read(r#"{"bind":[["left","h"],["mines.flag","r"]]}"#).unwrap();
        game.act(keys).unwrap();
        let chosen = game.view().controls;
        assert_eq!(chosen.bindings.len(), 2);
        let text = crate::save::write(&game).unwrap();
        let mut back = crate::save::read(&text).unwrap();
        back.clear();
        assert_eq!(back.view().controls, chosen);
        assert!(
            back.act(Action::Bind(vec![["left".into(), "x".repeat(65)]]))
                .is_err()
        );
        assert_eq!(back.view().controls, chosen);
        back.act(Action::Bind(vec![])).unwrap();
        assert_eq!(back.view().controls, Controls::default());
    }

    #[test]
    fn actions_use_the_json_shape_the_interface_sends() {
        for (text, action) in [
            (
                r#"{"mines":{"dig":{"cell":3}}}"#,
                Action::Mines(MinesMove::Dig { cell: 3 }),
            ),
            (r#"{"buy":"minesYield"}"#, Action::Buy(Upgrade::MinesYield)),
            (r#""publish""#, Action::Publish),
            (
                r#"{"plug":{"plug":"hand","on":true}}"#,
                Action::Plug {
                    plug: Plug::Hand,
                    on: true,
                },
            ),
        ] {
            assert_eq!(Action::read(text).unwrap(), action);
        }
    }

    fn plug(game: &mut Game, plug: Plug) {
        game.act(Action::Plug { plug, on: true }).unwrap();
    }

    #[test]
    fn a_plugged_in_crew_works_faster_for_a_quarter_of_the_charge() {
        let mut game = with_everything();
        // However little there is in stock, and however much the crew earns.
        game.stock = Stock::ore(1e9);
        let before = game.view();
        plug(&mut game, Plug::Merge);
        let after = game.view();
        let voltage = after.power.unwrap().voltage;
        assert!((after.rates.alloy / before.rates.alloy - voltage).abs() < 1e-9);
        assert_eq!(after.rates.hours, before.rates.hours);
        assert!((after.rates.charge / before.rates.charge - 0.75).abs() < 1e-9);
    }

    #[test]
    fn plugs_take_as_much_while_the_player_is_away() {
        let earned = |live: bool| {
            let mut game = with_everything();
            for _ in 0..13 {
                game.owned.add(Upgrade::SnakePace);
            }
            plug(&mut game, Plug::Tower);
            // Only the bots count here, and helpers don't work while away.
            game.helpers.on = Each::all(false);
            game.stock = Stock::default();
            game.advance(0.0);
            for second in 1..=4 * 3600 {
                if live || second == 4 * 3600 {
                    game.advance(f64::from(second) * 1000.0);
                }
            }
            game.stock.charge
        };
        let (live, away) = (earned(true), earned(false));
        assert!((away / live - 1.0).abs() < 0.05, "{away} {live}");
    }

    #[test]
    fn boards_that_are_plugged_in_pay_more_and_take_charge_only_while_there() {
        let mut game = with_everything();
        game.build.moved();
        let before = game.view().rates.charge;
        plug(&mut game, Plug::Hand);
        assert!((game.view().rates.charge / before - 0.75).abs() < 1e-9);
        game.stock = Stock::default();
        game.pay(Stock::hours(100.0) + Stock::charge(50.0));
        let voltage = game.owned.voltage();
        assert_eq!(
            game.stock,
            Stock::hours(100.0 * voltage) + Stock::charge(50.0)
        );
        game.helpers.on = Each::all(false);
        game.play_on(4.0);
        assert!((game.stock.charge - (50.0 - before)).abs() < 1e-9);
        game.stock = Stock::default();
        assert!((game.rest(1000.0).earned.charge / (1000.0 * before) - 1.0).abs() < 1e-9);
    }

    #[test]
    fn a_surge_makes_one_game_pay_more_for_a_while() {
        let mut game = with_everything();
        game.stock = Stock::ore(1e9);
        let surge = |game: GameId| Action::Surge {
            game,
            length: Length::Medium,
        };
        assert_eq!(game.act(surge(GameId::Tower)), Err(MoveError::TooExpensive));
        game.stock += Stock::charge(1e6);
        assert_eq!(game.act(surge(GameId::Snake)), Err(MoveError::NotNow));
        let feats = game.feats.clone();
        let before = game.view();
        game.act(surge(GameId::Tower)).unwrap();
        // It also earned some stamps.
        game.feats = feats;
        let during = game.view();
        assert!((during.rates.hours / before.rates.hours - 3.0).abs() < 1e-9);
        assert_eq!(during.rates.alloy, before.rates.alloy);
        assert_eq!(during.rates.charge, before.rates.charge);
        assert!(
            (during.hand_pay[GameId::Tower] / before.hand_pay[GameId::Tower] - 3.0).abs() < 1e-9
        );
        assert_eq!(
            during.hand_pay[GameId::Mines],
            before.hand_pay[GameId::Mines]
        );
        let price = before.power.unwrap().surge.unwrap().choices[1].price;
        assert_eq!(during.stock.charge, 1e6 - price);
        for second in 1..=61 {
            game.advance(f64::from(second) * 1000.0);
        }
        let running = game.view().power.unwrap().surge.unwrap().running;
        assert_eq!(running.map(|surge| surge.left), Each::all(0.0));
    }

    #[test]
    fn surges_cost_the_same_however_many_bots_the_other_games_have() {
        let price = |game: &Game| game.view().power.unwrap().surge.unwrap().choices[0].price;
        let mut game = with_everything();
        let before = price(&game);
        for upgrade in [Upgrade::MinesCrew, Upgrade::MergeYield, Upgrade::TowerPace] {
            game.owned.add(upgrade);
        }
        game.hire();
        plug(&mut game, Plug::Merge);
        assert_eq!(price(&game), before);
        for _ in 0..10 {
            game.owned.add(Upgrade::SnakeYield);
        }
        assert!(price(&game) > before);
    }

    #[test]
    fn a_new_edition_has_nothing_plugged_in() {
        let mut game = with_everything();
        plug(&mut game, Plug::Mines);
        game.editions.lifetime = 1e12;
        game.act(Action::Publish).unwrap();
        assert!(game.is_valid() && game.view().power.is_none());
        let nothing = Action::Plug {
            plug: Plug::Mines,
            on: true,
        };
        assert_eq!(game.act(nothing), Err(MoveError::NotNow));
    }

    #[test]
    fn a_first_board_pays_at_once_and_buys_a_first_upgrade() {
        let mut game = Game::new(4);
        finish_board(&mut game, false);
        let earned = Stock::ore(54.0 * 4.0);
        assert_eq!((game.stock, game.paid.earned), (earned, earned));
        game.act(Action::Buy(Upgrade::MinesYield)).unwrap();
        let price = Upgrade::MinesYield.price(0, 0, 0).unwrap();
        assert_eq!(game.stock.ore, earned.ore - price.ore);
        assert_eq!(
            game.act(Action::Buy(Upgrade::MinesCrew)),
            Err(MoveError::NotNow)
        );
        game.act(Action::Buy(Upgrade::MinesChord)).ok();
        let size = MinesSize::Medium;
        assert_eq!(
            game.act(Action::Mines(MinesMove::New {
                size,
                density: Density::Usual
            })),
            Err(MoveError::NotNow),
            "larger boards have to be earned"
        );
    }

    #[test]
    fn a_mine_costs_only_the_haul() {
        let mut game = Game::new(4);
        for tool in [
            Upgrade::MinesChord,
            Upgrade::MinesFlags,
            Upgrade::MinesChain,
        ] {
            game.owned.add(tool);
        }
        game.cheat(100.0);
        finish_board(&mut game, false);
        assert_eq!(game.view().mines.haul, 54.0 * 4.0);
        assert_eq!(game.stock.ore, 100.0, "a haul isn't safe yet");
        let size = MinesSize::Small;
        game.act(Action::Mines(MinesMove::New {
            size,
            density: Density::Usual,
        }))
        .unwrap();
        finish_board(&mut game, true);
        assert_eq!(game.view().mines.haul, 0.0);
        assert!(game.stock.ore > 100.0);
    }

    #[test]
    fn view_counts_desk_wins_across_versions_and_generations() {
        let mut game = Game::new(1);
        game.win(GameId::Mines);
        game.records.finish_edition(1, 100);
        game.records.finish_volume(1, 100);
        game.win(GameId::Mines);
        game.records.finish_edition(1, 100);
        game.win(GameId::Tower);
        let solved = game.view().solved;
        assert_eq!(solved[GameId::Mines], 2);
        assert_eq!(solved[GameId::Tower], 1);
        assert_eq!(solved[GameId::Merge], 0);
    }

    #[test]
    fn no_help_only_blocks_moves_on_the_visible_desk() {
        let mut game = with_everything_of(5);
        let board = PlayerBoard::Game(GameId::Tower);
        let enable = Action::NoHelp { board, on: true };
        assert_eq!(game.act(enable.clone()), Err(MoveError::NotNow));
        game.act(Action::Attend { board: Some(board) }).unwrap();
        game.act(enable).unwrap();
        let first = game.tower_desk().unwrap();
        assert_eq!(first.hint, None);
        assert_eq!(first.board.loose, 0);
        assert_eq!(first.board.grip, 1);
        assert_eq!(first.board.pegs.len(), 4);
        let Carry { from, to } = game.tower.hint().unwrap();
        let push = tower::TowerMove::Force { from, to };
        assert_eq!(game.act(Action::Tower(push)), Err(MoveError::NotNow));
        game.act(Action::Tower(tower::TowerMove::Carry { from, to }))
            .unwrap();
        let before = game.tower_desk().unwrap();
        assert!(!before.board.can_undo);
        assert_eq!(
            game.act(Action::Tower(tower::TowerMove::Undo)),
            Err(MoveError::NotNow)
        );
        assert!(!game.help_once(GameId::Tower));
        assert!(!game.solve_on(GameId::Tower));
        assert!(!game.view().helping[GameId::Tower]);
        assert!(game.helper(GameId::Mines) > 0.0);
        game.play_on(10.0);
        assert_eq!(game.tower_desk().unwrap(), before);
        assert!(game.tower.solo);
        game.act(Action::Attend {
            board: Some(PlayerBoard::Game(GameId::Mines)),
        })
        .unwrap();
        assert!(!game.tower.solo);
        assert!(game.help_once(GameId::Tower));
        assert!(game.tower_desk().unwrap().hint.is_some());
        game.set_up(6);
        assert!(game.tower.tower.grip > 1);
        game.help_once(GameId::Tower);
        let position = game.tower.tower.pegs.clone();
        game.attend(Some(board));
        assert_eq!(game.tower.tower.pegs, position);
        assert_eq!(game.tower.tower.grip, 1);
        assert!(!game.tower.solo);
        game.set_up(7);
        assert!(game.tower.solo);
        game.attend(None);
        assert!(!game.tower.solo);
        assert!(game.help_once(GameId::Tower));
        assert!(game.is_valid());
    }

    #[test]
    fn no_help_preserves_the_previous_autoplay_choice() {
        let mut game = with_everything();
        for id in GameId::ALL {
            if let Some(desk) = id.desk() {
                game.owned.raise(desk, 1);
            }
            let board = PlayerBoard::Game(id);
            game.attend(Some(board));
            let help = Action::Help {
                game: id,
                on: false,
            };
            game.act(help.clone()).unwrap();
            game.set_no_help(board, true).unwrap();
            assert!(game.manual(id));
            assert!(!game.help_once(id));
            assert_eq!(game.act(help), Err(MoveError::NotNow));
            game.set_no_help(board, false).unwrap();
            assert!(!game.manual(id));
            assert!(!game.helpers.on[id]);
        }
    }

    #[test]
    fn helpers_finish_boards_while_the_player_watches() {
        let mut game = with_everything();
        // Some boards need more than one number at a time.
        while game.owned.mines_skill() < Skill::Pairs {
            game.owned.add(Upgrade::MinesLogic);
        }
        game.cheat(1e6);
        for second in 0..3600 {
            game.advance(f64::from(second) * 1000.0);
        }
        let view = game.view();
        assert_eq!(view.mines.solved, 1, "it stops at the end of a board");
        assert!(view.tower.unwrap().board.done);
        assert!(view.merge.unwrap().board.stuck);
        assert!(view.snake.unwrap().board.status.is_over());

        // Later editions sell what lays out the next one.
        game.editions.number = 5;
        for next in [
            Upgrade::MinesNext,
            Upgrade::MergeNext,
            Upgrade::TowerNext,
            Upgrade::SnakeNext,
        ] {
            game.cheat(1e12);
            game.act(Action::Buy(next)).unwrap();
        }
        for second in 3600..7200 {
            game.advance(f64::from(second) * 1000.0);
        }
        let view = game.view();
        assert!(view.mines.solved > 5, "{}", view.mines.solved);
        assert!(view.tower.unwrap().board.solved > 50);
        assert!(view.merge.unwrap().board.number > 1);
        assert!(view.snake.unwrap().board.number > 2);
        assert!(game.is_valid());
    }

    #[test]
    fn a_helper_can_be_switched_off() {
        let mut game = with_everything();
        for id in GameId::ALL {
            let help = Action::Help {
                game: id,
                on: false,
            };
            game.act(help).unwrap();
            assert!(!game.view().helping[id]);
        }
        let before = game.view();
        for second in 0..60 {
            game.advance(f64::from(second) * 1000.0);
        }
        let after = game.view();
        assert_eq!(after.mines, before.mines);
        assert_eq!(after.merge, before.merge);
        assert_eq!(after.tower, before.tower);
        assert_eq!(after.snake, before.snake);
    }

    #[test]
    fn bots_work_through_the_night_and_then_stop() {
        let mut game = with_everything();
        assert_eq!(game.advance(1000.0), None);
        let absence = game.advance(100.0 * HOUR).unwrap();
        assert_eq!(absence.worked, 8.0 * 3600.0, "one level of nights");
        assert!(absence.earned.alloy > 0.0 && absence.earned.hours > 0.0);
        assert!(absence.ore_used > 0.0);
        let stock = game.stock;
        game.advance(100.0 * HOUR);
        assert_eq!(game.stock, stock);
    }

    #[test]
    fn a_snake_waits_while_nobody_is_there() {
        let mut game = Game::new(1);
        game.advance(0.0);
        for upgrade in [Upgrade::TowerDesk, Upgrade::SnakeDesk] {
            game.owned.add(upgrade);
        }
        game.snake
            .get_ready(&game.owned.snake_tools(), &mut game.rng);
        let turn = snake::SnakeMove::Turn {
            direction: Direction::Up,
        };
        game.act(Action::Snake(turn)).unwrap();
        game.advance(510.0);
        let moves = |game: &Game| game.view().snake.unwrap().board.moves;
        assert_eq!((moves(&game), game.next_step().is_some()), (3, true));
        game.advance(100_000.0);
        assert_eq!((moves(&game), game.next_step()), (3, None));
    }

    #[test]
    fn it_is_known_when_the_helper_moves_the_snake() {
        let mut game = Game::new(1);
        for upgrade in [Upgrade::TowerDesk, Upgrade::SnakeDesk, Upgrade::SnakeHelper] {
            game.owned.add(upgrade);
        }
        game.snake
            .get_ready(&game.owned.snake_tools(), &mut game.rng);
        let moves = |game: &Game| game.snake_desk().unwrap().board.moves;
        for step in 1..=3 {
            let wait = game.next_step().unwrap();
            assert!((wait - 1.0).abs() < 1e-5, "one move in a second");
            game.play_on(wait - 1e-6);
            assert_eq!(moves(&game), step - 1);
            game.play_on(2e-6);
            assert_eq!(moves(&game), step);
        }
        let help = |on| Action::Help {
            game: GameId::Snake,
            on,
        };
        game.act(help(false)).unwrap();
        assert_eq!(game.next_step(), None);
        assert_eq!(game.snake_desk().unwrap().helped, None);
    }

    #[test]
    fn a_clock_set_back_takes_nothing_away() {
        let mut game = with_everything();
        game.advance(10.0 * HOUR);
        let stock = game.stock;
        assert_eq!(game.advance(5.0 * HOUR), None);
        assert_eq!(game.stock, stock);
        game.advance(5.0 * HOUR + 10_000.0);
        assert!(game.stock.hours >= stock.hours);
    }

    #[test]
    fn a_new_edition_trades_everything_for_acclaim() {
        let mut game = with_everything();
        assert_eq!(game.act(Action::Publish), Err(MoveError::NotNow));
        game.earn(Stock::ore(65.0 * FIRST_ACCLAIM));
        assert_eq!(game.view().build.pending, 4);
        game.act(Action::Publish).unwrap();
        let view = game.view();
        assert_eq!((view.build.acclaim, view.build.pending), (4, 0));
        assert_eq!(view.stock, Stock::default());
        assert_eq!((view.merge, view.tower), (None, None));
        assert_eq!(view.snake, None);
        assert_eq!(view.hand_pay, Each::all(1.2));
        assert_eq!(game.act(Action::Publish), Err(MoveError::NotNow));
        let price = |upgrade: Upgrade| {
            let offers = view.offers.iter();
            let offer = offers.clone().find(|offer| offer.upgrade == upgrade);
            offer.unwrap().price.unwrap()
        };
        let full = |upgrade: Upgrade| upgrade.price(0, 0, 0).unwrap();
        let chord = price(Upgrade::MinesChord);
        assert!(chord.ore <= full(Upgrade::MinesChord).ore / 9.0);
        assert_eq!(price(Upgrade::MinesYield), full(Upgrade::MinesYield));
    }

    /// Finishes as many volumes as there are perks, up to one with some twist.
    fn turn(game: &mut Game, perks: &[Perk], twist: GameId) {
        for (at, &perk) in perks.iter().enumerate() {
            game.editions.acclaim = game.volumes.needs();
            let mut others = GameId::ALL.into_iter().filter(|&other| other != twist);
            let twist = if at + 1 == perks.len() {
                Some(twist)
            } else {
                others.find(|&other| game.volumes.can_twist(Some(other)))
            };
            let perk = Some(perk);
            game.act(Action::Volume { perk, twist }).unwrap();
            assert!(game.is_valid(), "{perk:?}");
        }
    }

    #[test]
    fn a_new_volume_keeps_only_the_pictures() {
        let mut game = with_everything();
        game.editions.acclaim = game.volumes.needs() - 1;
        game.open_games();
        let (perk, twist) = (Some(Perk::Renown), Some(GameId::Mines));
        let next = || Action::Volume { perk, twist };
        assert_eq!(game.act(next()), Err(MoveError::NotNow));
        game.editions.acclaim += 1;
        game.act(Action::Learn(Talent::Streak)).unwrap();
        game.gallery.set_up(Set::Garden);
        assert!(game.gallery.hang(game.gallery.waiting().unwrap()));
        let nothing = Action::Volume { perk: None, twist };
        assert_eq!(game.act(nothing), Err(MoveError::NotNow));
        assert!(game.view().volume.unwrap().ready);
        game.act(next()).unwrap();

        let view = game.view();
        assert_eq!((view.build.edition, view.build.acclaim), (1, 0));
        assert!(view.build.talents.iter().all(|talent| !talent.known));
        assert!(view.offers.iter().all(|offer| !offer.known));
        assert_eq!(view.stock, Stock::default());
        assert!(view.merge.is_none() && view.nonogram.is_none());
        assert_eq!(game.gallery.count(Set::Garden), 1);
        let volume = view.volume.unwrap();
        assert_eq!((volume.number, volume.twisted), (2, vec![GameId::Mines]));
        assert_eq!(volume.perks, [Perk::Renown]);
        assert!(view.hand_pay[GameId::Mines] > 2.0 * view.hand_pay[GameId::Tower]);
        assert_eq!(game.act(next()), Err(MoveError::NotNow));

        game.editions.acclaim = game.volumes.needs();
        let perk = Some(Perk::Guild);
        assert_eq!(
            game.act(Action::Volume { perk, twist }),
            Err(MoveError::NotNow)
        );
        let twist = Some(GameId::Snake);
        game.act(Action::Volume { perk, twist }).unwrap();
        assert!(game.is_twisted(GameId::Mines) && game.is_twisted(GameId::Snake));
    }

    #[test]
    fn each_twist_reaches_the_board_and_the_bots() {
        for twist in GameId::ALL {
            let mut game = Game::new(5);
            // Arrows isn't there yet the first time.
            turn(&mut game, &[Perk::OpenDoors, Perk::Guild], twist);
            while let Some(offer) = game.offers().iter().find(|offer| offer.level == 0) {
                game.cheat(1e24);
                game.act(Action::Buy(offer.upgrade)).unwrap();
            }
            for second in 0..60 {
                game.advance(f64::from(second) * 1000.0);
            }
            assert!(game.is_valid(), "{twist:?}");
            let view = game.view();
            assert_eq!(view.tower.unwrap().board.near, twist == GameId::Tower);
            let missing = view.nonogram.unwrap().clues.contains(&None);
            assert_eq!(missing, twist == GameId::Nonogram);
            let tied = |arrow: &arrows::ArrowView| arrow.tied.is_some();
            let tied = view.arrows.unwrap().arrows.iter().any(tied);
            assert_eq!(tied, twist == GameId::Arrows);
            let text = serde_json::to_string(&game).unwrap();
            let again: Game = serde_json::from_str(&text).unwrap();
            assert!(again.is_valid(), "{twist:?}");
        }
    }

    #[test]
    fn tools_stay_for_whoever_keeps_them() {
        let mut game = Game::new(2);
        assert_eq!(game.view().build.tools, ToolReturn::Discount);
        turn(&mut game, &[Perk::Keepsakes], GameId::Snake);
        assert_eq!(game.view().build.tools, ToolReturn::Keep);
        game.cheat(1e5);
        for upgrade in [
            Upgrade::MinesYield,
            Upgrade::MinesChord,
            Upgrade::MinesFlags,
        ] {
            game.act(Action::Buy(upgrade)).unwrap();
        }
        game.editions.lifetime = 1e12;
        game.act(Action::Publish).unwrap();
        assert!(game.is_valid());
        assert!(game.owned.has(Upgrade::MinesFlags));
        assert!(!game.owned.has(Upgrade::MinesYield));
    }

    #[test]
    fn open_doors_and_masters_make_for_a_quick_start() {
        let mut game = Game::new(2);
        turn(&mut game, &[Perk::OpenDoors, Perk::Masters], GameId::Pipes);
        assert!(GameId::ALL.iter().all(|&open| game.owned.is_open(open)));
        assert_eq!(game.view().opening, None);
        assert!(game.view().merge.unwrap().board.tiles.len() > 1);
        game.cheat(1e14);
        let crew = Upgrade::SudokuCrew;
        while !game.owned.has(crew) {
            game.act(Action::Buy(crew)).unwrap();
        }
        assert_eq!(game.owned.sudoku_skill(), sudoku::solver::Technique::Wings);
        assert!(game.is_valid());
    }

    #[test]
    fn the_other_perks_change_what_they_say() {
        let mut game = with_everything();
        let room = game.room();
        turn(&mut game, &[Perk::Guild, Perk::Renown], GameId::Merge);
        assert_eq!(game.room(), room + 4);
        game.earn(Stock::ore(FIRST_ACCLAIM * 1.01));
        assert_eq!(game.view().build.pending, 2);
        turn(&mut game, &[Perk::InForm], GameId::Tower);
        let form = game.view().build.form;
        assert!(form.focus > 0.0 && form.momentum > 0.0);
        game.advance(0.0);
        game.advance(HOUR);
        assert_eq!(game.view().build.form, form);
    }

    #[test]
    fn sudoku_opens_by_itself_once_there_is_enough_acclaim() {
        use sudoku::SudokuMove;
        let write = Action::Sudoku(SudokuMove::Write { cell: 0, digit: 1 });
        let mut game = Game::new(3);
        assert_eq!(game.act(write), Err(MoveError::NotNow));
        for (edition, acclaim) in [(2, 499_u64), (3, 500)] {
            game.editions.lifetime = (acclaim as f64 + 0.5).powi(3) * FIRST_ACCLAIM;
            assert_eq!(game.view().opening.map(|next| next.at), Some(500));
            game.act(Action::Publish).unwrap();
            let view = game.view();
            assert_eq!((view.build.edition, view.build.acclaim), (edition, acclaim));
            assert_eq!(view.sudoku.is_some(), acclaim >= 500);
        }
        let view = game.view();
        assert_eq!(view.sudoku.map(|desk| desk.digits.len()), Some(16));
        assert!(
            view.offers
                .iter()
                .all(|offer| offer.upgrade != Upgrade::SudokuDesk)
        );
        assert!(game.is_valid());
    }

    #[test]
    fn research_reaches_every_game() {
        let mut game = Game::new(5);
        game.cheat(1e12);
        game.editions.acclaim = 1000;
        game.open_games();
        for upgrade in [
            Upgrade::MinesChord,
            Upgrade::MinesCrew,
            Upgrade::SudokuMarks,
            Upgrade::SudokuLast,
            Upgrade::SudokuGrids,
        ] {
            game.act(Action::Buy(upgrade)).unwrap();
        }
        let before = game.view();
        let ways = [
            (Upgrade::StudyLines, 1),
            (Upgrade::StudyShifts, 1),
            (Upgrade::StudyPairs, 1),
            (Upgrade::StudyReviews, 2),
            (Upgrade::StudyPractice, 1),
        ];
        for (upgrade, level) in ways {
            for _ in 0..level {
                game.owned.add(upgrade);
            }
        }
        let after = game.view();
        let acclaim = (1.0 + 0.1 * 1000.0) / (1.0 + 0.05 * 1000.0);
        let bots = after.rates.ore / before.rates.ore;
        assert!((bots / (4.0 * 1.25 * acclaim) - 1.0).abs() < 1e-9, "{bots}");
        let hand = after.hand_pay[GameId::Merge] / before.hand_pay[GameId::Merge];
        assert!((hand / (2.0 * acclaim) - 1.0).abs() < 1e-9, "{hand}");

        let crew = |game: &Game| {
            let mut offers = game.offers().into_iter();
            offers
                .find(|offer| offer.upgrade == Upgrade::MinesCrew)
                .unwrap()
                .highest
        };
        assert_eq!(crew(&game), Some(8));
        game.owned.add(Upgrade::StudyOffices);
        assert_eq!(crew(&game), Some(10));
        for _ in 1..10 {
            game.owned.add(Upgrade::MinesCrew);
        }
        game.hire();
        assert!(game.is_valid());
    }

    #[test]
    fn the_main_carries_what_bots_do_to_the_games_after_them() {
        let mut game = Game::new(5);
        game.cheat(1e12);
        game.editions.acclaim = 200_000;
        game.open_games();
        let lay = |game: GameId, at: Option<usize>| Action::Lay { game, at };
        assert_eq!(
            game.act(lay(GameId::Mines, Some(0))),
            Err(MoveError::NotNow)
        );
        for upgrade in [
            Upgrade::MergeDesk,
            Upgrade::MinesCrew,
            Upgrade::MinesCrew,
            Upgrade::MergeCrew,
            Upgrade::PipesTurn,
            Upgrade::PipesSnug,
            Upgrade::PipesWorks,
        ] {
            game.owned.add(upgrade);
        }
        game.hire();
        let before = game.view();
        assert_eq!(before.main, None);
        game.act(Action::Buy(Upgrade::Main)).unwrap();
        // It also earned some stamps.
        game.feats = Feats::default();
        let after = game.view();
        let stops = after.main.unwrap().stops;
        let games: Vec<GameId> = stops.iter().map(|stop| stop.game).collect();
        assert_eq!(games, [GameId::Sudoku, GameId::Mines, GameId::Merge]);
        assert_eq!(stops[2].upstream, 2);
        for (gain, name) in [
            (after.rates.alloy / before.rates.alloy, "bots"),
            (
                after.hand_pay[GameId::Merge] / before.hand_pay[GameId::Merge],
                "hand",
            ),
        ] {
            assert!((gain - stops[2].pay).abs() < 1e-9, "{name} {gain}");
        }
        assert!((after.rates.ore / before.rates.ore - 1.0).abs() < 0.2);

        game.act(lay(GameId::Merge, Some(0))).unwrap();
        let view = game.view().main.unwrap();
        assert_eq!(
            (view.stops[0].game, view.stops[2].upstream),
            (GameId::Merge, 1)
        );
        assert_eq!(
            game.act(lay(GameId::Pipes, Some(0))),
            Err(MoveError::NotNow)
        );
        game.act(lay(GameId::Merge, None)).unwrap();
        game.act(lay(GameId::Pipes, Some(0))).unwrap();
        assert!(game.main.is_valid());
    }

    /// A rich game with every desk open.
    fn wealthy() -> Game {
        let mut game = Game::new(5);
        game.cheat(1e15);
        game.editions.acclaim = 20_000_000;
        game.open_games();
        for upgrade in [Upgrade::MinesCrew, Upgrade::MergeDesk, Upgrade::MergeCrew] {
            game.owned.add(upgrade);
        }
        game.owned.fill_gaps();
        game.hire();
        game
    }

    fn hang_all(game: &mut Game, set: Set) {
        while !game.gallery.has_all(set) {
            game.gallery.set_up(set);
            game.hang(game.gallery.waiting().unwrap());
        }
    }

    #[test]
    fn a_picture_is_bought_solved_and_kept_for_good() {
        let mut game = wealthy();
        game.act(Action::Frame(Set::Garden)).unwrap_err();
        let plates = game.stock.plates;
        let before = game.view();
        game.act(Action::Frame(Set::Odds)).unwrap();
        assert!(game.stock.plates < plates);
        game.act(Action::Frame(Set::Odds)).unwrap_err();

        let size = nonogram::NonogramSize::Small;
        game.act(Action::Nonogram(nonogram::NonogramMove::New { size }))
            .unwrap();
        let picture = game.gallery.easel().unwrap().1;
        for cell in (0..25).filter(|&cell| picture.cells[cell]) {
            game.act(Action::Nonogram(nonogram::NonogramMove::Fill { cell }))
                .unwrap();
        }
        // It also earned some stamps.
        game.feats = Feats::default();
        let after = game.view();
        assert_eq!(after.gallery.as_ref().unwrap().sets[0].pictures.len(), 1);
        let gain = |game: GameId| after.hand_pay[game] / before.hand_pay[game];
        assert!((gain(GameId::Merge) - 1.25).abs() < 1e-9);
        assert!((after.rates.alloy - before.rates.alloy).abs() < 1e-9);

        game.editions.lifetime = 1e30;
        game.act(Action::Publish).unwrap();
        assert_eq!(game.gallery.total(), 1);
    }

    #[test]
    fn bots_paint_the_picture_on_the_easel() {
        let mut game = wealthy();
        game.owned.add(Upgrade::NonogramCrew);
        game.hire();
        game.act(Action::Frame(Set::Odds)).unwrap();
        game.advance(0.0);
        for second in 1..300 {
            game.advance(1000.0 * f64::from(second));
        }
        assert_eq!(game.gallery.total(), 1);
        // Also while the player is away.
        game.act(Action::Frame(Set::Odds)).unwrap();
        game.rest(3600.0);
        assert_eq!(game.gallery.total(), 2);
    }

    #[test]
    fn bots_leave_the_picture_to_a_player_who_paints() {
        let mut game = wealthy();
        for _ in 0..4 {
            game.owned.add(Upgrade::NonogramCrew);
        }
        game.hire();
        let size = nonogram::NonogramSize::Small;
        let new = Action::Nonogram(nonogram::NonogramMove::New { size });
        let cross = Action::Nonogram(nonogram::NonogramMove::Cross { cell: 0 });
        game.act(new.clone()).unwrap();
        game.advance(0.0);
        game.act(Action::Frame(Set::Odds)).unwrap();
        let mut now = 0;
        let mut pass = |game: &mut Game, seconds: u32| {
            for _ in 0..seconds {
                now += 1;
                game.advance(1000.0 * f64::from(now));
            }
        };
        // Thinks for a while before every move, and still finds it there.
        for _ in 0..12 {
            pass(&mut game, 50);
            game.act(cross.clone()).unwrap();
        }
        assert_eq!(
            (game.nonogram.view().easel, game.gallery.total()),
            (None, 0)
        );
        game.act(new).unwrap();
        assert_eq!(game.nonogram.view().easel, Some(0));
        // Nobody has to finish it alone.
        pass(&mut game, 600);
        assert_eq!(game.gallery.total(), 1);
    }

    /// Tries some move in a game, as somebody who has no idea. Says whether it
    /// was possible.
    fn fumble(game: &mut Game, id: GameId, rng: &mut Rng) -> bool {
        let direction = Direction::ALL[rng.below(4) as usize];
        let (cell, digit) = (rng.below(16) as usize, 1 + rng.below(4) as u8);
        let (from, to) = (rng.below(3) as u8, rng.below(3) as u8);
        let again = rng.below(30) == 0;
        let action = match id {
            GameId::Mines if again => Action::Mines(MinesMove::New {
                size: MinesSize::Small,
                density: Density::default(),
            }),
            GameId::Mines => Action::Mines(MinesMove::Dig { cell }),
            GameId::Merge if again => Action::Merge(merge::MergeMove::New),
            GameId::Merge => Action::Merge(merge::MergeMove::Slide { direction }),
            GameId::Tower if again => Action::Tower(tower::TowerMove::New { disks: SHORTEST }),
            GameId::Tower => Action::Tower(tower::TowerMove::Carry { from, to }),
            GameId::Snake if again => Action::Snake(snake::SnakeMove::New),
            GameId::Snake => Action::Snake(snake::SnakeMove::Turn { direction }),
            GameId::Sudoku if again => Action::Sudoku(sudoku::SudokuMove::New {
                size: sudoku::rules::SudokuSize::Small,
                grade: sudoku::solver::Technique::default(),
            }),
            GameId::Sudoku => Action::Sudoku(sudoku::SudokuMove::Write { cell, digit }),
            GameId::Pipes if again => Action::Pipes(pipes::PipesMove::New {
                size: pipes::PipesSize::Small,
            }),
            GameId::Pipes => Action::Pipes(pipes::PipesMove::Turn { cell, left: false }),
            GameId::Nonogram if again => Action::Nonogram(nonogram::NonogramMove::New {
                size: nonogram::NonogramSize::Small,
            }),
            GameId::Nonogram => Action::Nonogram(nonogram::NonogramMove::Fill { cell }),
            GameId::Arrows if again => Action::Arrows(arrows::ArrowsMove::New {
                size: arrows::ArrowsSize::Small,
            }),
            GameId::Arrows => Action::Arrows(arrows::ArrowsMove::Launch { cell }),
        };
        game.act(action).is_ok()
    }

    #[test]
    fn the_streak_only_suffers_where_the_player_is_told_so() {
        for id in GameId::ALL {
            let (mut game, mut rng) = (wealthy(), Rng::new(17));
            game.owned.add(Upgrade::TowerDesk);
            game.owned.add(Upgrade::SnakeDesk);
            game.volumes.number = 2;
            game.open_games();
            assert!(game.owned.is_open(id), "{id:?}");
            let (mut suffered, mut moves) = (false, 0);
            for second in 0..600 {
                game.build.form.streak = 8;
                moves += u32::from(fumble(&mut game, id, &mut rng));
                // Snakes crash on their own.
                game.advance(f64::from(second) * 1000.0);
                suffered |= game.build.form.streak < 8;
            }
            assert!(moves > 30, "{id:?} was only played for {moves} moves");
            assert_eq!(suffered, id.can_be_lost(), "{id:?}");
            assert_eq!(game.view().risky[id], suffered, "{id:?}");
        }
    }

    #[test]
    fn uptime_offers_match_the_actual_limit_with_bonuses() {
        let mut game = Game::new(4);
        game.owned.add(Upgrade::TowerDesk);
        let limits = |game: &Game| {
            let offer = game
                .offers()
                .into_iter()
                .find(|offer| offer.upgrade == Upgrade::Nights)
                .unwrap();
            (offer.now, offer.next)
        };
        assert_eq!(limits(&game), (4.0, 8.0));
        game.build.talents.insert(Talent::NightShift);
        assert_eq!(limits(&game), (8.0, 16.0));
        game.owned.add(Upgrade::Nights);
        assert_eq!(game.rest(1e6).worked, 16.0 * 3600.0);
        hang_all(&mut game, Set::Sea);
        assert_eq!(limits(&game), (0.0, 0.0));
    }

    #[test]
    fn whole_sets_change_the_rules() {
        let mut game = wealthy();
        game.build.form.streak = 8;
        let rooms = |game: &Game| {
            let offers = game.view().offers.into_iter();
            let mut crews = offers.filter(|offer| offer.upgrade == Upgrade::MinesCrew);
            crews.next().unwrap().highest
        };
        let room = rooms(&game).unwrap();
        assert!(game.night().is_some());
        for set in Set::ALL {
            hang_all(&mut game, set);
        }
        assert_eq!(game.view().risky, Each::default());
        game.slip();
        assert_eq!(game.build.form.streak, 8);
        assert_eq!(rooms(&game), Some(room + 2));
        assert_eq!(game.with_practice(1), 2);
        assert_eq!(game.with_practice(0), 0);
        assert_eq!(game.night(), None);
        assert_eq!(game.rest(90_000.0).worked, 90_000.0);

        let lifetime = game.editions.lifetime;
        game.earn(Stock::ore(100.0));
        assert!((game.editions.lifetime - lifetime - 200.0).abs() < 1e-3);

        assert_eq!(game.view().build.tools, ToolReturn::Free);
        game.editions.known.insert(Upgrade::MinesFuse, 1);
        assert_eq!(game.price(Upgrade::MinesFuse), Some(Stock::default()));
        assert_ne!(game.price(Upgrade::MinesSweep), Some(Stock::default()));
        assert!(game.gallery.is_valid());
    }

    #[test]
    fn talents_need_acclaim_and_can_be_unlearnt_once_an_edition() {
        let mut game = Game::new(1);
        let streak = Action::Learn(Talent::Streak);
        assert_eq!(game.act(streak.clone()), Err(MoveError::TooExpensive));
        game.earn(Stock::ore(28.0 * FIRST_ACCLAIM));
        game.act(Action::Publish).unwrap();
        assert_eq!(
            game.act(Action::Learn(Talent::Nerve)),
            Err(MoveError::NotNow)
        );
        // A stale command must not waste this edition's refund.
        assert_eq!(game.act(Action::Forget), Err(MoveError::NotNow));
        game.act(streak).unwrap();
        assert_eq!(
            game.view().build.refund,
            Some(Refund {
                points: 3,
                repeat: false
            })
        );
        assert_eq!(game.view().build.unspent, 0);
        game.act(Action::Forget).unwrap();
        assert_eq!(game.view().build.unspent, 3);
        assert_eq!(game.act(Action::Forget), Err(MoveError::NotNow));
    }

    #[test]
    fn second_nature_adds_a_use_to_every_tool_that_runs_out() {
        let mut game = with_everything_of(3);
        let uses = |game: &Game| {
            let view = game.view();
            let (merge, tower) = (view.merge.unwrap().board, view.tower.unwrap().board);
            let snake = view.snake.unwrap().board;
            [
                view.mines.fuses,
                view.mines.blasts,
                merge.hammers,
                merge.rescues,
                tower.loose,
                snake.brakes,
                snake.skins,
            ]
        };
        let before = uses(&game);
        assert!(before.iter().all(|&uses| uses > 0), "{before:?}");
        game.editions.acclaim = 2000;
        for talent in [
            Talent::Streak,
            Talent::Rested,
            Talent::Nerve,
            Talent::SecondNature,
        ] {
            game.act(Action::Learn(talent)).unwrap();
        }
        assert_eq!(uses(&game), before.map(|uses| uses + 1));
        assert!(game.is_valid());
    }

    #[test]
    fn veterans_open_every_game_at_once() {
        let mut game = Game::new(1);
        game.earn(Stock::ore(1e6 * FIRST_ACCLAIM));
        game.act(Action::Publish).unwrap();
        for talent in [Talent::Momentum, Talent::Veterans] {
            game.act(Action::Learn(talent)).unwrap();
        }
        let view = game.view();
        assert_eq!(view.crews.boards.tower.len(), 2);
        assert_eq!(view.merge.unwrap().board.tiles.len(), 2);
        assert_eq!(view.snake.unwrap().board.food.len(), 1);
        assert!(game.is_valid());
    }
}
