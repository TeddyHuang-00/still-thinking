//! Everything that can be bought, and what it does.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::{
    arrows::{self, ArrowsSize},
    merge,
    mines::{self, MinesSize},
    nonogram::{self, NonogramSize},
    pipes::{self, PipesSize},
    power::{SURGES, VOLTAGES},
    snake::{self, COURTS, Speed},
    stock::Stock,
    sudoku::{self, rules::SudokuSize, solver::Technique},
    tower::{self, plan::TALLEST},
};

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum GameId {
    Mines,
    Merge,
    Tower,
    Snake,
    Sudoku,
    Pipes,
    Nonogram,
    Arrows,
}

impl GameId {
    pub const ALL: [Self; 8] = [
        Self::Mines,
        Self::Merge,
        Self::Tower,
        Self::Snake,
        Self::Sudoku,
        Self::Pipes,
        Self::Nonogram,
        Self::Arrows,
    ];

    /// Whether a mistake can end a board. In the other games, every board can
    /// be finished, or stops without one.
    pub const fn can_be_lost(self) -> bool {
        matches!(self, Self::Mines | Self::Sudoku | Self::Nonogram)
    }

    /// The Acclaim that opens a game by itself. The others have to be bought,
    /// except for Arrows, which comes with the second volume.
    pub const fn opens_at(self) -> Option<u64> {
        match self {
            Self::Mines | Self::Merge | Self::Tower | Self::Snake | Self::Arrows => None,
            Self::Sudoku => Some(500),
            Self::Pipes => Some(75_000),
            Self::Nonogram => Some(450_000),
        }
    }

    pub const fn desk(self) -> Option<Upgrade> {
        match self {
            Self::Mines => None,
            Self::Merge => Some(Upgrade::MergeDesk),
            Self::Tower => Some(Upgrade::TowerDesk),
            Self::Snake => Some(Upgrade::SnakeDesk),
            Self::Sudoku => Some(Upgrade::SudokuDesk),
            Self::Pipes => Some(Upgrade::PipesDesk),
            Self::Nonogram => Some(Upgrade::NonogramDesk),
            Self::Arrows => Some(Upgrade::ArrowsDesk),
        }
    }

