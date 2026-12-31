//! The bots of every game, working in real time or summed up over an absence.

use serde::{Deserialize, Serialize};

use crate::{
    arrows, averages,
    each::Each,
    merge::{self, bot::Step, slide},
    mines,
    nonogram::{self, Easel},
    pay, pipes,
    rng::Rng,
    settings::NextBoards,
    shop::{GameId, Owned},
    snake,
    stock::Stock,
    sudoku, tower,
};

/// Bots of one game. They take turns, so their boards don't all move at once.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
struct Crew<Bot> {
    bots: Vec<Bot>,
    /// Moves earned but not yet made.
    due: f64,
    turn: usize,
}

impl<Bot> Default for Crew<Bot> {
    fn default() -> Self {
        Self {
            bots: vec![],
            due: 0.0,
            turn: 0,
        }
    }
}

/// The most moves that a bot really makes in a second. The page shows no more,
/// and a phone couldn't keep up with a thousand. A faster bot makes moves that
/// count for several.
const MOST_MOVES: f64 = 10.0;

impl<Bot> Crew<Bot> {
    /// Makes every move that falls within some seconds. A step tells whether it
    /// has won a board, and this whether the first bot has.
    fn work(&mut self, moves: f64, mut step: impl FnMut(&mut Bot) -> bool) -> bool {
        let mut won = false;
        if self.bots.is_empty() {
            return won;
        }
        self.due += moves;
        while self.due >= 1.0 {
            self.due -= 1.0;
            self.turn = (self.turn + 1) % self.bots.len();
            won |= step(&mut self.bots[self.turn]) && self.turn == 0;
        }
        won
    }

    fn is_valid(&self, count: u32) -> bool {
        self.bots.len() == count as usize && (0.0..1.0).contains(&self.due)
    }
}

/// What the player tells the bots to do.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct Orders {
    /// Whether 2048 bots may take ore for new boards.
    pub merging: bool,
}

impl Default for Orders {
    fn default() -> Self {
        Self { merging: true }
    }
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Crews {
    pub orders: Orders,
    /// Not saved: these boards are short, so bots start new ones after a
    /// reload.
    #[serde(skip)]
    mines: Crew<mines::bot::Bot>,
    merge: Crew<merge::bot::Bot>,
    tower: Crew<tower::Bot>,
    snake: Crew<snake::bot::Bot>,
    /// Not saved either.
    #[serde(skip)]
    sudoku: Crew<sudoku::bot::Bot>,
    #[serde(skip)]
    pipes: Crew<pipes::bot::Bot>,
    #[serde(skip)]
    nonogram: Crew<nonogram::bot::Bot>,
    #[serde(skip)]
    arrows: Crew<arrows::bot::Bot>,
}

/// What makes the bots of each game better than their upgrades alone would.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Drive {
    /// Multiplies what they earn.
    pub pay: Each<f64>,
    /// Multiplies how fast they work.
    pub speed: Each<f64>,
    /// The games whose boards have another rule.
    pub twisted: Each<bool>,
    /// What they play on.
    pub boards: NextBoards,
}

impl Default for Drive {
    fn default() -> Self {
        Self {
            pay: Each::all(1.0),
            speed: Each::all(1.0),
            twisted: Each::all(false),
            boards: NextBoards::default(),
        }
    }
}

impl Drive {
    /// The rules for the next tower.
    fn tower(&self, owned: &Owned) -> tower::Shape {
        tower::Shape {
            disks: self.boards.disks,
            ..owned.tower_shape(self.twisted[GameId::Tower])
        }
    }
}

impl Crews {
    /// Hires until every owned bot has a board.
    pub fn hire(&mut self, owned: &Owned, drive: &Drive) {
        let count = |game| owned.crew(game) as usize;
        let Drive {
            twisted, boards, ..
        } = drive;
        self.mines.bots.resize_with(count(GameId::Mines), || {
            mines::bot::Bot::new((boards.mines, boards.density), twisted[GameId::Mines])
        });
        self.merge.bots.resize_with(count(GameId::Merge), || {
            merge::bot::Bot::new(twisted[GameId::Merge])
        });
        self.tower
            .bots
            .resize_with(count(GameId::Tower), || tower::Bot::new(drive.tower(owned)));
        self.snake.bots.resize_with(count(GameId::Snake), || {
            snake::bot::Bot::new(owned.court(), twisted[GameId::Snake])
        });
        self.sudoku.bots.resize_with(count(GameId::Sudoku), || {
            sudoku::bot::Bot::new(boards.sudoku, twisted[GameId::Sudoku])
        });
        self.pipes.bots.resize_with(count(GameId::Pipes), || {
            pipes::bot::Bot::new(boards.pipes, twisted[GameId::Pipes])
        });
        self.nonogram.bots.resize_with(count(GameId::Nonogram), || {
            nonogram::bot::Bot::new(boards.nonogram, twisted[GameId::Nonogram])
        });
        self.arrows.bots.resize_with(count(GameId::Arrows), || {
            arrows::bot::Bot::new(boards.arrows, twisted[GameId::Arrows])
        });
    }

