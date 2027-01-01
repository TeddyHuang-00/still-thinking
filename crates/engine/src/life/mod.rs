//! A field where the player only places a few cells and then watches.
//!
//! It makes nothing of its own: whatever is still alive in the end lends a hand
//! to the agents of the game whose colour it has.

mod field;

use serde::{Deserialize, Serialize};

use self::field::Shape;
pub use self::field::{CELLS, Edge, Field, WIDTH};
use crate::{each::Each, game::MoveError, rng::Rng, shop::GameId};

/// The volume from which on something may live here.
pub const VOLUME: u32 = 7;

/// Steps after which the living are counted.
pub const STEPS: u32 = 100;

/// What every living cell adds to the pay of its agents.
pub const HAND: f64 = 0.02;

/// Cells are placed in the middle, in as many rows and columns as this.
pub const PLOT: usize = 12;

/// Cells to place at first, and how many have to live for each one more.
const FEW: usize = 5;
const MORE: [u32; 7] = [12, 20, 30, 40, 50, 65, 80];

/// Seconds for a step, until the next field after one is over, and until the
/// gardener goes on where the player has stopped.
const STEP: f64 = 0.09;
const OPEN: f64 = 3.0;
const PATIENCE: f64 = 120.0;
/// The same once the player's own field is over.
const LOOK: f64 = 20.0;

/// Fields that the gardener tries at most while nobody is there.
const TRIES: u32 = 2000;

/// Seconds from one of its fields to the next. Many of them are over early.
const FIELD: f64 = 7.0;

/// What the player has got for it.
#[derive(Clone, Debug, PartialEq)]
pub struct Tools {
    pub edge: Edge,
    /// The open games. Cells come in their colours.
    pub games: Vec<GameId>,
    /// How many steps later the cells can be seen while they are placed.
    pub sight: u32,
    /// Whether the cells from which those at work have grown can come back.
    pub memory: bool,
    /// How many times as fast a run of the player is.
    pub pace: f64,
    /// Whether there is a gardener.
    pub helper: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum LifeMove {
    /// Places a cell of this colour, or takes one away.
    Put {
        cell: usize,
        game: Option<GameId>,
    },
    /// Takes all of them away.
    Clear,
    /// Goes back from a run to what was placed for it.
    Stop,
    /// Puts the cells back from which those at work have grown.
    Again,
    Start,
    /// Sends those to work that are alive now, instead of the others.
    Hire,
    /// Lets the gardener try things by itself, or not.
    Alone(bool),
}

/// A field that is running.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
struct Run {
    field: Field,
    step: u32,
    /// Whether the player has started it.
    by_hand: bool,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Desk {
    /// The most cells that have ever been alive in the end. It stays for good.
    pub best: u32,
    pub fields: u32,
    /// What is placed for the next run, or was for this one.
    seeds: Field,
    run: Option<Run>,
    /// The cells at work, and what they have grown from.
    crew: Each<u32>,
    origin: Field,
    /// Whether the gardener tries things by itself, once there is one.
    pub alone: bool,
    /// Seconds until something happens by itself.
    wait: f64,
}

/// Whether something may be placed there.
const fn is_in_plot(cell: usize) -> bool {
    let edge = (WIDTH - PLOT) / 2;
    let (row, column) = (cell / WIDTH, cell % WIDTH);
    row >= edge && row < edge + PLOT && column >= edge && column < edge + PLOT
}

/// Five cells that move on by one row and one column in every four steps.
fn is_glider(field: &Field) -> bool {
    /// How far each cell is from the first, in the two forms that it takes on
    /// its way.
    const FORMS: [[(isize, isize); 5]; 2] = [
        [(0, 0), (1, 1), (2, -1), (2, 0), (2, 1)],
        [(0, 0), (0, 2), (1, 1), (1, 2), (2, 1)],
    ];
    let place = |cell: usize| ((cell / WIDTH) as isize, (cell % WIDTH) as isize);
    let living = field
        .0
        .iter()
        .enumerate()
        .filter(|(_, game)| game.is_some());
    let cells: Vec<_> = living.map(|(cell, _)| place(cell)).collect();
    // It may be turned around, or be seen in a mirror.
    let turned = (0..8).map(|way| {
        let turn = |&(row, column): &(isize, isize)| {
            let (row, column) = if way & 4 == 0 {
                (row, column)
            } else {
                (column, row)
            };
            let flip = |at, by| if way & by == 0 { at } else { -at };
            (flip(row, 1), flip(column, 2))
        };
        let mut cells: Vec<_> = cells.iter().map(turn).collect();
        cells.sort_unstable();
        cells
    });
    let mut forms = turned.map(|cells| {
        let from_first = |&(row, column)| (row - cells[0].0, column - cells[0].1);
        cells.iter().map(from_first).collect::<Vec<_>>()
    });
    forms.any(|form| FORMS.iter().any(|known| known[..] == form[..]))
}

impl Default for Desk {
    fn default() -> Self {
        Self {
            best: 0,
            fields: 0,
            seeds: Field::default(),
            run: None,
            crew: Each::all(0),
            origin: Field::default(),
            alone: true,
            wait: OPEN,
        }
    }
}

impl Desk {
    /// How many cells may be placed.
    fn seeds(&self) -> usize {
        FEW + MORE.iter().filter(|&&alive| self.best >= alive).count()
    }

