//! What has happened so far: in this edition, in this volume and in all.

use std::ops::Add;

use serde::{Deserialize, Serialize};

use crate::{each::Each, shop::GameId, stock::Stock};

/// How many finished editions are remembered one by one.
const REMEMBERED: usize = 12;

/// What happened in some time.
#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct Tally {
    /// Seconds with the game open.
    pub open: f64,
    /// Seconds away from it.
    pub away: f64,
    /// Seconds of play by hand.
    pub played: f64,
    /// Moves by hand.
    pub moves: u64,
    /// Boards solved on the player's desk.
    pub solved: Each<u32>,
    /// Boards lost there.
    pub lost: u32,
    /// Levels bought.
    pub bought: u32,
    /// What the player's own boards paid.
    pub by_hand: Stock,
    pub by_bots: Stock,
}

impl Tally {
    /// Seconds from beginning to end.
    pub fn time(&self) -> f64 {
        self.open + self.away
    }

    pub fn boards(&self) -> u32 {
        self.solved.iter().sum()
    }

    fn is_valid(&self) -> bool {
        [self.open, self.away, self.played]
            .iter()
            .all(|time| time.is_finite() && *time >= 0.0)
            && self.by_hand.is_valid()
            && self.by_bots.is_valid()
    }
}

impl Add for Tally {
    type Output = Self;

    fn add(self, other: Self) -> Self {
        let mut by_hand = self.by_hand;
        by_hand += other.by_hand;
        let mut by_bots = self.by_bots;
        by_bots += other.by_bots;
        Self {
            open: self.open + other.open,
            away: self.away + other.away,
            played: self.played + other.played,
            moves: self.moves + other.moves,
            solved: Each::new(|game| self.solved[game] + other.solved[game]),
            lost: self.lost + other.lost,
            bought: self.bought + other.bought,
            by_hand,
            by_bots,
        }
    }
}

/// An edition or a volume that is over.
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Finished {
    pub number: u32,
    /// Seconds from beginning to end.
    pub took: f64,
    /// The acclaim that it brought.
    pub acclaim: u64,
}

/// Everything adds to `edition`, which adds to the others once it is over.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Records {
    pub edition: Tally,
    /// The editions of this volume that are over.
    earlier_editions: Tally,
    /// The volumes that are over.
    earlier_volumes: Tally,
    /// The latest editions, oldest first.
    editions: Vec<Finished>,
    volumes: Vec<Finished>,
    /// How many editions are over, in all volumes.
    pub finished: u32,
    pub longest_streak: u32,
    /// Seconds that the quickest edition took.
    quickest: Option<f64>,
}

impl Records {
    pub fn volume(&self) -> Tally {
        self.earlier_editions + self.edition
    }

    pub fn all(&self) -> Tally {
        self.earlier_volumes + self.volume()
    }

    pub fn finish_edition(&mut self, number: u32, acclaim: u64) {
        let took = self.edition.time();
        let edition = Finished {
            number,
            took,
            acclaim,
        };
        if self.editions.len() == REMEMBERED {
            self.editions.remove(0);
        }
        self.editions.push(edition);
        self.finished += 1;
        self.quickest = Some(self.quickest.map_or(took, |best| best.min(took)));
        self.earlier_editions = self.volume();
        self.edition = Tally::default();
    }

    pub fn finish_volume(&mut self, number: u32, acclaim: u64) {
        self.volumes.push(Finished {
            number,
            took: self.volume().time(),
            acclaim,
        });
        // Editions count from one again, so a list of both would only confuse.
        self.editions.clear();
        self.earlier_volumes = self.all();
        self.earlier_editions = Tally::default();
        self.edition = Tally::default();
    }

    pub fn is_valid(&self) -> bool {
        self.editions.len() <= REMEMBERED
            && [self.edition, self.earlier_editions, self.earlier_volumes]
                .iter()
                .all(Tally::is_valid)
    }

    pub fn view(&self, bests: Bests) -> RecordsView {
        RecordsView {
            edition: self.edition,
            volume: self.volume(),
            all: self.all(),
            editions: self.editions.clone(),
            volumes: self.volumes.clone(),
            finished: self.finished,
            longest_streak: self.longest_streak,
            quickest: self.quickest,
            bests,
        }
    }
}

/// The best of some games.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct Bests {
    /// The power of two on the highest tile.
    pub tile: u8,
    /// The most bites of a snake.
    pub bites: u32,
    /// The most hooks that a signal has passed.
    pub signal: u32,
    /// Passwords cracked.
    pub cracked: u32,
    /// Boards of Reversi won, and played.
    pub outplayed: u32,
    pub rematches: u32,
    /// The most cells that were alive in the end.
    pub alive: u32,
}

/// What the player sees of it.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub struct RecordsView {
    pub edition: Tally,
    pub volume: Tally,
    pub all: Tally,
    /// The latest editions of this volume, oldest first.
    pub editions: Vec<Finished>,
    pub volumes: Vec<Finished>,
    pub finished: u32,
    pub longest_streak: u32,
    pub quickest: Option<f64>,
    pub bests: Bests,
}

/// The games that the player has solved at least one board of in some time.
pub fn solved_in(tally: &Tally) -> usize {
    let solved = GameId::ALL.into_iter();
    solved.filter(|&game| tally.solved[game] > 0).count()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn everything_counts_once_in_every_total() {
        let mut records = Records::default();
        let play = |records: &mut Records| {
            records.edition.solved[GameId::Mines] += 1;
            records.edition.open += 60.0;
            records.edition.by_hand += Stock::ore(5.0);
        };
        play(&mut records);
        records.finish_edition(1, 10);
        play(&mut records);
        play(&mut records);
        records.finish_edition(2, 20);
        play(&mut records);
        assert_eq!(records.edition.boards(), 1);
        assert_eq!(records.volume().boards(), 4);
        records.finish_volume(1, 30);
        play(&mut records);
        assert_eq!(records.edition, records.volume());
        let all = records.all();
        assert_eq!((all.boards(), all.open, all.by_hand.ore), (5, 300.0, 25.0));
        assert_eq!((records.finished, records.quickest), (2, Some(60.0)));
        assert!(records.is_valid());
    }

    #[test]
    fn only_the_latest_editions_are_remembered() {
        let mut records = Records::default();
        for number in 1..=20 {
            records.finish_edition(number, 1);
        }
        let numbers: Vec<u32> = records.editions.iter().map(|past| past.number).collect();
        assert_eq!(numbers, (9..=20).collect::<Vec<u32>>());
        assert_eq!(records.finished, 20);
    }
}
