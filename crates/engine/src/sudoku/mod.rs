//! Sudoku.

pub mod bot;
pub mod maker;
pub mod rules;
pub mod solver;

use maker::Puzzle;
use rules::{Digits, SudokuSize, just};
use serde::{Deserialize, Serialize};
use solver::{Find, Notes, Technique};

use crate::{game::MoveError, pay, rng::Rng};

/// The slip that ends a grid.
pub const MOST_SLIPS: u8 = 3;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum SudokuMove {
    /// Puts away the current grid and starts another.
    New {
        size: SudokuSize,
        #[serde(default)]
        grade: Technique,
    },
    /// Writes a digit. A wrong one is crossed out again.
    Write { cell: usize, digit: u8 },
    /// Crosses out a pencil mark, or brings it back.
    Cross { cell: usize, digit: u8 },
    /// Writes a digit in every cell that it belongs to.
    Stamp { digit: u8 },
}

/// How many grids come out of one by shuffling it.
const REUSES: u32 = 4;

/// What the player owns that changes the rules of the desk.
#[allow(clippy::struct_excessive_bools)]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Tools {
    /// Charges are kept on the desk but cannot be used in No help.
    pub manual: bool,
    pub largest: SudokuSize,
    /// The hardest grids to choose from.
    pub hardest: Technique,
    /// Shows what each cell may still hold.
    pub marks: bool,
    /// The last cell of a row, column or box fills itself.
    pub last: bool,
    /// Finished rows, columns and boxes pay at once.
    pub house: bool,
    /// Cells with one digit left fill themselves.
    pub dominoes: bool,
    /// Slips forgiven on each grid.
    pub erasers: u8,
    /// Stamps for each grid.
    pub stamps: u8,
    /// New grids come by themselves.
    pub next: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum SudokuStatus {
    Playing,
    Won,
    Lost,
}

/// What the player may see.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct SudokuView {
    pub size: SudokuSize,
    pub side: u8,
    /// The width and height of a box.
    pub part: (u8, u8),
    pub grade: Technique,
    /// What each grade on offer multiplies pay by. Missing until the player may
    /// choose.
    pub grades: Option<Vec<f64>>,
    pub status: SudokuStatus,
    /// A new grid would discard digits, guesses or the player's own pencil
    /// marks.
    pub started: bool,
    /// The digit in each cell, or 0.
    pub digits: Vec<u8>,
    /// Whether each digit was there from the start.
    pub given: Vec<bool>,
    /// What each cell may still hold, with the digit 1 in the lowest bit.
    pub marks: Option<Vec<Digits>>,
    /// The wrong digits that were tried in each cell.
    pub wrong: Vec<Digits>,
    pub slips: u8,
    pub erasers: u8,
    pub stamps: u8,
    /// Counts every grid started, beginning at 1.
    pub number: u32,
    pub solved: u32,
}

/// The grid being played, and the record so far.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Desk {
    pub size: SudokuSize,
    twisted: bool,
    pub grade: Technique,
    given: Vec<u8>,
    digits: Vec<u8>,
    solution: Vec<u8>,
    wrong: Vec<Digits>,
    /// Pencil marks that the player crossed out.
    crossed: Vec<Digits>,
    slips: u8,
    erasers: u8,
    stamps: u8,
    number: u32,
    solved: u32,
}

/// What a move led to.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Played {
    /// Before any upgrade.
    pub insight: f64,
    /// Whether the move ended the grid, and how.
    pub won: Option<bool>,
}

impl Default for Desk {
    /// Nothing has been laid out yet. That takes a random generator.
    fn default() -> Self {
        Self {
            size: SudokuSize::Small,
            twisted: false,
            grade: Technique::Singles,
            given: vec![],
            digits: vec![],
            solution: vec![],
            wrong: vec![],
            crossed: vec![],
            slips: 0,
            erasers: 0,
            stamps: 0,
            number: 0,
            solved: 0,
        }
    }
}

impl Desk {
    pub fn status(&self) -> SudokuStatus {
        if self.slips >= MOST_SLIPS {
            SudokuStatus::Lost
        } else if self.digits.contains(&0) {
            SudokuStatus::Playing
        } else {
            SudokuStatus::Won
        }
    }

