//! What talents do in the player's place.

use super::{Action, Game};
use crate::{
    arrows::{self, ArrowsMove},
    averages,
    build::Talent,
    gallery::Set,
    mines::{self, Density, MinesSize},
    nonogram::{self, NonogramSize},
    pipes::{self, PipesMove},
    power::{Length, Plug, surge_price},
    settings::{NextBoards, Pick, Settings, Wishes, join},
    shop::{GameId, SHORTEST, Upgrade},
    snake::SnakeMove,
    sudoku::{SudokuMove, rules::SudokuSize, solver::Technique},
};

/// The part at the end of a board that solves itself, and the one at its start.
const PART: f64 = 0.2;
/// Moves in a second for those parts.
const QUICK: f64 = 15.0;
/// How much of a board is solved after a break of so many seconds.
const HEAD_START: f64 = 0.6;
const BREAK: f64 = 600.0;
/// Towers stop growing by themselves before one takes more moves than this.
const PATIENCE: u32 = 100;
/// A surge may cost this share of the Charge in stock.
const SPARE: f64 = 0.1;
/// Seconds without a move before a new edition may start in front of the
/// player.
const NOBODY: f64 = 600.0;

impl Game {
    /// What the player picked, as far as it is possible, or what boards grow to
    /// by themselves.
    fn choose<T: Copy + Ord>(&self, pick: Option<T>, largest: T, grown: T, now: T) -> T {
        match pick {
            Some(pick) => pick.min(largest),
            None if self.build.uses(Talent::Growth) => grown,
            None => now.min(largest),
        }
    }

    /// The same for boards that grow as large as they can be.
    fn choose_size<T: Copy + Ord>(&self, pick: Option<T>, largest: T, now: T) -> T {
        self.choose(pick, largest, largest, now)
    }

    /// What the next board of each game is like.
    pub(super) fn next_boards(&self) -> NextBoards {
        let picks = &self.settings.picks;
        let tools = self.owned.mines_tools();
        let density = if tools.density {
            picks.density.unwrap_or(self.mines.density)
        } else {
            Density::Usual
        };
        let sudoku = self.choose_size(picks.sudoku, self.owned.grid(), self.sudoku.size);
        let grade = if sudoku == SudokuSize::Large {
            let hardest = self.owned.sudoku_tools().hardest;
            // Nobody should be stuck with a grid that the helper can't solve
            // either.
            let wanted = picks.grade.unwrap_or_else(|| self.owned.sudoku_skill());
            wanted.min(hardest)
        } else {
            Technique::Singles
        };
        NextBoards {
            mines: self.choose(
                picks.mines,
                tools.largest,
                self.best_plot(density),
                self.mines.size,
            ),
            density,
            disks: self
                .choose(
                    picks.disks,
                    self.owned.tallest(),
                    self.best_tower(),
                    self.tower.tower.disks,
                )
                .max(SHORTEST),
            sudoku,
            grade,
            pipes: self.choose_size(picks.pipes, self.owned.works(), self.pipes.size),
            nonogram: self.choose_size(picks.nonogram, self.owned.pictures(), self.nonogram.size),
            arrows: self.choose_size(picks.arrows, self.owned.arrows(), self.arrows.size),
        }
    }

    /// What the bots play on: the same as the player. Only their grids are as
    /// hard as they understand, unless the player wants easier ones.
    pub(super) fn crew_boards(&self) -> NextBoards {
        let next = self.next_boards();
        let skill = self.owned.sudoku_skill();
        let hardest = self.owned.sudoku_tools().hardest;
        let easier = self.settings.picks.grade.filter(|&grade| grade < hardest);
        NextBoards {
            grade: match easier {
                Some(grade) if next.sudoku == SudokuSize::Large => grade.min(skill),
                _ => skill,
            },
            ..next
        }
    }

    /// The largest board of each game that the player may have.
    pub(super) fn largest_boards(&self) -> NextBoards {
        NextBoards {
            mines: self.owned.mines_tools().largest,
            disks: self.owned.tallest(),
            sudoku: self.owned.grid(),
            pipes: self.owned.works(),
            nonogram: self.owned.pictures(),
            arrows: self.owned.arrows(),
            ..NextBoards::default()
        }
    }