    /// Multiplies what the agents of a game earn, because of the cells at work
    /// there.
    pub fn help(&self, game: GameId) -> f64 {
        1.0 + HAND * f64::from(self.crew[game])
    }

    fn at_work(&self) -> u32 {
        self.crew.iter().sum()
    }

    /// Sends everybody home. What has been alive once stays a record.
    pub fn close(&mut self) {
        *self = Self {
            best: self.best,
            fields: self.fields,
            alone: self.alone,
            ..Self::default()
        };
    }

    fn is_over(&self) -> bool {
        self.run.as_ref().is_some_and(|run| run.step == STEPS)
    }

    /// Whether the gardener is at work.
    const fn is_helped(&self, tools: &Tools) -> bool {
        tools.helper && self.alone && !tools.games.is_empty()
    }

    pub fn play(&mut self, action: LifeMove, tools: &Tools) -> Result<(), MoveError> {
        // A rejected edit must leave the running field and gardener's timer
        // intact.
        match action {
            LifeMove::Alone(alone) => {
                self.alone = alone;
                self.wait = self.wait.min(OPEN);
                return Ok(());
            }
            LifeMove::Put { cell, game } => {
                if !is_in_plot(cell) {
                    return Err(MoveError::NoSuchCell(cell));
                }
                let there = self.seeds.0.get(cell).ok_or(MoveError::NoSuchCell(cell))?;
                let full = there.is_none() && self.seeds.count() >= self.seeds();
                if game.is_some_and(|game| full || !tools.games.contains(&game)) {
                    return Err(MoveError::NotNow);
                }
                self.seeds.0[cell] = game;
            }
            LifeMove::Clear => self.seeds = Field::default(),
            LifeMove::Stop => {}
            LifeMove::Again => {
                if !tools.memory || self.origin.count() == 0 {
                    return Err(MoveError::NotNow);
                }
                self.seeds = self.origin.clone();
            }
            LifeMove::Start => {
                if (self.run.is_some() && !self.is_over()) || self.seeds.count() == 0 {
                    return Err(MoveError::NotNow);
                }
                self.start(tools.pace);
                return Ok(());
            }
            LifeMove::Hire => {
                if self
                    .run
                    .as_ref()
                    .is_none_or(|run| run.step != STEPS || run.field.count() == 0)
                {
                    return Err(MoveError::NotNow);
                }
                self.hire();
            }
        }
        if action != LifeMove::Hire {
            self.run = None;
        }
        self.wait = PATIENCE;
        Ok(())
    }

    /// A `pace` is that of a run of the player.
    fn start(&mut self, pace: impl Into<Option<f64>>) {
        let pace = pace.into();
        self.run = Some(Run {
            field: self.seeds.clone(),
            step: 0,
            by_hand: pace.is_some(),
        });
        self.wait = STEP / pace.unwrap_or(1.0);
    }

