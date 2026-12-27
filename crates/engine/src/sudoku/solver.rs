//! Solving by the techniques that people use, one step at a time.

use serde::{Deserialize, Serialize};

use super::rules::{CellSet, Digits, Rules, each, first, just};

/// Each technique includes those before it.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Technique {
    /// A cell with one digit left, or a digit with one cell left in a unit.
    #[default]
    Singles,
    /// A digit that must be where two units cross is nowhere else in either.
    Lines,
    /// Two cells that share the same two digits keep them from all others.
    Pairs,
    /// A digit with the same two columns left in two rows is nowhere else in
    /// them, and three cells with two digits each that lean on one another.
    Wings,
}

impl Technique {
    pub const ALL: [Self; 4] = [Self::Singles, Self::Lines, Self::Pairs, Self::Wings];

    pub fn at(level: u32) -> Self {
        Self::ALL[(level as usize).min(Self::ALL.len() - 1)]
    }
}

/// A grid with what is known about its empty cells.
#[derive(Clone, Debug)]
pub struct Notes {
    rules: &'static Rules,
    /// The digit in each cell, or 0.
    digits: Vec<u8>,
    /// What each empty cell may still hold.
    pub open: Vec<Digits>,
}

/// A digit that has to be in a cell.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Find {
    pub cell: usize,
    pub digit: u8,
}

impl Notes {
    pub fn new(rules: &'static Rules, digits: &[u8]) -> Self {
        let open = (0..digits.len()).map(|cell| {
            if digits[cell] > 0 {
                return 0;
            }
            let taken = rules.peers[cell].iter().map(|&peer| digits[peer]);
            taken
                .filter(|&digit| digit > 0)
                .fold(rules.all_digits(), |left, digit| left & !just(digit))
        });
        Self {
            rules,
            open: open.collect(),
            digits: digits.to_vec(),
        }
    }

    pub fn write(&mut self, Find { cell, digit }: Find) {
        self.digits[cell] = digit;
        self.open[cell] = 0;
        for &peer in &self.rules.peers[cell] {
            self.open[peer] &= !just(digit);
        }
    }

    /// The next digit that follows from what is there, if a technique finds
    /// one. Harder ones are used only when easier ones find nothing.
    pub fn find(&mut self, technique: Technique) -> Option<Find> {
        loop {
            if let Some(find) = self.single() {
                return Some(find);
            }
            let narrowed = technique >= Technique::Lines && self.lines()
                || technique >= Technique::Pairs && self.pairs()
                || technique >= Technique::Wings && (self.wings() || self.bent_wings());
            if !narrowed {
                return None;
            }
        }
    }

    /// A cell with only one digit left.
    pub fn last_digit(&self) -> Option<Find> {
        let mut cells = self.open.iter().enumerate();
        cells.find_map(|(cell, &open)| {
            let digit = first(open).filter(|_| open.is_power_of_two())?;
            Some(Find { cell, digit })
        })
    }

    /// A unit with only one empty cell left.
    pub fn last_cell(&self) -> Option<Find> {
        self.rules.units.iter().find_map(|unit| {
            let mut empty = unit.iter().filter(|&&cell| self.digits[cell] == 0);
            let cell = *empty.next()?;
            let digit = first(self.open[cell]).filter(|_| empty.next().is_none())?;
            Some(Find { cell, digit })
        })
    }

    fn single(&self) -> Option<Find> {
        self.last_digit().or_else(|| {
            self.rules.units.iter().find_map(|unit| {
                let (mut once, mut twice) = (0, 0);
                for &cell in unit {
                    twice |= once & self.open[cell];
                    once |= self.open[cell];
                }
                let digit = first(once & !twice)?;
                let cell = unit
                    .iter()
                    .find(|&&cell| self.open[cell] & just(digit) != 0)?;
                Some(Find { cell: *cell, digit })
            })
        })
    }

    /// Whether an empty cell can be filled at once, without any other.
    pub fn is_plain(&self, cell: usize) -> bool {
        let open = self.open[cell];
        let alone = |&unit: &usize| {
            let others = self.rules.units[unit].iter();
            let others = others.filter(|&&other| other != cell);
            open & !others.fold(0, |all, &other| all | self.open[other]) != 0
        };
        open.is_power_of_two() || self.rules.around[cell].iter().any(alone)
    }

    /// Takes digits from cells, and tells whether that changed anything.
    fn strike(&mut self, cells: impl Iterator<Item = usize>, digits: Digits) -> bool {
        let mut changed = false;
        for cell in cells {
            changed |= self.open[cell] & digits != 0;
            self.open[cell] &= !digits;
        }
        changed
    }

