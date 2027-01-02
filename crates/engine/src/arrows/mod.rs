//! Arrows.

pub mod board;
pub mod bot;

use board::{Board, Order, heading};
use bot::Skill;
use serde::{Deserialize, Serialize};

use crate::{
    game::MoveError,
    grid::{Direction, Grid},
    pay,
    rng::Rng,
};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum ArrowsSize {
    #[default]
    Small,
    Medium,
    Large,
    Huge,
}

impl ArrowsSize {
    pub const ALL: [Self; 4] = [Self::Small, Self::Medium, Self::Large, Self::Huge];

    /// Boards are taller than wide so that they fit a phone.
    pub const fn grid(self) -> Grid {
        let (width, height) = [(5, 5), (7, 8), (9, 11), (12, 15)][self as usize];
        Grid::new(width, height)
    }

    /// The most cells that an arrow has.
    pub const fn longest(self) -> u32 {
        [4, 5, 7, 9][self as usize]
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum ArrowsMove {
    /// Puts away the current board and starts another.
    New { size: ArrowsSize },
    /// Sends off the arrow on a cell.
    Launch { cell: usize },
    /// Sends it off whatever is in its way.
    Force { cell: usize },
}

/// What the player owns that changes the rules of the desk.
#[allow(clippy::struct_excessive_bools, reason = "independent tool switches")]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Tools {
    /// Charges are kept on the desk but cannot be used in No help.
    pub manual: bool,
    pub largest: ArrowsSize,
    /// Shows which arrows may leave.
    pub trace: bool,
    /// Once nothing is in the way of anything, the rest leaves by itself.
    pub flush: bool,
    /// Taps on arrows that can't leave yet that don't end the chain.
    pub grace: u8,
    /// How strongly a chain grows, as a level.
    pub strength: u8,
    /// How many launches ago an arrow may have been freed to carry on the
    /// chain, besides the last one.
    pub buffer: u8,
    /// Arrows on each board that may leave whatever is in the way.
    pub force: u8,
    /// New boards come by themselves.
    pub next: bool,
}

/// The arrows that would carry on the chain, and how many launches ago each was
/// freed.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Links(Vec<(usize, u8)>);

impl Links {
    pub fn iter(&self) -> impl Iterator<Item = usize> {
        self.0.iter().map(|&(arrow, _)| arrow)
    }

    pub fn contains(&self, arrow: usize) -> bool {
        self.iter().any(|link| link == arrow)
    }

    pub fn add(&mut self, freed: Vec<usize>) {
        self.0.extend(freed.into_iter().map(|arrow| (arrow, 0)));
    }

    /// Lets one launch pass. What was freed too long ago is forgotten.
    fn age(&mut self, buffer: u8) {
        for (_, age) in &mut self.0 {
            *age += 1;
        }
        self.0.retain(|&(_, age)| age <= buffer);
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct ArrowView {
    /// From the head to the tail.
    pub cells: Vec<usize>,
    pub heading: Direction,
    pub gone: bool,
    /// The arrow that it leaves with.
    pub tied: Option<usize>,
    /// Whether nothing is in its way, for whoever may know.
    pub free: Option<bool>,
    /// Whether it would carry on the chain.
    pub link: bool,
}

/// What the player may see.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct ArrowsView {
    pub size: ArrowsSize,
    pub width: u8,
    pub height: u8,
    pub arrows: Vec<ArrowView>,
    pub chain: u32,
    /// The longest chain on this board.
    pub longest: u32,
    pub grace: u8,
    pub force: u8,
    /// How often an arrow was tapped that couldn't leave.
    pub bumps: u32,
    pub done: bool,
    /// Counts every board started, beginning at 1.
    pub number: u32,
    pub solved: u32,
}

/// A bot's board.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct ArrowsPicture {
    pub width: u8,
    /// The sides that each cell leads to: up, right, down and left, from the
    /// lowest bit, and 16 more for a head.
    pub cells: Vec<u8>,
}

impl From<&Board> for ArrowsPicture {
    fn from(board: &Board) -> Self {
        let width = usize::from(board.grid.width);
        let mut cells = vec![0; board.grid.area()];
        for (arrow, _) in board
            .arrows
            .iter()
            .zip(&board.gone)
            .filter(|(_, gone)| !**gone)
        {
            for pair in arrow.windows(2) {
                let (from, to) = (pair[0].min(pair[1]), pair[0].max(pair[1]));
                let (there, back) = if to - from == width { (4, 1) } else { (2, 8) };
                cells[from] |= there;
                cells[to] |= back;
            }
            cells[arrow[0]] |= 16;
        }
        Self {
            width: board.grid.width,
            cells,
        }
    }
}

/// The board being played, and the record so far.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Desk {
    pub size: ArrowsSize,
    twisted: bool,
    board: Board,
    links: Links,
    chain: u32,
    pub(crate) longest: u32,
    grace: u8,
    force: u8,
    /// How often an arrow was tapped on this board that couldn't leave.
    pub(crate) bumps: u32,
    number: u32,
    solved: u32,
}