    /// Goes on to a board that is larger than any before, for whoever had the
    /// largest one so far. What grows by itself needs no help.
    pub(super) fn move_up(&mut self, before: NextBoards) {
        if self.build.uses(Talent::Growth) {
            return;
        }
        let (next, now) = (self.next_boards(), self.largest_boards());
        let plot = self.best_plot(next.density);
        let picks = &mut self.settings.picks;
        if next.mines == before.mines && plot > next.mines {
            picks.mines = Some(plot);
        }
        if next.disks == before.disks && now.disks > next.disks {
            picks.disks = Some(now.disks);
        }
        if next.sudoku == before.sudoku && now.sudoku > next.sudoku {
            picks.sudoku = Some(now.sudoku);
        }
        if next.pipes == before.pipes && now.pipes > next.pipes {
            picks.pipes = Some(now.pipes);
        }
        if next.nonogram == before.nonogram && now.nonogram > next.nonogram {
            picks.nonogram = Some(now.nonogram);
        }
        if next.arrows == before.arrows && now.arrows > next.arrows {
            picks.arrows = Some(now.arrows);
        }
    }

    /// Whether the player may have a board like this.
    pub(super) fn can_pick(&self, pick: Pick) -> bool {
        let owned = &self.owned;
        match pick {
            Pick::Mines { size, density } => {
                let tools = owned.mines_tools();
                size <= tools.largest && (tools.density || density == Density::Usual)
            }
            Pick::Tower { disks } => (SHORTEST..=owned.tallest()).contains(&disks),
            Pick::Sudoku { size, grade } => {
                let tools = owned.sudoku_tools();
                size <= tools.largest && grade <= tools.hardest
            }
            Pick::Pipes { size } => size <= owned.works(),
            Pick::Nonogram { size } => size <= owned.pictures(),
            Pick::Arrows { size } => size <= owned.arrows(),
        }
    }

    /// The tower on which bots earn the most. Without any, the tallest one that
    /// doesn't take for ever.
    fn best_tower(&self) -> u8 {
        if self.owned.crew(GameId::Tower) > 0 {
            return self.owned.tallest();
        }
        let near = self.volumes.is_twisted(GameId::Tower);
        let shape = self.owned.tower_shape(near);
        let quick = |&disks: &u8| {
            let shape = crate::tower::Shape { disks, ..shape };
            shape.fewest_moves() <= PATIENCE
        };
        let heights = SHORTEST..=shape.disks;
        heights.rev().find(quick).unwrap_or(SHORTEST)
    }

    /// The size on which Minesweeper bots earn the most. Without any, the
    /// largest.
    fn best_plot(&self, density: Density) -> MinesSize {
        let largest = self.owned.mines_tools().largest;
        if self.owned.crew(GameId::Mines) == 0 {
            return largest;
        }
        let skill = self.owned.mines_skill();
        let twisted = self.volumes.is_twisted(GameId::Mines);
        let pay = |size| averages::ore(skill, size, density, twisted);
        let sizes = MinesSize::ALL.into_iter();
        sizes
            .filter(|&size| size <= largest)
            .max_by(|&a, &b| pay(a).total_cmp(&pay(b)))
            .unwrap_or(MinesSize::Small)
    }

    /// Remembers what the player asked for with a move that has just been made.
    pub(super) fn note(&mut self, action: &Action) {
        let pick = match *action {
            Action::Next(pick) => pick,
            Action::Mines(mines::MinesMove::New { size, density }) => Pick::Mines { size, density },
            Action::Tower(crate::tower::TowerMove::New { disks }) => Pick::Tower { disks },
            Action::Sudoku(SudokuMove::New { size, grade }) => Pick::Sudoku { size, grade },
            Action::Pipes(PipesMove::New { size }) => Pick::Pipes { size },
            Action::Nonogram(nonogram::NonogramMove::New { size }) => Pick::Nonogram { size },
            Action::Arrows(ArrowsMove::New { size }) => Pick::Arrows { size },
            Action::Snake(SnakeMove::Speed { .. }) => return self.settings.wishes.speed = None,
            Action::Plug { .. } => return self.settings.wishes.plugs.clear(),
            Action::Queue { .. } => return self.settings.wishes.queue.clear(),
            _ => return,
        };
        self.pick(pick);
    }