    /// Plays real boards for some seconds. 2048 boards are paid for from
    /// `stock`, and everything earned is added to it and returned. A picture on
    /// the easel comes before all others.
    pub fn work(
        &mut self,
        seconds: f64,
        owned: &Owned,
        drive: Drive,
        easel: &Easel,
        stock: &mut Stock,
        rng: &mut Rng,
    ) -> Worked {
        let pace = |game: GameId| owned.pace(game) * drive.speed[game];
        let moves = |game: GameId| {
            let bots = f64::from(owned.crew(game));
            seconds * bots * pace(game).min(MOST_MOVES)
        };
        // How many moves each one stands for.
        let weight = |game: GameId| (pace(game) / MOST_MOVES).max(1.0);
        let worth = |game: GameId| owned.pay(game) * drive.pay[game] * weight(game);
        let mut earned = Stock::default();
        let mut won = Each::all(false);

        let boards = drive.boards;
        let (skill, plot) = (owned.mines_skill(), (boards.mines, boards.density));
        won[GameId::Mines] = self.mines.work(moves(GameId::Mines), |bot| {
            let outcome = bot.step(skill, plot, rng);
            if let Some(outcome) = outcome {
                earned.ore += pay::ore(outcome) * worth(GameId::Mines);
            }
            outcome.is_some_and(|outcome| outcome.won)
        });
        stock.ore += earned.ore;

        let skill = owned.merge_skill();
        let price = owned.board_price() * weight(GameId::Merge);
        won[GameId::Merge] = self.merge.work(moves(GameId::Merge), |bot| {
            match bot.step(skill, rng) {
                Step::Merged(merged) => {
                    let alloy: f64 = merged.iter().map(pay::alloy).sum();
                    earned.alloy += alloy * worth(GameId::Merge);
                    return merged.iter().any(merge::is_large);
                }
                Step::Pausing => {}
                Step::NeedsBoard => {
                    if self.orders.merging && stock.ore >= price {
                        stock.ore -= price;
                        bot.deal(owned.side(), rng);
                    }
                }
            }
            false
        });
        stock.alloy += earned.alloy;

        let next = drive.tower(owned);
        won[GameId::Tower] = self.tower.work(moves(GameId::Tower), |bot| {
            let done = bot.step(next);
            if let Some(done) = done {
                earned.hours += pay::hours(done, done.fewest_moves()) * worth(GameId::Tower);
            }
            done.is_some()
        });
        stock.hours += earned.hours;

        let (skill, side) = (owned.snake_skill(), owned.court());
        won[GameId::Snake] = self.snake.work(moves(GameId::Snake), |bot| {
            let charge = bot.step(skill, side, rng);
            earned.charge += charge * worth(GameId::Snake);
            charge > 0.0 && bot.wins()
        });
        stock.charge += earned.charge;

        let (technique, next) = (owned.sudoku_skill(), (boards.sudoku, boards.grade));
        won[GameId::Sudoku] = self.sudoku.work(moves(GameId::Sudoku), |bot| {
            let insight = bot.step(technique, next, rng);
            earned.insight += insight * worth(GameId::Sudoku);
            insight > 0.0 && bot.wins()
        });
        stock.insight += earned.insight;

        let (skill, size) = (owned.pipes_skill(), boards.pipes);
        won[GameId::Pipes] = self.pipes.work(moves(GameId::Pipes), |bot| {
            let flow = bot.step(skill, size, rng);
            earned.flow += flow * worth(GameId::Pipes);
            flow > 0.0
        });
        stock.flow += earned.flow;

        let (skill, size) = (owned.nonogram_skill(), boards.nonogram);
        let mut hung = None;
        won[GameId::Nonogram] = self.nonogram.work(moves(GameId::Nonogram), |bot| {
            let done = bot.step(skill, size, easel, rng);
            if let Some(done) = done {
                earned.plates += done.plates * worth(GameId::Nonogram);
                hung = hung.or(done.hung);
            }
            done.is_some_and(|done| done.won)
        });
        stock.plates += earned.plates;

        let (skill, size) = (owned.arrows_skill(), boards.arrows);
        won[GameId::Arrows] = self.arrows.work(moves(GameId::Arrows), |bot| {
            let signals = bot.step(skill, size, rng);
            earned.signals += signals * worth(GameId::Arrows);
            signals > 0.0 && bot.wins()
        });
        stock.signals += earned.signals;
        Worked { earned, hung, won }
    }

