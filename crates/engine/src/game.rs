//! The whole game: every desk, the bots, the shop and the editions.

mod errands;

use std::{collections::BTreeMap, fmt};

use serde::{Deserialize, Serialize};

use crate::{
    build::{Build, Form, NOTES, Talent},
    crew::{CrewBoards, Crews, Drive, Flow, Orders, Rates},
    grid::Direction,
    merge, mines, pay,
    power::{self, Plug, Power},
    rng::Rng,
    shop::{GameId, Owned, SHORTEST, Upgrade},
    snake,
    stock::Stock,
    tower::{self, plan::Carry},
};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(tag = "type", content = "detail", rename_all = "camelCase")]
pub enum Action {
    Mines(mines::MinesMove),
    Merge(merge::MergeMove),
    Tower(tower::TowerMove),
    Snake(snake::SnakeMove),
    /// Plugs something in, or pulls the plug.
    Plug {
        plug: Plug,
        on: bool,
    },
    /// Makes everything pay more for a minute.
    Surge,
    Buy(Upgrade),
    /// Buys something as soon as there is enough for it, or no longer does.
    Queue {
        upgrade: Upgrade,
        on: bool,
    },
    /// Changes what the bots do.
    Order(Orders),
    /// Switches the helper of one game on or off.
    Help {
        game: GameId,
        on: bool,
    },
    Learn(Talent),
    /// Unlearns every talent. Possible once in each edition.
    Forget,
    /// Starts a new edition: trades this one's stock and upgrades for acclaim.
    Publish,
}

impl Action {
    /// Reads an action from JSON. Going through a [`Value`] looks like a detour, but
    /// it shares all its code with loading saves, which makes the download smaller.
    ///
    /// [`Value`]: serde_json::Value
    pub fn read(json: &str) -> Result<Self, serde_json::Error> {
        serde_json::from_value(serde_json::from_str(json)?)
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

/// How much each bot adds to what boards solved by hand pay, compared with a bot
/// that has no upgrades.
const HELP: [f64; GameId::ALL.len()] = [0.5, 0.2, 0.25, 0.25];

/// 2048 boards count as won at each new tile from 256 up.
const FIRST_WIN: u8 = 8;

/// The share of the pay for a board that helpers play while nobody is there.
const ALONE: f64 = 0.25;

/// What each point of acclaim adds to all pay.
const ACCLAIM_PAY: f64 = 0.05;
/// Lifetime earnings, in ore, for the first point of acclaim.
const FIRST_ACCLAIM: f64 = 2.5e7;

/// Longer gaps than this count as time away, in seconds.
const AWAY: f64 = 15.0;

/// Full power needs Charge for this many seconds. Must be more than [`AWAY`], so
/// that no single step can take more than there is.
const FADE: f64 = 20.0;

/// What happened while the game was closed.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Absence {
    pub seconds: f64,
    /// The part of the time that the bots worked.
    pub worked: f64,
    pub earned: Stock,
    /// Every level that was bought in that time.
    pub bought: Vec<Upgrade>,
}

/// The first edition and those after it.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
struct Editions {
    number: u32,
    /// All acclaim ever received, spent or not.
    acclaim: u32,
    /// The value in ore of everything ever earned.
    lifetime: f64,
    can_forget: bool,
    /// The highest level of each tool in earlier editions, which is cheap to get
    /// back.
    known: BTreeMap<Upgrade, u32>,
}

impl Editions {
    fn total_for(lifetime: f64) -> u32 {
        (lifetime / FIRST_ACCLAIM).cbrt() as u32
    }

