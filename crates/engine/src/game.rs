//! The whole game: every desk, the bots, the shop and the editions.

use std::fmt;

use serde::{Deserialize, Serialize};

use crate::{
    build::{Build, Form, NOTES, Talent},
    crew::{Boost, CrewBoards, Crews, Orders, Rates},
    merge, mines, pay,
    rng::Rng,
    shop::{GameId, Owned, SHORTEST, Upgrade},
    stock::Stock,
    tower,
};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(tag = "type", content = "detail", rename_all = "camelCase")]
pub enum Action {
    Mines(mines::MinesMove),
    Merge(merge::MergeMove),
    Tower(tower::TowerMove),
    Buy(Upgrade),
    /// Changes what the bots do.
    Order(Orders),
    Learn(Talent),
    /// Unlearns every talent. Possible once in each edition.
    Forget,
    /// Starts a new edition: trades this one's stock and upgrades for acclaim.
    Publish,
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
const HELP: [f64; GameId::ALL.len()] = [1.0, 0.4, 0.5];

/// 2048 boards count as won at each new tile from 256 up.
const FIRST_WIN: u8 = 8;

/// What each point of acclaim adds to all pay.
const ACCLAIM_PAY: f64 = 0.05;
/// Lifetime earnings, in ore, for the first point of acclaim.
const FIRST_ACCLAIM: f64 = 2e6;

/// Longer gaps than this count as time away, in seconds.
const AWAY: f64 = 15.0;

/// What happened while the game was closed.
#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Absence {
    pub seconds: f64,
    /// The part of the time that the bots worked.
    pub worked: f64,
    pub earned: Stock,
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
}

impl Editions {
    fn total_for(lifetime: f64) -> u32 {
        (lifetime / FIRST_ACCLAIM).cbrt() as u32
    }