    pub fn play(
        &mut self,
        action: SudokuMove,
        tools: &Tools,
        rng: &mut Rng,
    ) -> Result<Played, MoveError> {
        if let SudokuMove::New { size, grade } = action {
            // Only large grids can take more than singles every time.
            let fits = grade == Technique::Singles || size == SudokuSize::Large;
            if size > tools.largest || grade > tools.hardest || !fits {
                return Err(MoveError::NotNow);
            }
            self.lay_out(size, grade, tools, rng);
            return Ok(Played::default());
        }
        if self.status() != SudokuStatus::Playing {
            return Err(MoveError::NotNow);
        }
        let full = self.full_units();
        match action {
            SudokuMove::New { .. } => unreachable!("dealt with above"),
            SudokuMove::Write { cell, digit } => {
                self.check(cell, digit)?;
                if self.digits[cell] > 0 || self.wrong[cell] & just(digit) != 0 {
                    return Err(MoveError::NotNow);
                }
                if self.solution[cell] == digit {
                    self.digits[cell] = digit;
                } else {
                    self.wrong[cell] |= just(digit);
                    if !tools.manual && self.erasers > 0 {
                        self.erasers -= 1;
                    } else {
                        self.slips += 1;
                    }
                }
            }
            SudokuMove::Cross { cell, digit } => {
                self.check(cell, digit)?;
                if !tools.marks || self.digits[cell] > 0 {
                    return Err(MoveError::NotNow);
                }
                self.crossed[cell] ^= just(digit);
                return Ok(Played::default());
            }
            SudokuMove::Stamp { digit } => {
                self.check(0, digit)?;
                let empty = (0..self.digits.len()).filter(|&cell| self.digits[cell] == 0);
                let cells: Vec<usize> =
                    empty.filter(|&cell| self.solution[cell] == digit).collect();
                if tools.manual || self.stamps == 0 || cells.is_empty() {
                    return Err(MoveError::NotNow);
                }
                self.stamps -= 1;
                for cell in cells {
                    self.digits[cell] = digit;
                }
            }
        }
        Ok(self.follow_up(full, tools))
    }

    /// Writes one digit that follows from the grid, or lays out the next grid
    /// if the player owns that. Returns `None` if there was nothing to do.
    /// The next grid is `next`.
    pub fn help(
        &mut self,
        technique: Technique,
        next: (SudokuSize, Technique),
        tools: &Tools,
        rng: &mut Rng,
    ) -> Option<Played> {
        if self.status() == SudokuStatus::Playing {
            let Find { cell, digit } = self.notes().find(technique)?;
            return self
                .play(SudokuMove::Write { cell, digit }, tools, rng)
                .ok();
        }
        let (size, grade) = next;
        let new = SudokuMove::New { size, grade };
        tools
            .next
            .then(|| self.play(new, tools, rng).ok())
            .flatten()
    }

    /// How much of the grid is solved, from 0 to 1, unless it is over.
    pub fn done(&self) -> Option<f64> {
        let count = |digits: &[u8]| digits.iter().filter(|&&digit| digit > 0).count();
        let given = count(&self.given);
        let written = (count(&self.digits) - given) as f64;
        let playing = !self.is_blank() && self.status() == SudokuStatus::Playing;
        playing.then(|| written / (self.given.len() - given) as f64)
    }

    /// Whether there has been no board yet.
    pub const fn is_blank(&self) -> bool {
        self.digits.is_empty()
    }

    /// Lets newly bought tools work on the grid that is on the desk.
    pub fn equip(&mut self, old: &Tools, new: &Tools, rng: &mut Rng) -> Played {
        if self.is_blank() {
            self.lay_out(SudokuSize::Small, Technique::Singles, new, rng);
            return Played::default();
        }
        self.erasers += new.erasers - old.erasers;
        self.stamps += new.stamps - old.stamps;
        if self.status() == SudokuStatus::Playing {
            self.follow_up(self.full_units(), new)
        } else {
            Played::default()
        }
    }

