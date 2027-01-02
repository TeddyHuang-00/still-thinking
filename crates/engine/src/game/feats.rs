//! Notices what the player has achieved.

use super::Game;
use crate::{
    arrows::ArrowsSize,
    build::Talent,
    feats::{Feat, LUCKY, Sheet},
    gallery::Set,
    mines::bot::Outcome,
    nonogram::NonogramSize,
    pipes::PipesSize,
    power::Length,
    records,
    shop::{GameId, Owned, Upgrade},
    snake::SnakeStatus,
    sudoku::{rules::SudokuSize, solver::Technique},
    volume::Perk,
};

const HOUR: f64 = 3600.0;
/// How many games it takes to have been about everywhere.
const SEVERAL: usize = 7;

/// Research, all of it.
const STUDIES: [Upgrade; 8] = [
    Upgrade::StudyLines,
    Upgrade::StudyPairs,
    Upgrade::StudyWings,
    Upgrade::StudyPractice,
    Upgrade::StudyTempo,
    Upgrade::StudyOffices,
    Upgrade::StudyShifts,
    Upgrade::StudyReviews,
];

impl Game {
    pub(super) fn achieve(&mut self, feat: Feat, done: bool) {
        if done {
            self.feats.add(feat);
        }
    }

    /// Gives out every stamp that can be told from how things are now.
    pub(super) fn take_stock(&mut self) {
        let new: Vec<Feat> = self.feats.missing().filter(|&f| self.deserves(f)).collect();
        for feat in new {
            self.feats.add(feat);
        }
    }

    pub fn deserves(&self, feat: Feat) -> bool {
        let owned = &self.owned;
        let crews = || GameId::ALL.into_iter().map(|game| owned.crew(game));
        let bots = || crews().sum::<u32>();
        let solved = |game| self.records.all().solved[game];
        let has = |upgrade| owned.has(upgrade);
        match feat {
            Feat::HelloWorld => self.records.all().boards() > 0,
            Feat::MyMachine => bots() > 0,
            Feat::Over9000 => self.stock.ore > 9000.0,
            Feat::ThatsTheGame => self.merge.best >= 11,
            Feat::Nokia => self.snake.bites() >= 50,
            Feat::ChainOfThought => self.mines.chain >= 5,
            Feat::TheAnswer => self.records.all().boards() >= 42,
            Feat::ShipIt => self.records.finished > 0,
            Feat::TakeThis => GameId::ALL.into_iter().any(|game| owned.helper(game) > 0.0),
            Feat::TakeMyMoney => self.records.all().bought >= 100,
            Feat::Overlords => bots() >= 30,
            Feat::ScalingLaws => owned.iter().any(|(_, level)| level >= 100),
            Feat::TenTimes => GameId::ALL.into_iter().any(|game| {
                let first = Owned::default().pace(game);
                owned.crew(game) > 0 && owned.pace(game) >= 10.0 * first
            }),
            Feat::NeverGiveUp => self.build.form.streak >= 20,
            Feat::TenThousandHours => self.stock.hours >= 10_000.0,
            Feat::TrueFans => self.editions.acclaim >= 1000,
            Feat::Sudo => solved(GameId::Sudoku) > 0,
            Feat::DeepResearch => STUDIES.into_iter().any(has),
            Feat::Cogito => STUDIES
                .into_iter()
                .all(|study| study.highest(0) == Some(owned.level(study))),
            Feat::Agi => Talent::all().all(|talent| self.build.has(talent)),
            Feat::SeriesOfTubes => solved(GameId::Pipes) > 0,
            Feat::DependencyHell => self.main.stops(owned, 0).len() >= SEVERAL,
            Feat::RateLimited => {
                let speed = self.drive().speed;
                let mut games = GameId::ALL.into_iter();
                games.any(|game| owned.crew(game) > 0 && owned.pace(game) * speed[game] > 10.0)
            }
            Feat::SoulPainter => self.gallery.total() > 0,
            Feat::NightAtTheMuseum => Set::ALL.into_iter().any(|set| self.gallery.has_all(set)),
            Feat::PixelPerfect => solved(GameId::Nonogram) >= 100,
            Feat::NewGamePlus => self.volumes.number >= 2,
            Feat::Deeper => self.volumes.number >= 3,
            Feat::AllOfThem => records::solved_in(&self.records.edition) >= SEVERAL,
            Feat::AllYourBase => bots() >= 100,
            Feat::ContextWindow => self.merge.best >= 17,
            Feat::Balanced => {
                let alike = |size| crews().filter(|&crew| crew == size).count();
                crews().any(|size| size >= 5 && alike(size) >= SEVERAL)
            }
            Feat::CorrectHorse => self.password.cracked > 0,
            Feat::Boomer => self.reversi.won > 0,
            Feat::ItsAlive => self.life.best > 0,
            Feat::Avogadro => GameId::ALL
                .into_iter()
                .any(|game| self.stock.made_in(game) >= 6.02e23),
            Feat::Snap => Perk::ALL.into_iter().all(|perk| self.volumes.has(perk)),
            Feat::MonaLisa => Set::ALL.into_iter().all(|set| self.gallery.has_all(set)),
            Feat::GroundhogDay => self.records.finished >= 100,
            // The first volume has no twist, and the last one isn't over yet.
            Feat::PlotTwist => self.volumes.number as usize > GameId::ALL.len() + 1,
            Feat::Singularity => self.editions.acclaim >= 1_000_000_000,
            Feat::OneMoreTurn => self.sitting >= 3.0 * HOUR,
            Feat::IdleHands => self.sitting <= -HOUR,
            // The rest happens at some moment and is noticed there.
            _ => false,
        }
    }