    /// Whether its boards are solved by reasoning alone.
    pub const fn is_logic(self) -> bool {
        matches!(
            self,
            Self::Mines | Self::Sudoku | Self::Pipes | Self::Nonogram | Self::Arrows
        )
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(rename_all = "camelCase")]
pub enum Upgrade {
    /// More ore for each square.
    MinesYield,
    /// One more Minesweeper bot.
    MinesCrew,
    MinesPace,
    /// Better reasoning for the Minesweeper bots.
    MinesLogic,
    /// Larger boards, for the player and the bots.
    MinesPlots,
    /// Digging a number opens its neighbours once its mines are flagged.
    MinesChord,
    /// Obvious mines get their flags by themselves.
    MinesFlags,
    /// Solved boards form a chain that pays more and more, until a mine ends
    /// it.
    MinesChain,
    /// Survives a mine on each board.
    MinesFuse,
    /// Boards start with an area already open.
    MinesOpening,
    /// Numbers whose mines are all known open the rest by themselves.
    MinesSweep,
    /// Digs whatever can be proved on the player's own board.
    MinesHelper,
    /// Some safe squares glitter, and pay extra.
    MinesVeins,
    /// Lays out the player's next board, and banks a full chain.
    MinesNext,
    /// Lets the player choose how many mines there are.
    MinesDensity,
    /// Clears a block of squares, mines included.
    MinesBlast,
    /// Opens 2048.
    MergeDesk,
    MergeYield,
    MergeCrew,
    MergePace,
    MergeLogic,
    /// Boards of 5 × 5, for the player and the bots.
    MergeGrid,
    MergeUndo,
    /// Merging again and again pays more and more.
    MergeCombo,
    /// Smashes a tile.
    MergeHammer,
    /// New tiles start higher, for the player and the bots.
    MergeSeeds,
    /// Clears the smallest tiles when the board is stuck.
    MergeRescue,
    MergeHelper,
    /// Some new tiles merge with anything.
    MergeWild,
    MergeNext,
    /// Opens the Tower of Hanoi.
    TowerDesk,
    TowerCrew,
    TowerPace,
    /// One more disk, for the player and the bots.
    TowerDisks,
    /// A fourth peg, for the player and the bots.
    TowerPeg,
    TowerUndo,
    /// Shows the best next move.
    TowerGuide,
    /// Towers without a wasted move pay more and more.
    TowerFlawless,
    /// Carries more disks at once, for the player and the bots.
    TowerGrip,
    TowerHelper,
    /// Puts a disk on a smaller one.
    TowerLoose,
    TowerNext,
    /// Opens Snake.
    SnakeDesk,
    SnakeYield,
    SnakeCrew,
    SnakePace,
    SnakeLogic,
    /// Larger courts, for the player and the bots.
    SnakeCourt,
    /// Faster speeds to choose from.
    SnakeSpeed,
    /// More food at once, for the player. Like all of the player's tools, it
    /// adds to the pay of the bots.
    SnakeFood,
    /// Golden food, which vanishes but pays far more.
    SnakeGold,
    /// Stops just before a crash.
    SnakeBrake,
    /// Loses half the body instead of the run.
    SnakeSkin,
    SnakeHelper,
    /// Walls lead to the opposite side.
    SnakeOpen,
    /// Eats food from a distance.
    SnakeReach,
    SnakeNext,
    /// Lets Charge drive bots or the player's own boards.
    Plug,
    /// Gives whatever is plugged in more power.
    Voltage,
    /// Makes everything pay far more for a minute.
    Surge,
    /// Bots keep working for longer while the game is closed.
    Nights,
    /// Every bot works faster.
    Overtime,
    /// Everything pays more.
    Calendar,
    /// Things to buy as soon as there is enough for them.
    Queue,
    /// Tools from earlier editions come back by themselves.
    Habits,
    /// Sudoku. Nobody buys it: it opens at some Acclaim.
    SudokuDesk,
    SudokuYield,
    SudokuCrew,
    SudokuPace,
    /// Shows what each cell may still hold.
    SudokuMarks,
    /// The last cell of a row, column or box fills itself.
    SudokuLast,
    /// Grids of 6 × 6 and 9 × 9, for the player and the bots.
    SudokuGrids,
    /// Forgives wrong digits.
    SudokuEraser,
    /// Finished rows, columns and boxes pay at once.
    SudokuHouse,
    /// Grids that take harder techniques.
    SudokuGrades,
    SudokuHelper,
    /// Cells with one digit left fill themselves.
    SudokuDominoes,
    /// Writes a digit everywhere.
    SudokuStamp,
    SudokuNext,
    /// Research: a technique for Sudoku bots, and better pay for all logic
    /// bots.
    StudyLines,
    StudyPairs,
    StudyWings,
    /// Research: boards solved by hand pay more.
    StudyPractice,
    /// Research: helpers work faster.
    StudyTempo,
    /// Research: every crew has room for more bots.
    StudyOffices,
    /// Research: all bots work faster.
    StudyShifts,
    /// Research: each point of Acclaim adds more.
    StudyReviews,
    /// Pipes. Opens by itself as well.
    PipesDesk,
    PipesYield,
    PipesCrew,
    PipesPace,
    /// Tiles turn left as well.
    PipesTurn,
    /// Tiles beside water that fit only one way turn themselves.
    PipesSnug,
    /// Larger works, for the player and the bots.
    PipesWorks,
    /// Saving turns pays extra.
    PipesThrift,
    /// Letting water into many tiles at once pays at once.
    PipesPressure,
    /// Tiles that may stay dry.
    PipesPatch,
    /// Pieces that fit anywhere.
    PipesRubber,
    PipesHelper,
    PipesNext,
    PipesLogic,
    /// A pipe through the games, and how many it reaches.
    Main,
    /// What each bot upstream adds.
    MainStrength,
    /// Nonogram. Opens by itself as well.
    NonogramDesk,
    NonogramYield,
    NonogramCrew,
    NonogramPace,
    /// Finished rows and columns cross out what is left.
    NonogramCrosses,
    /// Larger pictures, for the player, the bots and the gallery.
    NonogramSizes,
    NonogramEraser,
    /// Finished rows and columns pay at once.
    NonogramLines,
    /// Ink runs on to whatever follows.
    NonogramRunning,
    /// Rows and columns that are finished from the start.
    NonogramStart,
    /// Paints a whole row or column.
    NonogramRoller,
    NonogramHelper,
    NonogramNext,
    NonogramLogic,
    /// Arrows. Comes by itself with the second volume.
    ArrowsDesk,
    ArrowsYield,
    ArrowsCrew,
    ArrowsPace,
    /// Marks the arrows that may leave.
    ArrowsTrace,
    /// Larger boards, for the player and the bots.
    ArrowsSizes,
    /// Once nothing is in the way any more, the rest leaves by itself.
    ArrowsFlush,
    /// Taps on arrows that can't leave that don't end the chain.
    ArrowsGrace,
    /// Chains grow faster.
    ArrowsChain,
    /// Arrows that were freed some launches ago carry on the chain as well.
    ArrowsBuffer,
    /// An arrow leaves whatever is in its way.
    ArrowsForce,
    ArrowsHelper,
    ArrowsNext,
    ArrowsLogic,
    /// Rules that do something whenever something else happens.
    Hooks,
    /// More to happen.
    HookEvents,
    /// More to do about it.
    HookEffects,
    /// Every signal is stronger.
    HookGain,
    /// It grows more each time it is passed on.
    HookRelay,
    /// Password. Comes by itself once there are enough games for it.
    PasswordDesk,
    /// Counts the codes that are left, and strikes out what can't be.
    PasswordNotes,
    /// Longer passwords, with more behind them.
    PasswordSizes,
    /// One game of every password is known from the start.
    PasswordSticky,
    /// Fills the slots with a code that may still be the right one.
    PasswordFill,
    /// Cracks passwords by itself.
    PasswordHelper,
    /// Reversi. Comes by itself with an edition to play against.
    ReversiDesk,
    /// Shows where this edition would go.
    ReversiHint,
    /// Takes back moves.
    ReversiUndo,
    /// Boards of 8 × 8.
    ReversiBoard,
    /// A corner that is the player's from the start.
    ReversiCorner,
    /// Plays whole boards by itself.
    ReversiHelper,
    /// Life. Comes by itself.
    LifeDesk,
    /// Shows what the cells will be like some steps later.
    LifeSight,
    /// Puts back the cells from which those at work have grown.
    LifeMemory,
    /// Runs of the player take less time.
    LifePace,
    /// Places cells by itself.
    LifeHelper,
}

/// Most bots a game can have before there is room for more.
pub const CREW: u32 = 8;
const PACES: u32 = 15;
/// What an upgrade costs and when it appears.
#[derive(Clone, Copy, Debug)]
pub struct Terms {
    /// What must be owned before this is on offer.
    pub needs: Option<Upgrade>,
    /// The first edition that sells it.
    pub edition: u32,
    /// The highest level, or `None` if it never ends.
    pub highest: Option<u32>,
    price: Price,
    /// Whether it changes how a game is played, instead of raising a number.
    pub tool: bool,
}

#[derive(Clone, Copy, Debug)]
enum Price {
    /// The price of the first level, and what each further level multiplies it
    /// by.
    Growing(Stock, f64),
    /// What each level costs in one currency.
    Listed(fn(f64) -> Stock, &'static [f64]),
    /// What each level costs in several of them.
    Mixed(&'static [Stock]),
    /// Not for sale.
    Given,
}

/// Something that raises a number.
const fn number(needs: Upgrade, highest: Option<u32>, base: Stock, growth: f64) -> Terms {
    Terms {
        needs: Some(needs),
        edition: 1,
        highest,
        price: Price::Growing(base, growth),
        tool: false,
    }
}

/// Something that changes how a game is played.
fn tool(needs: Upgrade, currency: fn(f64) -> Stock, prices: &'static [f64]) -> Terms {
    Terms {
        needs: Some(needs),
        edition: 1,
        highest: Some(prices.len() as u32),
        price: Price::Listed(currency, prices),
        tool: true,
    }
}

/// The same for the games that make nothing. All the others chip in.
const fn shared(needs: Upgrade, prices: &'static [Stock]) -> Terms {
    Terms {
        needs: Some(needs),
        edition: 1,
        highest: Some(prices.len() as u32),
        price: Price::Mixed(prices),
        tool: true,
    }
}

/// Something that comes by itself.
const fn given() -> Terms {
    Terms {
        needs: None,
        edition: 1,
        highest: Some(1),
        price: Price::Given,
        tool: false,
    }
}

impl Terms {
    pub const fn is_given(self) -> bool {
        matches!(self.price, Price::Given)
    }

    const fn since_edition(self, edition: u32) -> Self {
        Self { edition, ..self }
    }

    /// For what the shop sells from the very start.
    const fn at_once(self) -> Self {
        Self {
            needs: None,
            ..self
        }
    }
}

impl Upgrade {
    pub const ALL: [Self; 153] = [
        Self::MinesChord,
        Self::MinesFlags,
        Self::MinesChain,
        Self::MinesPlots,
        Self::MinesFuse,
        Self::MinesOpening,
        Self::MinesSweep,
        Self::MinesHelper,
        Self::MinesVeins,
        Self::MinesBlast,
        Self::MinesDensity,
        Self::MinesNext,
        Self::MinesYield,
        Self::MinesCrew,
        Self::MinesPace,
        Self::MinesLogic,
        Self::MergeDesk,
        Self::MergeUndo,
        Self::MergeCombo,
        Self::MergeHammer,
        Self::MergeSeeds,
        Self::MergeRescue,
        Self::MergeGrid,
        Self::MergeHelper,
        Self::MergeWild,
        Self::MergeNext,
        Self::MergeYield,
        Self::MergeCrew,
        Self::MergePace,
        Self::MergeLogic,
        Self::TowerDesk,
        Self::TowerUndo,
        Self::TowerGuide,
        Self::TowerFlawless,
        Self::TowerGrip,
        Self::TowerPeg,
        Self::TowerHelper,
        Self::TowerLoose,
        Self::TowerNext,
        Self::TowerDisks,
        Self::TowerCrew,
        Self::TowerPace,
        Self::Nights,
        Self::Overtime,
        Self::Calendar,
        Self::Queue,
        Self::Habits,
        Self::SnakeDesk,
        Self::SnakeSpeed,
        Self::SnakeBrake,
        Self::SnakeFood,
        Self::SnakeCourt,
        Self::SnakeGold,
        Self::SnakeSkin,
        Self::SnakeHelper,
        Self::SnakeOpen,
        Self::SnakeReach,
        Self::SnakeNext,
        Self::Plug,
        Self::Surge,
        Self::Voltage,
        Self::SnakeYield,
        Self::SnakeCrew,
        Self::SnakePace,
        Self::SnakeLogic,
        Self::SudokuDesk,
        Self::SudokuMarks,
        Self::SudokuLast,
        Self::SudokuGrids,
        Self::SudokuEraser,
        Self::SudokuHouse,
        Self::SudokuGrades,
        Self::SudokuHelper,
        Self::SudokuDominoes,
        Self::SudokuStamp,
        Self::SudokuNext,
        Self::SudokuYield,
        Self::SudokuCrew,
        Self::SudokuPace,
        Self::StudyLines,
        Self::StudyPairs,
        Self::StudyWings,
        Self::StudyPractice,
        Self::StudyTempo,
        Self::StudyOffices,
        Self::StudyShifts,
        Self::StudyReviews,
        Self::PipesDesk,
        Self::PipesTurn,
        Self::PipesSnug,
        Self::PipesWorks,
        Self::PipesThrift,
        Self::PipesPressure,
        Self::PipesPatch,
        Self::PipesRubber,
        Self::PipesHelper,
        Self::PipesNext,
        Self::PipesYield,
        Self::PipesCrew,
        Self::PipesPace,
        Self::PipesLogic,
        Self::Main,
        Self::MainStrength,
        Self::NonogramDesk,
        Self::NonogramCrosses,
        Self::NonogramSizes,
        Self::NonogramEraser,
        Self::NonogramLines,
        Self::NonogramRunning,
        Self::NonogramStart,
        Self::NonogramRoller,
        Self::NonogramHelper,
        Self::NonogramNext,
        Self::NonogramYield,
        Self::NonogramCrew,
        Self::NonogramPace,
        Self::NonogramLogic,
        Self::ArrowsDesk,
        Self::ArrowsYield,
        Self::ArrowsCrew,
        Self::ArrowsPace,
        Self::ArrowsTrace,
        Self::ArrowsSizes,
        Self::ArrowsFlush,
        Self::ArrowsGrace,
        Self::ArrowsChain,
        Self::ArrowsBuffer,
        Self::ArrowsForce,
        Self::ArrowsHelper,
        Self::ArrowsNext,
        Self::ArrowsLogic,
        Self::Hooks,
        Self::HookEvents,
        Self::HookEffects,
        Self::HookGain,
        Self::HookRelay,
        Self::PasswordDesk,
        Self::PasswordNotes,
        Self::PasswordSizes,
        Self::PasswordSticky,
        Self::PasswordFill,
        Self::PasswordHelper,
        Self::ReversiDesk,
        Self::ReversiHint,
        Self::ReversiUndo,
        Self::ReversiBoard,
        Self::ReversiCorner,
        Self::ReversiHelper,
        Self::LifeDesk,
        Self::LifeSight,
        Self::LifeMemory,
        Self::LifePace,
        Self::LifeHelper,
    ];

    /// What it takes to buy it, and from when on it is for sale.
    pub fn terms(self) -> Terms {
        const { assert!(TALLEST > SHORTEST) };
        let (ore, alloy, hours, charge) = (Stock::ore, Stock::alloy, Stock::hours, Stock::charge);
        match self {
            Self::MinesYield => number(self, None, ore(60.0), 1.6).at_once(),
            Self::MinesCrew => number(Self::MinesChord, Some(CREW), ore(11e3), 8.0),
            Self::MinesPace => number(Self::MinesCrew, Some(PACES), ore(5000.0), 4.0),
            Self::MinesLogic => tool(Self::MergeDesk, alloy, &[300.0, 9000.0, 140e3]),

            Self::MinesChord => tool(self, ore, &[1500.0]).at_once(),
            Self::MinesFlags => tool(Self::MinesChord, ore, &[5000.0]),
            Self::MinesChain => tool(Self::MinesFlags, ore, &[45e3]),
            Self::MinesPlots => tool(Self::MinesChain, ore, &[100e3, 5e6, 150e6, 60e9]),
            Self::MinesFuse => tool(Self::MinesChain, ore, &[350e3, 130e6, 45e9]),
            Self::MinesOpening => tool(Self::MinesPlots, ore, &[600e3, 270e6, 500e9]),
            Self::MinesSweep => tool(Self::MinesLogic, alloy, &[1700.0]),
            Self::MinesHelper => tool(Self::MinesSweep, hours, &[450.0, 32e3, 19e6, 1.7e9]),
            Self::MinesVeins => {
                tool(Self::MinesChain, ore, &[400e3, 3e9, 50e9, 2e12, 5e12]).since_edition(2)
            }
            Self::MinesDensity => tool(Self::MinesOpening, ore, &[1.2e6]),
            Self::MinesNext => tool(Self::MinesHelper, hours, &[20e3]).since_edition(3),
            Self::MinesBlast => tool(Self::MinesVeins, ore, &[1e6, 250e9, 3.5e12]).since_edition(3),

            Self::MergeDesk => tool(Self::MinesCrew, ore, &[200e3]),
            Self::MergeYield => number(Self::MergeDesk, None, alloy(80.0), 1.6),
            Self::MergeCrew => number(Self::MergeDesk, Some(CREW), ore(240e3), 8.0),
            Self::MergePace => number(Self::MergeCrew, Some(PACES), alloy(600.0), 4.0),
            Self::MergeLogic => tool(Self::MergeCrew, alloy, &[1000.0, 80e3, 30e6, 8e9]),

            Self::MergeUndo => tool(Self::MergeDesk, alloy, &[130.0, 30e3, 8e9]),
            Self::MergeCombo => tool(Self::MergeUndo, alloy, &[320.0]),
            Self::MergeHammer => tool(Self::MergeCombo, alloy, &[1500.0, 110e3, 40e9]),
            Self::MergeSeeds => {
                let prices = &[3300.0, 300e3, 60e6, 40e9, 300e9, 15e12];
                tool(Self::MergeLogic, alloy, prices)
            }
            Self::MergeRescue => tool(Self::MergeHammer, alloy, &[14e3, 900e6, 370e9]),
            Self::MergeGrid => tool(Self::MergeSeeds, alloy, &[170e3]),
            Self::MergeHelper => tool(Self::MergeHammer, hours, &[2300.0, 70e3, 30e6, 1.1e9]),
            Self::MergeWild => tool(Self::MergeRescue, alloy, &[5e6]).since_edition(2),
            Self::MergeNext => tool(Self::MergeHelper, hours, &[60e3]).since_edition(4),

            Self::TowerDesk => tool(Self::MergeCrew, alloy, &[1400.0]),
            Self::TowerCrew => number(Self::TowerDesk, Some(CREW), alloy(1600.0), 8.5),
            Self::TowerPace => number(Self::TowerCrew, Some(PACES), hours(60.0), 5.0),
            Self::TowerDisks => {
                let heights = Some(u32::from(TALLEST - SHORTEST));
                number(Self::TowerDesk, heights, alloy(500.0), 7.0)
            }
            Self::Nights => {
                let nights = Some(NIGHTS.len() as u32 - 1);
                number(Self::TowerDesk, nights, hours(30.0), 8.0)
            }
            Self::Overtime => number(Self::TowerCrew, Some(10), hours(5500.0), 5.0),
            Self::Calendar => number(Self::Nights, None, hours(350.0), 2.0),
            Self::Queue => tool(Self::Nights, hours, &[600.0, 12e3, 1e6, 60e6]),
            Self::Habits => tool(self, ore, &[300e3]).at_once().since_edition(2),

            Self::TowerUndo => tool(Self::TowerDesk, hours, &[5.0]),
            Self::TowerGuide => tool(Self::TowerUndo, hours, &[12.0]),
            Self::TowerFlawless => tool(Self::TowerGuide, hours, &[50.0]),
            Self::TowerGrip => tool(Self::TowerFlawless, alloy, &[80e3, 3.5e9]),
            Self::TowerPeg => tool(Self::TowerGrip, alloy, &[2e6]),
            Self::TowerHelper => tool(Self::TowerFlawless, hours, &[2500.0, 4.7e6, 130e6, 10e9]),
            Self::TowerLoose => tool(Self::TowerPeg, hours, &[60e3, 700e6]).since_edition(3),
            Self::TowerNext => tool(Self::TowerHelper, hours, &[60e3]).since_edition(5),

            Self::SnakeDesk => tool(Self::TowerFlawless, hours, &[1300.0]),
            Self::SnakeYield => number(Self::SnakeDesk, None, charge(100.0), 1.6),
            Self::SnakeCrew => number(Self::SnakeDesk, Some(CREW), hours(1500.0), 8.0),
            Self::SnakePace => number(Self::SnakeCrew, Some(PACES), charge(400.0), 4.0),
            Self::SnakeLogic => tool(Self::SnakeCrew, charge, &[5000.0, 3e6, 600e6]),

            Self::SnakeBrake => tool(Self::SnakeDesk, charge, &[60.0, 25e3, 20e6]),
            Self::SnakeSpeed => tool(Self::SnakeDesk, charge, &[250.0, 120e3]),
            Self::SnakeFood => tool(Self::SnakeBrake, charge, &[900.0, 1.5e6]),
            Self::SnakeCourt => tool(Self::SnakeFood, charge, &[3000.0, 300e3, 60e6, 10e9]),
            Self::SnakeGold => tool(Self::SnakeSpeed, charge, &[12e3]),
            Self::SnakeSkin => tool(Self::SnakeCourt, charge, &[60e3, 400e6]),
            Self::SnakeHelper => tool(Self::SnakeSkin, hours, &[50e3, 1e6, 100e6, 5e9]),
            Self::SnakeOpen => tool(Self::SnakeSkin, charge, &[15e6]).since_edition(2),
            Self::SnakeNext => tool(Self::SnakeHelper, hours, &[60e3]).since_edition(4),
            Self::SnakeReach => tool(Self::SnakeOpen, charge, &[200e6, 20e9]).since_edition(5),

            Self::Plug => tool(Self::SnakeCrew, charge, &[1800.0, 8e6, 3e9]),
            Self::Surge => tool(Self::Plug, charge, &[20e3, 40e6, 40e9]),
            Self::Voltage => tool(Self::Plug, charge, &[25e6, 1e9, 100e9]).since_edition(2),

            _ => self.terms_in_act_two(),
        }
    }

    fn terms_in_act_two(self) -> Terms {
        let (hours, insight) = (Stock::hours, Stock::insight);
        let (flow, plates) = (Stock::flow, Stock::plates);
        match self {
            Self::SudokuDesk | Self::PipesDesk | Self::NonogramDesk => given(),
            Self::SudokuYield => number(Self::SudokuDesk, None, insight(100e3), 1.6),
            Self::SudokuCrew => number(Self::SudokuDesk, Some(CREW), hours(5e12), 8.0),
            Self::SudokuPace => number(Self::SudokuCrew, Some(PACES), insight(20e6), 4.0),

            Self::SudokuMarks => tool(Self::SudokuDesk, insight, &[70e3]),
            Self::SudokuLast => tool(Self::SudokuMarks, insight, &[2e6]),
            Self::SudokuGrids => tool(Self::SudokuLast, insight, &[8e6, 800e9]),
            Self::SudokuEraser => tool(Self::SudokuGrids, insight, &[25e6, 50e12]),
            Self::SudokuHouse => tool(Self::SudokuGrids, insight, &[20e9]),
            Self::SudokuGrades => tool(Self::StudyLines, insight, &[450e12, 150e15, 450e18]),
            Self::SudokuHelper => tool(Self::SudokuHouse, insight, &[8e12, 8e15, 9e18, 10e21]),
            Self::SudokuDominoes => tool(Self::SudokuHelper, insight, &[2e15]),
            Self::SudokuStamp => tool(Self::SudokuDominoes, insight, &[25e15, 150e18]),
            Self::SudokuNext => tool(Self::SudokuDominoes, insight, &[2e18]),

            Self::StudyLines => tool(Self::SudokuGrids, insight, &[6e9]),
            Self::StudyPairs => tool(Self::StudyLines, insight, &[250e12]),
            Self::StudyWings => tool(Self::StudyPairs, insight, &[600e15]),
            Self::StudyPractice => tool(Self::StudyLines, insight, &[60e9, 100e15, 25e18]),
            Self::StudyTempo => tool(Self::StudyPractice, insight, &[20e15, 3e21]),
            Self::StudyOffices => tool(Self::StudyLines, insight, &[10e12, 4e18]),
            Self::StudyShifts => tool(Self::StudyLines, insight, &[800e9, 250e15, 350e18]),
            Self::StudyReviews => tool(Self::StudyPairs, insight, &[3.5e15, 15e18]),

            Self::PipesYield => number(Self::PipesDesk, None, flow(4e6), 1.6),
            Self::PipesCrew => number(Self::PipesDesk, Some(CREW), insight(45e12), 8.0),
            Self::PipesPace => number(Self::PipesCrew, Some(PACES), flow(2e9), 4.0),
            Self::PipesLogic => tool(Self::PipesCrew, insight, &[400e15, 9e18, 150e21]),

            Self::PipesTurn => tool(Self::PipesDesk, flow, &[6e6]),
            Self::PipesSnug => tool(Self::PipesTurn, flow, &[100e6]),
            Self::PipesWorks => tool(Self::PipesSnug, flow, &[1e9, 250e12, 20e15]),
            Self::PipesThrift => tool(Self::PipesWorks, flow, &[20e9]),
            Self::PipesPressure => tool(Self::PipesThrift, flow, &[450e12]),
            Self::PipesPatch => tool(Self::PipesWorks, flow, &[80e12, 3.5e15, 20e18]),
            Self::PipesRubber => tool(Self::PipesPatch, flow, &[900e12, 2.5e18]),
            Self::PipesHelper => tool(Self::PipesPressure, flow, &[3.5e15, 15e15, 7e18, 3.5e21]),
            Self::PipesNext => tool(Self::PipesHelper, flow, &[1.5e18]),

            Self::Main => tool(Self::PipesWorks, flow, &[25e9, 3.5e15, 250e15, 100e18]),
            Self::MainStrength => tool(Self::Main, flow, &[90e12, 15e15, 800e15, 400e18]),

            Self::NonogramYield => number(Self::NonogramDesk, None, plates(25e6), 1.6),
            Self::NonogramCrew => number(Self::NonogramDesk, Some(CREW), flow(250e9), 8.0),
            Self::NonogramPace => number(Self::NonogramCrew, Some(PACES), plates(6e9), 4.0),
            Self::NonogramLogic => tool(Self::NonogramCrew, flow, &[45e15, 40e18, 4.5e21]),

            Self::NonogramCrosses => tool(Self::NonogramDesk, plates, &[45e6]),
            Self::NonogramSizes => tool(Self::NonogramCrosses, plates, &[600e6, 20e15, 4.5e18]),
            Self::NonogramEraser => tool(Self::NonogramSizes, plates, &[20e9, 80e18]),
            Self::NonogramLines => tool(Self::NonogramSizes, plates, &[7e12]),
            Self::NonogramRunning => tool(Self::NonogramLines, plates, &[40e15]),
            Self::NonogramStart => tool(Self::NonogramEraser, plates, &[8e12, 6e18, 5e21]),
            Self::NonogramRoller => tool(Self::NonogramRunning, plates, &[2e18, 15e21]),
            Self::NonogramHelper => {
                tool(Self::NonogramRunning, plates, &[200e15, 30e18, 2e21, 60e21])
            }
            Self::NonogramNext => tool(Self::NonogramHelper, plates, &[700e18]),
            _ => self.terms_of_arrows(),
        }
    }

    fn terms_of_arrows(self) -> Terms {
        let signals = Stock::signals;
        match self {
            Self::ArrowsDesk => given(),
            Self::ArrowsYield => number(Self::ArrowsDesk, None, signals(100.0), 1.6),
            Self::ArrowsCrew => number(Self::ArrowsDesk, Some(CREW), Stock::ore(3000.0), 8.0),
            Self::ArrowsPace => number(Self::ArrowsCrew, Some(PACES), signals(900.0), 4.0),
            Self::ArrowsLogic => tool(Self::ArrowsCrew, signals, &[2500.0, 400e3, 200e6]),

            Self::ArrowsTrace => tool(Self::ArrowsDesk, signals, &[150.0]),
            Self::ArrowsSizes => tool(Self::ArrowsTrace, signals, &[1200.0, 250e3, 100e6]),
            Self::ArrowsFlush => tool(Self::ArrowsSizes, signals, &[5000.0]),
            Self::ArrowsGrace => tool(Self::ArrowsSizes, signals, &[9000.0, 1.5e6, 2e9]),
            Self::ArrowsChain => tool(Self::ArrowsFlush, signals, &[30e3, 15e6, 10e9]),
            Self::ArrowsBuffer => tool(Self::ArrowsChain, signals, &[120e3, 1e9]),
            Self::ArrowsForce => tool(Self::ArrowsBuffer, signals, &[800e3, 50e9]),
            Self::ArrowsHelper => tool(Self::ArrowsFlush, signals, &[60e3, 6e6, 4e9, 1e12]),
            Self::ArrowsNext => tool(Self::ArrowsHelper, signals, &[40e6]),

            Self::Hooks => tool(
                Self::ArrowsTrace,
                signals,
                &[400.0, 90e3, 30e6, 20e9, 20e12],
            ),
            Self::HookEffects => tool(Self::Hooks, signals, &[2000.0, 180e3, 5e6, 400e6, 200e9]),
            Self::HookEvents => {
                let prices = &[15e3, 600e3, 20e6, 1.5e9, 80e9, 5e12];
                tool(Self::HookEffects, signals, prices)
            }
            Self::HookGain => tool(Self::HookEvents, signals, &[300e3, 60e6, 8e9, 2e12]),
            Self::HookRelay => tool(Self::HookEvents, signals, &[3e6, 5e9, 50e12]),
            _ => self.terms_of_guests(),
        }
    }

    fn terms_of_guests(self) -> Terms {
        match self {
            Self::PasswordDesk | Self::ReversiDesk | Self::LifeDesk => given(),

            Self::PasswordNotes => shared(
                Self::PasswordDesk,
                const { &[Stock::ore(1e18).and(Stock::signals(1e16))] },
            ),
            Self::PasswordFill => shared(
                Self::PasswordNotes,
                const { &[Stock::ore(1e23).and(Stock::hours(1e18))] },
            ),
            Self::PasswordSizes => shared(
                Self::PasswordNotes,
                const {
                    &[
                        Stock::alloy(1e21).and(Stock::hours(1e15)),
                        Stock::ore(5e28).and(Stock::charge(5e23)),
                        Stock::insight(5e27).and(Stock::flow(2e26)),
                        Stock::plates(5e29).and(Stock::signals(2e31)),
                    ]
                },
            ),
            Self::PasswordHelper => shared(
                Self::PasswordFill,
                const {
                    &[Stock::alloy(1e30)
                        .and(Stock::charge(2e23))
                        .and(Stock::signals(5e28))]
                },
            ),
            Self::PasswordSticky => shared(
                Self::PasswordSizes,
                const { &[Stock::alloy(1e31).and(Stock::insight(1e27))] },
            ),

            Self::ReversiHint => shared(
                Self::ReversiDesk,
                const { &[Stock::ore(1e24).and(Stock::signals(1e20))] },
            ),
            Self::ReversiUndo => shared(
                Self::ReversiHint,
                const {
                    &[
                        Stock::alloy(5e27).and(Stock::hours(2e20)),
                        Stock::hours(1e25).and(Stock::insight(5e30)),
                    ]
                },
            ),
            Self::ReversiHelper => shared(
                Self::ReversiHint,
                const {
                    &[Stock::alloy(1e33)
                        .and(Stock::charge(5e25))
                        .and(Stock::signals(5e29))]
                },
            ),
            Self::ReversiBoard => shared(
                Self::ReversiUndo,
                const { &[Stock::ore(2e29).and(Stock::charge(2e23))] },
            ),
            Self::ReversiCorner => shared(
                Self::ReversiBoard,
                const { &[Stock::flow(2e29).and(Stock::plates(1e30))] },
            ),

            Self::LifeSight => shared(
                Self::LifeDesk,
                const {
                    &[
                        Stock::ore(1e27).and(Stock::signals(1e23)),
                        Stock::insight(1e32).and(Stock::plates(2e31)),
                    ]
                },
            ),
            Self::LifeMemory => shared(
                Self::LifeSight,
                const { &[Stock::alloy(5e29).and(Stock::hours(5e21))] },
            ),
            Self::LifePace => shared(
                Self::LifeSight,
                const {
                    &[
                        Stock::hours(5e23).and(Stock::charge(2e26)),
                        Stock::hours(6e27).and(Stock::charge(1e30)),
                    ]
                },
            ),
            Self::LifeHelper => shared(
                Self::LifeMemory,
                const {
                    &[Stock::alloy(2e34)
                        .and(Stock::flow(3e30))
                        .and(Stock::signals(5e32))]
                },
            ),
            _ => unreachable!("{self:?} belongs to an earlier act"),
        }
    }

    /// The game that a tool changes. Some change none in particular.
    pub const fn game(self) -> Option<GameId> {
        match self {
            Self::MinesLogic
            | Self::MinesChord
            | Self::MinesFlags
            | Self::MinesChain
            | Self::MinesPlots
            | Self::MinesFuse
            | Self::MinesOpening
            | Self::MinesSweep
            | Self::MinesHelper
            | Self::MinesVeins
            | Self::MinesNext
            | Self::MinesBlast
            | Self::MinesDensity => Some(GameId::Mines),
            Self::MergeLogic
            | Self::MergeUndo
            | Self::MergeCombo
            | Self::MergeHammer
            | Self::MergeSeeds
            | Self::MergeRescue
            | Self::MergeGrid
            | Self::MergeHelper
            | Self::MergeWild
            | Self::MergeNext => Some(GameId::Merge),
            Self::TowerUndo
            | Self::TowerGuide
            | Self::TowerFlawless
            | Self::TowerGrip
            | Self::TowerPeg
            | Self::TowerHelper
            | Self::TowerLoose
            | Self::TowerNext => Some(GameId::Tower),
            Self::SnakeLogic
            | Self::SnakeBrake
            | Self::SnakeSpeed
            | Self::SnakeFood
            | Self::SnakeCourt
            | Self::SnakeGold
            | Self::SnakeSkin
            | Self::SnakeHelper
            | Self::SnakeOpen
            | Self::SnakeNext
            | Self::SnakeReach => Some(GameId::Snake),
            Self::SudokuMarks
            | Self::SudokuLast
            | Self::SudokuGrids
            | Self::SudokuEraser
            | Self::SudokuHouse
            | Self::SudokuGrades
            | Self::SudokuHelper
            | Self::SudokuDominoes
            | Self::SudokuStamp
            | Self::SudokuNext => Some(GameId::Sudoku),
            Self::PipesTurn
            | Self::PipesSnug
            | Self::PipesWorks
            | Self::PipesThrift
            | Self::PipesPressure
            | Self::PipesPatch
            | Self::PipesRubber
            | Self::PipesHelper
            | Self::PipesNext => Some(GameId::Pipes),
            Self::NonogramCrosses
            | Self::NonogramSizes
            | Self::NonogramEraser
            | Self::NonogramLines
            | Self::NonogramRunning
            | Self::NonogramStart
            | Self::NonogramRoller
            | Self::NonogramHelper
            | Self::NonogramNext => Some(GameId::Nonogram),
            Self::ArrowsTrace
            | Self::ArrowsSizes
            | Self::ArrowsFlush
            | Self::ArrowsGrace
            | Self::ArrowsChain
            | Self::ArrowsBuffer
            | Self::ArrowsForce
            | Self::ArrowsHelper
            | Self::ArrowsNext => Some(GameId::Arrows),
            _ => None,
        }
    }

    /// The highest level when every crew has room for some more bots.
    pub fn highest(self, room: u32) -> Option<u32> {
        let is_crew = GameId::ALL.into_iter().any(|game| crew(game) == self);
        let highest = self.terms().highest?;
        Some(highest + if is_crew { room } else { 0 })
    }

    pub fn needs(self) -> Option<Self> {
        self.terms().needs
    }

    /// The price of the next level for someone who has `level` already. Levels
    /// of a tool that an earlier edition reached, up to `known`, cost far less.
    pub fn price(self, level: u32, known: u32, room: u32) -> Option<Stock> {
        if self.highest(room).is_some_and(|highest| level >= highest) {
            return None;
        }
        let full = match self.terms().price {
            Price::Given => return None,
            Price::Growing(base, growth) => base * growth.powi(level as i32),
            Price::Listed(currency, prices) => currency(prices[level as usize]),
            Price::Mixed(prices) => prices[level as usize],
        };
        let share = if level < known { KNOWN } else { 1.0 };
        // Whole numbers are easier to read and compare.
        Some((full * share).map(f64::ceil))
    }
}

/// The upgrade that hires bots for a game.
const fn crew(game: GameId) -> Upgrade {
    match game {
        GameId::Mines => Upgrade::MinesCrew,
        GameId::Merge => Upgrade::MergeCrew,
        GameId::Tower => Upgrade::TowerCrew,
        GameId::Snake => Upgrade::SnakeCrew,
        GameId::Sudoku => Upgrade::SudokuCrew,
        GameId::Pipes => Upgrade::PipesCrew,
        GameId::Nonogram => Upgrade::NonogramCrew,
        GameId::Arrows => Upgrade::ArrowsCrew,
    }
}

/// The share of its price that a tool costs once it has been owned before.
const KNOWN: f64 = 0.04;

/// Bots learn from how the player's tools work. Each level adds this much to
/// what they earn.
const EXAMPLE: f64 = 0.3;

/// The shortest tower on offer.
pub const SHORTEST: u8 = 3;

/// Hours that bots keep working while the game is closed.
const NIGHTS: [f64; 5] = [4.0, 8.0, 12.0, 16.0, 24.0];
/// How many things can wait in the queue.
const SLOTS: [u8; 5] = [0, 2, 3, 4, 6];

/// How many of each upgrade are owned, and what they add up to.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(transparent)]
pub struct Owned(BTreeMap<Upgrade, u32>);

/// What the bots of a game can learn.
const fn logic(game: GameId) -> &'static [Upgrade] {
    match game {
        GameId::Mines => &[Upgrade::MinesLogic],
        GameId::Merge => &[Upgrade::MergeLogic],
        GameId::Tower => &[],
        GameId::Snake => &[Upgrade::SnakeLogic],
        GameId::Sudoku => &[
            Upgrade::StudyLines,
            Upgrade::StudyPairs,
            Upgrade::StudyWings,
        ],
        GameId::Pipes => &[Upgrade::PipesLogic],
        GameId::Nonogram => &[Upgrade::NonogramLogic],
        GameId::Arrows => &[Upgrade::ArrowsLogic],
    }
}

impl Owned {
    pub fn level(&self, upgrade: Upgrade) -> u32 {
        self.0.get(&upgrade).copied().unwrap_or(0)
    }