    fn hire(&mut self) {
        if let Some(run) = &self.run {
            self.crew = run.field.census();
            self.origin = self.seeds.clone();
        }
    }

    /// A nonempty crew takes over on a tie, too.
    fn finish(&mut self, alive: u32) {
        self.fields += 1;
        self.best = self.best.max(alive);
        if alive > 0 && alive >= self.at_work() {
            self.hire();
        }
    }

    /// Lets some seconds pass while the player is there. Returns the living if
    /// a run has just come to its end.
    pub fn pass(&mut self, seconds: f64, tools: &Tools, rng: &mut Rng) -> Option<u32> {
        self.wait -= seconds;
        let is_helped = self.is_helped(tools);
        while self.wait <= 0.0 {
            let Some(run) = self.run.as_mut().filter(|run| run.step < STEPS) else {
                if !is_helped {
                    self.wait = 0.0;
                    return None;
                }
                self.seeds = self.vary(&tools.games, rng);
                self.start(None);
                continue;
            };
            let next = run.field.next(tools.edge);
            // Nothing will ever happen any more where nothing has changed.
            run.step = if next == run.field {
                STEPS
            } else {
                run.step + 1
            };
            run.field = next;
            self.wait += STEP / if run.by_hand { tools.pace } else { 1.0 };
            if run.step == STEPS {
                let (alive, by_hand) = (run.field.count() as u32, run.by_hand);
                self.finish(alive);
                self.wait = if by_hand { LOOK } else { OPEN };
                return Some(alive);
            }
        }
        None
    }

    /// The same while nobody is there.
    pub fn rest(&mut self, seconds: f64, tools: &Tools, rng: &mut Rng) {
        self.wait -= seconds;
        if !self.is_helped(tools) {
            self.wait = self.wait.max(0.0);
            return;
        }
        self.run = None;
        let tries = (-self.wait / FIELD).ceil().max(0.0);
        self.wait += tries * FIELD;
        for _ in 0..(tries as u32).min(TRIES) {
            let seeds = self.vary(&tools.games, rng);
            let alive = Shape::from(&seeds).after(STEPS, tools.edge) as u32;
            self.fields += 1;
            self.best = self.best.max(alive);
            if alive > 0 && alive >= self.at_work() {
                self.seeds = seeds;
                let mut field = self.seeds.clone();
                for _ in 0..STEPS {
                    field = field.next(tools.edge);
                }
                self.crew = field.census();
                self.origin = self.seeds.clone();
            }
        }
    }

    /// Changes a little about what has worked best, as the gardener does it.
    fn vary(&self, games: &[GameId], rng: &mut Rng) -> Field {
        /// How far from the others a cell is put.
        const NEAR: usize = 2;
        let mut field = self.origin.clone();
        let mut living: Vec<usize> = (0..CELLS).filter(|&cell| field.0[cell].is_some()).collect();
        // Another one if there may be more, and one or two that move.
        let more = self.seeds().saturating_sub(living.len());
        let moves = if more == 0 { 1 + rng.below(2) } else { 0 };
        let mut colours: Vec<GameId> = vec![];
        for _ in 0..moves.min(living.len() as u32) {
            let cell = living.swap_remove(rng.below(living.len() as u32) as usize);
            colours.extend(field.0[cell].take());
        }
        while living.len() < self.seeds() {
            let middle = CELLS / 2 + WIDTH / 2;
            let from = if living.is_empty() {
                middle
            } else {
                living[rng.below(living.len() as u32) as usize]
            };
            // The plot is far enough from the edge of the field.
            let mut near = |at: usize| at - NEAR + rng.below(2 * NEAR as u32 + 1) as usize;
            let cell = near(from / WIDTH) * WIDTH + near(from % WIDTH);
            if field.0[cell].is_some() || !is_in_plot(cell) {
                continue;
            }
            let game = colours.pop();
            field.0[cell] = Some(
                game.filter(|game| games.contains(game))
                    .unwrap_or_else(|| games[rng.below(games.len() as u32) as usize]),
            );
            living.push(cell);
        }
        field
    }