    /// Whoever picks what comes by itself wants it to go on growing.
    fn pick(&mut self, pick: Pick) {
        let before = self.settings.picks;
        self.settings.picks.let_grow();
        let next = self.next_boards();
        let grows = self.build.uses(Talent::Growth);
        let picks = &mut self.settings.picks;
        *picks = before;
        match pick {
            Pick::Mines { size, density } => {
                picks.mines = (!grows || size != next.mines).then_some(size);
                picks.density = Some(density);
            }
            Pick::Tower { disks } => {
                picks.disks = (!grows || disks != next.disks).then_some(disks);
            }
            Pick::Sudoku { size, grade } => {
                picks.sudoku = (!grows || size != next.sudoku).then_some(size);
                if size == SudokuSize::Large {
                    let hardest = self.owned.sudoku_tools().hardest;
                    let usual = self.owned.sudoku_skill().min(hardest);
                    picks.grade = (grade != usual).then_some(grade);
                }
            }
            Pick::Pipes { size } => {
                picks.pipes = (!grows || size != next.pipes).then_some(size);
            }
            Pick::Nonogram { size } => {
                picks.nonogram = (!grows || size != next.nonogram).then_some(size);
            }
            Pick::Arrows { size } => {
                picks.arrows = (!grows || size != next.arrows).then_some(size);
            }
        }
    }

    /// Lets everything grow from now on, whatever the player picked before.
    pub(super) fn grow(&mut self) {
        self.settings.picks.let_grow();
    }

    /// What the next edition should know, before this one is cleared away.
    pub(super) fn remember(&mut self) -> Option<(Settings, bool)> {
        if !self.build.uses(Talent::Routine) {
            return None;
        }
        let Settings { picks, wishes } = std::mem::take(&mut self.settings);
        let Wishes {
            mut plugs,
            mut queue,
            ..
        } = wishes;
        join(&mut plugs, self.power.plugged());
        join(&mut queue, &self.queue);
        let speed = Some(self.snake.speed());
        let wishes = Wishes {
            plugs,
            queue,
            speed,
        };
        Some((Settings { picks, wishes }, self.crews.orders.merging))
    }

    /// Brings back what an earlier edition had, as soon as it is possible.
    pub(super) fn grant_wishes(&mut self) {
        if !self.build.uses(Talent::Routine) {
            return;
        }
        let mut wishes = std::mem::take(&mut self.settings.wishes);
        wishes
            .queue
            .retain(|&upgrade| self.enqueue(upgrade).is_err());
        let sockets = self.owned.sockets();
        if self.is_balanced() {
            wishes.plugs.clear();
        }
        wishes.plugs.retain(|&plug| {
            let works =
                |game: &GameId| Plug::crew(*game) == Some(plug) && self.owned.crew(*game) > 0;
            let useful = plug == Plug::Hand || GameId::ALL.iter().any(works);
            let fits = useful && self.power.plugged().len() < sockets as usize;
            if fits {
                self.power.plug(plug, sockets);
            }
            !fits
        });
        wishes.speed = wishes.speed.filter(|&speed| {
            let tools = self.snake_tools();
            let ready = self.owned.is_open(GameId::Snake) && speed <= tools.fastest;
            let action = SnakeMove::Speed { speed };
            !(ready && self.snake.play(action, &tools, &mut self.rng).is_ok())
        });
        self.settings.wishes = wishes;
    }

    /// Plugs in whatever earns the most: the boards of a player who is there,
    /// and then the richest bots.
    pub(super) fn balance(&mut self) {
        let sockets = self.owned.sockets();
        if sockets == 0 || !self.build.uses(Talent::Balance) {
            return;
        }
        let earned = self.crews.rates(&self.owned, self.plain_drive()).earned;
        let value = |game| crate::stock::Stock::from(game, earned.made_in(game)).value();
        let hand = self.build.is_playing().then_some(Plug::Hand);
        let mut best: Vec<Plug> = hand.into_iter().collect();
        while best.len() < sockets as usize {
            let left = GameId::ALL.into_iter().filter(|&game| {
                let taken = Plug::crew(game).is_none_or(|plug| best.contains(&plug));
                !taken && value(game) > 0.0
            });
            let Some(next) = left.max_by(|&a, &b| value(a).total_cmp(&value(b))) else {
                break;
            };
            best.extend(Plug::crew(next));
        }
        self.power.plug_only(best);
    }

    /// Whether plugs are out of the player's hands.
    pub(super) fn is_balanced(&self) -> bool {
        self.build.uses(Talent::Balance)
    }

