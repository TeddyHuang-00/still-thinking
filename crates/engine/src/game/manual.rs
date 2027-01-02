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
