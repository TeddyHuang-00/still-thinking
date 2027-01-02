//! Nonogram.

pub mod bot;
pub mod line;
pub mod maker;

use bot::Skill;
use maker::{Notes, Picture, draw, line_of, lines_through, squares};
use serde::{Deserialize, Serialize};

use crate::{cells::Cells, game::MoveError, pay, rng::Rng};

/// The slip that ends a board.
pub const MOST_SLIPS: u8 = 3;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum NonogramSize {
    #[default]
    Small,
    Medium,
    Large,
    Huge,
}

impl NonogramSize {
    pub const ALL: [Self; 4] = [Self::Small, Self::Medium, Self::Large, Self::Huge];

    pub const fn side(self) -> u8 {
        [5, 8, 10, 15][self as usize]
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum NonogramMove {
    /// Puts away the current board and starts another. A picture that waits for
    /// the gallery comes first, whatever its size.
    New { size: NonogramSize },
    /// Fills a square with ink. A wrong one is crossed out, and one that the
    /// player has crossed out stays as it is.
    Fill { cell: usize },
    /// Crosses out a square, or takes the cross away.
    Cross { cell: usize },
    /// Paints a row or, counting on from the last row, a column.
    Roll { line: usize },
}

/// What the player owns that changes the rules of the desk.
#[allow(clippy::struct_excessive_bools)]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Tools {
    /// Charges are kept on the desk but cannot be used in No help.
    pub manual: bool,
    pub largest: NonogramSize,
    /// Finished rows and columns cross out what is left of them.
    pub crosses: bool,
    /// Finished rows and columns pay at once.
    pub lines: bool,
    /// Ink runs on to whatever follows in the same row and column.
    pub running: bool,
    /// Rows and columns that are finished from the start.
    pub starts: u8,
    /// Slips forgiven on each board.
    pub erasers: u8,
    /// Rollers for each board.
    pub rollers: u8,
    /// New boards come by themselves.
    pub next: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum NonogramStatus {
    Playing,
    Won,
    Lost,
}

/// What the player may see.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct NonogramView {
    /// Missing for a picture of the gallery.
    pub size: Option<NonogramSize>,
    /// The number of a picture that will hang in the gallery.
    pub easel: Option<u8>,
    pub side: u8,
    /// The lengths of the blocks in each row and then in each column. Twisted
    /// boards keep some of them back.
    pub clues: Vec<Option<Vec<u8>>>,
    /// Whether all ink of each row and column is there.
    pub finished: Vec<bool>,
    pub status: NonogramStatus,
    /// One character for each square: `#` for ink, `x` for surely empty, `-`
    /// for crossed out by the player, `!` for a slip and `.` for unknown.
    pub cells: String,
    pub slips: u8,
    pub erasers: u8,
    pub rollers: u8,
    /// Counts every board started, beginning at 1.
    pub number: u32,
    pub solved: u32,
}

/// The board being played, and the record so far.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Desk {
    pub size: NonogramSize,
    twisted: bool,
    easel: Option<u8>,
    picture: Picture,
    /// The rows and columns whose clues are missing.
    hidden: Vec<usize>,
    painted: Cells,
    /// Squares that are surely empty.
    empty: Cells,
    /// Those among them that the player tried to fill.
    wrong: Cells,
    /// The player's own crosses, which may be wrong.
    crossed: Cells,
    pub(crate) slips: u8,
    erasers: u8,
    rollers: u8,
    number: u32,
    solved: u32,
}

/// What a move led to.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Played {
    /// Before any upgrade.
    pub plates: f64,
    /// Whether the move ended the board, and how.
    pub won: Option<bool>,
    /// The number of a finished picture for the gallery.
    pub hung: Option<u8>,
}

impl Default for Desk {
    /// Nothing has been laid out yet. That takes a random generator.
    fn default() -> Self {
        let nothing = Cells::new(0);
        Self {
            size: NonogramSize::Small,
            twisted: false,
            easel: None,
            picture: Picture {
                side: 0,
                cells: nothing.clone(),
            },
            hidden: vec![],
            painted: nothing.clone(),
            empty: nothing.clone(),
            wrong: nothing.clone(),
            crossed: nothing,
            slips: 0,
            erasers: 0,
            rollers: 0,
            number: 0,
            solved: 0,
        }
    }
}