    pub fn has(&self, upgrade: Upgrade) -> bool {
        self.level(upgrade) > 0
    }

    pub fn is_on_offer(&self, upgrade: Upgrade, edition: u32) -> bool {
        let terms = upgrade.terms();
        !terms.is_given()
            && edition >= terms.edition
            && terms.needs.is_none_or(|needed| self.has(needed))
    }

    pub fn add(&mut self, upgrade: Upgrade) {
        *self.0.entry(upgrade).or_default() += 1;
    }

    pub fn iter(&self) -> impl Iterator<Item = (Upgrade, u32)> {
        self.0.iter().map(|(&upgrade, &level)| (upgrade, level))
    }

    /// Adds whatever must be owned before the things that are.
    pub fn fill_gaps(&mut self) {
        for upgrade in Upgrade::ALL {
            let mut owned = self.has(upgrade).then_some(upgrade);
            while let Some(needed) = owned.and_then(Upgrade::needs) {
                let level = self.0.entry(needed).or_default();
                *level = (*level).max(1);
                owned = Some(needed);
            }
        }
    }

    pub fn is_valid(&self, edition: u32, room: u32) -> bool {
        self.iter().all(|(upgrade, level)| {
            // Masters bring their logic along, whatever is open.
            let taught = GameId::ALL.into_iter().any(|game| {
                let logic = logic(game).contains(&upgrade);
                logic && self.crew(game) > 0
            });
            level <= upgrade.highest(room).unwrap_or(10_000)
                && (upgrade.terms().is_given() || taught || self.is_on_offer(upgrade, edition))
        })
    }

