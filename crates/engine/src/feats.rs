//! Achievements. They look like stamps in an album: every stamp adds a little
//! to all pay, and every full sheet brings a perk.

use serde::{Deserialize, Serialize};

/// Six for each [`Sheet`], in the same order, and then the secret ones.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Feat {
    /// Solve a board.
    HelloWorld,
    /// Hire a bot.
    MyMachine,
    /// Dig up a mine, even a harmless one.
    SkillIssue,
    /// Have more than 9,000 ore.
    Over9000,
    /// Get stuck in 2048.
    MergeConflict,
    /// Copy a save.
    Backup,

    /// Move a tower of six disks without a wasted move.
    Flawless,
    /// Make a 2048 tile.
    ThatsTheGame,
    /// Crash a snake.
    Snaaake,
    /// Take 50 bites in one run.
    Nokia,
    /// Chain five boards in Minesweeper.
    ChainOfThought,
    /// Solve 42 boards.
    TheAnswer,

    /// Start a new edition.
    ShipIt,
    /// Buy a helping hand.
    TakeThis,
    /// Buy 100 upgrades.
    TakeMyMoney,
    /// Stay away for an hour.
    Compiling,
    /// Have bots work for eight hours in a row while away.
    LetThemCook,
    /// Start a surge.
    UnlimitedPower,

    /// Have 30 bots.
    Overlords,
    /// Raise something to level 100.
    ScalingLaws,
    /// Have a crew that works ten times as fast as at first.
    TenTimes,
    /// Reach a streak of 20.
    NeverGiveUp,
    /// Have 10,000 hours.
    TenThousandHours,
    /// Have 1,000 acclaim.
    TrueFans,

    /// Solve a Sudoku.
    Sudo,
    /// Solve one of 9 × 9.
    TenthDigit,
    /// Solve a fiendish one of 9 × 9.
    GalaxyBrain,
    /// Buy research.
    DeepResearch,
    /// Finish all research.
    Cogito,
    /// Learn every talent.
    Agi,

    /// Solve a Pipes board.
    SeriesOfTubes,
    /// Solve one of the largest.
    WaterEverywhere,
    /// Solve one with two rubber pieces.
    RubberDuck,
    /// Lead the main through all seven games.
    DependencyHell,
    /// Solve one of at least medium size without a wasted turn.
    MeasureTwice,
    /// Have a crew that makes more than ten moves a second.
    RateLimited,

    /// Hang a picture.
    SoulPainter,
    /// Solve a Nonogram after a slip.
    HappyAccident,
    /// Finish a set of pictures.
    NightAtTheMuseum,
    /// Solve a Nonogram of 15 × 15.
    BigPicture,
    /// Solve one of those without a slip.
    ZeroShot,
    /// Solve 100 Nonograms.
    PixelPerfect,

    /// Lose the haul of at least five boards.
    PressF,
    /// Solve a Minesweeper board after a mine went off.
    TaskFailed,
    /// Lose a crowded Minesweeper board almost at once.
    Leeroy,
    /// Lose one with a flag on a square without a mine.
    Hallucination,
    /// Fill a whole court.
    Ouroboros,
    /// Finish an edition within ten minutes.
    Speedrun,

    /// Start a second volume.
    NewGamePlus,
    /// Start a third.
    Deeper,
    /// Solve boards of seven games in one edition.
    AllOfThem,
    /// Have 100 bots.
    AllYourBase,
    /// Make a 131072 tile.
    ContextWindow,
    /// Have equally many bots in seven crews, at least five each.
    Balanced,

    /// Send an arrow into another one.
    InTheKnee,
    /// Send one off by force.
    ForcePush,
    /// Free 15 arrows in a row, each with the one before.
    ComingTogether,
    /// Clear a huge board of Arrows without a mistake.
    NoScope,
    /// Write a hook.
    IfThisThenThat,
    /// Send a signal through five hooks.
    RubeGoldberg,

    /// Crack a password.
    CorrectHorse,
    /// Crack one without help and with no more guesses than usual.
    Hunter2,
    /// Win a board of Reversi against the last edition.
    Boomer,
    /// Turn over ten discs with one move by hand.
    Move37,
    /// Have a cell that is alive in the end.
    ItsAlive,
    /// Let a glider fly.
    Glider,

    /// Have 6.02e23 of something.
    Avogadro,
    /// Have all perks.
    Snap,
    /// Hang all 36 pictures.
    MonaLisa,
    /// Finish 100 editions.
    GroundhogDay,
    /// Finish a volume with each of the twists.
    PlotTwist,
    /// Have a billion acclaim.
    Singularity,

    // The secret ones. Most of them are noticed by the page.
    /// Turn the lights off.
    DarkRoom,
    /// Enter a well-known code.
    Konami,
    /// Play deep in the night.
    Insomnia,
    /// Click on the title over and over.
    ThereYet,
    /// Try to quit like in Vim.
    QuitVim,
    /// Take the game over from another tab.
    TabHoarder,
    /// Start a new edition on a Friday.
    FridayDeploy,
    /// Read the rules of a game after solving 100 boards of it.
    Rtfm,
    /// Start a new edition for hardly any acclaim.
    TableFlip,
    /// Play by hand for three hours without a break.
    OneMoreTurn,
    /// Watch for an hour without touching a board.
    IdleHands,
    /// Stay away for a whole day.
    TouchGrass,

    // More secret ones, for those who type.
    /// Ask politely for a sandwich, and then with more authority.
    Sandwich,
    /// Try to delete everything.
    RmRf,
    /// Find the other colour of an old screen.
    Amber,
    /// Learn from a very old computer not to play.
    WarGames,
    /// Solve a board with nothing but commands.
    Typist,
    /// Try to read what nobody may read.
    Unanswered,

    // One for each of the other looks of the page, and one for trying any of
    // them.
    /// Change to another look.
    Reskin,
    /// Print the game.
    PaperJam,
    /// Set a breakpoint.
    Heisenbug,
    /// Get a paper accepted.
    ReviewerTwo,
    /// Show a bee around.
    BusyBee,
    /// Roll all marbles off the table.
    LostMarbles,
    /// Take a picture.
    SayCheese,
    /// Listen to somebody who thinks that nobody does.
    HotMic,
    /// Say nothing to a question.
    Silence,
    /// Choose the Vim preset in Keys.
    VimMode,
    /// Move a tower needing at least 100 moves entirely by hand.
    SoloTower,
}