    fn pending(&self) -> u32 {
        Self::total_for(self.lifetime).saturating_sub(self.acclaim)
    }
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
}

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
            },
            mines: mines::Desk::default(),
            merge: merge::Desk::default(),
            tower: tower::Desk::new(SHORTEST, 3),
        }
    }

    pub fn act(&mut self, action: Action) -> Result<(), MoveError> {
        match action {
            Action::Mines(action) => self.play_mines(action)?,
            Action::Merge(action) => self.play_merge(action)?,
            Action::Tower(action) => self.play_tower(action)?,
            Action::Buy(upgrade) => self.buy(upgrade)?,
            Action::Order(orders) => {
                if orders.plot as u32 > self.owned.level(Upgrade::MinesPlots) {
                    return Err(MoveError::NotNow);
                }
                self.crews.orders = orders;
            }
            Action::Learn(talent) => {
                if !self.build.can_learn(talent) {
                    return Err(MoveError::NotNow);
                }
                if talent.price() > self.unspent() {
                    return Err(MoveError::TooExpensive);
                }
                self.build.talents.insert(talent);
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

    fn play_mines(&mut self, action: mines::MinesMove) -> Result<(), MoveError> {
        let played = self.mines.play(action, &mut self.rng)?;
        self.build.moved();
        match played {
            mines::Played::Nothing => {}
            mines::Played::Banked(ore) => self.earn(Stock::ore(ore)),
            mines::Played::Ended(outcome) => {
                let ore = pay::ore(outcome) * self.hand_pay(GameId::Mines);
                let kept = self.build.haul_kept();
                let safe = self.mines.settle(outcome.won, ore, kept);
                self.earn(Stock::ore(safe));
                if outcome.won {
                    self.win(GameId::Mines);
                } else {
                    self.build.slipped();
                }
            }
        }
        Ok(())
    }

    fn play_merge(&mut self, action: merge::MergeMove) -> Result<(), MoveError> {
        if !self.owned.is_open(GameId::Merge) {
            return Err(MoveError::NotNow);
        }
        match action {
            merge::MergeMove::New => {
                self.spend(Stock::ore(self.owned.board_price()))?;
                self.merge.deal(self.owned.side(), &mut self.rng);
            }
            merge::MergeMove::Slide { direction } => {
                let played = self.merge.slide(direction, &mut self.rng)?;
                let alloy: f64 = played.merged.iter().map(pay::alloy).sum();
                self.earn(Stock::alloy(alloy * self.hand_pay(GameId::Merge)));
                if played.new_top.is_some_and(|top| top >= FIRST_WIN) {
                    self.win(GameId::Merge);
                }
            }
        }
        self.build.moved();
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
                self.tower.set_up(disks, self.owned.pegs());
            }
            tower::TowerMove::Carry { from, to } => {
                if self.tower.carry(tower::plan::Carry { from, to })? {
                    let tower::Tower { disks, moves, .. } = self.tower.tower;
                    let pegs = self.tower.tower.pegs.len() as u8;
                    let hours = pay::hours(disks, pegs, moves);
                    self.earn(Stock::hours(hours * self.hand_pay(GameId::Tower)));
                    self.win(GameId::Tower);
                }
            }
        }
        self.build.moved();
        Ok(())
    }

    fn win(&mut self, game: GameId) {
        if self.build.has(Talent::SharedNotes) {
            let earned = self.rates().earned;
            let notes = match game {
                GameId::Mines => Stock::ore(earned.ore),
                GameId::Merge => Stock::alloy(earned.alloy),
                GameId::Tower => Stock::hours(earned.hours),
            };
            self.earn(notes * NOTES);
        }
        self.build.won(game);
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
        if !self.owned.is_on_offer(upgrade) {
            return Err(MoveError::NotNow);
        }
        let price = upgrade
            .price(self.owned.level(upgrade))
            .ok_or(MoveError::NotNow)?;
        self.spend(price)?;
        self.owned.add(upgrade);
        self.crews.hire(&self.owned);
        if upgrade == Upgrade::MergeDesk {
            self.merge.deal(self.owned.side(), &mut self.rng);
        }
        Ok(())
    }

    /// Gives an edition what its veterans bring, if there are any.
    fn call_veterans(&mut self) {
        if !self.build.has(Talent::Veterans) {
            return;
        }
        let was_open = self.owned.is_open(GameId::Merge);
        for (upgrade, level) in [
            (Upgrade::MinesCrew, 2),
            (Upgrade::MinesLogic, 1),
            (Upgrade::MergeDesk, 1),
            (Upgrade::MergeCrew, 2),
            (Upgrade::MergeLogic, 1),
            (Upgrade::TowerDesk, 1),
            (Upgrade::TowerCrew, 2),
        ] {
            while self.owned.level(upgrade) < level {
                self.owned.add(upgrade);
            }
        }
        self.crews.hire(&self.owned);
        if !was_open {
            self.merge.deal(self.owned.side(), &mut self.rng);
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
        self.stock = Stock::default();
        self.owned = Owned::default();
        self.crews = Crews::default();
        self.build.turn_page();
        self.mines.clear();
        self.merge.clear();
        self.tower.set_up(SHORTEST, 3);
        self.call_veterans();
        Ok(())
    }

    fn unspent(&self) -> u32 {
        self.editions.acclaim - self.build.spent()
    }

    fn acclaim_pay(&self) -> f64 {
        1.0 + ACCLAIM_PAY * f64::from(self.editions.acclaim)
    }

    /// Multiplies what a board solved by hand pays.
    fn hand_pay(&self, game: GameId) -> f64 {
        let faster = self.owned.pace(game) / Owned::default().pace(game);
        let help = 1.0 + HELP[game as usize] * f64::from(self.owned.crew(game)) * faster;
        self.owned.pay(game) * self.acclaim_pay() * help * self.build.hand(game)
    }

    fn boost(&self) -> Boost {
        GameId::ALL.map(|game| self.acclaim_pay() * self.build.bots(game))
    }

    fn rates(&self) -> Rates {
        self.crews.rates(&self.owned, self.boost())
    }

    /// Lets time pass until `now`, in milliseconds since 1970. After a long gap
    /// this returns what the bots did in the meantime.
    pub fn advance(&mut self, now: f64) -> Option<Absence> {
        let before = self.clock.replace(now).unwrap_or(now);
        // A clock that was set back must not take anything away.
        let seconds = ((now - before) / 1000.0).max(0.0);
        if seconds > AWAY {
            return Some(self.rest(seconds));
        }
        let boost = self.boost();
        let earned = self
            .crews
            .work(seconds, &self.owned, boost, &mut self.stock, &mut self.rng);
        self.editions.lifetime += earned.value();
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
        for _ in 0..slices as u32 {
            let (earned, ore_used) = self.rates().over(slice, self.stock.ore);
            self.earn(earned);
            self.stock.ore = (self.stock.ore - ore_used).max(0.0);
            total += earned;
            total.ore -= ore_used;
            self.build.pass(slice);
        }
        self.build.pass_idle(seconds - worked);
        Absence {
            seconds,
            worked,
            earned: total,
        }
    }

    pub fn view(&self) -> View {
        let rates = self.rates();
        let (flow, used) = rates.over(1.0, self.stock.ore);
        View {
            stock: self.stock,
            rates: Stock {
                ore: flow.ore - used,
                ..flow
            },
            ore_used: used,
            offers: self.offers(),
            crews: CrewView {
                boards: self.crews.boards(),
                orders: self.crews.orders,
                plots: self.owned.level(Upgrade::MinesPlots) + 1,
            },
            hand_pay: GameId::ALL.map(|game| self.hand_pay(game)),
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
            },
            night: self.owned.night() * self.build.night(),
            mines: self.mines.view(),
            merge: self.owned.is_open(GameId::Merge).then(|| MergeDesk {
                board: self.merge.view(),
                price: self.owned.board_price(),
            }),
            tower: self.owned.is_open(GameId::Tower).then(|| TowerDesk {
                board: self.tower.view(),
                shortest: SHORTEST,
                tallest: self.owned.tallest(),
            }),
        }
    }

    fn offers(&self) -> Vec<Offer> {
        let on_offer = Upgrade::ALL
            .into_iter()
            .filter(|&upgrade| self.owned.is_on_offer(upgrade));
        on_offer
            .map(|upgrade| {
                let level = self.owned.level(upgrade);
                let price = upgrade.price(level);
                Offer {
                    upgrade,
                    level,
                    highest: upgrade.highest(),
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
            && self.owned.is_valid()
            && self.crews.is_valid(&self.owned)
            && self.build.is_valid()
            && self.build.spent() <= self.editions.acclaim
            && self.editions.lifetime.is_finite()
            && self.editions.lifetime >= 0.0
            && self.mines.is_valid()
            && self.merge.is_valid()
            && self.tower.is_valid()
    }

    /// Adds to the stock without earning it. For tests.
    pub fn cheat(&mut self, amount: f64) {
        self.stock += Stock {
            ore: amount,
            alloy: amount,
            hours: amount,
        };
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
    pub hand_pay: [f64; 3],
    pub build: BuildView,
    /// Seconds that bots keep working while the game is closed.
    pub night: f64,
    pub mines: mines::MinesView,
    /// Missing until 2048 is open.
    pub merge: Option<MergeDesk>,
    /// Missing until the Tower of Hanoi is open.
    pub tower: Option<TowerDesk>,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    pub upgrade: Upgrade,
    pub level: u32,
    /// Missing if it can be bought without end.
    pub highest: Option<u32>,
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
    pub talents: [TalentView; 9],
    /// Multiplies everything, thanks to acclaim.
    pub pay: f64,
    /// Multiplies what bots earn, thanks to running for long.
    pub momentum: f64,
    pub form: Form,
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
}

#[cfg(test)]
mod tests {
    use super::*;
    use mines::{MinesMove, MinesSize};

    const HOUR: f64 = 3_600_000.0;

    fn with_everything() -> Game {
        let mut game = Game::new(1);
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
            game.cheat(1e4);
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
        ] {
            assert_eq!(serde_json::from_str::<Action>(text).unwrap(), action);
        }
    }

    #[test]
    fn a_first_board_pays_for_a_first_upgrade() {
        let mut game = Game::new(4);
        finish_board(&mut game, false);
        assert_eq!(game.view().mines.haul, 54.0 * 4.0);
        assert_eq!(game.stock, Stock::default(), "a haul isn't safe yet");
        game.act(Action::Mines(MinesMove::Bank)).unwrap();
        game.act(Action::Buy(Upgrade::MinesYield)).unwrap();
        assert_eq!(game.stock, Stock::ore(216.0 - 60.0));
        assert_eq!(
            game.act(Action::Buy(Upgrade::MinesCrew)),
            Err(MoveError::TooExpensive)
        );
        assert_eq!(
            game.act(Action::Buy(Upgrade::TowerCrew)),
            Err(MoveError::NotNow)
        );
    }

    #[test]
    fn a_mine_costs_only_the_haul() {
        let mut game = Game::new(4);
        game.cheat(100.0);
        finish_board(&mut game, false);
        let size = MinesSize::Small;
        game.act(Action::Mines(MinesMove::New { size })).unwrap();
        finish_board(&mut game, true);
        assert_eq!(game.view().mines.haul, 0.0);
        assert!(game.stock.ore > 100.0);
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
        assert_eq!(view.hand_pay, [1.2; 3]);
        assert_eq!(game.act(Action::Publish), Err(MoveError::NotNow));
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
    fn veterans_open_every_game_at_once() {
        let mut game = Game::new(1);
        game.earn(Stock::ore(1e6 * FIRST_ACCLAIM));
        game.act(Action::Publish).unwrap();
        for talent in [Talent::Momentum, Talent::NightShift, Talent::Veterans] {
            game.act(Action::Learn(talent)).unwrap();
        }
        let view = game.view();
        assert_eq!(view.crews.boards.tower.len(), 2);
        assert_eq!(view.merge.unwrap().board.tiles.len(), 2);
        assert!(game.is_valid());
    }
}