/// A picture of the gallery that waits for someone to solve it.
pub type Easel = Option<(u8, Picture)>;

impl Desk {
    pub fn status(&self) -> NonogramStatus {
        if self.slips >= MOST_SLIPS {
            NonogramStatus::Lost
        } else if self.painted == self.picture.cells {
            NonogramStatus::Won
        } else {
            NonogramStatus::Playing
        }
    }

    pub fn play(
        &mut self,
        action: NonogramMove,
        easel: &Easel,
        tools: Tools,
        rng: &mut Rng,
    ) -> Result<Played, MoveError> {
        if let NonogramMove::New { size } = action {
            if size > tools.largest {
                return Err(MoveError::NotNow);
            }
            self.lay_out(size, easel, tools, rng);
            return Ok(Played::default());
        }
        if self.status() != NonogramStatus::Playing {
            return Err(MoveError::NotNow);
        }
        let finished = self.finished();
        match action {
            NonogramMove::New { .. } => unreachable!("dealt with above"),
            NonogramMove::Cross { cell } => {
                self.check(cell)?;
                if self.painted[cell] || self.empty[cell] {
                    return Err(MoveError::NotNow);
                }
                self.crossed[cell] = !self.crossed[cell];
                return Ok(Played::default());
            }
            NonogramMove::Fill { cell } => {
                self.check(cell)?;
                if self.painted[cell] || self.empty[cell] || self.crossed[cell] {
                    return Err(MoveError::NotNow);
                }
                if self.picture.cells[cell] {
                    self.painted[cell] = true;
                } else {
                    self.empty[cell] = true;
                    self.wrong[cell] = true;
                    if !tools.manual && self.erasers > 0 {
                        self.erasers -= 1;
                    } else {
                        self.slips += 1;
                    }
                }
                if tools.running {
                    self.run_on(cell);
                }
            }
            NonogramMove::Roll { line } => {
                let bare = line < finished.len() && !self.is_known(line);
                if tools.manual || self.rollers == 0 || !bare {
                    return Err(MoveError::NotNow);
                }
                self.rollers -= 1;
                self.paint(line);
            }
        }
        Ok(self.follow_up(&finished, tools))
    }

    /// Fills one square that follows from the clues, or lays out the next board
    /// of some `size` if the player owns that. Returns `None` if there was
    /// nothing to do.
    pub fn help(
        &mut self,
        skill: Skill,
        size: NonogramSize,
        easel: &Easel,
        tools: Tools,
        rng: &mut Rng,
    ) -> Option<Played> {
        if self.status() == NonogramStatus::Playing {
            let mut notes = self.notes();
            let lines = 0..2 * usize::from(self.picture.side);
            let found = |notes: &Notes| {
                let mut cells = 0..self.painted.len();
                cells.find(|&cell| notes.filled[cell] && !self.painted[cell])
            };
            // The better ones cross one line with another before they give up.
            let rounds = if skill >= Skill::Crossing {
                usize::MAX
            } else {
                1
            };
            for _ in 0..rounds {
                let mut new = false;
                for line in lines.clone() {
                    new |= notes.study(line) != 0;
                    if let Some(cell) = found(&notes) {
                        return self
                            .play(NonogramMove::Fill { cell }, easel, tools, rng)
                            .ok();
                    }
                }
                if !new {
                    break;
                }
            }
            return None;
        }
        let new = NonogramMove::New { size };
        tools
            .next
            .then(|| self.play(new, easel, tools, rng).ok())
            .flatten()
    }

    /// How much of the picture is painted, from 0 to 1, unless it is over.
    pub fn done(&self) -> Option<f64> {
        let painted = || self.painted.count() as f64 / self.picture.cells.count() as f64;
        let playing = !self.is_blank() && self.status() == NonogramStatus::Playing;
        playing.then(painted)
    }

    /// Whether there has been no board yet.
    pub const fn is_blank(&self) -> bool {
        self.picture.side == 0
    }

    /// Whether some square was wrong, even if an eraser made up for it.
    pub fn has_mistake(&self) -> bool {
        self.wrong.count() > 0
    }