    /// Starts a short surge in the game that is being played, unless there is
    /// one or it would take too much.
    pub(super) fn react(&mut self) {
        let wanted = self.build.uses(Talent::Reflex) && self.build.is_playing();
        let Some(game) = self
            .hand
            .filter(|_| wanted && self.owned.has(Upgrade::Surge))
        else {
            return;
        };
        let length = Length::Short;
        let price = surge_price(length, self.made());
        let free = !self.power.is_surging(game) && self.power.can_surge(game, length);
        if free && price <= SPARE * self.stock.charge {
            self.stock.charge -= price;
            self.power.start_surge(game, length);
        }
    }

    /// How much of the player's board is solved, from 0 to 1. Missing if it is
    /// over, and for games without an end.
    pub(super) fn done(&self, game: GameId) -> Option<f64> {
        if !self.owned.is_open(game) {
            return None;
        }
        match game {
            GameId::Mines => self.mines.done(),
            GameId::Tower => self.tower.done(),
            GameId::Sudoku => self.sudoku.done(),
            GameId::Pipes => self.pipes.done(),
            GameId::Nonogram => self.nonogram.done(),
            GameId::Arrows => self.arrows.done(),
            GameId::Merge | GameId::Snake => None,
        }
    }

    /// Whether the board that the player is at solves itself right now.
    pub(super) fn is_quick(&self, game: GameId) -> bool {
        let there = self.hand == Some(game) && self.build.is_playing();
        let (start, end) = (
            self.build.uses(Talent::Opening),
            self.build.uses(Talent::Finish),
        );
        there
            && !self.manual(game)
            && (start || end)
            && self
                .done(game)
                .is_some_and(|done| (start && done < PART) || (end && done >= 1.0 - PART))
    }

    /// Lets a board that the player is at solve its start or its end. Returns
    /// whether it does.
    pub(super) fn hurry(&mut self, game: GameId, seconds: f64) -> bool {
        if !self.is_quick(game) {
            return false;
        }
        self.helpers.due[game] += seconds * QUICK;
        while self.helpers.due[game] >= 1.0 {
            self.helpers.due[game] -= 1.0;
            if !self.is_quick(game) || !self.solve_on(game) {
                self.helpers.due[game] = 0.0;
            }
        }
        true
    }

    /// Makes one move as well as anybody could without guessing. Returns
    /// whether there was one.
    pub(super) fn solve_on(&mut self, game: GameId) -> bool {
        if self.manual(game) {
            return false;
        }
        match game {
            GameId::Mines => self.help_mines(mines::solver::Skill::Pairs),
            GameId::Tower => self.help_tower(),
            GameId::Sudoku => self.help_sudoku(Technique::Wings),
            GameId::Pipes => self.help_pipes(pipes::bot::Skill::Planner),
            GameId::Nonogram => self.help_nonogram(nonogram::bot::Skill::Crossing),
            GameId::Arrows => self.help_arrows(arrows::bot::Skill::Planner),
            GameId::Merge | GameId::Snake => false,
        }
    }

    /// Gets boards ready for a player who has been away for some seconds.
    pub(super) fn lay_the_table(&mut self, seconds: f64) {
        if seconds < BREAK || !self.build.uses(Talent::HeadStart) {
            return;
        }
        for game in GameId::ALL {
            if self.done(game).is_none() {
                self.start_over(game);
            }
            if game == GameId::Tower && self.owned.is_open(game) {
                self.tower.head_start(HEAD_START);
            }
            while self.done(game).is_some_and(|done| done < HEAD_START) {
                if !self.solve_on(game) {
                    break;
                }
            }
            // Good tools may have finished it, but the player should find
            // something to do.
            if self.done(game).is_none() {
                self.start_over(game);
            }
        }
    }

    /// Lays out the next board of a game whose last one is over.
    pub(super) fn start_over(&mut self, game: GameId) {
        let next = self.next_boards();
        // Nobody is here yet, so none of this counts as a move by hand.
        let tried = match game {
            _ if !self.owned.is_open(game) => return,
            GameId::Mines => {
                let (size, density) = (next.mines, next.density);
                self.play_mines(mines::MinesMove::New { size, density }, false)
            }
            GameId::Tower => {
                self.set_up(next.disks);
                Ok(())
            }
            GameId::Sudoku => {
                let (size, grade) = (next.sudoku, next.grade);
                self.play_sudoku(SudokuMove::New { size, grade }, false)
            }
            GameId::Pipes => self.play_pipes(PipesMove::New { size: next.pipes }, false),
            GameId::Nonogram => {
                let size = next.nonogram;
                self.play_nonogram(nonogram::NonogramMove::New { size }, false)
            }
            GameId::Arrows => self.play_arrows(ArrowsMove::New { size: next.arrows }, false),
            GameId::Merge | GameId::Snake => Ok(()),
        };
        debug_assert_eq!(tried, Ok(()), "the next board is one that may be played");
    }

