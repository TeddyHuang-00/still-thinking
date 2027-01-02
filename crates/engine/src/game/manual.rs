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
        feats::Feat,
        game::Action,
        save,
        shop::{SHORTEST, Upgrade},
        tower::{
            TowerMove,
            plan::{self, Carry},
        },
    };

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