    /// Call it before the outcome touches the chain.
    pub(super) fn judge_mines(&mut self, outcome: Outcome) {
        if outcome.won {
            let burnt = self.mines.fuses < self.mines_tools().fuses;
            self.achieve(Feat::TaskFailed, burnt);
            return;
        }
        self.achieve(Feat::PressF, self.mines.chain >= 5);
        self.achieve(Feat::Hallucination, self.mines.has_wrong_flag());
    }

    pub(super) fn judge_tower(&mut self) {
        let tower = &self.tower.tower;
        let fewest = tower.fewest_moves();
        let flawless = tower.disks >= 6 && tower.moves <= fewest;
        let solo =
            self.tower.solo && self.manual(GameId::Tower) && tower.grip == 1 && fewest >= 100;
        self.achieve(Feat::SoloTower, solo);
        self.achieve(Feat::Flawless, flawless);
    }

    pub(super) fn judge_snake(&mut self) {
        let status = self.snake.status;
        self.achieve(Feat::Snaaake, status == SnakeStatus::Crashed);
        self.achieve(Feat::Ouroboros, status == SnakeStatus::Full);
    }

    /// Call it when a grid has been solved.
    pub(super) fn judge_sudoku(&mut self) {
        let large = self.sudoku.size == SudokuSize::Large;
        let hardest = self.sudoku.grade == Technique::Wings;
        self.achieve(Feat::TenthDigit, large);
        self.achieve(Feat::GalaxyBrain, large && hardest);
    }

    /// Call it when all water has arrived.
    pub(super) fn judge_pipes(&mut self) {
        let desk = &self.pipes;
        let (size, rubber) = (desk.size, desk.loose.len());
        let thrifty = desk.turns <= desk.fewest;
        self.achieve(Feat::WaterEverywhere, size == PipesSize::Huge);
        self.achieve(Feat::RubberDuck, rubber >= 2);
        self.achieve(Feat::MeasureTwice, thrifty && size >= PipesSize::Medium);
    }

    /// Call it when a picture is done.
    pub(super) fn judge_nonogram(&mut self) {
        let (huge, slips) = (
            self.nonogram.size == NonogramSize::Huge,
            self.nonogram.slips,
        );
        self.achieve(Feat::HappyAccident, self.nonogram.has_mistake());
        self.achieve(Feat::BigPicture, huge);
        self.achieve(Feat::ZeroShot, huge && slips == 0);
    }

    /// Call it after a move of Arrows.
    pub(super) fn judge_arrows(&mut self, won: bool) {
        let desk = &self.arrows;
        let (huge, bumps, longest) = (desk.size == ArrowsSize::Huge, desk.bumps, desk.longest);
        self.achieve(Feat::InTheKnee, bumps > 0);
        self.achieve(Feat::ComingTogether, longest >= 15);
        self.achieve(Feat::NoScope, won && huge && bumps == 0);
    }