    pub fn is_valid(&self) -> bool {
        self.wait.is_finite()
            && self.crew.iter().all(|&cells| cells as usize <= CELLS)
            && self.seeds.count() <= FEW + MORE.len()
            && self.run.as_ref().is_none_or(|run| run.step <= STEPS)
    }

    /// Whether what is placed is a glider and nothing else, whichever way it
    /// flies.
    pub fn has_glider(&self) -> bool {
        is_glider(&self.seeds)
    }

    /// What will have become of the cells that are being placed.
    fn foresee(&self, tools: &Tools) -> Option<Vec<Option<GameId>>> {
        let placing = self.run.is_none() && self.seeds.count() > 0 && tools.sight > 0;
        placing.then(|| {
            let steps = 0..tools.sight;
            let field = steps.fold(self.seeds.clone(), |field, _| field.next(tools.edge));
            field.0
        })
    }

    pub fn view(&self, tools: &Tools) -> LifeView {
        let run = self.run.as_ref();
        LifeView {
            width: WIDTH,
            plot: PLOT,
            games: tools.games.clone(),
            is_open: tools.edge == Edge::Open,
            hand: HAND,
            cells: run.map_or(&self.seeds, |run| &run.field).0.clone(),
            sight: tools.sight,
            later: self.foresee(tools),
            step: run.map(|run| run.step),
            steps: STEPS,
            by_hand: run.is_some_and(|run| run.by_hand),
            alive: run.map_or(&self.seeds, |run| &run.field).census(),
            seeds: self.seeds(),
            more: MORE.into_iter().find(|&alive| self.best < alive),
            crew: self.crew,
            best: self.best,
            fields: self.fields,
            can_repeat: tools.memory && self.origin.count() > 0,
            alone: tools.helper.then_some(self.alone),
        }
    }
}

/// What the player sees of the field.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct LifeView {
    pub width: usize,
    /// Rows and columns in the middle where cells may be placed, in the colours
    /// of these games.
    pub plot: usize,
    pub games: Vec<GameId>,
    /// Whether whoever leaves on one side comes back on the other.
    pub is_open: bool,
    /// What each cell at work adds to the pay of its agents.
    pub hand: f64,
    /// What is placed, or alive now.
    pub cells: Vec<Option<GameId>>,
    /// What will have become of what is placed after so many steps.
    pub sight: u32,
    pub later: Option<Vec<Option<GameId>>>,
    /// Steps of this run, if there is one, and how many there are.
    pub step: Option<u32>,
    pub steps: u32,
    /// Whether the player has started it.
    pub by_hand: bool,
    /// Those of them that are alive, by game.
    pub alive: Each<u32>,
    /// How many may be placed, and how many have to live in the end for one
    /// more.
    pub seeds: usize,
    pub more: Option<u32>,
    /// The cells at work.
    pub crew: Each<u32>,
    pub best: u32,
    pub fields: u32,
    /// Whether the cells from which those at work have grown can come back.
    pub can_repeat: bool,
    /// Whether the gardener tries things by itself, if there is one.
    pub alone: Option<bool>,
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A gardener and nothing else.
    fn tools() -> Tools {
        Tools {
            edge: Edge::Fence,
            games: vec![GameId::Mines, GameId::Tower, GameId::Pipes],
            sight: 0,
            memory: false,
            pace: 1.0,
            helper: true,
        }
    }

    /// Places cells around the middle of the field.
    fn place(desk: &mut Desk, cells: &[(usize, usize)]) {
        for &(row, column) in cells {
            let put = LifeMove::Put {
                cell: (6 + row) * WIDTH + 6 + column,
                game: Some(GameId::Tower),
            };
            desk.play(put, &tools()).unwrap();
        }
    }

    fn run(desk: &mut Desk) -> u32 {
        let mut rng = Rng::new(1);
        desk.play(LifeMove::Start, &tools()).unwrap();
        (0..1000)
            .find_map(|_| desk.pass(0.1, &tools(), &mut rng))
            .unwrap()
    }

    const GLIDER: [(usize, usize); 5] = [(0, 1), (1, 2), (2, 0), (2, 1), (2, 2)];
    const R: [(usize, usize); 5] = [(0, 4), (1, 2), (1, 3), (1, 4), (2, 3)];