    /// Gives every crew all the logic there is for its game.
    pub fn teach(&mut self) {
        for game in GameId::ALL {
            for &logic in logic(game) {
                let highest = logic.terms().highest.unwrap_or(0);
                if self.crew(game) > 0 {
                    self.0.insert(logic, highest);
                }
            }
        }
    }

    /// Adds levels until there are so many, as far as there are any.
    pub fn raise(&mut self, upgrade: Upgrade, level: u32) {
        let level = level.min(upgrade.terms().highest.unwrap_or(level));
        let owned = self.0.entry(upgrade).or_default();
        *owned = level.max(*owned);
    }

    pub fn is_open(&self, game: GameId) -> bool {
        game.desk().is_none_or(|desk| self.has(desk))
    }

    /// What an upgrade is worth at a level, in the unit that suits it.
    pub fn effect(upgrade: Upgrade, level: u32) -> f64 {
        let steps = f64::from(level);
        // Adds up steadily, and doubles at round numbers.
        let doubling = |every: u32| (1.0 + 0.5 * steps) * 2_f64.powi((level / every) as i32);
        match upgrade {
            Upgrade::MinesYield
            | Upgrade::MergeYield
            | Upgrade::SnakeYield
            | Upgrade::SudokuYield
            | Upgrade::PipesYield
            | Upgrade::NonogramYield
            | Upgrade::ArrowsYield => doubling(10),
            Upgrade::MinesPace
            | Upgrade::MergePace
            | Upgrade::TowerPace
            | Upgrade::SnakePace
            | Upgrade::SudokuPace
            | Upgrade::PipesPace
            | Upgrade::NonogramPace
            | Upgrade::ArrowsPace => 0.5 * 1.2_f64.powi(level as i32),
            Upgrade::TowerDisks => f64::from(SHORTEST) + steps,
            Upgrade::Nights => NIGHTS[(level as usize).min(NIGHTS.len() - 1)],
            Upgrade::Overtime | Upgrade::Calendar => 1.0 + 0.1 * steps,
            // Moves in a second.
            Upgrade::MinesHelper
            | Upgrade::MergeHelper
            | Upgrade::TowerHelper
            | Upgrade::SudokuHelper
            | Upgrade::PipesHelper
            | Upgrade::NonogramHelper
            | Upgrade::ArrowsHelper => 0.125 * 2_f64.powi(level as i32),
            // A snake needs far more of them.
            Upgrade::SnakeHelper => 0.5 * 2_f64.powi(level as i32),
            Upgrade::SnakeCourt => f64::from(COURTS[(level as usize).min(COURTS.len() - 1)]),
            Upgrade::SnakeSpeed => fastest(level).pace(),
            Upgrade::Voltage => 1.0 + VOLTAGES[(level as usize).min(VOLTAGES.len() - 1)],
            Upgrade::Surge => SURGES[(level as usize).min(SURGES.len() - 1)],
            Upgrade::SudokuGrids => f64::from(grid(level).side()),
            Upgrade::TowerGrip
            | Upgrade::StudyLines
            | Upgrade::StudyPairs
            | Upgrade::StudyWings => 1.0 + steps,
            Upgrade::PipesPatch => [0.0, 1.0, 2.0, 4.0][(level as usize).min(3)],
            // A pipe with a single stop would do nothing.
            Upgrade::Main => [0.0, 3.0, 4.0, 5.0, 8.0][(level as usize).min(4)],
            Upgrade::MainStrength => [0.05, 0.08, 0.12, 0.18, 0.25][(level as usize).min(4)],
            Upgrade::StudyPractice => [1.0, 2.0, 3.5, 6.0][(level as usize).min(3)],
            Upgrade::StudyTempo => 1.5_f64.powi(level as i32),
            Upgrade::StudyOffices => 2.0 * steps,
            Upgrade::StudyShifts => 1.25_f64.powi(level as i32),
            Upgrade::StudyReviews => 1.0 + 0.5 * steps,
            Upgrade::HookGain => [1.0, 1.2, 1.4, 1.7, 2.0][(level as usize).min(4)],
            Upgrade::HookRelay => 0.1f64.mul_add(steps, 0.2),
            Upgrade::Queue => f64::from(SLOTS[(level as usize).min(SLOTS.len() - 1)]),
            Upgrade::ReversiUndo => [0.0, 1.0, 3.0][(level as usize).min(2)],
            Upgrade::LifeSight => [0.0, 1.0, 4.0][(level as usize).min(2)],
            Upgrade::LifePace => [1.0, 3.0, 10.0][(level as usize).min(2)],
            _ => steps,
        }
    }