/// Stamps on a sheet.
const SHEET: usize = 6;
/// Those that are on no sheet.
const SECRETS: usize = 29;

/// A row of stamps and what it brings once it is full.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Sheet {
    /// Every edition starts with some ore.
    Basics,
    /// Helping hands work faster.
    Learning,
    /// Talents can be unlearnt at any time.
    Shipping,
    /// Whatever only raises a number costs less.
    Scaling,
    /// More room on the shopping list.
    Thinking,
    /// The main counts more bots than there are.
    Plumbing,
    /// Pictures for the gallery cost half.
    Painting,
    /// Every seventh win while playing starts a surge.
    Living,
    /// Bots hurry for a while when the player comes back.
    Again,
    /// Hooks need less rest.
    Wiring,
    /// There is no fence around the field where things live.
    Visiting,
    /// Everything pays far more.
    Beyond,
}

const SHEETS: usize = 12;

impl Feat {
    pub const ALL: [Self; SHEETS * SHEET + SECRETS] = [
        Self::HelloWorld,
        Self::MyMachine,
        Self::SkillIssue,
        Self::Over9000,
        Self::MergeConflict,
        Self::Backup,
        Self::Flawless,
        Self::ThatsTheGame,
        Self::Snaaake,
        Self::Nokia,
        Self::ChainOfThought,
        Self::TheAnswer,
        Self::ShipIt,
        Self::TakeThis,
        Self::TakeMyMoney,
        Self::Compiling,
        Self::LetThemCook,
        Self::UnlimitedPower,
        Self::Overlords,
        Self::ScalingLaws,
        Self::TenTimes,
        Self::NeverGiveUp,
        Self::TenThousandHours,
        Self::TrueFans,
        Self::Sudo,
        Self::TenthDigit,
        Self::GalaxyBrain,
        Self::DeepResearch,
        Self::Cogito,
        Self::Agi,
        Self::SeriesOfTubes,
        Self::WaterEverywhere,
        Self::RubberDuck,
        Self::DependencyHell,
        Self::MeasureTwice,
        Self::RateLimited,
        Self::SoulPainter,
        Self::HappyAccident,
        Self::NightAtTheMuseum,
        Self::BigPicture,
        Self::ZeroShot,
        Self::PixelPerfect,
        Self::PressF,
        Self::TaskFailed,
        Self::Leeroy,
        Self::Hallucination,
        Self::Ouroboros,
        Self::Speedrun,
        Self::NewGamePlus,
        Self::Deeper,
        Self::AllOfThem,
        Self::AllYourBase,
        Self::ContextWindow,
        Self::Balanced,
        Self::InTheKnee,
        Self::ForcePush,
        Self::ComingTogether,
        Self::NoScope,
        Self::IfThisThenThat,
        Self::RubeGoldberg,
        Self::CorrectHorse,
        Self::Hunter2,
        Self::Boomer,
        Self::Move37,
        Self::ItsAlive,
        Self::Glider,
        Self::Avogadro,
        Self::Snap,
        Self::MonaLisa,
        Self::GroundhogDay,
        Self::PlotTwist,
        Self::Singularity,
        Self::DarkRoom,
        Self::Konami,
        Self::Insomnia,
        Self::ThereYet,
        Self::QuitVim,
        Self::TabHoarder,
        Self::FridayDeploy,
        Self::Rtfm,
        Self::TableFlip,
        Self::OneMoreTurn,
        Self::IdleHands,
        Self::TouchGrass,
        Self::Sandwich,
        Self::RmRf,
        Self::Amber,
        Self::WarGames,
        Self::Typist,
        Self::Unanswered,
        Self::Reskin,
        Self::PaperJam,
        Self::Heisenbug,
        Self::ReviewerTwo,
        Self::BusyBee,
        Self::LostMarbles,
        Self::SayCheese,
        Self::HotMic,
        Self::Silence,
        Self::VimMode,
        Self::SoloTower,
    ];

