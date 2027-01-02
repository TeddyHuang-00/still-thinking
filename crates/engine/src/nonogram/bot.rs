//! A bot that paints one square at a time.

use serde::{Deserialize, Serialize};

use super::{
    Easel, MOST_SLIPS, NonogramSize,
    maker::{Clue, Notes, Picture, for_agent, lines_through},
};
use crate::{cells::Cells, pay, rng::Rng};

/// Moves spent looking at a finished picture and laying out the next one.
pub const PAUSE: u32 = 4;

/// How often a bot asks for a clue less on a twisted board. There are many
/// bots, and each answer takes a while.
const TRIES: usize = 6;

/// How a bot picks the next line to think about, from worst to best. Thinking
/// in vain takes a move.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Skill {
    /// Any line. If it says nothing new, the bot sometimes tries its luck.
    Glance,
    /// A line that something has changed in.
    Crossing,
    /// The line that tells the most.
    Overview,
    /// The same, and two squares with each stroke.
    Brush,
}

impl Skill {
    pub const ALL: [Self; 4] = [Self::Glance, Self::Crossing, Self::Overview, Self::Brush];

    pub fn at(level: u32) -> Self {
        Self::ALL[(level as usize).min(Self::ALL.len() - 1)]
    }
}

/// Not saved: after a reload, bots simply start new pictures.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Bot {
    pub side: u8,
    twisted: bool,
    easel: Option<u8>,
    picture: Option<Picture>,
    clues: Vec<Clue>,
    pub painted: Cells,
    /// What the bot knows, painted or not.
    filled: Cells,
    empty: Cells,
    /// Lines in which something is new.
    fresh: Vec<bool>,
    /// Squares worked out but not painted yet.
    due: Vec<usize>,
    slips: u8,
    pause: u32,
}

/// What a finished board brought.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Done {
    pub plates: f64,
    /// The number of a picture for the gallery.
    pub hung: Option<u8>,
    pub won: bool,
}

impl Bot {
    /// Without a board. The first step lays one out.
    pub fn new(size: NonogramSize, twisted: bool) -> Self {
        let blank = Cells::new(usize::from(size.side()).pow(2));
        Self {
            side: size.side(),
            twisted,
            easel: None,
            picture: None,
            clues: vec![],
            painted: blank.clone(),
            filled: blank.clone(),
            empty: blank,
            fresh: vec![],
            due: vec![],
            slips: 0,
            pause: 1,
        }
    }

    fn lay_out(&mut self, size: NonogramSize, easel: &Easel, rng: &mut Rng) {
        let (easel, picture) = match easel {
            Some((number, picture)) => (Some(*number), picture.clone()),
            None => (None, for_agent(size.side(), rng)),
        };
        let hidden = if self.twisted {
            picture.spare_clues(TRIES, rng)
        } else {
            vec![]
        };
        let clues = picture.clues(&hidden);
        let blank = Cells::new(picture.cells.len());
        *self = Self {
            side: picture.side,
            twisted: self.twisted,
            easel,
            painted: blank.clone(),
            filled: blank.clone(),
            empty: blank,
            fresh: clues.iter().map(Option::is_some).collect(),
            clues,
            due: vec![],
            slips: 0,
            pause: 0,
            picture: Some(picture),
        };
    }

    pub fn picture(&self) -> String {
        let cells = 0..self.painted.len();
        cells
            .map(|cell| if self.painted[cell] { '#' } else { '.' })
            .collect()
    }

    /// Makes one move. Returns what it brought when that ends a board. The next
    /// one is the picture on the easel, or else one of `size`.
    pub fn step(
        &mut self,
        skill: Skill,
        size: NonogramSize,
        easel: &Easel,
        rng: &mut Rng,
    ) -> Option<Done> {
        if self.pause > 0 {
            self.pause -= 1;
            if self.pause == 0 {
                self.lay_out(size, easel, rng);
            }
            return None;
        }
        if self.due.is_empty() {
            self.think(skill, rng);
        } else {
            for _ in 0..if skill == Skill::Brush { 2 } else { 1 } {
                if let Some(cell) = self.due.pop() {
                    self.painted[cell] = true;
                }
            }
        }
        let ink = &self.picture.as_ref()?.cells;
        let won = self.painted == *ink;
        if !won && self.slips < MOST_SLIPS {
            return None;
        }
        self.pause = PAUSE;
        let painted = self.painted.count() as f64 / ink.count() as f64;
        Some(Done {
            plates: pay::plates(self.side, painted, self.slips),
            hung: self.easel.filter(|_| won),
            won,
        })
    }