    pub fn total(&self, upgrade: Upgrade) -> f64 {
        Self::effect(upgrade, self.level(upgrade))
    }

    /// What the player's tools for a game add to the pay of its bots.
    pub fn example(&self, game: GameId) -> f64 {
        let tools = self.iter().filter(|(tool, _)| tool.game() == Some(game));
        1.0 + EXAMPLE * f64::from(tools.map(|(_, level)| level).sum::<u32>())
    }

    /// What learnt techniques multiply the pay of a game's bots by.
    pub fn reasoning(&self, game: GameId) -> f64 {
        if !game.is_logic() {
            return 1.0;
        }
        let techniques = [
            Upgrade::StudyLines,
            Upgrade::StudyPairs,
            Upgrade::StudyWings,
        ];
        techniques
            .map(|technique| self.total(technique))
            .iter()
            .product()
    }

    /// What research multiplies the pay of boards solved by hand by.
    pub fn practice(&self) -> f64 {
        self.total(Upgrade::StudyPractice)
    }

    /// How much more each point of Acclaim adds.
    pub fn reviews(&self) -> f64 {
        self.total(Upgrade::StudyReviews)
    }

    /// How many more bots each crew has room for.
    pub fn room(&self) -> u32 {
        self.total(Upgrade::StudyOffices) as u32
    }