    fn lines(&mut self) -> bool {
        let rules = self.rules;
        let mut changed = false;
        for digit in 1..=rules.side {
            let cells = self.open.iter().enumerate();
            let cells = cells.filter(|(_, open)| *open & just(digit) != 0);
            let mut places = cells.fold(0, |set: CellSet, (cell, _)| set | 1 << cell);
            for (at, unit) in rules.sets.iter().enumerate() {
                let left = places & unit;
                if left.count_ones() < 2 {
                    continue;
                }
                for &other in &rules.around[left.trailing_zeros() as usize] {
                    let mut rest = places & rules.sets[other] & !left;
                    if other == at || left & !rules.sets[other] != 0 || rest == 0 {
                        continue;
                    }
                    changed = true;
                    places &= !rest;
                    while rest != 0 {
                        self.open[rest.trailing_zeros() as usize] &= !just(digit);
                        rest &= rest - 1;
                    }
                }
            }
        }
        changed
    }

    /// Pairs of cells that hold only two digits, and pairs of digits that only
    /// have two cells.
    fn pairs(&mut self) -> bool {
        let rules = self.rules;
        let mut changed = false;
        for unit in &rules.units {
            for (at, &one) in unit.iter().enumerate() {
                let both = self.open[one];
                if both.count_ones() != 2 {
                    continue;
                }
                if let Some(&two) = unit[at + 1..].iter().find(|&&two| self.open[two] == both) {
                    let rest = unit
                        .iter()
                        .copied()
                        .filter(|&cell| cell != one && cell != two);
                    changed |= self.strike(rest, both);
                }
            }
            // For each digit, the places in the unit that it can still go to.
            let places = |notes: &Self, digit: u8| {
                let open = unit.iter().enumerate();
                let open = open.filter(|&(_, &cell)| notes.open[cell] & just(digit) != 0);
                open.fold(0_u16, |places, (at, _)| places | 1 << at)
            };
            for one in 1..=rules.side {
                let here = places(self, one);
                if here.count_ones() != 2 {
                    continue;
                }
                if let Some(two) = (one + 1..=rules.side).find(|&two| places(self, two) == here) {
                    let cells = unit.iter().enumerate();
                    let cells = cells.filter(|(at, _)| here & 1 << at != 0);
                    let cells: Vec<usize> = cells.map(|(_, &cell)| cell).collect();
                    changed |= self.strike(cells.into_iter(), !(just(one) | just(two)));
                }
            }
        }
        changed
    }

    fn wings(&mut self) -> bool {
        let side = usize::from(self.rules.side);
        let mut changed = false;
        for upright in [false, true] {
            let cell = |line: usize, at: usize| {
                if upright {
                    at * side + line
                } else {
                    line * side + at
                }
            };
            for digit in each(self.rules.all_digits()) {
                let places: Vec<u16> = (0..side)
                    .map(|line| {
                        let open =
                            (0..side).filter(|&at| self.open[cell(line, at)] & just(digit) != 0);
                        open.fold(0, |places, at| places | 1 << at)
                    })
                    .collect();
                for one in 0..side {
                    let here = places[one];
                    if here.count_ones() != 2 {
                        continue;
                    }
                    let Some(two) = (one + 1..side).find(|&two| places[two] == here) else {
                        continue;
                    };
                    let rest = (0..side).filter(|&line| line != one && line != two);
                    let across = (0..side).filter(|at| here & 1 << at != 0);
                    let cells: Vec<usize> = across
                        .flat_map(|at| rest.clone().map(move |line| cell(line, at)))
                        .collect();
                    changed |= self.strike(cells.into_iter(), just(digit));
                }
            }
        }
        changed
    }

    /// A cell with the digits A and B sees one with A and C and another with B
    /// and C. One of those two holds C, so nothing that sees both can.
    fn bent_wings(&mut self) -> bool {
        let rules = self.rules;
        for (middle, peers) in rules.peers.iter().enumerate() {
            let both = self.open[middle];
            if both.count_ones() != 2 {
                continue;
            }
            let leans = |&cell: &usize| {
                self.open[cell].count_ones() == 2 && (self.open[cell] & both).is_power_of_two()
            };
            let wings: Vec<usize> = peers.iter().copied().filter(leans).collect();
            for (at, &one) in wings.iter().enumerate() {
                for &two in &wings[at + 1..] {
                    let shared = self.open[one] & self.open[two] & !both;
                    // Together they must hold just the three digits.
                    if shared == 0 || self.open[one] == self.open[two] {
                        continue;
                    }
                    let seen = rules.peers[one].iter().copied();
                    let seen = seen.filter(|cell| rules.peers[two].contains(cell));
                    if self.strike(seen, shared) {
                        return true;
                    }
                }
            }
        }
        false
    }

    fn is_full(&self) -> bool {
        self.digits.iter().all(|&digit| digit > 0)
    }
}

/// Fills a grid as far as a technique gets.
pub fn solve(rules: &'static Rules, digits: &[u8], technique: Technique) -> Option<Vec<u8>> {
    let mut notes = Notes::new(rules, digits);
    while let Some(find) = notes.find(technique) {
        notes.write(find);
    }
    notes.is_full().then_some(notes.digits)
}

/// The easiest technique that solves a grid.
pub fn grade(rules: &'static Rules, digits: &[u8]) -> Option<Technique> {
    let mut techniques = Technique::ALL.into_iter();
    techniques.find(|&technique| solve(rules, digits, technique).is_some())
}