    /// Lets newly bought tools work on the board that is on the desk.
    pub fn equip(&mut self, old: Tools, new: Tools, rng: &mut Rng) -> Played {
        if self.is_blank() {
            self.lay_out(NonogramSize::Small, &None, new, rng);
            return Played::default();
        }
        self.erasers += new.erasers - old.erasers;
        self.rollers += new.rollers - old.rollers;
        if self.status() != NonogramStatus::Playing {
            return Played::default();
        }
        let finished = self.finished();
        self.open_start(new.starts - old.starts, rng);
        self.follow_up(&finished, new)
    }

    fn lay_out(&mut self, size: NonogramSize, easel: &Easel, tools: Tools, rng: &mut Rng) {
        let (easel, picture) = match easel {
            Some((number, picture)) => (Some(*number), picture.clone()),
            None => (None, draw(size.side(), rng)),
        };
        let hidden = if self.twisted {
            picture.spare_clues(usize::MAX, rng)
        } else {
            vec![]
        };
        let blank = Cells::new(picture.cells.len());
        *self = Self {
            size,
            twisted: self.twisted,
            easel,
            picture,
            hidden,
            painted: blank.clone(),
            empty: blank.clone(),
            wrong: blank.clone(),
            crossed: blank,
            slips: 0,
            erasers: tools.erasers,
            rollers: tools.rollers,
            number: self.number + 1,
            solved: self.solved,
        };
        self.open_start(tools.starts, rng);
        if tools.crosses {
            self.cross_out();
        }
    }

    /// Finishes some rows and columns for free.
    fn open_start(&mut self, count: u8, rng: &mut Rng) {
        let mut lines: Vec<usize> = (0..self.finished().len()).collect();
        lines.retain(|&line| !self.is_known(line));
        rng.shuffle(&mut lines);
        for &line in lines.iter().take(count.into()) {
            self.paint(line);
        }
    }

    /// Shows a whole row or column.
    fn paint(&mut self, line: usize) {
        for cell in squares(self.picture.side, line) {
            if self.picture.cells[cell] {
                self.painted[cell] = true;
            } else {
                self.empty[cell] = true;
            }
        }
    }

    /// Fills what follows in the row and the column of a square.
    fn run_on(&mut self, cell: usize) {
        let mut notes = self.notes();
        for line in lines_through(self.picture.side, cell) {
            notes.study(line);
        }
        self.painted = notes.filled;
        self.empty = notes.empty;
    }

    /// Crosses out what is left of finished rows and columns.
    fn cross_out(&mut self) {
        let finished = self.finished();
        let lines = (0..finished.len()).filter(|&line| finished[line]);
        for line in lines {
            self.paint(line);
        }
    }

    /// Lets the tools finish what a move began, and sums up what came of it.
    fn follow_up(&mut self, finished: &[bool], tools: Tools) -> Played {
        if tools.crosses {
            self.cross_out();
        }
        let now = self.finished();
        let new = now
            .iter()
            .zip(finished)
            .filter(|&(&now, &before)| now && !before);
        let part = new.count() as f64 / now.len() as f64;
        let side = self.picture.side;
        let mut plates = 0.0;
        if tools.lines {
            plates += pay::plates(side, 1.0, 0) * pay::fine_lines(part);
        }
        let won = match self.status() {
            NonogramStatus::Playing => None,
            status => Some(status == NonogramStatus::Won),
        };
        if won.is_some() {
            let painted = self.painted.count() as f64 / self.picture.cells.count() as f64;
            plates += pay::plates(side, painted, self.slips);
            self.solved += u32::from(won == Some(true));
        }
        Played {
            plates,
            won,
            hung: self.easel.filter(|_| won == Some(true)),
        }
    }

    fn notes(&self) -> Notes {
        Notes::new(self.picture.side, self.picture.clues(&self.hidden))
            .knowing(self.painted.clone(), self.empty.clone())
    }

    /// Whether all ink of each row and column is there.
    fn finished(&self) -> Vec<bool> {
        let side = self.picture.side;
        let lines = 0..2 * usize::from(side);
        let agrees =
            |line| line_of(&self.painted, side, line) == line_of(&self.picture.cells, side, line);
        lines.map(agrees).collect()
    }

    /// Whether nothing about a row or column is left to find.
    fn is_known(&self, line: usize) -> bool {
        squares(self.picture.side, line).all(|cell| self.painted[cell] || self.empty[cell])
    }