    pub(super) fn judge_absence(&mut self, seconds: f64, worked: f64) {
        self.achieve(Feat::Compiling, seconds >= HOUR);
        self.achieve(Feat::LetThemCook, worked >= 8.0 * HOUR);
        self.achieve(Feat::TouchGrass, seconds >= 24.0 * HOUR);
    }

    /// Call it before the edition ends.
    pub(super) fn judge_edition(&mut self, gained: u64) {
        let quick = self.records.edition.time() <= 600.0;
        self.achieve(Feat::Speedrun, quick);
        // Later on, points come by the dozen from the first second.
        let little = gained == 1 || gained <= self.editions.acclaim / 100;
        self.achieve(Feat::TableFlip, little);
    }

    /// Follows how long the player has been playing without a break. It counts
    /// backwards while they only watch.
    pub(super) fn sit(&mut self, seconds: f64) {
        self.sitting = if self.build.is_playing() {
            self.sitting.max(0.0) + seconds
        } else {
            self.sitting.min(0.0) - seconds
        };
    }

    /// Every so often a win brings luck.
    pub(super) fn try_luck(&mut self, game: GameId) {
        let lucky = self.records.all().boards().is_multiple_of(LUCKY);
        if lucky
            && self.build.is_playing()
            && self.feats.is_full(Sheet::Living)
            && self.power.can_surge(game, Length::Short)
        {
            self.power.start_surge(game, Length::Short);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        feats::{BULK, EAGER, HURRY, MISSED, MORE_SLOTS, PATRON, POCKET_MONEY, PRESSURE},
        game::{Action, FIRST_ACCLAIM, MoveError},
        mains::Main,
        mines::{Density, MinesMove, MinesSize, board::MinesStatus},
        nonogram::{self, NonogramMove},
        stock::Stock,
    };

    /// A game with every stamp of one sheet.
    fn with_sheet(game: &Game, sheet: Sheet) -> Game {
        let mut game = game.clone();
        for feat in &Feat::ALL[6 * sheet as usize..][..6] {
            game.feats.add(*feat);
        }
        assert!(game.feats.is_full(sheet));
        game
    }

    /// A game in its second edition, with some of everything.
    fn rich() -> Game {
        let mut game = Game::new(3);
        game.editions.acclaim = 1_000_000;
        game.editions.number = 2;
        for upgrade in Upgrade::ALL {
            game.owned.add(upgrade);
        }
        game.hire();
        game.open_games();
        game.main = Main::through([GameId::Mines, GameId::Merge]);
        game.cheat(1e30);
        game
    }

    /// A game of somebody who owns everything that there is.
    fn late(seed: u64) -> Game {
        let mut game = Game::new(seed);
        for perk in Perk::ALL {
            game.volumes.turn(Some(perk), None);
        }
        game.editions.acclaim = 1_000_000_000;
        game.editions.number = 30;
        for talent in Talent::all() {
            game.build.talents.insert(talent);
        }
        game.begin();
        game.refit(|game| {
            for upgrade in Upgrade::ALL {
                let highest = upgrade.highest(game.room()).unwrap_or(150);
                while game.owned.level(upgrade) < highest {
                    game.owned.add(upgrade);
                }
            }
            game.hire();
        });
        game.cheat(1e60);
        game
    }

    type Change = fn(&mut Game);

    #[test]
    fn stamps_follow_from_what_the_player_has() {
        let cases: [(Feat, Change); 12] = [
            (Feat::HelloWorld, |g| g.win(GameId::Mines)),
            (Feat::MyMachine, |g| g.owned.add(Upgrade::MinesCrew)),
            (Feat::Over9000, |g| g.stock.ore = 9001.0),
            (Feat::ThatsTheGame, |g| g.merge.best = 11),
            (Feat::TakeThis, |g| g.owned.add(Upgrade::MergeHelper)),
            (Feat::TenThousandHours, |g| g.stock.hours = 1e4),
            (Feat::TrueFans, |g| g.editions.acclaim = 1000),
            (Feat::ScalingLaws, |g| {
                for _ in 0..100 {
                    g.owned.add(Upgrade::MinesYield);
                }
            }),
            (Feat::Avogadro, |g| g.stock.flow = 6.1e23),
            (Feat::Compiling, |g| {
                g.leave(HOUR);
            }),
            (Feat::OneMoreTurn, |g| {
                g.moved(GameId::Mines);
                g.sitting = 3.0 * HOUR - 1.0;
                g.watch(1.0);
            }),
            (Feat::IdleHands, |g| g.watch(HOUR)),
        ];
        for (feat, change) in cases {
            let mut game = Game::new(1);
            game.take_stock();
            assert!(!game.feats.has(feat), "{feat:?} is for nothing");
            change(&mut game);
            game.take_stock();
            assert!(game.feats.has(feat), "{feat:?}");
        }
    }

    #[test]
    fn the_stamp_for_a_tile_needs_the_number_that_is_on_it() {
        let mut game = Game::new(1);
        for _ in 0..3 {
            game.owned.add(Upgrade::MergeSeeds);
        }
        game.merge.best = 10;
        assert!(!game.deserves(Feat::ThatsTheGame));
        game.merge.best = 11;
        assert!(game.deserves(Feat::ThatsTheGame));
    }

    #[test]
    fn force_push_needs_an_arrow_that_was_actually_blocked() {
        use crate::arrows::ArrowsMove;

        let mut game = rich();
        for free in [true, false] {
            let desk = game.view().arrows.unwrap();
            let cell = desk
                .arrows
                .iter()
                .find(|arrow| !arrow.gone && arrow.free == Some(free))
                .unwrap()
                .cells[0];
            game.act(Action::Arrows(ArrowsMove::Force { cell }))
                .unwrap();
            assert_eq!(game.feats.has(Feat::ForcePush), !free);
            assert_eq!(
                game.view().arrows.unwrap().force,
                desk.force - u8::from(!free)
            );
        }
    }

    #[test]
    fn a_mine_brings_the_stamp_for_it() {
        let mut game = Game::new(1);
        let dig = |cell| Action::Mines(MinesMove::Dig { cell });
        game.act(dig(40)).unwrap();
        let area = MinesSize::Small.board(Density::Usual, false).grid().area();
        let mine = (0..area).find(|&cell| game.mines.is_mine(cell)).unwrap();
        game.act(dig(mine)).unwrap();
        assert_eq!(game.view().mines.status, MinesStatus::Lost);
        assert!(game.feats.has(Feat::SkillIssue));
        assert!(!game.feats.has(Feat::Hallucination));
        assert_eq!(game.records().all.lost, 1);
    }

    #[test]
    fn tools_dont_get_in_the_way_of_stamps_for_mines() {
        for size in MinesSize::ALL {
            let mut game = late(size as u64);
            let new = MinesMove::New {
                size,
                density: Density::Many,
            };
            // Nobody knows where the mines are, so this digs anywhere, once on
            // every board.
            let mut boards = 0;
            while !game.feats.has(Feat::Leeroy) {
                game.act(Action::Mines(new)).unwrap();
                let covered = game.view().mines.cells.find('.');
                if let Some(cell) = covered.filter(|_| game.mines.done().is_some()) {
                    game.act(Action::Mines(MinesMove::Dig { cell })).unwrap();
                }
                boards += 1;
                assert!(boards < 40, "{size:?}");
            }
            assert!(game.feats.has(Feat::SkillIssue), "{size:?}");
        }
    }

    #[test]
    fn mistakes_count_even_if_an_eraser_makes_up_for_them() {
        // Leave the paper blank. Automatic starting lines can reveal every
        // empty square.
        let mut game = Game::new(1);
        game.refit(|game| {
            game.owned.add(Upgrade::NonogramEraser);
            game.owned.fill_gaps();
        });
        let size = NonogramSize::Small;
        game.act(Action::Nonogram(NonogramMove::New { size }))
            .unwrap();
        let cells = game.view().nonogram.unwrap().cells;
        let mut covered = (0..cells.len()).filter(|&cell| cells.as_bytes()[cell] == b'.');
        let paper = covered.find(|&cell| !game.nonogram.is_ink(cell)).unwrap();
        let paint = |cell| Action::Nonogram(NonogramMove::Fill { cell });
        game.act(paint(paper)).unwrap();
        assert_eq!(game.nonogram.slips, 0);
        let solved = game.records.edition.solved[GameId::Nonogram];
        while game.records.edition.solved[GameId::Nonogram] == solved {
            assert!(game.help_nonogram(nonogram::bot::Skill::Overview));
        }
        assert!(game.feats.has(Feat::HappyAccident));
    }

    #[test]
    fn there_is_always_a_time_to_leave_for_little() {
        for acclaim in [1e6, 1e8, 1e10] {
            let mut game = late(1);
            game.editions.acclaim = acclaim as u64;
            game.editions.lifetime = FIRST_ACCLAIM * (2.0 * acclaim + 0.5_f64).powi(3);
            game.act(Action::Publish).unwrap();
            assert!(!game.feats.has(Feat::TableFlip), "{acclaim}");
            let mut now = 0.0;
            game.advance(now);
            while game.editions.pending() == 0 {
                now += 100.0;
                game.advance(now);
            }
            game.act(Action::Publish).unwrap();
            assert!(game.feats.has(Feat::TableFlip), "{acclaim}");
        }
    }

    #[test]
    fn the_page_can_only_claim_what_it_alone_can_see() {
        let mut game = Game::new(1);
        game.act(Action::Achieve(Feat::Konami)).unwrap();
        assert!(game.feats.has(Feat::Konami));
        let cheat = game.act(Action::Achieve(Feat::Singularity));
        assert_eq!(cheat, Err(MoveError::NotNow));
    }

    #[test]
    fn full_sheets_bring_their_perks() {
        let plain = rich();
        let with = |sheet| with_sheet(&plain, sheet);

        let mut next = with(Sheet::Basics);
        next.editions.lifetime = 1e30 * FIRST_ACCLAIM;
        next.act(Action::Publish).unwrap();
        assert_eq!(next.stock, Stock::ore(POCKET_MONEY));

        let helper = |game: &Game| game.helper(GameId::Mines);
        assert!((helper(&with(Sheet::Learning)) / helper(&plain) - EAGER).abs() < 1e-9);
        for (mut game, repeat) in [(plain.clone(), false), (with(Sheet::Shipping), true)] {
            game.act(Action::Learn(crate::build::Talent::Streak))
                .unwrap();
            assert_eq!(game.refund().is_some_and(|refund| refund.repeat), repeat);
            if repeat {
                game.act(Action::Forget).unwrap();
                game.act(Action::Learn(crate::build::Talent::Streak))
                    .unwrap();
                assert!(game.refund().unwrap().repeat);
            }
        }

        let price = |game: &Game, upgrade| game.price(upgrade).unwrap().value();
        let cheap = with(Sheet::Scaling);
        let share = price(&cheap, Upgrade::MinesYield) / price(&plain, Upgrade::MinesYield);
        assert!((share - BULK).abs() < 0.01);
        assert_eq!(
            price(&cheap, Upgrade::MinesHelper),
            price(&plain, Upgrade::MinesHelper)
        );
        assert_eq!(with(Sheet::Thinking).slots(), plain.slots() + MORE_SLOTS);
        assert_eq!(Game::new(1).slots(), 0);

        let first = |game: &Game| game.view().main.unwrap().stops[0].upstream;
        assert_eq!(first(&with(Sheet::Plumbing)), first(&plain) + PRESSURE);
        let picture = |game: &Game| game.picture_price().unwrap();
        assert!((picture(&with(Sheet::Painting)) / picture(&plain) - PATRON).abs() < 0.01);

        let mut back = with(Sheet::Again);
        let before = back.rates().earned.ore;
        back.leave(MISSED);
        assert!(back.rates().earned.ore / before > 0.99 * HURRY);

        let far = with(Sheet::Beyond).all_pay() / plain.all_pay();
        assert!((far - 7.0).abs() < 1e-9);
    }

    #[test]
    fn every_seventh_win_is_lucky() {
        let mut game = with_sheet(&rich(), Sheet::Living);
        game.moved(GameId::Sudoku);
        for win in 1..=14 {
            assert!(!game.power.is_surging(GameId::Sudoku));
            game.win(GameId::Sudoku);
            assert_eq!(game.power.is_surging(GameId::Sudoku), win % LUCKY == 0);
            game.power.pass(10.0);
        }
        // Nobody is lucky while helpers play alone.
        game.watch(100.0);
        for _ in 0..7 {
            game.win(GameId::Sudoku);
        }
        assert!(!game.power.is_surging(GameId::Sudoku));
    }
}