    /// What the bots earn and spend in a second, on average, if ore never runs
    /// out.
    pub fn rates(&self, owned: &Owned, drive: Drive) -> Rates {
        let moves = |game: GameId| {
            let bots = f64::from(owned.crew(game)) * drive.speed[game];
            owned.pace(game) * bots
        };
        let worth = |game: GameId| moves(game) * owned.pay(game) * drive.pay[game];
        let Drive {
            twisted, boards, ..
        } = drive;
        let side = owned.side();
        let merging = averages::merging(owned.merge_skill(), side, twisted[GameId::Merge]);
        let working = f64::from(u8::from(self.orders.merging));
        Rates {
            earned: Stock {
                ore: averages::ore(
                    owned.mines_skill(),
                    boards.mines,
                    boards.density,
                    twisted[GameId::Mines],
                ) * worth(GameId::Mines),
                alloy: merging.alloy * worth(GameId::Merge) * working,
                hours: averages::hours(drive.tower(owned)) * worth(GameId::Tower),
                charge: averages::charge(
                    owned.snake_skill(),
                    owned.court(),
                    twisted[GameId::Snake],
                ) * worth(GameId::Snake),
                insight: averages::insight(boards.grade, boards.sudoku, twisted[GameId::Sudoku])
                    * worth(GameId::Sudoku),
                flow: averages::flow(owned.pipes_skill(), boards.pipes, twisted[GameId::Pipes])
                    * worth(GameId::Pipes),
                plates: averages::plates(
                    owned.nonogram_skill(),
                    boards.nonogram,
                    twisted[GameId::Nonogram],
                ) * worth(GameId::Nonogram),
                signals: averages::signals(
                    owned.arrows_skill(),
                    boards.arrows,
                    twisted[GameId::Arrows],
                ) * worth(GameId::Arrows),
            },
            ore_used: merging.boards * moves(GameId::Merge) * owned.board_price() * working,
        }
    }

    /// Moves that a bot of each game makes in a second, as far as anybody can
    /// see.
    pub fn pace(owned: &Owned, drive: Drive) -> Each<f64> {
        Each::new(|game| (owned.pace(game) * drive.speed[game]).min(MOST_MOVES))
    }

    pub fn is_valid(&self, owned: &Owned) -> bool {
        self.merge.is_valid(owned.crew(GameId::Merge))
            && self.tower.is_valid(owned.crew(GameId::Tower))
            && self.merge.bots.iter().all(merge::bot::Bot::is_valid)
            && self.tower.bots.iter().all(tower::Bot::is_valid)
            && self.snake.is_valid(owned.crew(GameId::Snake))
            && self.snake.bots.iter().all(snake::bot::Bot::is_valid)
    }

    pub fn boards(&self, seeds: u8) -> CrewBoards {
        let shown = |&power: &u8| slide::shown(power, seeds);
        CrewBoards {
            mines: self
                .mines
                .bots
                .iter()
                .map(|bot| bot.board().into())
                .collect(),
            merge: self
                .merge
                .bots
                .iter()
                .map(|bot| bot.tiles.used().iter().map(shown).collect())
                .collect(),
            tower: self
                .tower
                .bots
                .iter()
                .map(|bot| bot.tower.pegs.clone())
                .collect(),
            snake: self
                .snake
                .bots
                .iter()
                .map(|bot| bot.court.picture())
                .collect(),
            sudoku: self
                .sudoku
                .bots
                .iter()
                .map(sudoku::bot::Bot::picture)
                .collect(),
            pipes: self
                .pipes
                .bots
                .iter()
                .map(pipes::bot::Bot::picture)
                .collect(),
            nonogram: self
                .nonogram
                .bots
                .iter()
                .map(nonogram::bot::Bot::picture)
                .collect(),
            arrows: self
                .arrows
                .bots
                .iter()
                .map(arrows::bot::Bot::picture)
                .collect(),
        }
    }
}