    /// Its bit in a set.
    const fn bit(self) -> u128 {
        1 << self as u32
    }

    /// Whether only the page can tell. It is asked to be honest.
    pub const fn is_seen_by_page(self) -> bool {
        matches!(
            self,
            Self::Backup
                | Self::DarkRoom
                | Self::Konami
                | Self::Insomnia
                | Self::ThereYet
                | Self::QuitVim
                | Self::TabHoarder
                | Self::FridayDeploy
                | Self::Rtfm
                | Self::Sandwich
                | Self::RmRf
                | Self::Amber
                | Self::WarGames
                | Self::Typist
                | Self::Unanswered
                | Self::Reskin
                | Self::PaperJam
                | Self::Heisenbug
                | Self::ReviewerTwo
                | Self::BusyBee
                | Self::LostMarbles
                | Self::SayCheese
                | Self::HotMic
                | Self::Silence
                | Self::VimMode
        )
    }
}

/// What each stamp on a sheet adds to the pay of bots.
const PAY: f64 = 0.02;
/// What [`Sheet::Beyond`] multiplies all pay by.
const FAR: f64 = 7.0;

/// Ore that [`Sheet::Basics`] puts into every new edition.
pub const POCKET_MONEY: f64 = 5000.0;
/// What [`Sheet::Learning`] multiplies the speed of helping hands by.
pub const EAGER: f64 = 1.25;
/// The share of the price that is left with [`Sheet::Scaling`].
pub const BULK: f64 = 0.9;
/// Places that [`Sheet::Thinking`] adds to the shopping list.
pub const MORE_SLOTS: usize = 2;
/// Bots that [`Sheet::Plumbing`] adds before the first stop of the main.
pub const PRESSURE: u32 = 3;
/// The share of the price that is left with [`Sheet::Painting`].
pub const PATRON: f64 = 0.5;
/// How often [`Sheet::Living`] starts a surge.
pub const LUCKY: u32 = 7;
/// Seconds away after which [`Sheet::Again`] makes the bots hurry.
pub const MISSED: f64 = 3600.0;
/// How long they do, in seconds, and how much faster they are.
const RUSH: f64 = 600.0;
pub const HURRY: f64 = 2.0;
/// The share of the rest that hooks still need with [`Sheet::Wiring`].
pub const AWAKE: f64 = 0.5;

/// The stamps that the player has.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Feats {
    /// In the order in which they were earned.
    got: Vec<Feat>,
    /// Seconds for which the bots still hurry.
    rush: f64,
}

impl Feats {
    /// In the order in which they were earned.
    pub fn got(&self) -> &[Feat] {
        &self.got
    }