    pub fn crew(&self, game: GameId) -> u32 {
        self.level(crew(game))
    }

    /// Moves each bot makes in a second.
    pub fn pace(&self, game: GameId) -> f64 {
        let own = self.total(match game {
            GameId::Mines => Upgrade::MinesPace,
            GameId::Merge => Upgrade::MergePace,
            GameId::Tower => Upgrade::TowerPace,
            GameId::Snake => Upgrade::SnakePace,
            GameId::Sudoku => Upgrade::SudokuPace,
            GameId::Pipes => Upgrade::PipesPace,
            GameId::Nonogram => Upgrade::NonogramPace,
            GameId::Arrows => Upgrade::ArrowsPace,
        });
        own * self.total(Upgrade::Overtime) * self.total(Upgrade::StudyShifts)
    }

    /// Multiplies what boards pay, whoever solves them.
    pub fn pay(&self, game: GameId) -> f64 {
        let own = match game {
            GameId::Mines => self.total(Upgrade::MinesYield),
            GameId::Merge => {
                let head_start = 3_f64.powi(i32::from(self.seeds()));
                self.total(Upgrade::MergeYield) * head_start
            }
            GameId::Tower => 1.0,
            GameId::Snake => self.total(Upgrade::SnakeYield),
            GameId::Sudoku => self.total(Upgrade::SudokuYield),
            GameId::Pipes => self.total(Upgrade::PipesYield),
            GameId::Nonogram => self.total(Upgrade::NonogramYield),
            GameId::Arrows => self.total(Upgrade::ArrowsYield),
        };
        own * self.total(Upgrade::Calendar)
    }