    fn pending(&self) -> u32 {
        Self::total_for(self.lifetime).saturating_sub(self.acclaim)
    }
}

/// The helpers on the player's own boards. They work only while the game is open.
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
struct Helpers {
    on: [bool; GameId::ALL.len()],
    /// Moves earned but not yet made.
    due: [f64; GameId::ALL.len()],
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
    rng: Rng,
    /// The time of the last update, in milliseconds since 1970.
    clock: Option<f64>,
    stock: Stock,
    owned: Owned,
    crews: Crews,
    build: Build,
    editions: Editions,
    mines: mines::Desk,
    merge: merge::Desk,
    tower: tower::Desk,
    #[serde(default)]
    snake: snake::Desk,
    helpers: Helpers,
    #[serde(default)]
    power: Power,
    /// What to buy as soon as there is enough for it.
    #[serde(default)]
    queue: Vec<Upgrade>,
    #[serde(skip)]
    paid: Paid,
}

/// The part of what is wanted that there is.
fn share(wanted: f64, there: f64) -> f64 {
    if wanted > there { there / wanted } else { 1.0 }
}

/// The tower that every edition starts with.
const FIRST_TOWER: tower::Shape = tower::Shape {
    disks: SHORTEST,
    pegs: 3,
    grip: 1,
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
            editions: Editions {
                number: 1,
                acclaim: 0,
                lifetime: 0.0,
                can_forget: false,
                known: BTreeMap::new(),
            },
            mines: mines::Desk::default(),
            merge: merge::Desk::default(),
            tower: tower::Desk::new(FIRST_TOWER),
            snake: snake::Desk::default(),
            helpers: Helpers {
                on: [true; GameId::ALL.len()],
                due: [0.0; GameId::ALL.len()],
            },
            power: Power::default(),
            queue: vec![],
            paid: Paid::default(),
        }
    }

    pub fn act(&mut self, action: Action) -> Result<(), MoveError> {
        match action {
            Action::Mines(action) => self.play_mines(action)?,
            Action::Merge(action) => self.play_merge(action)?,
            Action::Tower(action) => self.play_tower(action)?,
            Action::Snake(action) => self.play_snake(action)?,
            Action::Plug { plug, on: true } => {
                if self.owned.sockets() == 0 {
                    return Err(MoveError::NotNow);
                }
                self.power.plug(plug, self.owned.sockets());
            }
            Action::Plug { plug, on: false } => self.power.unplug(plug),
            Action::Surge => {
                if !self.owned.has(Upgrade::Surge) || self.power.is_surging() {
                    return Err(MoveError::NotNow);
                }
                self.spend(Stock::charge(self.surge_price()))?;
                self.power.start_surge();
            }
            Action::Buy(upgrade) => self.buy(upgrade)?,
            Action::Queue { upgrade, on: true } => self.enqueue(upgrade)?,
            Action::Queue { upgrade, on: false } => self.dequeue(upgrade),
            Action::Order(orders) => {
                if orders.plot as u32 > self.owned.level(Upgrade::MinesPlots) {
                    return Err(MoveError::NotNow);
                }
                self.crews.orders = orders;
            }
            Action::Help { game, on } => {
                self.helpers.on[game as usize] = on;
                self.helpers.due[game as usize] = 0.0;
            }
            Action::Learn(talent) => {
                if !self.build.can_learn(talent) {
                    return Err(MoveError::NotNow);
                }
                if talent.price() > self.unspent() {
                    return Err(MoveError::TooExpensive);
                }
                self.refit(|game| {
                    game.build.talents.insert(talent);
                });
                self.call_veterans();
            }
            Action::Forget => {
                if !self.editions.can_forget {
                    return Err(MoveError::NotNow);
                }
                self.editions.can_forget = false;
                self.build.forget();
            }
            Action::Publish => self.publish()?,
        }
        Ok(())
    }

    /// Adds one use to a tool that runs out, for players to whom it is second nature.
    fn with_practice(&self, uses: u8) -> u8 {
        uses + u8::from(uses > 0 && self.build.has(Talent::SecondNature))
    }

    fn mines_tools(&self) -> mines::Tools {
        let tools = self.owned.mines_tools();
        mines::Tools {
            fuses: self.with_practice(tools.fuses),
            blasts: self.with_practice(tools.blasts),
            ..tools
        }
    }

    fn merge_tools(&self) -> merge::Tools {
        let tools = self.owned.merge_tools();
        merge::Tools {
            undos: self.with_practice(tools.undos),
            hammers: self.with_practice(tools.hammers),
            rescues: self.with_practice(tools.rescues),
            ..tools
        }
    }

    fn snake_tools(&self) -> snake::Tools {
        let tools = self.owned.snake_tools();
        snake::Tools {
            brakes: self.with_practice(tools.brakes),
            skins: self.with_practice(tools.skins),
            ..tools
        }
    }

    /// How often a tower may bend its rule.
    fn loose(&self) -> u8 {
        self.with_practice(self.owned.level(Upgrade::TowerLoose) as u8)
    }

    fn play_mines(&mut self, action: mines::MinesMove) -> Result<(), MoveError> {
        let tools = self.mines_tools();
        let played = self.mines.play(action, &tools, &mut self.rng)?;
        self.build.moved();
        self.settle_mines(played);
        Ok(())
    }

    fn settle_mines(&mut self, played: mines::Played) {
        let worth = self.worth(GameId::Mines);
        let glitter = f64::from(played.veins) * self.mines.vein() * worth;
        let mut safe = played.banked + glitter;
        if let Some(outcome) = played.ended {
            let chain = self.owned.has(Upgrade::MinesChain);
            let kept = self.build.haul_kept();
            let ore = pay::ore(outcome) * worth;
            safe += self.mines.settle(outcome.won, ore, chain, kept);
            if outcome.won {
                self.win(GameId::Mines);
            } else {
                self.build.slipped();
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
            merge::MergeMove::Undo => self.merge.undo()?,
            merge::MergeMove::Smash { cell } => self.merge.smash(cell)?,
        }
        self.build.moved();
        Ok(())
    }

    fn deal(&mut self) -> Result<(), MoveError> {
        self.spend(Stock::ore(self.owned.board_price()))?;
        self.merge.deal(&self.merge_tools(), &mut self.rng);
        Ok(())
    }

    fn slide(&mut self, direction: Direction) -> Result<(), MoveError> {
        let tools = self.merge_tools();
        let played = self.merge.slide(direction, &tools, &mut self.rng)?;
        let alloy: f64 = played.merged.iter().map(pay::alloy).sum();
        let alloy = alloy * played.combo * self.worth(GameId::Merge);
        let alloy = self.merge.paid(alloy);
        self.pay(Stock::alloy(alloy));
        if played.new_top.is_some_and(|top| top >= FIRST_WIN) {
            self.win(GameId::Merge);
        }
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
            tower::TowerMove::Carry { from, to } => self.carry(Carry { from, to }, false)?,
            tower::TowerMove::Force { from, to } => self.carry(Carry { from, to }, true)?,
            tower::TowerMove::Undo => {
                if !self.owned.has(Upgrade::TowerUndo) {
                    return Err(MoveError::NotNow);
                }
                self.tower.undo()?;
            }
        }
        self.build.moved();
        Ok(())
    }

    fn set_up(&mut self, disks: u8) {
        let shape = tower::Shape {
            disks,
            ..self.owned.tower_shape()
        };
        self.tower.set_up(shape, self.loose());
    }

    fn carry(&mut self, step: Carry, force: bool) -> Result<(), MoveError> {
        if self.tower.carry(step, force)? {
            let tower = &self.tower.tower;
            let hours = pay::hours(tower.shape(), tower.moves) * self.worth(GameId::Tower);
            let bonus = if self.owned.has(Upgrade::TowerFlawless) {
                self.tower.settle()
            } else {
                1.0
            };
            self.pay(Stock::hours(hours * bonus));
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
            self.build.moved();
        }
        self.settle_snake(played);
        Ok(())
    }

    fn settle_snake(&mut self, played: snake::Played) {
        self.pay(Stock::charge(played.charge * self.worth(GameId::Snake)));
        for _ in 0..played.wins {
            self.win(GameId::Snake);
        }
    }

    /// Lets some seconds pass on the player's own desks: helpers make their moves,
    /// and a snake keeps going. Time that passes in [`Game::advance`] includes this.
    pub fn play_on(&mut self, seconds: f64) {
        self.help(seconds);
        let tools = self.snake_tools();
        let played = self.snake.crawl(seconds, &tools, &mut self.rng);
        self.settle_snake(played);
    }

    /// Seconds until something on the desk moves by itself and should be shown.
    pub fn next_step(&self) -> Option<f64> {
        self.snake.next_step()
    }

    fn help(&mut self, seconds: f64) {
        for game in GameId::ALL {
            let rate = self.owned.helper(game);
            // Moving tiles or disks at the same time as the player would only get
            // in the way.
            let waits = game != GameId::Mines && self.build.is_busy();
            if rate == 0.0 || !self.helpers.on[game as usize] || waits {
                continue;
            }
            self.helpers.due[game as usize] += seconds * rate;
            while self.helpers.due[game as usize] >= 1.0 {
                self.helpers.due[game as usize] -= 1.0;
                match game {
                    GameId::Mines => self.help_mines(),
                    GameId::Merge => self.help_merge(),
                    GameId::Tower => self.help_tower(),
                    GameId::Snake => self.help_snake(),
                }
            }
        }
    }

    /// Helpers know what the bots know, but never less than the basics and never
    /// how to guess.
    fn help_mines(&mut self) {
        use mines::solver::Skill;
        let skill = self.owned.mines_skill().clamp(Skill::Single, Skill::Pairs);
        let tools = self.mines_tools();
        if let Some(played) = self.mines.help(skill, &tools, &mut self.rng) {
            self.settle_mines(played);
        }
    }

    fn help_merge(&mut self) {
        use merge::bot::Skill;
        let skill = self.owned.merge_skill().clamp(Skill::Corner, Skill::Search);
        let tiles = self.merge.tiles();
        // Neither can fail in a way that matters: the helper simply waits.
        if let Some(direction) = skill.choose(&tiles, &mut self.rng) {
            let _ = self.slide(direction);
        } else if self.owned.has(Upgrade::MergeNext) && self.crews.orders.merging {
            let _ = self.deal();
        }
    }

    fn help_tower(&mut self) {
        if let Some(step) = self.tower.tower.next() {
            let _ = self.carry(step, false);
        } else if self.owned.has(Upgrade::TowerNext) {
            self.set_up(self.tower.tower.disks);
        }
    }

    fn help_snake(&mut self) {
        use snake::bot::Skill;
        let skill = self.owned.snake_skill().max(Skill::Careful);
        let tools = self.snake_tools();
        if let Some(played) = self.snake.help(skill, &tools, &mut self.rng) {
            self.settle_snake(played);
        }
    }

    fn win(&mut self, game: GameId) {
        if self.build.has(Talent::SharedNotes) {
            let earned = self.rates().earned;
            let notes = match game {
                GameId::Mines => Stock::ore(earned.ore),
                GameId::Merge => Stock::alloy(earned.alloy),
                GameId::Tower => Stock::hours(earned.hours),
                GameId::Snake => Stock::charge(earned.charge),
            };
            self.earn(notes * NOTES);
        }
        self.build.won(game);
    }

    /// Earns something by hand.
    fn pay(&mut self, mut earned: Stock) {
        if self.power.has(Plug::Hand) {
            let extra = Stock {
                charge: 0.0,
                ..earned
            } * (self.owned.voltage() - 1.0);
            let cost = power::cost(extra);
            let share = share(cost, self.stock.charge);
            earned += extra * share;
            self.stock.charge -= cost * share;
        }
        if earned.value() > 0.0 {
            self.paid.number += 1;
            self.paid.earned = earned;
            self.earn(earned);
        }
    }

    fn earn(&mut self, earned: Stock) {
        self.stock += earned;
        self.editions.lifetime += earned.value();
    }

    fn spend(&mut self, price: Stock) -> Result<(), MoveError> {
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
        self.refit(|game| {
            game.owned.add(upgrade);
            game.crews.hire(&game.owned);
            if upgrade == Upgrade::MergeDesk {
                game.merge.deal(&game.merge_tools(), &mut game.rng);
            }
        });
        self.cross_off(upgrade);
        if upgrade == Upgrade::SnakeDesk {
            let tools = self.snake_tools();
            self.snake.equip(&tools, &tools, &mut self.rng);
        }
        Ok(())
    }

    /// Makes a change that may bring better tools. They work at once, also on the
    /// boards already on the desk.
    fn refit(&mut self, change: impl FnOnce(&mut Self)) {
        let (mines, merge) = (self.mines_tools(), self.merge_tools());
        let (snake, loose) = (self.snake_tools(), self.loose());
        change(self);
        self.merge.equip(&merge, &self.merge_tools());
        self.tower.loosen(self.loose() - loose);
        let tools = self.snake_tools();
        if tools != snake {
            self.snake.equip(&snake, &tools, &mut self.rng);
        }
        let tools = self.mines_tools();
        if tools != mines {
            let played = self.mines.equip(&mines, &tools, &mut self.rng);
            self.settle_mines(played);
        }
    }

    fn price(&self, upgrade: Upgrade) -> Option<Stock> {
        upgrade.price(self.owned.level(upgrade), self.known(upgrade))
    }

    fn known(&self, upgrade: Upgrade) -> u32 {
        self.editions.known.get(&upgrade).copied().unwrap_or(0)
    }

    /// Gives an edition what its veterans bring, if there are any.
    fn call_veterans(&mut self) {
        if !self.build.has(Talent::Veterans) {
            return;
        }
        let was_open = [GameId::Merge, GameId::Snake].map(|game| self.owned.is_open(game));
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
            while self.owned.level(upgrade) < level {
                self.owned.add(upgrade);
            }
        }
        self.owned.fill_gaps();
        self.crews.hire(&self.owned);
        if !was_open[0] {
            self.merge.deal(&self.merge_tools(), &mut self.rng);
        }
        if !was_open[1] {
            self.snake.get_ready(&self.snake_tools(), &mut self.rng);
        }
    }

    fn publish(&mut self) -> Result<(), MoveError> {
        let gained = self.editions.pending();
        if gained == 0 {
            return Err(MoveError::NotNow);
        }
        self.editions.acclaim += gained;
        self.editions.number += 1;
        self.editions.can_forget = true;
        for (upgrade, level) in self.owned.iter() {
            if upgrade.terms().tool {
                let known = self.editions.known.entry(upgrade).or_default();
                *known = level.max(*known);
            }
        }
        self.stock = Stock::default();
        let habits = self.owned.has(Upgrade::Habits);
        self.owned = Owned::default();
        if habits {
            self.owned.add(Upgrade::Habits);
        }
        self.queue.clear();
        self.crews = Crews::default();
        self.build.turn_page();
        self.mines.clear();
        self.merge.clear();
        self.tower.clear(FIRST_TOWER);
        self.snake.clear();
        self.power = Power::default();
        self.call_veterans();
        Ok(())
    }

    fn unspent(&self) -> u32 {
        self.editions.acclaim - self.build.spent()
    }

    fn acclaim_pay(&self) -> f64 {
        1.0 + ACCLAIM_PAY * f64::from(self.editions.acclaim)
    }

    /// Multiplies what a board on the player's desk pays right now, whether the
    /// player or a helper finishes it.
    fn worth(&self, game: GameId) -> f64 {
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
        let help = 1.0 + HELP[game as usize] * f64::from(self.owned.crew(game)) * faster;
        let build = self.build.hand(game) * self.surge(game);
        self.owned.pay(game) * self.acclaim_pay() * help * build
    }

    /// What a surge multiplies pay by, if there is one now.
    fn surge(&self, game: GameId) -> f64 {
        if self.power.is_surging() && game != GameId::Snake {
            self.owned.surge()
        } else {
            1.0
        }
    }

    fn surge_price(&self) -> f64 {
        power::surge_price(self.plain_flow().earned)
    }

    /// How the bots do without any Charge.
    fn plain_drive(&self) -> Drive {
        Drive {
            pay: GameId::ALL
                .map(|game| self.acclaim_pay() * self.owned.example(game) * self.build.bots(game)),
            ..Drive::default()
        }
    }

    /// What the bots earn in a second without any Charge, given the ore there is.
    fn plain_flow(&self) -> Flow {
        self.crews
            .rates(&self.owned, self.plain_drive())
            .over(1.0, self.stock.ore)
    }

    /// The Charge that a plugged in crew needs each second.
    fn appetite(&self, game: GameId, earned: Stock) -> f64 {
        let own = match game {
            GameId::Mines => Stock::ore(earned.ore),
            GameId::Merge => Stock::alloy(earned.alloy),
            GameId::Tower => Stock::hours(earned.hours),
            GameId::Snake => Stock::default(),
        };
        power::cost(own * (self.owned.voltage() - 1.0))
    }

    /// The Charge that may be used each second. When there is little left, power
    /// fades instead of stopping at once.
    fn supply(&self) -> f64 {
        self.stock.charge / FADE
    }

    /// How the bots do with some Charge to use each second, and how much of it they
    /// take. If it isn't enough, whatever is plugged in shares it.
    fn drive(&self, supply: f64) -> (Drive, f64) {
        let mut drive = self.plain_drive();
        let is_plugged = |game| Plug::crew(game).is_some_and(|plug| self.power.has(plug));
        let mut drain = 0.0;
        if GameId::ALL.into_iter().any(is_plugged) {
            let earned = self.plain_flow().earned;
            for game in GameId::ALL.into_iter().filter(|&game| is_plugged(game)) {
                drain += self.appetite(game, earned);
            }
            let share = share(drain, supply);
            drain *= share;
            for game in GameId::ALL.into_iter().filter(|&game| is_plugged(game)) {
                drive.speed[game as usize] += share * (self.owned.voltage() - 1.0);
            }
        }
        for game in GameId::ALL {
            drive.pay[game as usize] *= self.surge(game);
        }
        (drive, drain)
    }

    fn rates(&self) -> Rates {
        self.crews.rates(&self.owned, self.drive(self.supply()).0)
    }

    /// Lets time pass until `now`, in milliseconds since 1970. After a long gap
    /// this returns what the bots did in the meantime.
    pub fn advance(&mut self, now: f64) -> Option<Absence> {
        let before = self.clock.replace(now).unwrap_or(now);
        // A clock that was set back must not take anything away.
        let seconds = ((now - before) / 1000.0).max(0.0);
        if seconds > AWAY {
            // Nobody has been steering.
            self.snake.pause();
            return Some(self.rest(seconds));
        }
        let (drive, drain) = self.drive(self.supply());
        let earned = self
            .crews
            .work(seconds, &self.owned, drive, &mut self.stock, &mut self.rng);
        self.stock.charge = (self.stock.charge - drain * seconds).max(0.0);
        self.editions.lifetime += earned.value();
        self.power.pass(seconds);
        self.run_errands();
        self.play_on(seconds);
        self.build.pass(seconds);
        None
    }

    /// Sums up a long time in which the bots worked alone.
    pub fn rest(&mut self, seconds: f64) -> Absence {
        /// Short enough to follow changes in form, in seconds.
        const SLICE: f64 = 120.0;
        let worked = seconds.min(self.owned.night() * self.build.night());
        let slices = (worked / SLICE).ceil();
        let slice = worked / slices.max(1.0);
        let mut total = Stock::default();
        let mut bought = vec![];
        // Nobody is there to make use of it.
        self.power.pass(seconds);
        for _ in 0..slices as u32 {
            // Over this long, what the snakes make can be used at once.
            let made = self.plain_flow().earned.charge;
            let (drive, drain) = self.drive(self.stock.charge / slice + made);
            let flow = self
                .crews
                .rates(&self.owned, drive)
                .over(slice, self.stock.ore);
            self.earn(flow.earned);
            let used = Stock {
                ore: flow.ore_used,
                charge: drain * slice,
                ..Stock::default()
            };
            self.stock -= used;
            // Rounding must not leave a debt.
            self.stock = self.stock.map(|amount| amount.max(0.0));
            total += flow.earned;
            total -= used;
            self.build.pass(slice);
            bought.extend(self.run_errands());
        }
        self.build.pass_idle(seconds - worked);
        Absence {
            seconds,
            worked,
            earned: total,
            bought,
        }
    }

    pub fn view(&self) -> View {
        let (drive, drain) = self.drive(self.supply());
        let flow = self
            .crews
            .rates(&self.owned, drive)
            .over(1.0, self.stock.ore);
        View {
            stock: self.stock,
            rates: Stock {
                ore: flow.earned.ore - flow.ore_used,
                charge: flow.earned.charge - drain,
                ..flow.earned
            },
            ore_used: flow.ore_used,
            power: self.power_view(),
            queue: self.owned.has(Upgrade::Queue).then(|| QueueView {
                slots: self.owned.slots(),
                upgrades: self.queue.clone(),
            }),
            offers: self.offers(),
            crews: CrewView {
                boards: self.crews.boards(self.owned.seeds()),
                orders: self.crews.orders,
                plots: self.owned.level(Upgrade::MinesPlots) + 1,
            },
            hand_pay: GameId::ALL.map(|game| self.hand_pay(game)),
            examples: GameId::ALL.map(|game| self.owned.example(game)),
            build: BuildView {
                edition: self.editions.number,
                acclaim: self.editions.acclaim,
                unspent: self.unspent(),
                pending: self.editions.pending(),
                progress: self.progress(),
                can_forget: self.editions.can_forget && !self.build.talents.is_empty(),
                talents: Talent::ALL.map(|talent| TalentView {
                    talent,
                    price: talent.price(),
                    known: self.build.has(talent),
                    can_learn: self.build.can_learn(talent) && talent.price() <= self.unspent(),
                }),
                pay: self.acclaim_pay(),
                momentum: self.build.momentum(),
                form: self.build.form,
                coming: Upgrade::ALL
                    .into_iter()
                    .filter(|upgrade| upgrade.terms().edition == self.editions.number + 1)
                    .collect(),
            },
            night: self.owned.night() * self.build.night(),
            mines: self.mines.view(&self.mines_tools()),
            merge: self.owned.is_open(GameId::Merge).then(|| MergeDesk {
                board: self.merge.view(self.owned.seeds()),
                price: self.owned.board_price(),
            }),
            tower: self.owned.is_open(GameId::Tower).then(|| TowerDesk {
                board: self.tower.view(),
                shortest: SHORTEST,
                tallest: self.owned.tallest(),
                hint: self
                    .owned
                    .has(Upgrade::TowerGuide)
                    .then(|| self.tower.tower.next())
                    .flatten(),
            }),
            snake: self.snake_desk(),
            helping: self.helpers.on,
            paid: self.paid,
        }
    }

    fn power_view(&self) -> Option<PowerView> {
        if !self.owned.has(Upgrade::Plug) {
            return None;
        }
        let earned = self.plain_flow().earned;
        let hungry = GameId::ALL
            .into_iter()
            .filter(|&game| Plug::crew(game).is_some_and(|plug| self.power.has(plug)));
        let wanted = hungry.map(|game| self.appetite(game, earned)).sum();
        Some(PowerView {
            sockets: self.owned.sockets(),
            voltage: self.owned.voltage(),
            plugged: Plug::ALL.map(|plug| self.power.has(plug)),
            appetite: GameId::ALL.map(|game| self.appetite(game, earned)),
            share: share(wanted, self.supply()),
            surge: self.owned.has(Upgrade::Surge).then(|| {
                let price = self.surge_price();
                SurgeView {
                    price,
                    affordable: self.stock.charge >= price,
                    pay: self.owned.surge(),
                    lasts: power::SURGE,
                    left: self.power.left().ceil(),
                }
            }),
        })
    }

    pub fn snake_desk(&self) -> Option<SnakeDesk> {
        self.owned.is_open(GameId::Snake).then(|| {
            let fastest = self.snake_tools().fastest;
            let speeds = snake::Speed::ALL.into_iter();
            SnakeDesk {
                board: self.snake.view(),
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

    pub fn paid(&self) -> Paid {
        self.paid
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
                Offer {
                    upgrade,
                    level,
                    highest: terms.highest,
                    tool: terms.tool,
                    known: level < self.known(upgrade),
                    price,
                    affordable: price.is_some_and(|price| self.stock.covers(price)),
                    now: Owned::effect(upgrade, level),
                    next: Owned::effect(upgrade, level + 1),
                }
            })
            .collect()
    }

    /// How far along the next point of acclaim is, from 0 to 1.
    fn progress(&self) -> f64 {
        let reached = f64::from(self.editions.acclaim + self.editions.pending());
        let value = |points: f64| points.powi(3) * FIRST_ACCLAIM;
        let (from, to) = (value(reached), value(reached + 1.0));
        ((self.editions.lifetime - from) / (to - from)).clamp(0.0, 1.0)
    }

    pub fn is_valid(&self) -> bool {
        self.clock.is_none_or(f64::is_finite)
            && self.stock.is_valid()
            && self.owned.is_valid(self.editions.number)
            && self.crews.is_valid(&self.owned)
            && self.build.is_valid()
            && self.build.spent() <= self.editions.acclaim
            && self.editions.lifetime.is_finite()
            && self.editions.lifetime >= 0.0
            && self.mines.is_valid()
            && self.merge.is_valid()
            && self.tower.is_valid()
            && self.snake.is_valid()
            && self.power.is_valid(self.owned.sockets())
            && self.is_queue_valid()
            && self.helpers.due.iter().all(|due| (0.0..1.0).contains(due))
    }

    /// Adds to the stock without earning it. For tests.
    pub fn cheat(&mut self, amount: f64) {
        self.stock += Stock {
            ore: amount,
            alloy: amount,
            hours: amount,
            charge: amount,
        };
    }

    /// Fits an older game to how things are now. Call it before checking the game.
    pub fn mend(&mut self) {
        self.build.mend();
    }

    /// Restores what isn't saved. Call it once after loading.
    pub fn wake(&mut self) {
        self.crews.hire(&self.owned);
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
    /// What hand-solved boards are multiplied by, in the order of [`GameId`].
    pub hand_pay: [f64; 4],
    /// What the player's tools multiply the pay of each game's bots by.
    pub examples: [f64; 4],
    pub build: BuildView,
    /// Seconds that bots keep working while the game is closed.
    pub night: f64,
    pub mines: mines::MinesView,
    /// Missing until 2048 is open.
    pub merge: Option<MergeDesk>,
    /// Missing until the Tower of Hanoi is open.
    pub tower: Option<TowerDesk>,
    /// Missing until Snake is open.
    pub snake: Option<SnakeDesk>,
    /// Whether each helper is switched on, in the order of [`GameId`].
    pub helping: [bool; 4],
    /// Missing until something can be plugged in.
    pub power: Option<PowerView>,
    /// Missing until there is a queue.
    pub queue: Option<QueueView>,
    pub paid: Paid,
}

/// What is bought as soon as there is enough for it.
#[derive(Clone, Debug, PartialEq, Serialize)]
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
    pub plugged: [bool; 4],
    /// The Charge that each crew needs in a second, in the order of [`GameId`].
    pub appetite: [f64; 4],
    /// The part of the power that there is enough Charge for, from 0 to 1.
    pub share: f64,
    /// Missing until surges are possible.
    pub surge: Option<SurgeView>,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct SurgeView {
    /// In Charge.
    pub price: f64,
    pub affordable: bool,
    /// Multiplies everything.
    pub pay: f64,
    /// How long one lasts, in seconds.
    pub lasts: f64,
    /// Whole seconds until this one ends, or 0.
    pub left: f64,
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

#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct CrewView {
    pub boards: CrewBoards,
    pub orders: Orders,
    /// How many Minesweeper sizes the bots can work on.
    pub plots: u32,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct BuildView {
    pub edition: u32,
    /// All acclaim ever received, spent or not.
    pub acclaim: u32,
    pub unspent: u32,
    /// Acclaim that a new edition would bring now.
    pub pending: u32,
    /// How far along the next point is, from 0 to 1.
    pub progress: f64,
    pub can_forget: bool,
    pub talents: [TalentView; Talent::ALL.len()],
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
    pub price: u32,
    pub known: bool,
    pub can_learn: bool,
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
    /// The same as in [`View`], since a snake is shown more often than the rest.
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
    use super::*;
    use crate::mines::solver::Skill;
    use mines::{Density, MinesMove, MinesSize};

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
    fn actions_use_the_json_shape_the_interface_sends() {
        for (text, action) in [
            (
                r#"{"type":"mines","detail":{"type":"dig","cell":3}}"#,
                Action::Mines(MinesMove::Dig { cell: 3 }),
            ),
            (
                r#"{"type":"buy","detail":"minesYield"}"#,
                Action::Buy(Upgrade::MinesYield),
            ),
            (r#"{"type":"publish"}"#, Action::Publish),
            (
                r#"{"type":"plug","detail":{"plug":"hand","on":true}}"#,
                Action::Plug {
                    plug: Plug::Hand,
                    on: true,
                },
            ),
        ] {
            assert_eq!(Action::read(text).unwrap(), action);
        }
    }

    /// A game whose tower bots want more Charge than its snakes make.
    fn tower_town() -> Game {
        let mut game = with_everything();
        for _ in 0..6 {
            game.owned.add(Upgrade::TowerCrew);
        }
        for _ in 0..13 {
            game.owned.add(Upgrade::TowerPace);
        }
        game.crews.hire(&game.owned);
        game
    }

    fn plug(game: &mut Game, plug: Plug) {
        game.act(Action::Plug { plug, on: true }).unwrap();
    }

    #[test]
    fn a_plugged_in_crew_works_faster_for_half_the_value_it_adds() {
        let mut game = with_everything();
        game.stock = Stock::ore(1e9) + Stock::charge(1e9);
        let before = game.view();
        plug(&mut game, Plug::Merge);
        let after = game.view();
        assert_eq!(after.power.as_ref().unwrap().share, 1.0);
        let more = after.rates.alloy - before.rates.alloy;
        assert!(
            (after.rates.alloy / before.rates.alloy - after.power.unwrap().voltage).abs() < 1e-9
        );
        assert_eq!(after.rates.hours, before.rates.hours);
        let cost = Stock::charge(before.rates.charge - after.rates.charge).value();
        assert!((cost / Stock::alloy(more).value() - 0.5).abs() < 1e-9);
    }

    #[test]
    fn little_charge_gives_little_power() {
        let mut game = tower_town();
        game.helpers.on = [false; 4];
        plug(&mut game, Plug::Tower);
        game.stock = Stock::default();
        assert_eq!(game.view().power.unwrap().share, 0.0);
        for second in 1..2000 {
            game.advance(f64::from(second) * 1000.0);
            assert!(game.stock.is_valid());
        }
        let view = game.view();
        let share = view.power.unwrap().share;
        assert!(share > 0.1 && share < 0.6, "{share}");
        game.act(Action::Plug {
            plug: Plug::Tower,
            on: false,
        })
        .unwrap();
        assert!(game.view().rates.charge > 0.0);
    }

    #[test]
    fn power_lasts_as_long_while_the_player_is_away() {
        let earned = |live: bool| {
            let mut game = tower_town();
            plug(&mut game, Plug::Tower);
            game.stock = Stock::charge(1000.0);
            // Only the bots count here, and helpers don't work while away.
            game.helpers.on = [false; 4];
            game.advance(0.0);
            for second in 1..=4 * 3600 {
                if live || second == 4 * 3600 {
                    game.advance(f64::from(second) * 1000.0);
                }
            }
            let left = game.stock.charge;
            assert!(left < 50.0, "nearly all of it was used, not {left}");
            game.stock.hours
        };
        let (live, away) = (earned(true), earned(false));
        assert!((away / live - 1.0).abs() < 0.05, "{away} {live}");
    }

    #[test]
    fn boards_that_are_plugged_in_pay_more_for_charge() {
        let pay = |plugged: bool, charge: f64| {
            let mut game = with_everything();
            game.build.moved();
            if plugged {
                plug(&mut game, Plug::Hand);
            }
            game.stock = Stock::charge(charge);
            game.pay(Stock::hours(100.0));
            game.stock
        };
        assert_eq!(pay(false, 50.0), Stock::hours(100.0) + Stock::charge(50.0));
        // Half as much again, for half of what that is worth.
        let extra = 100.0 * (with_everything().owned.voltage() - 1.0);
        let cost = 0.5 * extra * 5.0 / 10.0;
        assert_eq!(
            pay(true, 50.0),
            Stock::hours(100.0 + extra) + Stock::charge(50.0 - cost)
        );
        let short = pay(true, cost / 2.0);
        assert!((short.hours - (100.0 + extra / 2.0)).abs() < 1e-9 && short.charge < 1e-9);
    }

    #[test]
    fn a_surge_makes_everything_but_charge_pay_more_for_a_minute() {
        let mut game = with_everything();
        game.stock = Stock::ore(1e9);
        assert_eq!(game.act(Action::Surge), Err(MoveError::TooExpensive));
        game.stock += Stock::charge(1e6);
        let before = game.view();
        game.act(Action::Surge).unwrap();
        assert_eq!(game.act(Action::Surge), Err(MoveError::NotNow));
        let during = game.view();
        assert!((during.rates.hours / before.rates.hours - 3.0).abs() < 1e-9);
        assert_eq!(during.rates.charge, before.rates.charge);
        assert!((during.hand_pay[2] / before.hand_pay[2] - 3.0).abs() < 1e-9);
        assert_eq!(during.hand_pay[3], before.hand_pay[3]);
        let price = before.power.unwrap().surge.unwrap().price;
        assert_eq!(during.stock.charge, 1e6 - price);
        for second in 1..=61 {
            game.advance(f64::from(second) * 1000.0);
        }
        assert_eq!(game.view().power.unwrap().surge.unwrap().left, 0.0);
        game.act(Action::Surge).unwrap();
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
        let price = Upgrade::MinesYield.price(0, 0).unwrap();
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
        for (at, game_id) in GameId::ALL.into_iter().enumerate() {
            let help = Action::Help {
                game: game_id,
                on: false,
            };
            game.act(help).unwrap();
            assert!(!game.view().helping[at]);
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
        game.advance(410.0);
        let moves = |game: &Game| game.view().snake.unwrap().board.moves;
        assert_eq!((moves(&game), game.next_step().is_some()), (3, true));
        game.advance(100_000.0);
        assert_eq!((moves(&game), game.next_step()), (3, None));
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
        assert_eq!(view.hand_pay, [1.2; 4]);
        assert_eq!(game.act(Action::Publish), Err(MoveError::NotNow));
        let price = |upgrade: Upgrade| {
            let offers = view.offers.iter();
            let offer = offers.clone().find(|offer| offer.upgrade == upgrade);
            offer.unwrap().price.unwrap()
        };
        let full = |upgrade: Upgrade| upgrade.price(0, 0).unwrap();
        let chord = price(Upgrade::MinesChord);
        assert!(chord.ore <= full(Upgrade::MinesChord).ore / 9.0);
        assert_eq!(price(Upgrade::MinesYield), full(Upgrade::MinesYield));
    }

    #[test]
    fn talents_need_acclaim_and_can_be_unlearnt_once_an_edition() {
        let mut game = Game::new(1);
        let streak = Action::Learn(Talent::Streak);
        assert_eq!(game.act(streak), Err(MoveError::TooExpensive));
        game.earn(Stock::ore(28.0 * FIRST_ACCLAIM));
        game.act(Action::Publish).unwrap();
        assert_eq!(
            game.act(Action::Learn(Talent::Nerve)),
            Err(MoveError::NotNow)
        );
        game.act(streak).unwrap();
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
        for talent in &Talent::ALL[..4] {
            game.act(Action::Learn(*talent)).unwrap();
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