    pub fn has(&self, feat: Feat) -> bool {
        self.got.contains(&feat)
    }

    /// Returns whether it is a new one.
    pub fn add(&mut self, feat: Feat) -> bool {
        let new = !self.has(feat);
        if new {
            self.got.push(feat);
        }
        new
    }

    /// All of them as a set, which is much quicker to search.
    fn bits(&self) -> u128 {
        self.got.iter().fold(0, |bits, feat| bits | feat.bit())
    }

    /// Those still to be earned by playing.
    pub fn missing(&self) -> impl Iterator<Item = Feat> {
        let bits = self.bits();
        let all = Feat::ALL.into_iter();
        all.filter(move |feat| !feat.is_seen_by_page() && bits & feat.bit() == 0)
    }

    pub fn is_full(&self, sheet: Sheet) -> bool {
        let stamps = ((1 << SHEET) - 1) << (sheet as usize * SHEET);
        self.bits() & stamps == stamps
    }

    /// Multiplies what bots earn.
    pub fn bot_pay(&self) -> f64 {
        let secrets = u128::MAX << (SHEETS * SHEET);
        1.0 + PAY * f64::from((self.bits() & !secrets).count_ones())
    }

    /// Multiplies all pay.
    pub fn pay(&self) -> f64 {
        if self.is_full(Sheet::Beyond) {
            FAR
        } else {
            1.0
        }
    }

    /// Notes that the player is back after some seconds.
    pub fn welcome(&mut self, away: f64) {
        if away >= MISSED && self.is_full(Sheet::Again) {
            self.rush = RUSH;
        }
    }

    pub fn pass(&mut self, seconds: f64) {
        self.rush = (self.rush - seconds).max(0.0);
    }

    /// Multiplies the speed of all bots.
    pub fn hurry(&self) -> f64 {
        if self.rush > 0.0 { HURRY } else { 1.0 }
    }

    pub fn is_valid(&self) -> bool {
        let twice = |(at, feat)| self.got[..at].contains(feat);
        (0.0..=RUSH).contains(&self.rush) && !self.got.iter().enumerate().any(twice)
    }

    pub fn view(&self) -> FeatsView {
        FeatsView {
            got: self.got.clone(),
            pay: self.bot_pay(),
            rush: self.rush.ceil(),
        }
    }
}

/// What the player sees of them.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
pub struct FeatsView {
    /// In the order in which they were earned.
    pub got: Vec<Feat>,
    /// Multiplies what bots earn.
    pub pay: f64,
    /// Seconds for which the bots still hurry.
    pub rush: f64,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stamps_count_once_and_full_sheets_bring_perks() {
        let mut feats = Feats::default();
        assert_eq!(feats.bot_pay(), 1.0);
        for feat in &Feat::ALL[..SHEET] {
            assert!(!feats.is_full(Sheet::Basics));
            assert!(feats.add(*feat) && !feats.add(*feat));
        }
        assert!(feats.is_full(Sheet::Basics) && !feats.is_full(Sheet::Learning));
        assert!((feats.bot_pay() - 1.12).abs() < 1e-9);
        feats.add(Feat::TouchGrass);
        assert!((feats.bot_pay() - 1.12).abs() < 1e-9, "secrets pay nothing");
        for feat in Feat::ALL {
            feats.add(feat);
        }
        assert!((feats.bot_pay() - 2.44).abs() < 1e-9);
        assert_eq!(feats.pay(), FAR);
        assert!(feats.is_valid());
    }

    #[test]
    fn bots_hurry_only_after_a_long_absence() {
        let mut feats = Feats::default();
        feats.welcome(1e5);
        assert_eq!(feats.hurry(), 1.0);
        for feat in Feat::ALL {
            feats.add(feat);
        }
        feats.welcome(600.0);
        assert_eq!(feats.hurry(), 1.0);
        feats.welcome(MISSED);
        assert_eq!(feats.hurry(), HURRY);
        feats.pass(RUSH);
        assert_eq!(feats.hurry(), 1.0);
    }

    #[test]
    fn every_stamp_belongs_to_one_place() {
        for (at, feat) in Feat::ALL.into_iter().enumerate() {
            assert_eq!(feat as usize, at);
        }
        assert_eq!(Sheet::Beyond as usize + 1, SHEETS);
    }
}