    /// Starts a new edition once it is worth it. The next volume is up to the
    /// player.
    pub(super) fn print(&mut self) -> bool {
        self.build.uses(Talent::Printer) && self.start_edition()
    }

    /// Starts a new edition if that at least doubles the Acclaim.
    pub(super) fn start_edition(&mut self) -> bool {
        let pending = self.editions.pending();
        pending >= self.editions.acclaim.max(1)
            && self.received() < self.volumes.needs()
            && self.publish().is_ok()
    }

    /// The same while the game is open, but nobody has done anything for long.
    pub(super) fn print_unseen(&mut self) {
        if self.sitting <= -NOBODY {
            self.print();
        }
    }

    /// Puts the next picture on the easel, as long as enough is left for the
    /// rest. Every picture makes the next one dearer, so one set after the
    /// other is finished, beginning with those that help the most.
    pub(super) fn curate(&mut self) {
        /// The share of the plates that a picture may cost.
        const SHARE: f64 = 0.5;
        const BEST_FIRST: [Set; 6] = [
            Set::Town,
            Set::Garden,
            Set::Odds,
            Set::Sky,
            Set::Sea,
            Set::Animals,
        ];
        if !self.build.uses(Talent::Curator) || !self.owned.is_open(GameId::Nonogram) {
            return;
        }
        let Some(price) = self.picture_price() else {
            return;
        };
        let largest = self.owned.pictures();
        // Sizes from earlier editions are worth waiting for.
        let sizes = Upgrade::NonogramSizes;
        let level = self.known(sizes).max(self.owned.level(sizes)) as usize;
        let known = NonogramSize::ALL[level.min(NonogramSize::ALL.len() - 1)];
        let next = BEST_FIRST
            .into_iter()
            .find(|&set| self.gallery.is_on_offer(set, known));
        let affordable = price <= SHARE * self.stock.plates;
        if let Some(set) = next.filter(|set| affordable && set.size() <= largest) {
            // It is on offer, and there is enough for it.
            let _ = self.frame(set);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        game::MoveError, mines::MinesMove, pipes::PipesSize, snake::Speed, stock::Stock,
        tower::TowerMove,
    };

    /// Late enough for every upgrade.
    const LATER: u32 = 20;

    /// A game with some levels of every upgrade, and with some talents.
    fn knowing(levels: u32, talents: &[Talent]) -> Game {
        let mut game = Game::new(5);
        game.advance(0.0);
        game.editions.number = LATER;
        game.editions.acclaim = 5_000_000;
        for upgrade in Upgrade::ALL.repeat(levels as usize) {
            if game.owned.level(upgrade) < upgrade.highest(0).unwrap_or(levels) {
                game.owned.add(upgrade);
            }
        }
        game.helpers.on = crate::each::Each::all(false);
        game.set_up_desks(Game::open_games);
        for &talent in talents {
            learn(&mut game, talent);
        }
        game
    }

    fn learn(game: &mut Game, talent: Talent) {
        if let Some(needed) = talent.needs().filter(|&needed| !game.build.has(needed)) {
            learn(game, needed);
        }
        game.act(Action::Learn(talent)).unwrap();
    }

    fn mines(size: MinesSize) -> Action {
        Action::Mines(MinesMove::New {
            size,
            density: Density::Usual,
        })
    }

    #[test]
    fn boards_grow_unless_the_player_wants_a_small_one() {
        let mut game = knowing(1, &[]);
        assert_eq!(game.next_boards().mines, MinesSize::Small);
        learn(&mut game, Talent::Growth);
        let next = game.next_boards();
        assert_eq!(next.mines, MinesSize::Medium);
        assert_eq!(next.sudoku, SudokuSize::Medium);
        assert!(next.disks > SHORTEST);
        game.owned.add(Upgrade::MinesPlots);
        assert_eq!(game.next_boards().mines, MinesSize::Large);

        game.act(mines(MinesSize::Small)).unwrap();
        game.owned.add(Upgrade::MinesPlots);
        assert_eq!(
            game.next_boards().mines,
            MinesSize::Small,
            "that was on purpose"
        );
        game.act(mines(MinesSize::Huge)).unwrap();
        game.owned.add(Upgrade::MinesPlots);
        // Bots with little logic earn less on the largest one.
        let next = game.next_boards();
        assert_eq!(next.mines, game.best_plot(next.density));
        game.act(mines(MinesSize::Expert)).unwrap();
        assert_eq!(game.next_boards().mines, MinesSize::Expert);
        assert!(game.is_valid());
    }

    #[test]
    fn whoever_buys_a_larger_board_gets_it_next() {
        let mut game = knowing(1, &[]);
        let buy = |game: &mut Game, upgrade| {
            game.cheat(1e30);
            game.act(Action::Buy(upgrade)).unwrap();
        };
        let size = PipesSize::Medium;
        game.act(Action::Next(Pick::Pipes { size })).unwrap();
        buy(&mut game, Upgrade::PipesWorks);
        assert_eq!(game.next_boards().pipes, PipesSize::Large);
        assert_eq!(game.pipes.size, PipesSize::Small, "one after the other");
        let small = Pick::Pipes {
            size: PipesSize::Small,
        };
        game.act(Action::Next(small)).unwrap();
        buy(&mut game, Upgrade::PipesWorks);
        assert_eq!(
            game.next_boards().pipes,
            PipesSize::Small,
            "that was on purpose"
        );
    }

    #[test]
    fn bots_play_on_what_the_player_picks() {
        let mut game = knowing(1, &[]);
        for upgrade in [Upgrade::PipesCrew, Upgrade::MinesDensity] {
            game.owned.add(upgrade);
        }
        for _ in 0..3 {
            game.owned.add(Upgrade::PipesWorks);
        }
        game.hire();
        let flow = |game: &Game| game.view().rates.flow;
        let huge = Pick::Pipes {
            size: PipesSize::Huge,
        };
        let small = flow(&game);
        game.act(Action::Next(huge)).unwrap();
        assert!(flow(&game) > small);
        assert_eq!(game.pipes.size, PipesSize::Small, "the board stays");
        let size = MinesSize::Small;
        let ore = |game: &Game| game.view().rates.ore;
        let usual = ore(&game);
        let density = Density::Few;
        game.act(Action::Next(Pick::Mines { size, density }))
            .unwrap();
        assert_ne!(ore(&game), usual);
        assert_eq!(game.crew_boards().density, density);

        let size = MinesSize::Expert;
        let far = Action::Next(Pick::Mines { size, density });
        assert_eq!(game.act(far), Err(MoveError::NotNow));
        for disks in [SHORTEST - 1, game.owned.tallest() + 1] {
            let next = Action::Next(Pick::Tower { disks });
            assert_eq!(game.act(next), Err(MoveError::NotNow));
        }
    }

    #[test]
    fn hard_grids_never_cost_bots_anything() {
        let mut game = knowing(1, &[]);
        for upgrade in [
            Upgrade::SudokuCrew,
            Upgrade::SudokuGrids,
            Upgrade::SudokuGrids,
            Upgrade::StudyLines,
        ] {
            game.owned.add(upgrade);
        }
        game.hire();
        let size = SudokuSize::Large;
        let pick = |game: &mut Game, grade| {
            game.act(Action::Next(Pick::Sudoku { size, grade }))
                .unwrap();
            game.crew_boards().grade
        };
        let known = game.owned.sudoku_skill();
        let hardest = game.owned.sudoku_tools().hardest;
        assert!(Technique::Singles < hardest && hardest < known);
        assert_eq!(pick(&mut game, hardest), known);
        assert_eq!(
            pick(&mut game, Technique::Singles),
            Technique::Singles,
            "the player wants easy ones"
        );
    }

    /// Larger boards, but no tools that solve a part of them.
    fn plain() -> crate::shop::Owned {
        let mut owned = crate::shop::Owned::default();
        for upgrade in [
            Upgrade::MergeDesk,
            Upgrade::TowerDesk,
            Upgrade::SudokuDesk,
            Upgrade::PipesDesk,
            Upgrade::NonogramDesk,
            Upgrade::MinesPlots,
            Upgrade::TowerDisks,
            Upgrade::TowerDisks,
        ] {
            owned.add(upgrade);
        }
        owned
    }

    #[test]
    fn towers_only_grow_as_long_as_they_are_quick() {
        let mut game = knowing(1, &[Talent::Growth]);
        game.owned = plain();
        for _ in 0..6 {
            game.owned.add(Upgrade::TowerDisks);
        }
        let disks = game.next_boards().disks;
        assert!(disks < game.owned.tallest());
        let taller = disks + 1;
        game.act(Action::Tower(TowerMove::New { disks: taller }))
            .unwrap();
        assert!(game.tower.tower.fewest_moves() > PATIENCE);
        assert_eq!(game.next_boards().disks, taller);
    }

    #[test]
    fn choices_come_back_with_the_next_edition() {
        let start = |talents: &[Talent]| {
            let mut game = knowing(2, talents);
            game.act(Action::Mines(MinesMove::New {
                size: MinesSize::Medium,
                density: Density::Many,
            }))
            .unwrap();
            let fast = SnakeMove::Speed { speed: Speed::Fast };
            game.act(Action::Snake(fast)).unwrap();
            for plug in [Plug::Tower, Plug::Hand] {
                game.act(Action::Plug { plug, on: true }).unwrap();
            }
            let upgrade = Upgrade::MinesYield;
            game.act(Action::Queue { upgrade, on: true }).unwrap();
            game.editions.lifetime = 1e30;
            game.act(Action::Publish).unwrap();
            assert!(game.power.plugged().is_empty() && game.queue.is_empty());
            for upgrade in Upgrade::ALL.repeat(2) {
                if game.owned.level(upgrade) < upgrade.highest(0).unwrap_or(2) {
                    game.owned.add(upgrade);
                }
            }
            game.set_up_desks(Game::open_games);
            game.advance(1.0);
            assert!(game.is_valid());
            game
        };
        let game = start(&[Talent::Routine]);
        let next = game.next_boards();
        assert_eq!(
            (next.mines, next.density),
            (MinesSize::Medium, Density::Many)
        );
        assert_eq!(game.power.plugged(), [Plug::Tower, Plug::Hand]);
        assert_eq!(game.queue, [Upgrade::MinesYield]);
        assert_eq!(game.snake.speed(), Speed::Fast);
        assert_eq!(game.settings.wishes, Wishes::default());

        let game = start(&[]);
        assert_eq!(game.next_boards().density, Density::Usual);
        assert!(game.power.plugged().is_empty() && game.queue.is_empty());
    }

    /// Lets some seconds pass, a quarter at a time, with the player there.
    fn play_along(game: &mut Game, seconds: u32) {
        let now = game.clock.unwrap();
        for quarter in 1..=4 * seconds {
            game.advance(f64::from(quarter).mul_add(250.0, now));
        }
    }

    #[test]
    fn boards_solve_their_start_and_their_end_for_whoever_is_there() {
        for game_id in [
            GameId::Mines,
            GameId::Sudoku,
            GameId::Pipes,
            GameId::Nonogram,
            GameId::Tower,
        ] {
            let mut game = knowing(1, &[Talent::Opening, Talent::Growth]);
            game.owned = plain();
            game.start_over(game_id);
            let untouched = game.done(game_id).unwrap();
            play_along(&mut game, 2);
            assert_eq!(game.done(game_id), Some(untouched), "nobody is there");
            game.moved(game_id);
            play_along(&mut game, 10);
            let done = game.done(game_id).unwrap();
            assert!((PART..0.8).contains(&done), "{game_id:?}: {done}");
            // The player goes on alone, up to the last part.
            while game.done(game_id).is_some_and(|done| done < 1.0 - PART) {
                assert!(
                    game.solve_on(game_id),
                    "{game_id:?} {:?}",
                    game.done(game_id)
                );
            }
            let wins = game.records.edition.solved[game_id];
            game.moved(game_id);
            play_along(&mut game, 10);
            if game_id != GameId::Mines || game.done(game_id).is_none() {
                assert_eq!(game.done(game_id), None, "{game_id:?}");
                assert_eq!(game.records.edition.solved[game_id], wins + 1);
            }
        }
    }

    #[test]
    fn boards_wait_half_solved_after_a_break() {
        let mut game = knowing(1, &[Talent::HeadStart]);
        game.owned = plain();
        game.hire();
        let half = |game: &Game| {
            let games = [
                GameId::Sudoku,
                GameId::Pipes,
                GameId::Nonogram,
                GameId::Tower,
            ];
            games.map(|id| game.done(id).is_some_and(|done| done >= HEAD_START))
        };
        game.leave(BREAK - 1.0);
        assert_eq!(half(&game), [false; 4]);
        game.leave(BREAK);
        assert_eq!(half(&game), [true; 4]);
        assert!(!game.build.is_playing());

        // With every tool, nothing may break either.
        let mut game = knowing(1, &[Talent::HeadStart]);
        game.leave(BREAK);
        assert!(game.is_valid());
        assert!(half(&game)[3] && GameId::ALL.iter().any(|&id| game.done(id).is_some()));
    }

    #[test]
    fn plugs_go_to_the_player_and_then_to_the_richest_bots() {
        let mut game = knowing(1, &[Talent::Balance]);
        assert_eq!(game.owned.sockets(), 1);
        let plug = Action::Plug {
            plug: Plug::Mines,
            on: true,
        };
        assert_eq!(game.act(plug.clone()), Err(MoveError::NotNow));
        game.advance(1000.0);
        let first = game.power.plugged().to_vec();
        assert_eq!(first.len(), 1);
        assert!(!first.contains(&Plug::Hand));
        game.moved(GameId::Mines);
        play_along(&mut game, 40);
        assert_eq!(game.power.plugged(), [Plug::Hand]);
        game.act(Action::Use {
            talent: Talent::Balance,
            on: false,
        })
        .unwrap();
        game.act(plug).unwrap();
        play_along(&mut game, 40);
        assert_eq!(game.power.plugged(), [Plug::Mines]);
    }

    #[test]
    fn surges_start_by_themselves_only_while_they_are_cheap() {
        let mut game = knowing(1, &[Talent::Reflex]);
        let price = surge_price(Length::Short, game.made());
        game.stock.charge = 20.0 * price;
        play_along(&mut game, 1);
        assert!(!game.power.is_surging(GameId::Sudoku));
        game.moved(GameId::Sudoku);
        play_along(&mut game, 1);
        assert!(game.power.is_surging(GameId::Sudoku));
        assert!(!game.power.is_surging(GameId::Mines));
        game.stock.charge = 5.0 * price;
        play_along(&mut game, 12);
        assert!(!game.power.is_surging(GameId::Sudoku));
    }

    #[test]
    fn editions_start_by_themselves_only_while_nobody_is_there() {
        let mut game = knowing(1, &[Talent::Printer]);
        game.stock = Stock::ore(1.0);
        game.editions.acclaim = 70_000;
        let enough = 150_000_f64.powi(3) * 4e7;
        game.editions.lifetime = 100_000_f64.powi(3) * 4e7;
        play_along(&mut game, 700);
        assert_eq!(game.editions.number, LATER, "that isn't worth it");
        game.moved(GameId::Mines);
        play_along(&mut game, 1);
        game.editions.lifetime = enough;
        play_along(&mut game, 300);
        assert_eq!(game.editions.number, LATER, "the player was just there");
        assert_eq!(game.clone().leave(3600.0).editions, 1);
        play_along(&mut game, 700);
        assert_eq!(game.editions.number, LATER + 1);
        assert!(game.is_valid());

        // The next volume is worth a thought.
        game.editions.lifetime = 1e30;
        assert_eq!(game.leave(3600.0).editions, 0);
    }

    #[test]
    fn pictures_get_on_the_easel_by_themselves() {
        let mut game = knowing(1, &[Talent::Curator]);
        game.act(Action::Use {
            talent: Talent::Foreman,
            on: false,
        })
        .unwrap();
        game.stock.plates = 1.9 * game.picture_price().unwrap();
        game.do_chores(1.0);
        assert_eq!(game.gallery.waiting(), None);
        game.stock.plates = 2.1 * game.picture_price().unwrap();
        // Larger pictures than now were possible before, and they help more.
        game.editions.known.insert(Upgrade::NonogramSizes, 9);
        game.do_chores(1.0);
        assert_eq!(game.gallery.waiting(), None);
        while game.owned.pictures() < NonogramSize::Huge {
            game.owned.add(Upgrade::NonogramSizes);
        }
        game.do_chores(1.0);
        assert_eq!(game.gallery.easel, Some(Set::Town));
        assert!(game.is_valid());
    }
}