/// What a move led to.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Played {
    /// Before any upgrade.
    pub signals: f64,
    /// Only a blocked arrow actually spends an override.
    pub forced: bool,
    /// Whether the move finished the board.
    pub won: bool,
    /// The length of the chain at its longest.
    pub chain: u32,
}

impl Default for Desk {
    /// Nothing has been laid out yet. That takes a random generator.
    fn default() -> Self {
        Self {
            size: ArrowsSize::Small,
            twisted: false,
            board: Board::blank(ArrowsSize::Small.grid()),
            links: Links::default(),
            chain: 0,
            longest: 0,
            grace: 0,
            force: 0,
            bumps: 0,
            number: 0,
            solved: 0,
        }
    }
}

impl Desk {
    pub fn play(
        &mut self,
        action: ArrowsMove,
        tools: Tools,
        rng: &mut Rng,
    ) -> Result<Played, MoveError> {
        let (cell, force) = match action {
            ArrowsMove::New { size } if size > tools.largest => return Err(MoveError::NotNow),
            ArrowsMove::New { size } => {
                self.lay_out(size, tools, rng);
                return Ok(Played::default());
            }
            ArrowsMove::Launch { cell } => (cell, false),
            ArrowsMove::Force { .. } if tools.manual => return Err(MoveError::NotNow),
            ArrowsMove::Force { cell } => (cell, true),
        };
        if cell >= self.board.grid.area() {
            return Err(MoveError::NoSuchCell(cell));
        }
        let arrow = self.board.at(cell).ok_or(MoveError::NotNow)?;
        let order = self.board.order();
        if order.is_free(arrow, &self.board.gone) {
            return Ok(self.launch(arrow, false, &order, tools));
        }
        if force {
            if self.force == 0 {
                return Err(MoveError::NotNow);
            }
            self.force -= 1;
            return Ok(self.launch(arrow, true, &order, tools));
        }
        self.bump(tools);
        Ok(Played::default())
    }

    /// Something was in the way.
    fn bump(&mut self, tools: Tools) {
        self.bumps += 1;
        if !tools.manual && self.grace > 0 && self.chain > 0 {
            self.grace -= 1;
        } else {
            self.chain = 0;
            self.links = Links::default();
        }
    }

    fn launch(&mut self, arrow: usize, forced: bool, order: &Order, tools: Tools) -> Played {
        let mut played = self.send(arrow, forced, order, tools);
        if tools.flush && !self.board.is_empty() {
            // Those that carry on the chain leave first.
            let left = |desk: &Self| {
                let free = order.free(&desk.board.gone);
                let all = desk.board.gone.iter().filter(|&&gone| !gone).count();
                let link = free
                    .iter()
                    .copied()
                    .find(|&arrow| desk.links.contains(arrow));
                (free.len() == all).then(|| link.or_else(|| free.first().copied()))
            };
            while let Some(Some(next)) = left(self) {
                let more = self.send(next, false, order, tools);
                played.signals += more.signals;
                played.chain = played.chain.max(more.chain);
            }
        }
        if self.board.is_empty() {
            self.solved += 1;
            played.won = true;
            played.signals += pay::cleared(self.size);
        }
        played
    }

    /// Sends off a single arrow, or two that are tied together.
    fn send(&mut self, arrow: usize, forced: bool, order: &Order, tools: Tools) -> Played {
        // Force never ends a chain.
        if self.links.contains(arrow) || (forced && self.chain > 0) {
            self.chain += 1;
        } else {
            self.chain = 1;
            self.links = Links::default();
        }
        let tie = self.board.ties[arrow];
        let freed = self.board.launch(arrow, order);
        self.links.age(tools.buffer);
        self.links
            .0
            .retain(|&(link, _)| link != arrow && Some(link) != tie);
        self.links.add(freed);
        self.longest = self.longest.max(self.chain);
        let (count, arrows) = (self.board.arrows.len(), self.board.size(arrow));
        let link = pay::LINK * (1.0 + 0.5 * f64::from(tools.strength));
        Played {
            signals: pay::launch(self.size, count, arrows, self.chain, link),
            forced,
            won: false,
            chain: self.chain,
        }
    }