    #[test]
    fn whoever_lives_long_enough_goes_to_work() {
        let mut desk = Desk {
            alone: false,
            ..Desk::default()
        };
        assert_eq!(desk.play(LifeMove::Start, &tools()), Err(MoveError::NotNow));
        place(&mut desk, &R);
        // No more than that, and only in the colours of open games.
        let more = |cell| LifeMove::Put {
            cell,
            game: Some(GameId::Tower),
        };
        assert_eq!(desk.play(more(60), &tools()), Err(MoveError::NotNow));
        // Nobody can start from the edge.
        assert_eq!(desk.play(more(0), &tools()), Err(MoveError::NoSuchCell(0)));
        let alive = run(&mut desk);
        assert!(alive >= MORE[0], "{alive}");
        assert_eq!(desk.crew[GameId::Tower], alive);
        assert_eq!((desk.best, desk.fields), (alive, 1));
        assert!(desk.seeds() > FEW);
        // Worse ones only take over if the player wants them to.
        desk.play(LifeMove::Clear, &tools()).unwrap();
        place(&mut desk, &GLIDER);
        let few = run(&mut desk);
        assert!(few < alive);
        assert_eq!(desk.crew[GameId::Tower], alive);
        desk.play(LifeMove::Hire, &tools()).unwrap();
        assert_eq!(desk.crew[GameId::Tower], few);
        assert_eq!(desk.best, alive);
        assert!(desk.is_valid());
    }

    #[test]
    fn an_empty_field_cannot_replace_the_working_crew() {
        let mut desk = Desk::default();
        place(&mut desk, &GLIDER);
        run(&mut desk);
        assert!(desk.at_work() > 0);
        desk.play(LifeMove::Clear, &tools()).unwrap();
        place(&mut desk, &[(1, 1)]);
        assert_eq!(run(&mut desk), 0);
        let before = desk.clone();
        assert_eq!(desk.play(LifeMove::Hire, &tools()), Err(MoveError::NotNow));
        assert_eq!(desk, before);
    }

    #[test]
    fn rejected_edits_leave_the_running_field_alone() {
        let mut desk = Desk::default();
        place(&mut desk, &GLIDER);
        desk.play(LifeMove::Start, &tools()).unwrap();
        let before = desk.clone();
        for cell in [0, 4 * WIDTH + 4] {
            let put = LifeMove::Put {
                cell,
                game: Some(GameId::Tower),
            };
            assert!(desk.play(put, &tools()).is_err());
            assert_eq!(desk, before);
        }
    }

    #[test]
    fn a_gardener_gets_better_all_the_time() {
        let mut rng = Rng::new(4);
        let mut desk = Desk::default();
        let mut last = 0;
        for _ in 0..12 * 3600 {
            desk.pass(0.1, &tools(), &mut rng);
            assert!(desk.at_work() >= last);
            last = desk.at_work();
        }
        assert!(desk.fields > 300, "{}", desk.fields);
        assert!(last > 30, "{last}");
        assert!(desk.is_valid());
    }

    #[test]
    fn a_gardener_is_as_good_while_nobody_looks() {
        let median = |alone: bool| {
            let mut all: Vec<u32> = (0..15)
                .map(|seed| {
                    let mut rng = Rng::new(seed);
                    let mut desk = Desk::default();
                    if alone {
                        desk.rest(3600.0, &tools(), &mut rng);
                    } else {
                        for _ in 0..3600 {
                            desk.pass(1.0, &tools(), &mut rng);
                        }
                    }
                    assert!(desk.fields.abs_diff(515) < 150, "{}", desk.fields);
                    desk.at_work()
                })
                .collect();
            all.sort_unstable();
            f64::from(all[7])
        };
        let (alone, watched) = (median(true), median(false));
        assert!(
            (alone / watched - 1.0).abs() < 0.25,
            "{alone} and {watched}"
        );
    }

    #[test]
    fn nobody_touches_what_the_player_is_placing() {
        let mut rng = Rng::new(4);
        let mut desk = Desk::default();
        place(&mut desk, &GLIDER);
        let seeds = desk.seeds.clone();
        desk.pass(PATIENCE - 1.0, &tools(), &mut rng);
        assert_eq!((desk.seeds.clone(), desk.run.is_none()), (seeds, true));
        desk.pass(2.0, &tools(), &mut rng);
        assert!(desk.run.is_some());
    }