    fn lay_out(&mut self, size: SudokuSize, grade: Technique, tools: &Tools, rng: &mut Rng) {
        let alike = (self.size, self.grade) == (size, grade) && !self.is_blank();
        let Puzzle {
            given, solution, ..
        } = if alike && !self.number.is_multiple_of(REUSES) {
            // Nobody recognises a grid in disguise, and hard ones take long to
            // make.
            let last = Puzzle {
                given: self.given.clone(),
                solution: self.solution.clone(),
                grade,
            };
            last.shuffled(size, self.twisted, rng)
        } else {
            maker::make(size, self.twisted, grade, rng)
        };
        *self = Self {
            size,
            twisted: self.twisted,
            grade,
            digits: given.clone(),
            wrong: vec![0; given.len()],
            crossed: vec![0; given.len()],
            given,
            solution,
            slips: 0,
            erasers: tools.erasers,
            stamps: tools.stamps,
            number: self.number + 1,
            solved: self.solved,
        };
    }

    /// Lets the tools finish what a move began, and sums up what came of it.
    fn follow_up(&mut self, full: usize, tools: &Tools) -> Played {
        let mut notes = self.notes();
        while let Some(find) = tools
            .last
            .then(|| notes.last_cell())
            .flatten()
            .or_else(|| tools.dominoes.then(|| notes.last_digit()).flatten())
        {
            notes.write(find);
            self.digits[find.cell] = find.digit;
        }
        let whole = self.pay(0);
        let house = if tools.house {
            whole * pay::full_house(self.full_units() - full)
        } else {
            0.0
        };
        let (paid, won) = match self.status() {
            SudokuStatus::Playing => (0.0, None),
            SudokuStatus::Won => {
                self.solved += 1;
                (self.pay(self.slips), Some(true))
            }
            SudokuStatus::Lost => (self.pay(self.slips), Some(false)),
        };
        Played {
            insight: house + paid,
            won,
        }
    }

    fn pay(&self, slips: u8) -> f64 {
        let count = |digits: &[u8]| digits.iter().filter(|&&digit| digit > 0).count();
        let given = count(&self.given);
        let cells = self.given.len() - given;
        pay::insight(
            self.size,
            self.grade,
            cells,
            count(&self.digits) - given,
            slips,
        )
    }

    /// What follows from the digits and from the wrong ones that were tried.
    fn notes(&self) -> Notes {
        let mut notes = Notes::new(self.size.rules(self.twisted), &self.digits);
        for (open, wrong) in notes.open.iter_mut().zip(&self.wrong) {
            *open &= !wrong;
        }
        notes
    }

    /// How many rows, columns and boxes are full.
    fn full_units(&self) -> usize {
        let units = self.size.rules(self.twisted).units.iter();
        units
            .filter(|unit| unit.iter().all(|&cell| self.digits[cell] > 0))
            .count()
    }

    fn check(&self, cell: usize, digit: u8) -> Result<(), MoveError> {
        if cell >= self.digits.len() {
            return Err(MoveError::NoSuchCell(cell));
        }
        let known = (1..=self.size.side()).contains(&digit);
        known.then_some(()).ok_or(MoveError::NotNow)
    }

    /// Clears the desk for a new edition, keeping the record.
    pub fn clear(&mut self, twisted: bool) {
        *self = Self {
            twisted,
            number: self.number,
            solved: self.solved,
            ..Self::default()
        };
    }

    pub fn view(&self, tools: &Tools) -> SudokuView {
        let marks = || {
            let open = self.notes().open.into_iter().zip(&self.crossed);
            open.map(|(open, crossed)| open & !crossed).collect()
        };
        let grades = Technique::ALL
            .into_iter()
            .filter(|&grade| grade <= tools.hardest);
        SudokuView {
            size: self.size,
            side: self.size.side(),
            part: self.size.part(),
            grade: self.grade,
            grades: (tools.hardest > Technique::Singles)
                .then(|| grades.map(pay::reasoning).collect()),
            status: self.status(),
            started: self.digits != self.given
                || self.crossed.iter().any(|&digits| digits != 0)
                || self.wrong.iter().any(|&digits| digits != 0),
            digits: self.digits.clone(),
            given: self.given.iter().map(|&digit| digit > 0).collect(),
            marks: tools.marks.then(marks),
            wrong: self.wrong.clone(),
            slips: self.slips,
            erasers: if tools.manual { 0 } else { self.erasers },
            stamps: if tools.manual { 0 } else { self.stamps },
            number: self.number,
            solved: self.solved,
        }
    }

