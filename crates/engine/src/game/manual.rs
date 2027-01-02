//! No help follows the visible desk. Leaving it resumes the normal helpers.

use super::{Game, GameId, MoveError, PlayerBoard};

impl Game {
    pub(super) fn playing_manually(&self, board: PlayerBoard) -> bool {
        !self.away
            && self.active == Some(board)
            && match board {
                PlayerBoard::Game(game) => self.controls.no_help.games[game],
                PlayerBoard::Password => self.controls.no_help.password,
                PlayerBoard::Reversi => self.controls.no_help.reversi,
                PlayerBoard::Life => self.controls.no_help.life,
            }
    }

    pub(super) fn manual(&self, game: GameId) -> bool {
        self.playing_manually(PlayerBoard::Game(game))
    }

    pub(super) fn attend(&mut self, board: Option<PlayerBoard>) {
        self.active = board;
        if self.manual(GameId::Tower) {
            self.tower.separate_disks();
        } else {
            // Even a brief look at another game ends a hand-only attempt.
            self.tower.solo = false;
        }
    }

    pub(super) fn set_no_help(&mut self, board: PlayerBoard, on: bool) -> Result<(), MoveError> {
        if self.active != Some(board) {
            return Err(MoveError::NotNow);
        }
        match board {
            PlayerBoard::Game(game) => {
                if !self.owned.is_open(game) {
                    return Err(MoveError::NotNow);
                }
                if self.controls.no_help.games[game] == on {
                    return Ok(());
                }
                self.controls.no_help.games[game] = on;
                self.helpers.due[game] = 0.0;
                if game == GameId::Tower {
                    if on {
                        // The page confirms this before the switch is sent.
                        self.set_up(self.next_boards().disks);
                    } else {
                        self.tower.solo = false;
                    }
                }
            }
            PlayerBoard::Password => self.controls.no_help.password = on,
            PlayerBoard::Reversi => self.controls.no_help.reversi = on,
            PlayerBoard::Life => self.controls.no_help.life = on,
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        arrows::ArrowsMove,
        feats::Feat,
        game::Action,
        merge::MergeMove,
        mines::{MinesMove, board::MinesStatus},
        nonogram::NonogramMove,
        pipes::PipesMove,
        save,
        shop::{SHORTEST, Upgrade},
        snake::{SnakeMove, SnakeStatus},
        sudoku::SudokuMove,
        tower::{
            TowerMove,
            plan::{self, Carry},
        },
    };

    fn equipped() -> Game {
        let mut game = Game::new(4);
        game.editions.number = 30;
        game.refit(|game| {
            for upgrade in Upgrade::ALL {
                game.owned.raise(upgrade, 1);
            }
            game.hire();
        });
        game.cheat(1e10);
        game
    }

    #[test]
    fn no_help_hides_tools_and_refuses_them_without_spending_a_charge() {
        let mut game = equipped();
        for (id, action) in [
            (GameId::Mines, Action::Mines(MinesMove::Blast { cell: 0 })),
            (GameId::Merge, Action::Merge(MergeMove::Smash { cell: 0 })),
            (
                GameId::Sudoku,
                Action::Sudoku(SudokuMove::Stamp { digit: 1 }),
            ),
            (GameId::Pipes, Action::Pipes(PipesMove::Loosen { cell: 0 })),
            (
                GameId::Nonogram,
                Action::Nonogram(NonogramMove::Roll { line: 0 }),
            ),
            (
                GameId::Arrows,
                Action::Arrows(ArrowsMove::Force { cell: 0 }),
            ),
        ] {
            let board = PlayerBoard::Game(id);
            game.attend(Some(board));
            game.start_over(id);
            let before = game.clone();
            game.set_no_help(board, true).unwrap();
            assert_eq!(game.act(action), Err(MoveError::NotNow));
            match id {
                GameId::Mines => {
                    let view = game.mines_desk();
                    assert_eq!(view.veins, [] as [usize; 0]);
                    assert_eq!((view.fuses, view.blasts), (0, 0));
                }
                GameId::Merge => {
                    let view = game.merge_desk().unwrap().board;
                    assert_eq!((view.undos, view.rescues, view.hammers), (0, 0, 0));
                }
                GameId::Sudoku => {
                    let view = game.sudoku_desk().unwrap();
                    assert!(view.marks.is_none());
                    assert_eq!((view.stamps, view.erasers), (0, 0));
                }
                GameId::Pipes => {
                    let view = game.pipes_desk().unwrap();
                    assert!(!view.both_ways);
                    assert_eq!((view.rubber, view.patches), (0, 0));
                }
                GameId::Nonogram => {
                    let view = game.nonogram_desk().unwrap();
                    assert_eq!((view.rollers, view.erasers), (0, 0));
                }
                GameId::Arrows => {
                    let view = game.arrows_desk().unwrap();
                    assert!(
                        view.arrows
                            .iter()
                            .all(|arrow| arrow.free.is_none() && !arrow.link)
                    );
                    assert_eq!((view.grace, view.force), (0, 0));
                }
                _ => unreachable!(),
            }
            game.set_no_help(board, false).unwrap();
            assert_eq!(game, before);
        }
    }

    #[test]
    fn no_help_allows_real_mistakes_even_when_there_are_safety_nets() {
        let mut game = equipped();
        let mines = PlayerBoard::Game(GameId::Mines);
        game.attend(Some(mines));
        game.set_no_help(mines, true).unwrap();
        game.start_over(GameId::Mines);
        assert_eq!(game.mines_desk().status, MinesStatus::Fresh);
        game.act(Action::Mines(MinesMove::Dig { cell: 0 })).unwrap();
        let mine = (0..64).find(|&cell| game.mines.is_mine(cell)).unwrap();
        game.act(Action::Mines(MinesMove::Dig { cell: mine }))
            .unwrap();
        assert_eq!(game.mines_desk().status, MinesStatus::Lost);
        game.attend(None);
        assert!(game.mines_desk().fuses > 0);

        let snake = PlayerBoard::Game(GameId::Snake);
        game.attend(Some(snake));
        game.set_no_help(snake, true).unwrap();
        game.act(Action::Snake(SnakeMove::New)).unwrap();
        let start = game.snake_desk().unwrap().board;
        assert!(!start.open);
        assert_eq!((start.brakes, start.skins, start.food.len()), (0, 0, 1));
        game.act(Action::Snake(SnakeMove::Turn {
            direction: start.heading,
        }))
        .unwrap();
        game.play_on(15.0);
        assert_eq!(game.snake.status, SnakeStatus::Crashed);
        game.attend(None);
        let after = game.snake_desk().unwrap().board;
        assert!(after.brakes > 0 && after.skins > 0);
    }

    const TOWER: PlayerBoard = PlayerBoard::Game(GameId::Tower);

    fn tower(disks: u8, pegs: u8) -> Game {
        let mut game = Game::new(7);
        game.owned.add(Upgrade::TowerGrip);
        if pegs == 4 {
            game.owned.add(Upgrade::TowerPeg);
        }
        game.owned
            .raise(Upgrade::TowerDisks, u32::from(disks - SHORTEST));
        game.owned.fill_gaps();
        game.hire();
        game.attend(Some(TOWER));
        game.set_no_help(TOWER, true).unwrap();
        game.act(Action::Tower(TowerMove::New { disks })).unwrap();
        game
    }

    fn carry(game: &mut Game, Carry { from, to }: Carry) {
        game.act(Action::Tower(TowerMove::Carry { from, to }))
            .unwrap();
    }

    #[test]
    fn a_solo_tower_uses_the_minimum_for_its_actual_pegs_not_the_move_counter() {
        for (disks, pegs, minimum, earns) in [
            (6, 3, 63, false),
            (7, 3, 127, true),
            (13, 4, 97, false),
            (14, 4, 113, true),
            (16, 4, 161, true),
        ] {
            let mut game = tower(disks, pegs);
            assert_eq!(game.tower.tower.fewest_moves(), minimum);
            assert!(game.act(Action::Achieve(Feat::SoloTower)).is_err());
            // The pegs are shuffled. Play the solution through the same
            // action a click sends, with a detour long enough to go over 100.
            let at: Vec<_> = (0..pegs)
                .map(|peg| {
                    (0..pegs)
                        .find(|&from| game.tower.meant(Carry { from, to: 0 }).unwrap().from == peg)
                        .unwrap()
                })
                .collect();
            for _ in 0..20 {
                carry(
                    &mut game,
                    Carry {
                        from: at[0],
                        to: at[1],
                    },
                );
                carry(
                    &mut game,
                    Carry {
                        from: at[1],
                        to: at[0],
                    },
                );
            }
            for (i, step) in plan::quickest(disks, pegs).iter().enumerate() {
                if i == 50 {
                    game = save::read(&save::write(&game).unwrap()).unwrap();
                    game.attend(Some(TOWER));
                }
                carry(
                    &mut game,
                    Carry {
                        from: at[usize::from(step.from)],
                        to: at[usize::from(step.to)],
                    },
                );
            }
            assert!(game.tower.tower.is_done());
            assert_eq!(game.tower.tower.moves, minimum + 40);
            assert_eq!(
                game.feats.has(Feat::SoloTower),
                earns,
                "{disks} disks, {pegs} pegs"
            );
            assert!(game.is_valid());
        }
    }

    #[test]
    fn leaving_the_tower_even_for_a_moment_ends_the_attempt() {
        for leave in [
            None,
            Some(PlayerBoard::Reversi),
            Some(PlayerBoard::Game(GameId::Mines)),
            Some(TOWER),
        ] {
            let mut game = tower(7, 3);
            for _ in 0..126 {
                let step = game.tower.hint().unwrap();
                carry(&mut game, step);
            }
            if leave == Some(TOWER) {
                game.set_no_help(TOWER, false).unwrap();
            } else {
                game.attend(leave);
                game.attend(Some(TOWER));
            }
            let last = game.tower.hint().unwrap();
            carry(&mut game, last);
            assert!(game.tower.tower.is_done());
            assert!(!game.feats.has(Feat::SoloTower));
        }
    }
}