/// What bots did in some time.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Worked {
    pub earned: Stock,
    /// The number of a picture for the gallery that one of them has finished.
    pub hung: Option<u8>,
    /// Whether the first bot of a game has won a board.
    pub won: Each<bool>,
}

/// Income and upkeep for each second.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Rates {
    pub earned: Stock,
    /// Ore that 2048 boards take.
    pub ore_used: f64,
}

impl Rates {
    /// The change over some seconds, given the ore at the start. Merging slows
    /// to whatever the ore allows.
    pub fn over(self, seconds: f64, ore: f64) -> Flow {
        let earned = self.earned * seconds;
        let wanted = self.ore_used * seconds;
        let used = wanted.min(ore + earned.ore);
        let share = if wanted > 0.0 { used / wanted } else { 1.0 };
        let alloy = earned.alloy * share;
        Flow {
            earned: Stock { alloy, ..earned },
            ore_used: used,
        }
    }
}

/// What bots earn and use up over some time.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Flow {
    pub earned: Stock,
    pub ore_used: f64,
}

/// A bot's Minesweeper board.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct MinesPicture {
    pub width: u8,
    /// See [`mines::board::Board::picture`] for the meaning of each character.
    pub cells: String,
}

impl From<&mines::board::Board> for MinesPicture {
    fn from(board: &mines::board::Board) -> Self {
        Self {
            width: board.grid().width,
            cells: board.picture(),
        }
    }
}

