//! The pictures that hang for good, and what they do.

use std::sync::LazyLock;

use serde::{Deserialize, Serialize};

use crate::nonogram::{Easel, NonogramSize, maker::Picture};

/// Pictures on one theme.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Set {
    /// Boards solved by hand pay more. All: mistakes no longer cut a streak.
    Odds,
    /// Bots earn more. All: every crew has room for two more.
    Garden,
    /// Helpers are faster. All: tools that run out work once more on each board.
    Animals,
    /// Bots work longer while the player is away. All: they never stop.
    Sea,
    /// Acclaim adds more to all pay. All: every edition brings a quarter more of it.
    Sky,
    /// Everything pays more. All: tools from earlier editions cost nothing.
    Town,
}

/// How many pictures a set has.
pub const SET: usize = 6;

impl Set {
    pub const ALL: [Self; 6] = [
        Self::Odds,
        Self::Garden,
        Self::Animals,
        Self::Sea,
        Self::Sky,
        Self::Town,
    ];

    /// The size of its pictures.
    pub fn size(self) -> NonogramSize {
        match self {
            Self::Odds => NonogramSize::Small,
            Self::Garden | Self::Animals => NonogramSize::Medium,
            Self::Sea | Self::Sky => NonogramSize::Large,
            Self::Town => NonogramSize::Huge,
        }
    }

    /// What some pictures of the set are worth, in the unit that suits it.
    pub fn effect(self, pictures: usize) -> f64 {
        let pictures = pictures as f64;
        match self {
            Self::Odds | Self::Garden => 1.0 + 0.25 * pictures,
            Self::Animals | Self::Sky => 1.0 + 0.1 * pictures,
            // Seconds.
            Self::Sea => 3600.0 * pictures,
            Self::Town => 1.0 + 0.5 * pictures,
        }
    }
}

static PICTURES: LazyLock<Vec<Picture>> = LazyLock::new(|| {
    let lines = include_str!("nonogram/pictures.txt").lines();
    let pictures = lines.filter(|line| line.starts_with(['.', '#']) && !line.starts_with("# "));
    pictures.map(Picture::read).collect()
});

/// Plates for the first picture, and what each one after it multiplies the price by.
const FIRST: f64 = 400.0;
const GROWTH: f64 = 3.0;

/// The pictures of each set are bought in order. Whoever buys one still has to
/// solve it, or have it solved.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Gallery {
    /// How many pictures of each set hang.
    hung: [u8; Set::ALL.len()],
    /// The set whose next picture is on the easel.
    easel: Option<Set>,
}

impl Gallery {
    pub fn count(&self, set: Set) -> usize {
        self.hung[set as usize].into()
    }

    pub fn total(&self) -> usize {
        Set::ALL.into_iter().map(|set| self.count(set)).sum()
    }

    pub fn has_all(&self, set: Set) -> bool {
        self.count(set) == SET
    }

    /// What the pictures of a set that hang are worth.
    pub fn effect(&self, set: Set) -> f64 {
        set.effect(self.count(set))
    }

    /// The price of the next picture, whichever it is. Missing while one is on the
    /// easel.
    pub fn price(&self) -> Option<f64> {
        let price = FIRST * GROWTH.powi(self.total() as i32);
        self.easel.is_none().then(|| price.ceil())
    }

    /// Whether the next picture of a set could go on the easel now.
    pub fn is_on_offer(&self, set: Set, largest: NonogramSize) -> bool {
        self.easel.is_none() && !self.has_all(set) && set.size() <= largest
    }

    pub fn set_up(&mut self, set: Set) {
        self.easel = Some(set);
    }

    /// The number of the picture on the easel, counted through all sets.
    pub fn waiting(&self) -> Option<u8> {
        self.easel
            .map(|set| (set as usize * SET + self.count(set)) as u8)
    }

    pub fn easel(&self) -> Easel {
        let number = self.waiting()?;
        Some((number, PICTURES[usize::from(number)].clone()))
    }

    /// Hangs a picture that was solved. Someone else may have been quicker.
    pub fn hang(&mut self, number: u8) -> bool {
        let Some(set) = self.easel.filter(|_| self.waiting() == Some(number)) else {
            return false;
        };
        self.hung[set as usize] += 1;
        self.easel = None;
        true
    }

    /// The pictures that hang, by number.
    pub fn pictures(&self) -> Vec<Option<Picture>> {
        let numbered = PICTURES.iter().enumerate();
        numbered
            .map(|(at, picture)| {
                (at % SET < self.count(Set::ALL[at / SET])).then(|| picture.clone())
            })
            .collect()
    }

    pub fn is_valid(&self) -> bool {
        self.hung.iter().all(|&hung| usize::from(hung) <= SET)
            && self.easel.is_none_or(|set| !self.has_all(set))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_picture_has_the_right_size_and_one_solution() {
        assert_eq!(PICTURES.len(), SET * Set::ALL.len());
        for (at, picture) in PICTURES.iter().enumerate() {
            let side = Set::ALL[at / SET].size().side();
            assert_eq!(
                (picture.side, picture.cells.len()),
                (side, usize::from(side).pow(2))
            );
            assert!(picture.is_fair(), "picture {at}");
            assert!(!PICTURES[..at].contains(picture));
        }
    }

    #[test]
    fn a_picture_hangs_once_it_is_solved() {
        let mut gallery = Gallery::default();
        assert_eq!(gallery.price(), Some(FIRST));
        assert!(!gallery.is_on_offer(Set::Sea, NonogramSize::Medium));
        gallery.set_up(Set::Garden);
        assert_eq!((gallery.waiting(), gallery.price()), (Some(6), None));
        assert!(!gallery.hang(5), "that is another picture");
        assert!(gallery.hang(6) && !gallery.hang(6));
        assert_eq!((gallery.count(Set::Garden), gallery.total()), (1, 1));
        assert_eq!(gallery.price(), Some(FIRST * GROWTH));
        assert!(gallery.pictures()[6].is_some() && gallery.pictures()[7].is_none());
        for number in 7..12 {
            gallery.set_up(Set::Garden);
            assert!(gallery.hang(number));
        }
        assert!(gallery.has_all(Set::Garden));
        assert!(!gallery.is_on_offer(Set::Garden, NonogramSize::Huge));
        assert!(gallery.is_valid());
    }
}