    /// Sends off one arrow, or lays out the next board if the player owns that.
    /// Returns `None` if there was nothing to do. The next board has the size
    /// `next`.
    pub fn help(
        &mut self,
        skill: Skill,
        next: ArrowsSize,
        tools: Tools,
        rng: &mut Rng,
    ) -> Option<Played> {
        if self.is_done() {
            let new = ArrowsMove::New { size: next };
            return tools
                .next
                .then(|| self.play(new, tools, rng).ok())
                .flatten();
        }
        let order = self.board.order();
        let arrow = skill.choose(&self.board, &order, &self.links, rng);
        if order.is_free(arrow, &self.board.gone) {
            Some(self.launch(arrow, false, &order, tools))
        } else {
            self.bump(tools);
            Some(Played::default())
        }
    }

    fn is_done(&self) -> bool {
        !self.is_blank() && self.board.is_empty()
    }

    /// How much of the board is solved, from 0 to 1, unless it is over.
    pub fn done(&self) -> Option<f64> {
        let gone = self.board.gone.iter().filter(|&&gone| gone).count();
        let playing = !self.is_blank() && !self.is_done();
        playing.then_some(gone as f64 / self.board.gone.len() as f64)
    }

    /// Whether there has been no board yet.
    pub const fn is_blank(&self) -> bool {
        self.board.arrows.is_empty()
    }

    /// Lets newly bought tools work on the board that is on the desk.
    pub fn equip(&mut self, old: Tools, new: Tools, rng: &mut Rng) {
        if self.is_blank() {
            self.lay_out(ArrowsSize::Small, new, rng);
        } else {
            self.grace += new.grace - old.grace;
            self.force += new.force - old.force;
        }
    }