/// What the bots are doing, for drawing.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct CrewBoards {
    pub mines: Vec<MinesPicture>,
    /// The power of two in each cell, or 0. All zero while waiting for ore.
    pub merge: Vec<Vec<u8>>,
    /// The disks on each peg, from the bottom up.
    pub tower: Vec<Vec<Vec<u8>>>,
    /// See [`snake::court::Court::picture`] for the meaning of each character.
    pub snake: Vec<String>,
    /// See [`sudoku::bot::Bot::picture`] for the meaning of each number.
    pub sudoku: Vec<Vec<u8>>,
    pub pipes: Vec<pipes::PipesPicture>,
    /// One character for each square: `#` for ink and `.` for paper.
    pub nonogram: Vec<String>,
    pub arrows: Vec<arrows::ArrowsPicture>,
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{mines::Density, shop::Upgrade};

    fn owning(levels: &[(Upgrade, u32)]) -> Owned {
        let mut owned = Owned::default();
        for &(upgrade, level) in levels {
            for _ in 0..level {
                owned.add(upgrade);
            }
        }
        owned
    }

    fn busy() -> Owned {
        owning(&[
            (Upgrade::MinesCrew, 4),
            (Upgrade::MinesPace, 6),
            (Upgrade::MinesLogic, 1),
            (Upgrade::MergeDesk, 1),
            (Upgrade::MergeCrew, 3),
            (Upgrade::MergePace, 6),
            (Upgrade::MergeLogic, 2),
            (Upgrade::TowerDesk, 1),
            (Upgrade::TowerCrew, 2),
            (Upgrade::SnakeDesk, 1),
            (Upgrade::SnakeCrew, 4),
            (Upgrade::SnakePace, 6),
            (Upgrade::SnakeLogic, 1),
            (Upgrade::SudokuDesk, 1),
            (Upgrade::SudokuCrew, 4),
            (Upgrade::SudokuPace, 6),
            (Upgrade::SudokuGrids, 2),
            (Upgrade::StudyLines, 1),
            (Upgrade::PipesDesk, 1),
            (Upgrade::PipesCrew, 4),
            (Upgrade::PipesPace, 6),
            (Upgrade::PipesWorks, 2),
            (Upgrade::PipesLogic, 2),
            (Upgrade::NonogramDesk, 1),
            (Upgrade::NonogramCrew, 4),
            (Upgrade::NonogramPace, 6),
            (Upgrade::NonogramSizes, 2),
            (Upgrade::NonogramLogic, 2),
            (Upgrade::ArrowsDesk, 1),
            (Upgrade::ArrowsCrew, 4),
            (Upgrade::ArrowsPace, 6),
            (Upgrade::ArrowsSizes, 2),
            (Upgrade::ArrowsLogic, 2),
        ])
    }

    /// Bots on the largest boards that there are.
    fn plain(owned: &Owned) -> Drive {
        let boards = NextBoards {
            mines: owned.mines_tools().largest,
            density: Density::Usual,
            disks: owned.tallest(),
            sudoku: owned.grid(),
            grade: owned.sudoku_skill(),
            pipes: owned.works(),
            nonogram: owned.pictures(),
            arrows: owned.arrows(),
        };
        Drive {
            boards,
            ..Drive::default()
        }
    }

    #[test]
    fn eight_hours_on_average_match_eight_hours_played_out() {
        let owned = busy();
        let mut crews = Crews::default();
        crews.hire(&owned, &plain(&owned));
        let (mut stock, mut rng) = (Stock::ore(1e6), Rng::new(3));
        let mut lived = Stock::default();
        for _ in 0..8 * 3600 {
            lived += crews
                .work(1.0, &owned, plain(&owned), &None, &mut stock, &mut rng)
                .earned;
        }
        let used = 1e6 + lived.ore - stock.ore;
        let expected = crews.rates(&owned, plain(&owned)).over(8.0 * 3600.0, 1e6);
        let (expected, expected_used) = (expected.earned, expected.ore_used);
        for (lived, expected) in [
            (lived.ore, expected.ore),
            (lived.alloy, expected.alloy),
            (lived.hours, expected.hours),
            (lived.charge, expected.charge),
            (lived.insight, expected.insight),
            (lived.flow, expected.flow),
            (lived.plates, expected.plates),
            (used, expected_used),
        ] {
            assert!((lived / expected - 1.0).abs() < 0.05, "{lived} {expected}");
        }
    }

    #[test]
    fn faster_bots_make_no_more_moves_but_each_counts_for_more() {
        let owned = busy();
        let live = |times: f64| {
            let mut drive = plain(&owned);
            for game in GameId::ALL {
                drive.speed[game] = times * MOST_MOVES / owned.pace(game);
            }
            let mut crews = Crews::default();
            crews.hire(&owned, &drive);
            let (mut stock, mut rng) = (Stock::ore(1e12), Rng::new(3));
            let mut earned = Stock::default();
            for _ in 0..600 {
                let worked = crews.work(1.0, &owned, drive, &None, &mut stock, &mut rng);
                earned += worked.earned;
            }
            (crews.boards(0), earned)
        };
        let ((slow, once), (fast, often)) = (live(1.0), live(8.0));
        assert!(slow == fast, "they play the same boards");
        for game in GameId::ALL {
            let (once, often) = (once.made_in(game), often.made_in(game));
            assert!(once > 0.0 && (often / once - 8.0).abs() < 1e-6, "{game:?}");
        }
    }

    #[test]
    fn bots_never_spend_ore_that_is_not_there() {
        let owned = owning(&[
            (Upgrade::MinesCrew, 1),
            (Upgrade::MergeDesk, 1),
            (Upgrade::MergeCrew, 8),
            (Upgrade::MergePace, 15),
        ]);
        let mut crews = Crews::default();
        crews.hire(&owned, &plain(&owned));
        let (mut stock, mut rng) = (Stock::ore(250.0), Rng::new(3));
        for _ in 0..2_000 {
            crews.work(1.0, &owned, plain(&owned), &None, &mut stock, &mut rng);
            assert!(stock.is_valid());
        }
        let flow = crews.rates(&owned, plain(&owned)).over(1000.0, 0.0);
        assert!((flow.ore_used - flow.earned.ore).abs() < 1e-6 && flow.earned.alloy > 0.0);
    }

    #[test]
    fn idle_2048_bots_take_no_ore() {
        let owned = busy();
        let mut crews = Crews::default();
        crews.orders.merging = false;
        crews.hire(&owned, &plain(&owned));
        let (mut stock, mut rng) = (Stock::ore(1e6), Rng::new(3));
        let drive = plain(&owned);
        let earned = crews
            .work(100.0, &owned, drive, &None, &mut stock, &mut rng)
            .earned;
        assert_eq!(earned.alloy, 0.0);
        assert!(stock.ore >= 1e6);
        assert_eq!(crews.rates(&owned, plain(&owned)).ore_used, 0.0);
    }
}