    /// Ore to lay out a 2048 board. Better moulds and larger tiles need more
    /// ore, though less than they give back.
    pub fn board_price(&self) -> f64 {
        crate::pay::board_price(self.side())
            * self.total(Upgrade::MergeYield).powf(0.75)
            * 1.5_f64.powi(i32::from(self.seeds()))
    }

    /// How many steps higher new 2048 tiles start.
    pub fn seeds(&self) -> u8 {
        self.level(Upgrade::MergeSeeds) as u8
    }

    /// The most disks carried at once.
    pub fn grip(&self) -> u8 {
        self.total(Upgrade::TowerGrip) as u8
    }

    /// Moves that the helper of a game makes in a second.
    pub fn helper(&self, game: GameId) -> f64 {
        let upgrade = match game {
            GameId::Mines => Upgrade::MinesHelper,
            GameId::Merge => Upgrade::MergeHelper,
            GameId::Tower => Upgrade::TowerHelper,
            GameId::Snake => Upgrade::SnakeHelper,
            GameId::Sudoku => Upgrade::SudokuHelper,
            GameId::Pipes => Upgrade::PipesHelper,
            GameId::Nonogram => Upgrade::NonogramHelper,
            GameId::Arrows => Upgrade::ArrowsHelper,
        };
        if self.has(upgrade) {
            self.total(upgrade) * self.total(Upgrade::StudyTempo)
        } else {
            0.0
        }
    }

    pub fn mines_tools(&self) -> mines::Tools {
        let count = |upgrade| self.level(upgrade) as u8;
        mines::Tools {
            manual: false,
            largest: MinesSize::ALL[self.level(Upgrade::MinesPlots) as usize],
            density: self.has(Upgrade::MinesDensity),
            chord: self.has(Upgrade::MinesChord),
            flags: self.has(Upgrade::MinesFlags),
            sweep: self.has(Upgrade::MinesSweep),
            chain: self.has(Upgrade::MinesChain),
            openings: count(Upgrade::MinesOpening),
            fuses: count(Upgrade::MinesFuse),
            veins: count(Upgrade::MinesVeins),
            blasts: count(Upgrade::MinesBlast),
            next: self.has(Upgrade::MinesNext),
        }
    }

    pub fn merge_tools(&self) -> merge::Tools {
        let count = |upgrade| self.level(upgrade) as u8;
        merge::Tools {
            manual: false,
            side: self.side(),
            seeds: self.seeds(),
            undos: [0, 1, 3, 9][self.level(Upgrade::MergeUndo) as usize],
            hammers: count(Upgrade::MergeHammer),
            rescues: count(Upgrade::MergeRescue),
            combo: self.has(Upgrade::MergeCombo),
            wild: self.has(Upgrade::MergeWild),
        }
    }

    pub fn snake_tools(&self) -> snake::Tools {
        let count = |upgrade| self.level(upgrade) as u8;
        snake::Tools {
            manual: false,
            side: self.court(),
            fastest: fastest(self.level(Upgrade::SnakeSpeed)),
            helpings: 1 + count(Upgrade::SnakeFood),
            golden: self.has(Upgrade::SnakeGold),
            brakes: count(Upgrade::SnakeBrake),
            skins: count(Upgrade::SnakeSkin),
            open: self.has(Upgrade::SnakeOpen),
            reach: count(Upgrade::SnakeReach),
            next: self.has(Upgrade::SnakeNext),
        }
    }

