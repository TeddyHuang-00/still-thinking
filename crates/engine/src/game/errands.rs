//! Purchases that happen by themselves: old tools, the queue and the foreman.

use super::{Game, MoveError};
use crate::{build::Talent, shop::Upgrade, stock::Stock};

/// The foreman may spend this share of what is in stock on one thing.
const PETTY: f64 = 0.1;

impl Game {
    /// Puts something on the queue. Tools leave it when they are bought. What only
    /// raises a number stays, to be bought again and again.
    pub(super) fn enqueue(&mut self, upgrade: Upgrade) -> Result<(), MoveError> {
        let room = self.queue.len() < self.owned.slots();
        if !room || !self.is_for_sale(upgrade) || self.queue.contains(&upgrade) {
            return Err(MoveError::NotNow);
        }
        self.queue.push(upgrade);
        Ok(())
    }

    /// Clears what a purchase has settled.
    pub(super) fn cross_off(&mut self, upgrade: Upgrade) {
        if upgrade.terms().tool || !self.is_for_sale(upgrade) {
            self.dequeue(upgrade);
        }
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

    /// The cheapest thing in the queue, as long as there is enough for it.
    fn next_queued(&self) -> Option<Upgrade> {
        let affordable = self.queue.iter().copied();
        let affordable = affordable.filter(|&upgrade| self.can_afford(upgrade, 1.0));
        let price = |upgrade| self.price(upgrade).map_or(0.0, Stock::value);
        affordable.min_by(|&a, &b| price(a).total_cmp(&price(b)))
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

    /// A game with two bots, a queue of some level, and nothing in stock.
    fn queueing(level: u32) -> Game {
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
        for _ in 0..level {
            game.act(Action::Buy(Upgrade::Queue)).unwrap();
        }
        game.stock = Stock::default();
        game
    }

    #[test]
    fn the_queue_buys_the_cheapest_first_and_also_while_away() {
        let mut game = queueing(1);
        game.owned.add(Upgrade::MinesFlags);
        game.owned.add(Upgrade::MinesChain);
        let (dear, cheap) = (Upgrade::MinesPlots, Upgrade::MinesPace);
        queue(&mut game, dear).unwrap();
        queue(&mut game, cheap).unwrap();
        let full = queue(&mut game, Upgrade::MinesYield);
        assert_eq!(full, Err(MoveError::NotNow));
        assert!(game.is_valid());
        game.stock = Stock::ore(game.price(cheap).unwrap().ore);
        assert_eq!(game.run_errands(), [cheap]);
        // A number can always be higher, but a tool is bought once.
        assert_eq!(game.queue, [dear, cheap]);
        let nights = (0..10).flat_map(|_| game.rest(8.0 * HOUR).bought);
        let bought: Vec<Upgrade> = nights.collect();
        assert!(bought.iter().filter(|&&upgrade| upgrade == cheap).count() > 1);
        assert!(!game.queue.contains(&dear));
        assert!(game.is_valid());
    }

    #[test]
    fn what_is_complete_leaves_the_queue() {
        let mut game = queueing(1);
        queue(&mut game, Upgrade::Nights).unwrap();
        game.stock = Stock::hours(1e12);
        assert_eq!(game.run_errands(), [Upgrade::Nights; 3]);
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
        game.build.talents.extend(&Talent::ALL[5..8]);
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