    pub fn is_valid(&self) -> bool {
        if self.given.is_empty() {
            return *self
                == Self {
                    twisted: self.twisted,
                    number: self.number,
                    solved: self.solved,
                    ..Self::default()
                };
        }
        let area = self.size.area();
        let agrees = |digits: &[u8]| {
            let pairs = digits.iter().zip(&self.solution);
            digits.len() == area
                && pairs
                    .into_iter()
                    .all(|(&digit, &right)| digit == 0 || digit == right)
        };
        self.solution.len() == area
            && maker::is_solved(self.size.rules(self.twisted), &self.solution)
            && agrees(&self.given)
            && self.given.contains(&0)
            && agrees(&self.digits)
            && self
                .given
                .iter()
                .zip(&self.digits)
                .all(|(&given, &digit)| given == 0 || digit > 0)
            && self.wrong.len() == area
            && self.crossed.len() == area
            && self.slips <= MOST_SLIPS
    }

    #[cfg(test)]
    pub fn right(&self, cell: usize) -> u8 {
        self.solution[cell]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const BARE: Tools = Tools {
        manual: false,
        largest: SudokuSize::Large,
        hardest: Technique::Wings,
        marks: false,
        last: false,
        house: false,
        dominoes: false,
        erasers: 0,
        stamps: 0,
        next: false,
    };

    fn desk(size: SudokuSize, tools: &Tools) -> (Desk, Rng) {
        let (mut desk, mut rng) = (Desk::default(), Rng::new(8));
        let grade = Technique::Singles;
        let new = SudokuMove::New { size, grade };
        desk.play(new, tools, &mut rng).unwrap();
        (desk, rng)
    }

    fn empty(desk: &Desk) -> Vec<usize> {
        let cells = 0..desk.digits.len();
        cells.filter(|&cell| desk.digits[cell] == 0).collect()
    }

    /// Writes the right digit, or the next one after it.
    fn write(
        desk: &mut Desk,
        cell: usize,
        right: bool,
        tools: &Tools,
    ) -> Result<Played, MoveError> {
        let digit = desk.right(cell);
        let digit = if right {
            digit
        } else {
            digit % desk.size.side() + 1
        };
        let action = SudokuMove::Write { cell, digit };
        desk.play(action, tools, &mut Rng::new(0))
    }

    #[test]
    fn a_full_grid_pays_once_and_each_slip_costs_a_share() {
        for (slips, share) in [(0, 1.0), (1, 0.75), (2, 0.5)] {
            let (mut desk, _) = desk(SudokuSize::Small, &BARE);
            let cells = empty(&desk);
            for &cell in &cells[..slips] {
                assert_eq!(write(&mut desk, cell, false, &BARE), Ok(Played::default()));
            }
            let (last, rest) = cells.split_last().unwrap();
            for &cell in rest {
                assert_eq!(write(&mut desk, cell, true, &BARE), Ok(Played::default()));
            }
            let played = write(&mut desk, *last, true, &BARE).unwrap();
            assert_eq!(played.won, Some(true));
            assert_eq!(played.insight, cells.len() as f64 * share);
            assert_eq!((desk.solved, desk.status()), (1, SudokuStatus::Won));
            assert!(desk.is_valid());
        }
    }

    #[test]
    fn the_third_slip_ends_the_grid_unless_an_eraser_helps() {
        for erasers in [0, 2] {
            let tools = Tools { erasers, ..BARE };
            let (mut desk, _) = desk(SudokuSize::Small, &tools);
            let cells = empty(&desk);
            let wrong = usize::from(erasers) + 3;
            for &cell in &cells[..wrong - 1] {
                assert_eq!(write(&mut desk, cell, false, &tools).unwrap().won, None);
            }
            assert_eq!(
                write(&mut desk, cells[0], false, &tools),
                Err(MoveError::NotNow)
            );
            let last = write(&mut desk, cells[wrong - 1], false, &tools).unwrap();
            assert_eq!((last.won, last.insight), (Some(false), 0.0));
            assert_eq!(
                write(&mut desk, cells[8], true, &tools),
                Err(MoveError::NotNow)
            );
        }
    }

    #[test]
    fn dominoes_finish_an_easy_grid_from_a_single_digit() {
        let tools = Tools {
            dominoes: true,
            house: true,
            ..BARE
        };
        let (mut desk, _) = desk(SudokuSize::Small, &BARE);
        let cell = empty(&desk)[0];
        let played = write(&mut desk, cell, true, &tools).unwrap();
        let paid = desk.pay(0);
        if played.won == Some(true) {
            assert!(played.insight > paid, "full houses pay on top");
        } else {
            assert!(desk.notes().last_digit().is_none());
        }
    }

    #[test]
    fn the_last_cell_of_a_unit_fills_itself() {
        let tools = Tools { last: true, ..BARE };
        let (mut desk, _) = desk(SudokuSize::Large, &tools);
        while desk.status() == SudokuStatus::Playing {
            assert_eq!(desk.notes().last_cell(), None);
            let cell = empty(&desk)[0];
            write(&mut desk, cell, true, &tools).unwrap();
        }
        assert_eq!(desk.solved, 1);
    }

    #[test]
    fn a_stamp_writes_a_digit_everywhere_once() {
        let tools = Tools { stamps: 1, ..BARE };
        let (mut desk, mut rng) = desk(SudokuSize::Medium, &tools);
        let digit = desk.right(empty(&desk)[0]);
        let stamp = SudokuMove::Stamp { digit };
        desk.play(stamp, &tools, &mut rng).unwrap();
        let written = desk.digits.iter().filter(|&&d| d == digit).count();
        assert_eq!((written, desk.stamps), (6, 0));
        assert_eq!(desk.play(stamp, &tools, &mut rng), Err(MoveError::NotNow));
    }

    #[test]
    fn marks_show_what_fits_and_can_be_crossed_out() {
        let tools = Tools {
            marks: true,
            ..BARE
        };
        let (mut desk, mut rng) = desk(SudokuSize::Large, &tools);
        let cell = empty(&desk)[0];
        let digit = desk.right(cell);
        let marked = |desk: &Desk| desk.view(&tools).marks.unwrap()[cell] & just(digit) != 0;
        assert!(marked(&desk));
        assert!(!desk.view(&tools).started);
        let cross = SudokuMove::Cross { cell, digit };
        desk.play(cross, &tools, &mut rng).unwrap();
        assert!(!marked(&desk));
        assert!(desk.view(&tools).started);
        desk.play(cross, &tools, &mut rng).unwrap();
        assert!(marked(&desk));
        assert!(!desk.view(&tools).started);
        assert_eq!(desk.play(cross, &BARE, &mut rng), Err(MoveError::NotNow));
    }

    #[test]
    fn a_helper_solves_what_it_understands_and_waits_at_the_rest() {
        let tools = Tools { next: true, ..BARE };
        let (mut desk, mut rng) = desk(SudokuSize::Large, &tools);
        while desk.solved < 2 {
            assert!(
                desk.help(
                    Technique::Singles,
                    (desk.size, desk.grade),
                    &tools,
                    &mut rng
                )
                .is_some()
            );
        }
        let new = SudokuMove::New {
            size: SudokuSize::Large,
            grade: Technique::Wings,
        };
        desk.play(new, &tools, &mut rng).unwrap();
        while desk
            .help(
                Technique::Singles,
                (desk.size, desk.grade),
                &tools,
                &mut rng,
            )
            .is_some()
        {}
        assert_eq!(desk.status(), SudokuStatus::Playing);
        while desk.solved < 3 {
            assert!(
                desk.help(Technique::Wings, (desk.size, desk.grade), &tools, &mut rng)
                    .is_some()
            );
        }
        assert_eq!(desk.slips, 0);
    }

    #[test]
    fn harder_grids_must_be_owned_and_be_large() {
        let tools = Tools {
            hardest: Technique::Lines,
            ..BARE
        };
        let (mut desk, mut rng) = desk(SudokuSize::Small, &tools);
        let mut new = |size, grade| desk.play(SudokuMove::New { size, grade }, &tools, &mut rng);
        assert!(new(SudokuSize::Large, Technique::Lines).is_ok());
        assert!(new(SudokuSize::Large, Technique::Pairs).is_err());
        assert!(new(SudokuSize::Medium, Technique::Lines).is_err());
    }
}