    fn lay_out(&mut self, size: ArrowsSize, tools: Tools, rng: &mut Rng) {
        *self = Self {
            size,
            twisted: self.twisted,
            board: Board::make(size.grid(), size.longest(), self.twisted, rng),
            grace: tools.grace,
            force: tools.force,
            number: self.number + 1,
            solved: self.solved,
            ..Self::default()
        };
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

    pub fn view(&self, tools: Tools) -> ArrowsView {
        let board = &self.board;
        let order = board.order();
        let arrows = board.arrows.iter().enumerate().map(|(number, cells)| {
            let gone = board.gone[number];
            let free = !gone && order.is_free(number, &board.gone);
            ArrowView {
                cells: cells.clone(),
                heading: heading(board.grid, cells).unwrap_or(Direction::Up),
                gone,
                tied: board.ties[number],
                free: tools.trace.then_some(free),
                link: !tools.manual && self.links.contains(number),
            }
        });
        ArrowsView {
            size: self.size,
            width: board.grid.width,
            height: board.grid.height,
            arrows: arrows.collect(),
            chain: self.chain,
            longest: self.longest,
            grace: if tools.manual { 0 } else { self.grace },
            force: if tools.manual { 0 } else { self.force },
            bumps: self.bumps,
            done: self.is_done(),
            number: self.number,
            solved: self.solved,
        }
    }

    pub fn is_valid(&self) -> bool {
        let here = |arrow: usize| self.board.gone.get(arrow) == Some(&false);
        self.board.is_valid(self.size.grid())
            && self.links.iter().all(here)
            && self.board.ties.iter().any(Option::is_some) <= self.twisted
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const BARE: Tools = Tools {
        manual: false,
        largest: ArrowsSize::Huge,
        trace: false,
        flush: false,
        grace: 0,
        strength: 0,
        buffer: 0,
        force: 0,
        next: false,
    };

    fn desk(size: ArrowsSize, tools: Tools) -> (Desk, Rng) {
        let (mut desk, mut rng) = (Desk::default(), Rng::new(2));
        desk.play(ArrowsMove::New { size }, tools, &mut rng)
            .unwrap();
        (desk, rng)
    }

    /// The head of the first arrow of some kind.
    fn head(desk: &Desk, wanted: impl Fn(&ArrowView) -> bool) -> Option<usize> {
        let trace = Tools {
            trace: true,
            ..BARE
        };
        let arrows = desk.view(trace).arrows;
        arrows
            .iter()
            .find(|&arrow| !arrow.gone && wanted(arrow))
            .map(|arrow| arrow.cells[0])
    }

    #[test]
    fn an_arrow_that_was_just_freed_carries_on_the_chain() {
        let (mut desk, mut rng) = desk(ArrowsSize::Large, BARE);
        let mut pays = vec![];
        for _ in 0..40 {
            let link = head(&desk, |arrow| arrow.link);
            let Some(cell) = link.or_else(|| head(&desk, |arrow| arrow.free == Some(true))) else {
                break;
            };
            let before = desk.chain;
            let played = desk
                .play(ArrowsMove::Launch { cell }, BARE, &mut rng)
                .unwrap();
            assert_eq!(played.chain, if link.is_some() { before + 1 } else { 1 });
            pays.push((played.chain, played.signals));
        }
        assert!(desk.is_done());
        assert!(desk.longest >= 3);
        let pay = |length| pays.iter().find(|(chain, _)| *chain == length).unwrap().1;
        assert!((pay(2) / pay(1) - 2.0).abs() < 1e-9);
    }

    #[test]
    fn something_in_the_way_only_ends_the_chain() {
        let tools = Tools { grace: 1, ..BARE };
        let (mut desk, mut rng) = desk(ArrowsSize::Large, tools);
        let free = head(&desk, |arrow| arrow.free == Some(true)).unwrap();
        desk.play(ArrowsMove::Launch { cell: free }, tools, &mut rng)
            .unwrap();
        let blocked = head(&desk, |arrow| arrow.free == Some(false)).unwrap();
        for chain in [1, 0, 0] {
            let played = desk.play(ArrowsMove::Launch { cell: blocked }, tools, &mut rng);
            assert_eq!(played, Ok(Played::default()));
            assert_eq!(desk.chain, chain);
        }
        let force = desk.play(ArrowsMove::Force { cell: blocked }, tools, &mut rng);
        assert_eq!(force, Err(MoveError::NotNow));
    }

    #[test]
    fn force_goes_through_whatever_is_there() {
        let tools = Tools { force: 1, ..BARE };
        let (mut desk, mut rng) = desk(ArrowsSize::Medium, tools);
        let free = head(&desk, |arrow| arrow.free == Some(true)).unwrap();
        desk.play(ArrowsMove::Launch { cell: free }, tools, &mut rng)
            .unwrap();
        let blocked = head(&desk, |arrow| arrow.free == Some(false)).unwrap();
        let played = desk
            .play(ArrowsMove::Force { cell: blocked }, tools, &mut rng)
            .unwrap();
        assert_eq!(played.chain, 2);
        assert_eq!(desk.force, 0);
        assert!(desk.board.can_be_solved());
    }

    #[test]
    fn the_rest_leaves_by_itself() {
        let tools = Tools {
            flush: true,
            ..BARE
        };
        let (mut desk, mut rng) = desk(ArrowsSize::Medium, tools);
        let count = desk.board.arrows.len();
        let mut taps = 0;
        while let Some(cell) = head(&desk, |arrow| arrow.free == Some(true)) {
            desk.play(ArrowsMove::Launch { cell }, tools, &mut rng)
                .unwrap();
            taps += 1;
        }
        assert!(desk.is_done() && taps < count, "{taps} of {count}");
        assert_eq!(desk.solved, 1);
    }

    #[test]
    fn a_buffer_keeps_links_for_longer() {
        let length = |buffer| {
            let tools = Tools {
                buffer,
                next: true,
                ..BARE
            };
            let (mut desk, mut rng) = desk(ArrowsSize::Huge, tools);
            let mut longest = 0;
            for _ in 0..600 {
                desk.help(Skill::Follower, ArrowsSize::Huge, tools, &mut rng);
                longest = longest.max(desk.longest);
            }
            longest
        };
        assert!(length(2) > length(0) + 2, "{} {}", length(0), length(2));
    }

    #[test]
    fn a_picture_shows_what_is_left() {
        let (desk, _) = desk(ArrowsSize::Small, BARE);
        let picture = ArrowsPicture::from(&desk.board);
        let heads = picture.cells.iter().filter(|&&cell| cell >= 16).count();
        assert_eq!(heads, desk.board.arrows.len());
    }
}