    pub fn sudoku_tools(&self) -> sudoku::Tools {
        let count = |upgrade| self.level(upgrade) as u8;
        sudoku::Tools {
            manual: false,
            largest: self.grid(),
            hardest: Technique::at(self.level(Upgrade::SudokuGrades)),
            marks: self.has(Upgrade::SudokuMarks),
            last: self.has(Upgrade::SudokuLast),
            house: self.has(Upgrade::SudokuHouse),
            dominoes: self.has(Upgrade::SudokuDominoes),
            erasers: count(Upgrade::SudokuEraser),
            stamps: count(Upgrade::SudokuStamp),
            next: self.has(Upgrade::SudokuNext),
        }
    }

    pub fn pipes_tools(&self) -> pipes::Tools {
        pipes::Tools {
            manual: false,
            largest: self.works(),
            both_ways: self.has(Upgrade::PipesTurn),
            snug: self.has(Upgrade::PipesSnug),
            thrift: self.has(Upgrade::PipesThrift),
            pressure: self.has(Upgrade::PipesPressure),
            patches: self.total(Upgrade::PipesPatch) as u8,
            rubber: self.level(Upgrade::PipesRubber) as u8,
            next: self.has(Upgrade::PipesNext),
        }
    }

    /// The largest Pipes boards.
    pub fn works(&self) -> PipesSize {
        let sizes = PipesSize::ALL;
        sizes[(self.level(Upgrade::PipesWorks) as usize).min(sizes.len() - 1)]
    }

    pub fn nonogram_tools(&self) -> nonogram::Tools {
        nonogram::Tools {
            manual: false,
            largest: self.pictures(),
            crosses: self.has(Upgrade::NonogramCrosses),
            lines: self.has(Upgrade::NonogramLines),
            running: self.has(Upgrade::NonogramRunning),
            starts: self.level(Upgrade::NonogramStart) as u8,
            erasers: self.level(Upgrade::NonogramEraser) as u8,
            rollers: self.level(Upgrade::NonogramRoller) as u8,
            next: self.has(Upgrade::NonogramNext),
        }
    }

    /// The largest Nonogram pictures.
    pub fn pictures(&self) -> NonogramSize {
        let sizes = NonogramSize::ALL;
        sizes[(self.level(Upgrade::NonogramSizes) as usize).min(sizes.len() - 1)]
    }

    pub fn arrows_tools(&self) -> arrows::Tools {
        let count = |upgrade| self.level(upgrade) as u8;
        arrows::Tools {
            manual: false,
            largest: self.arrows(),
            trace: self.has(Upgrade::ArrowsTrace),
            flush: self.has(Upgrade::ArrowsFlush),
            grace: count(Upgrade::ArrowsGrace),
            strength: count(Upgrade::ArrowsChain),
            buffer: count(Upgrade::ArrowsBuffer),
            force: count(Upgrade::ArrowsForce),
            next: self.has(Upgrade::ArrowsNext),
        }
    }

    /// The largest boards of Arrows.
    pub fn arrows(&self) -> ArrowsSize {
        let sizes = ArrowsSize::ALL;
        sizes[(self.level(Upgrade::ArrowsSizes) as usize).min(sizes.len() - 1)]
    }

    /// Multiplies every signal.
    pub fn gain(&self) -> f64 {
        self.total(Upgrade::HookGain)
    }

    /// What each further hook adds to a signal.
    pub fn relay(&self) -> f64 {
        self.total(Upgrade::HookRelay)
    }

    /// How many games the main can reach.
    pub fn main_length(&self) -> u32 {
        self.total(Upgrade::Main) as u32
    }

    /// What each bot upstream adds to the pay of a stop.
    pub fn main_strength(&self) -> f64 {
        self.total(Upgrade::MainStrength)
    }

    /// The largest Sudoku grids.
    pub fn grid(&self) -> SudokuSize {
        grid(self.level(Upgrade::SudokuGrids))
    }

    /// The side of the next Snake court.
    pub fn court(&self) -> u8 {
        self.total(Upgrade::SnakeCourt) as u8
    }

    /// The rules for the next tower.
    pub fn tower_shape(&self, near: bool) -> tower::Shape {
        tower::Shape {
            disks: self.tallest(),
            pegs: self.pegs(),
            grip: self.grip(),
            near,
        }
    }

    pub fn side(&self) -> u8 {
        if self.has(Upgrade::MergeGrid) { 5 } else { 4 }
    }

    pub fn pegs(&self) -> u8 {
        if self.has(Upgrade::TowerPeg) { 4 } else { 3 }
    }

    pub fn tallest(&self) -> u8 {
        self.total(Upgrade::TowerDisks) as u8
    }

    /// Seconds that bots keep working while the game is closed.
    pub fn night(&self) -> f64 {
        self.total(Upgrade::Nights) * 3600.0
    }

    /// How many things can wait in the queue.
    pub fn slots(&self) -> usize {
        self.total(Upgrade::Queue) as usize
    }

    /// How many things can be plugged in at once.
    pub fn sockets(&self) -> u32 {
        self.level(Upgrade::Plug)
    }

    /// Multiplies the speed of whatever is plugged in.
    pub fn voltage(&self) -> f64 {
        self.total(Upgrade::Voltage)
    }

    /// What a surge multiplies pay by.
    pub fn surge(&self) -> f64 {
        self.total(Upgrade::Surge)
    }

    pub fn mines_skill(&self) -> mines::solver::Skill {
        mines::solver::Skill::at(self.level(Upgrade::MinesLogic))
    }

    pub fn merge_skill(&self) -> merge::bot::Skill {
        merge::bot::Skill::at(self.level(Upgrade::MergeLogic))
    }

    pub fn snake_skill(&self) -> snake::bot::Skill {
        snake::bot::Skill::at(self.level(Upgrade::SnakeLogic))
    }

    pub fn nonogram_skill(&self) -> nonogram::bot::Skill {
        nonogram::bot::Skill::at(self.level(Upgrade::NonogramLogic))
    }

    pub fn arrows_skill(&self) -> arrows::bot::Skill {
        arrows::bot::Skill::at(self.level(Upgrade::ArrowsLogic))
    }

    pub fn pipes_skill(&self) -> pipes::bot::Skill {
        pipes::bot::Skill::at(self.level(Upgrade::PipesLogic))
    }

    /// Sudoku bots learn from research, one technique after the other.
    pub fn sudoku_skill(&self) -> Technique {
        let techniques = [
            Upgrade::StudyLines,
            Upgrade::StudyPairs,
            Upgrade::StudyWings,
        ];
        Technique::at(
            techniques
                .map(|technique| self.level(technique))
                .iter()
                .sum(),
        )
    }
}

fn grid(level: u32) -> SudokuSize {
    let sizes = SudokuSize::ALL;
    sizes[(level as usize).min(sizes.len() - 1)]
}

/// The fastest speed that a snake can be set to.
fn fastest(level: u32) -> Speed {
    let speeds = Speed::ALL;
    speeds[(Speed::PLAIN as usize + level as usize).min(speeds.len() - 1)]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn everything_can_be_reached_and_costs_something() {
        for upgrade in Upgrade::ALL {
            let mut needed = Some(upgrade);
            for _ in 0..Upgrade::ALL.len() {
                needed = needed.and_then(Upgrade::needs);
            }
            assert_eq!(needed, None, "{upgrade:?} needs itself");
            if upgrade.terms().is_given() {
                assert_eq!(upgrade.price(0, 0, 0), None);
                continue;
            }
            assert_ne!(upgrade.price(0, 1, 0), Some(Stock::default()));
            let highest = upgrade.highest(0);
            let end = highest.unwrap_or(500);
            assert_eq!(upgrade.price(end, 0, 0).is_none(), highest.is_some());
            for level in 0..end {
                let effect = |level| Owned::effect(upgrade, level);
                assert!(effect(level + 1) > effect(level), "{upgrade:?} {level}");
            }
        }
    }
}
