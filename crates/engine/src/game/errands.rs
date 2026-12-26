//! Purchases that happen by themselves: old tools, the queue and the foreman.

use super::{Game, MoveError};
use crate::{build::Talent, shop::Upgrade};

/// The foreman may spend this share of what is in stock on one thing.
const PETTY: f64 = 0.1;

impl Game {
    /// Puts something on the queue. Each upgrade can be there once, for its next
    /// level.
    pub(super) fn enqueue(&mut self, upgrade: Upgrade) -> Result<(), MoveError> {
        let room = self.queue.len() < self.owned.slots();
        if !room || !self.is_for_sale(upgrade) || self.queue.contains(&upgrade) {
            return Err(MoveError::NotNow);
        }
        self.queue.push(upgrade);
        Ok(())
    }

    pub(super) fn dequeue(&mut self, upgrade: Upgrade) {
        self.queue.retain(|&queued| queued != upgrade);
    }

    fn is_for_sale(&self, upgrade: Upgrade) -> bool {
        self.owned.is_on_offer(upgrade, self.editions.number) && self.price(upgrade).is_some()
    }

    pub(super) fn is_queue_valid(&self) -> bool {
        let queue = &self.queue;
        queue.len() <= self.owned.slots()
            && queue.iter().all(|&upgrade| self.is_for_sale(upgrade))
            && (1..queue.len()).all(|at| !queue[..at].contains(&queue[at]))
    }

    /// Buys all that needs no player, and returns it.
    pub(super) fn run_errands(&mut self) -> Vec<Upgrade> {
        let mut bought = vec![];
        while let Some(upgrade) = self
            .old_habit()
            .or_else(|| self.next_queued())
            .or_else(|| self.petty())
        {
            if self.buy(upgrade).is_err() {
                break;
            }
            bought.push(upgrade);
        }
        bought
    }

    /// A tool from an earlier edition that can come back.
    fn old_habit(&self) -> Option<Upgrade> {
        if !self.owned.has(Upgrade::Habits) {
            return None;
        }
        self.editions
            .known
            .iter()
            .filter(|&(&upgrade, &level)| self.owned.level(upgrade) < level)
            .map(|(&upgrade, _)| upgrade)
            .find(|&upgrade| self.is_for_sale(upgrade) && self.can_afford(upgrade, 1.0))
    }

    /// The first in the queue that there is enough for. Nothing jumps ahead of what
    /// waits for the same resource.
    fn next_queued(&self) -> Option<Upgrade> {
        let is_first = |at: usize| {
            let price = self.price(self.queue[at]);
            !self.queue[..at].iter().any(|&ahead| {
                let ahead = self.price(ahead);
                price
                    .zip(ahead)
                    .is_some_and(|(price, ahead)| price.shares_with(ahead))
            })
        };
        (0..self.queue.len())
            .filter(|&at| is_first(at))
            .map(|at| self.queue[at])
            .find(|&upgrade| self.can_afford(upgrade, 1.0))
    }

    /// Whatever only raises a number and costs little.
    fn petty(&self) -> Option<Upgrade> {
        if !self.build.has(Talent::Foreman) {
            return None;
        }
        Upgrade::ALL.into_iter().find(|&upgrade| {
            !upgrade.terms().tool && self.is_for_sale(upgrade) && self.can_afford(upgrade, PETTY)
        })
    }