    #[test]
    fn a_glider_is_one_whichever_way_it_flies() {
        let mut field = Field::default();
        for (row, column) in [(8, 9), (9, 10), (10, 8), (10, 9), (10, 10)] {
            field.0[row * WIDTH + column] = Some(GameId::Mines);
        }
        for _ in 0..4 {
            assert!(is_glider(&field), "{field:?}");
            let turned = |turn: fn(usize, usize) -> usize| {
                let cell = |at: usize| field.0[turn(at / WIDTH, at % WIDTH)];
                Field((0..CELLS).map(cell).collect())
            };
            assert!(is_glider(&turned(|row, column| column * WIDTH + row)));
            assert!(is_glider(
                &turned(|row, column| (17 - row) * WIDTH + column)
            ));
            assert!(is_glider(&turned(|row, column| row * WIDTH + 17 - column)));
            field = field.next(Edge::Fence);
        }
        assert!(!is_glider(&Field::default()));
        let other = field.0.iter().rposition(Option::is_none).unwrap();
        field.0[other] = Some(GameId::Mines);
        assert!(!is_glider(&field), "somebody else is there");
        field.0[other] = None;
        let last = field.0.iter().rposition(Option::is_some).unwrap();
        field.0.swap(last, last + 1);
        assert!(!is_glider(&field));
    }

    #[test]
    fn nobody_places_anything_without_a_gardener() {
        let nobody = Tools {
            helper: false,
            ..tools()
        };
        let (mut desk, mut rng) = (Desk::default(), Rng::new(4));
        for _ in 0..1000 {
            desk.pass(1.0, &nobody, &mut rng);
        }
        desk.rest(1e5, &nobody, &mut rng);
        assert_eq!((desk.fields, desk.seeds.count()), (0, 0));
        assert_eq!(desk.view(&nobody).alone, None);
        desk.pass(1.0, &tools(), &mut rng);
        assert!(desk.run.is_some());
    }

    #[test]
    fn what_is_placed_can_be_seen_some_steps_later() {
        let mut desk = Desk::default();
        let far = |sight| Tools { sight, ..tools() };
        assert_eq!(desk.view(&far(4)).later, None);
        place(&mut desk, &GLIDER);
        assert_eq!(desk.view(&tools()).later, None);
        let later = desk.view(&far(4)).later.unwrap();
        // It has moved on by one row and one column.
        let moved = |cell: usize| cell.checked_sub(WIDTH + 1).and_then(|at| desk.seeds.0[at]);
        assert_eq!(later, (0..CELLS).map(moved).collect::<Vec<_>>());
        desk.play(LifeMove::Start, &far(4)).unwrap();
        assert_eq!(desk.view(&far(4)).later, None);
    }

    #[test]
    fn a_run_of_the_player_can_be_faster_and_come_back() {
        let seconds = |pace: f64| {
            let tools = Tools {
                pace,
                memory: true,
                ..tools()
            };
            let (mut desk, mut rng) = (Desk::default(), Rng::new(1));
            assert!(!desk.view(&tools).can_repeat);
            place(&mut desk, &GLIDER);
            let seeds = desk.seeds.clone();
            desk.play(LifeMove::Start, &tools).unwrap();
            let steps = (1..10_000).find(|_| desk.pass(0.01, &tools, &mut rng).is_some());
            assert!(desk.view(&tools).can_repeat);
            desk.play(LifeMove::Clear, &tools).unwrap();
            desk.play(LifeMove::Again, &tools).unwrap();
            assert_eq!(desk.seeds, seeds);
            let forgetful = Tools {
                memory: false,
                ..tools
            };
            let again = desk.play(LifeMove::Again, &forgetful);
            assert_eq!(again, Err(MoveError::NotNow));
            f64::from(steps.unwrap()) * 0.01
        };
        let ratio = seconds(1.0) / seconds(3.0);
        assert!((ratio - 3.0).abs() < 0.1, "{ratio}");
    }
}