    fn check(&self, cell: usize) -> Result<(), MoveError> {
        let known = cell < self.painted.len();
        known.then_some(()).ok_or(MoveError::NoSuchCell(cell))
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

    pub fn view(&self) -> NonogramView {
        let face = |cell: usize| {
            if self.painted[cell] {
                '#'
            } else if self.wrong[cell] {
                '!'
            } else if self.empty[cell] {
                'x'
            } else if self.crossed[cell] {
                '-'
            } else {
                '.'
            }
        };
        NonogramView {
            size: self.easel.is_none().then_some(self.size),
            easel: self.easel,
            side: self.picture.side,
            clues: self.picture.clues(&self.hidden),
            finished: self.finished(),
            status: self.status(),
            cells: (0..self.painted.len()).map(face).collect(),
            slips: self.slips,
            erasers: self.erasers,
            rollers: self.rollers,
            number: self.number,
            solved: self.solved,
        }
    }

    pub fn is_valid(&self) -> bool {
        let Picture { side, cells } = &self.picture;
        let area = usize::from(*side).pow(2);
        let whole = [
            cells,
            &self.painted,
            &self.empty,
            &self.wrong,
            &self.crossed,
        ];
        *side <= 15
            && self
                .hidden
                .iter()
                .all(|&line| line < 2 * usize::from(*side))
            && whole.iter().all(|cells| cells.len() == area)
            && (0..area).all(|cell| {
                let ink = cells[cell];
                (ink || !self.painted[cell]) && !(ink && self.empty[cell])
            })
            && self.slips <= MOST_SLIPS
    }

    #[cfg(test)]
    pub fn is_ink(&self, cell: usize) -> bool {
        self.picture.cells[cell]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const BARE: Tools = Tools {
        manual: false,
        largest: NonogramSize::Huge,
        crosses: false,
        lines: false,
        running: false,
        starts: 0,
        erasers: 0,
        rollers: 0,
        next: false,
    };

    fn desk(size: NonogramSize, tools: Tools) -> (Desk, Rng) {
        let (mut desk, mut rng) = (Desk::default(), Rng::new(6));
        let new = NonogramMove::New { size };
        desk.play(new, &None, tools, &mut rng).unwrap();
        (desk, rng)
    }

    /// Squares not known yet that have ink or have none.
    fn open(desk: &Desk, ink: bool) -> Vec<usize> {
        let cells = 0..desk.painted.len();
        let known = |cell: usize| desk.painted[cell] || desk.empty[cell];
        cells
            .filter(|&cell| desk.is_ink(cell) == ink && !known(cell))
            .collect()
    }

    fn fill(desk: &mut Desk, cell: usize, tools: Tools) -> Result<Played, MoveError> {
        let fill = NonogramMove::Fill { cell };
        desk.play(fill, &None, tools, &mut Rng::new(0))
    }

    #[test]
    fn a_finished_picture_pays_once_and_each_slip_costs_a_share() {
        for (slips, share) in [(0, 1.0), (2, 0.5)] {
            let (mut desk, _) = desk(NonogramSize::Small, BARE);
            for &cell in &open(&desk, false)[..slips] {
                assert_eq!(fill(&mut desk, cell, BARE), Ok(Played::default()));
            }
            let ink = open(&desk, true);
            let (last, rest) = ink.split_last().unwrap();
            for &cell in rest {
                assert_eq!(fill(&mut desk, cell, BARE), Ok(Played::default()));
            }
            let played = fill(&mut desk, *last, BARE).unwrap();
            assert_eq!((played.won, played.plates), (Some(true), 25.0 * share));
            assert_eq!((desk.solved, desk.status()), (1, NonogramStatus::Won));
            assert!(desk.is_valid());
        }
    }

    #[test]
    fn the_third_slip_ends_the_board_unless_an_eraser_helps() {
        for erasers in [0, 2] {
            let tools = Tools { erasers, ..BARE };
            let (mut desk, _) = desk(NonogramSize::Medium, tools);
            let paper = open(&desk, false);
            let wrong = usize::from(erasers) + 3;
            for &cell in &paper[..wrong - 1] {
                assert_eq!(fill(&mut desk, cell, tools).unwrap().won, None);
            }
            assert_eq!(fill(&mut desk, paper[0], tools), Err(MoveError::NotNow));
            let last = fill(&mut desk, paper[wrong - 1], tools).unwrap();
            assert_eq!(last.won, Some(false));
        }
    }

    #[test]
    fn finished_lines_cross_out_the_rest_and_pay() {
        let tools = Tools {
            crosses: true,
            lines: true,
            ..BARE
        };
        let (mut desk, _) = desk(NonogramSize::Medium, tools);
        let mut paid = 0.0;
        while desk.status() == NonogramStatus::Playing {
            let cell = open(&desk, true)[0];
            paid += fill(&mut desk, cell, tools).unwrap().plates;
            let finished = desk.finished();
            let done = (0..finished.len()).filter(|&line| finished[line]);
            assert!(done.into_iter().all(|line| desk.is_known(line)));
        }
        assert!(paid > 1.3 * 64.0 * 1.5);
    }

    #[test]
    fn a_crossed_square_stays_as_it_is() {
        let (mut desk, mut rng) = desk(NonogramSize::Small, BARE);
        let cell = open(&desk, false)[0];
        let cross = |desk: &mut Desk, rng: &mut Rng| {
            let cross = NonogramMove::Cross { cell };
            desk.play(cross, &None, BARE, rng).unwrap();
        };
        cross(&mut desk, &mut rng);
        assert_eq!(fill(&mut desk, cell, BARE), Err(MoveError::NotNow));
        assert_eq!(desk.slips, 0);
        cross(&mut desk, &mut rng);
        fill(&mut desk, cell, BARE).unwrap();
        assert_eq!(desk.slips, 1);
    }

    #[test]
    fn running_ink_fills_only_what_is_certain() {
        let tools = Tools {
            running: true,
            ..BARE
        };
        let (mut desk, _) = desk(NonogramSize::Large, tools);
        let mut strokes = 0;
        while desk.status() == NonogramStatus::Playing {
            let cell = open(&desk, true)[0];
            fill(&mut desk, cell, tools).unwrap();
            assert!(desk.is_valid());
            strokes += 1;
        }
        assert!(strokes < desk.picture.cells.count() / 2, "{strokes}");
        assert_eq!(desk.slips, 0);
    }

    #[test]
    fn a_roller_paints_a_whole_line_once() {
        let tools = Tools { rollers: 1, ..BARE };
        let (mut desk, mut rng) = desk(NonogramSize::Large, tools);
        let roll = |line| NonogramMove::Roll { line };
        desk.play(roll(13), &None, tools, &mut rng).unwrap();
        assert!(desk.is_known(13) && desk.finished()[13]);
        for line in [13, 4, 99] {
            let again = desk.play(roll(line), &None, tools, &mut rng);
            assert_eq!(again, Err(MoveError::NotNow));
        }
    }

    #[test]
    fn a_picture_for_the_gallery_comes_before_any_other() {
        let easel = Some((7, draw(8, &mut Rng::new(1))));
        let tools = Tools {
            starts: 2,
            next: true,
            ..BARE
        };
        let (mut desk, mut rng) = desk(NonogramSize::Small, tools);
        let new = NonogramMove::New {
            size: NonogramSize::Small,
        };
        desk.play(new, &easel, tools, &mut rng).unwrap();
        let view = desk.view();
        assert_eq!((view.easel, view.size, view.side), (Some(7), None, 8));
        assert!(view.finished.iter().filter(|&&line| line).count() >= 2);
        let mut hung = None;
        while hung.is_none() {
            let size = desk.size;
            let played = desk.help(Skill::Crossing, size, &easel, tools, &mut rng);
            hung = played.expect("the picture is fair").hung;
        }
        assert_eq!(hung, Some(7));
    }

    #[test]
    fn a_simple_helper_waits_when_single_lines_say_nothing() {
        let mut waited = 0;
        for seed in 0..20 {
            let (mut desk, mut rng) = (Desk::default(), Rng::new(seed));
            let new = NonogramMove::New {
                size: NonogramSize::Huge,
            };
            desk.play(new, &None, BARE, &mut rng).unwrap();
            while desk
                .help(Skill::Glance, desk.size, &None, BARE, &mut rng)
                .is_some()
            {}
            waited += u32::from(desk.status() == NonogramStatus::Playing);
            while desk
                .help(Skill::Crossing, desk.size, &None, BARE, &mut rng)
                .is_some()
            {}
            assert_eq!((desk.status(), desk.slips), (NonogramStatus::Won, 0));
        }
        assert!(waited > 0);
    }
}