    /// Whether a share of the stock is enough for the next level.
    fn can_afford(&self, upgrade: Upgrade, share: f64) -> bool {
        let price = self.price(upgrade);
        price.is_some_and(|price| (self.stock * share).covers(price))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{game::Action, stock::Stock};

    const HOUR: f64 = 3600.0;

    fn queue(game: &mut Game, upgrade: Upgrade) -> Result<(), MoveError> {
        game.act(Action::Queue { upgrade, on: true })
    }

    /// A game with two bots, a queue of some length, and nothing in stock.
    fn queueing(slots: u32) -> Game {
        let mut game = Game::new(1);
        game.cheat(1e12);
        for upgrade in [
            Upgrade::MinesChord,
            Upgrade::MinesCrew,
            Upgrade::MinesCrew,
            Upgrade::MergeDesk,
            Upgrade::MergeCrew,
            Upgrade::TowerDesk,
            Upgrade::Nights,
        ] {
            game.act(Action::Buy(upgrade)).unwrap();
        }
        for _ in 0..slots {
            game.act(Action::Buy(Upgrade::Queue)).unwrap();
        }
        game.stock = Stock::default();
        game
    }

    #[test]
    fn the_queue_buys_in_order_and_also_while_away() {
        let mut game = queueing(2);
        let (first, second) = (Upgrade::MinesPace, Upgrade::MinesFlags);
        queue(&mut game, first).unwrap();
        queue(&mut game, second).unwrap();
        assert_eq!(
            queue(&mut game, Upgrade::MinesYield),
            Err(MoveError::NotNow)
        );
        assert!(game.is_valid());
        // Enough for either. The later one waits its turn.
        game.stock = Stock::ore(game.price(first).unwrap().ore);
        assert_eq!(game.run_errands(), [first]);
        assert_eq!(game.queue, [second]);
        let absence = game.rest(8.0 * HOUR);
        assert_eq!(absence.bought, [second]);
        assert!(game.owned.has(second));
    }

    #[test]
    fn what_needs_something_else_does_not_wait() {
        let mut game = queueing(2);
        let (ore, alloy) = (Upgrade::MinesPlots, Upgrade::MergeYield);
        game.owned.add(Upgrade::MinesFlags);
        game.owned.add(Upgrade::MinesChain);
        queue(&mut game, ore).unwrap();
        queue(&mut game, alloy).unwrap();
        game.stock = Stock::alloy(1e6);
        assert_eq!(game.run_errands(), [alloy]);
        assert_eq!(game.queue, [ore]);
    }

    #[test]
    fn buying_by_hand_takes_it_off_the_queue() {
        let mut game = queueing(1);
        queue(&mut game, Upgrade::MinesYield).unwrap();
        game.stock = Stock::ore(1e6);
        game.act(Action::Buy(Upgrade::MinesYield)).unwrap();
        assert_eq!(game.queue, vec![]);
    }

    #[test]
    fn old_tools_come_back_by_themselves() {
        let mut game = Game::new(1);
        game.editions.number = 3;
        game.cheat(1e9);
        for upgrade in [
            Upgrade::Habits,
            Upgrade::MinesChord,
            Upgrade::MinesFlags,
            Upgrade::MinesCrew,
        ] {
            game.act(Action::Buy(upgrade)).unwrap();
        }
        game.editions.lifetime = 1e12;
        game.act(Action::Publish).unwrap();
        assert!(game.owned.has(Upgrade::Habits), "habits outlast editions");
        assert!(game.is_valid());
        assert_eq!(game.run_errands(), []);
        game.stock = Stock::ore(300.0);
        assert_eq!(
            game.run_errands(),
            [Upgrade::MinesChord, Upgrade::MinesFlags]
        );
        assert!(!game.owned.has(Upgrade::MinesYield));
    }

    #[test]
    fn the_foreman_buys_numbers_but_never_tools_or_dear_things() {
        let mut game = Game::new(1);
        game.cheat(1e5);
        for upgrade in [Upgrade::MinesChord, Upgrade::MinesCrew] {
            game.act(Action::Buy(upgrade)).unwrap();
        }
        game.build.talents.extend(&Talent::ALL[5..9]);
        game.editions.acclaim = 2000;
        assert!(game.is_valid());
        game.stock = Stock::ore(1e5);
        let bought = game.run_errands();
        assert!(game.stock.ore > 5e4, "{:?}", game.stock);
        assert!(game.owned.level(Upgrade::MinesYield) > 3);
        assert!(bought.iter().all(|upgrade| !upgrade.terms().tool));
        let price = game.price(Upgrade::MinesYield).unwrap();
        assert!(price.ore > PETTY * game.stock.ore);
    }
}