    /// Studies one line, or tries its luck if that is all it can do.
    fn think(&mut self, skill: Skill, rng: &mut Rng) {
        let notes = Notes::new(self.side, std::mem::take(&mut self.clues));
        let mut notes = notes.knowing(self.filled.clone(), self.empty.clone());
        let lines: Vec<usize> = (0..self.fresh.len()).collect();
        let pick = |lines: &[usize], rng: &mut Rng| lines[rng.below(lines.len() as u32) as usize];
        let fresh: Vec<usize> = lines
            .iter()
            .copied()
            .filter(|&line| self.fresh[line])
            .collect();
        let line = match skill {
            Skill::Glance => pick(&lines, rng),
            _ if fresh.is_empty() => pick(&lines, rng),
            Skill::Crossing => pick(&fresh, rng),
            Skill::Overview | Skill::Brush => {
                let tells = |&line: &usize| {
                    let mut trial = notes.clone();
                    trial.study(line);
                    trial.filled.count() - self.filled.count()
                };
                let telling = fresh.iter().copied().max_by_key(tells);
                telling.unwrap_or_else(|| pick(&lines, rng))
            }
        };
        let new = notes.study(line) != 0;
        self.fresh[line] = false;
        for cell in 0..self.filled.len() {
            if notes.filled[cell] && !self.filled[cell] {
                self.due.push(cell);
            }
            if notes.filled[cell] != self.filled[cell] || notes.empty[cell] != self.empty[cell] {
                for other in lines_through(self.side, cell) {
                    self.fresh[other] |= other != line && notes.clues[other].is_some();
                }
            }
        }
        (self.clues, self.filled, self.empty) = notes.into_parts();
        if !new && skill == Skill::Glance && rng.below(5) == 0 {
            self.guess(rng);
        }
    }

    fn guess(&mut self, rng: &mut Rng) {
        let unknown = |&cell: &usize| !self.filled[cell] && !self.empty[cell];
        let unknown: Vec<usize> = (0..self.filled.len()).filter(unknown).collect();
        if unknown.is_empty() {
            return;
        }
        let cell = unknown[rng.below(unknown.len() as u32) as usize];
        if self
            .picture
            .as_ref()
            .is_some_and(|picture| picture.cells[cell])
        {
            self.filled[cell] = true;
            self.painted[cell] = true;
        } else {
            self.empty[cell] = true;
            self.slips += 1;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_skill_beats_the_one_below() {
        for size in NonogramSize::ALL {
            let mut rng = Rng::new(4);
            let earned = Skill::ALL.map(|skill| {
                let mut bot = Bot::new(size, false);
                let moves = (0..60_000).filter_map(|_| bot.step(skill, size, &None, &mut rng));
                moves.map(|done| done.plates).sum::<f64>() / 60_000.0
            });
            println!("{size:?} {earned:.3?}");
            assert!(
                earned.windows(2).all(|pair| pair[1] > 1.1 * pair[0]),
                "{size:?} {earned:?}"
            );
        }
    }

    #[test]
    fn a_bot_finishes_the_picture_on_the_easel() {
        let (mut bot, mut rng) = (Bot::new(NonogramSize::Small, false), Rng::new(3));
        let easel = Some((4, for_agent(8, &mut rng)));
        let mut done = (0..10_000)
            .filter_map(|_| bot.step(Skill::Crossing, NonogramSize::Small, &easel, &mut rng));
        assert_eq!(done.next().unwrap().hung, Some(4));
    }
}
