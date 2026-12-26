//! One value for every game.

use std::ops::{Index, IndexMut};

use serde::{Deserialize, Deserializer, Serialize};

use crate::shop::GameId;

/// Saved as a list in the order of [`GameId`]. Older saves know fewer games. The
/// rest start from their default.
#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[cfg_attr(feature = "ts", derive(tsify::Tsify))]
#[serde(transparent)]
pub struct Each<T>([T; GameId::ALL.len()]);

impl<T> Each<T> {
    pub fn new(value: impl FnMut(GameId) -> T) -> Self {
        Self(GameId::ALL.map(value))
    }

    pub fn iter(&self) -> impl Iterator<Item = &T> {
        self.0.iter()
    }

    pub fn iter_mut(&mut self) -> impl Iterator<Item = &mut T> {
        self.0.iter_mut()
    }
}

impl<T: Copy> Each<T> {
    pub fn all(value: T) -> Self {
        Self([value; GameId::ALL.len()])
    }

    #[must_use]
    pub fn map<U>(self, change: impl FnMut(T) -> U) -> Each<U> {
        Each(self.0.map(change))
    }
}

impl<T: Default> Default for Each<T> {
    fn default() -> Self {
        Self::new(|_| T::default())
    }
}

impl<T> Index<GameId> for Each<T> {
    type Output = T;

    fn index(&self, game: GameId) -> &T {
        &self.0[game as usize]
    }
}

impl<T> IndexMut<GameId> for Each<T> {
    fn index_mut(&mut self, game: GameId) -> &mut T {
        &mut self.0[game as usize]
    }
}

impl<'de, T: Default + Deserialize<'de>> Deserialize<'de> for Each<T> {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let mut saved = Vec::deserialize(deserializer)?.into_iter();
        Ok(Self::new(|_| saved.next().unwrap_or_default()))
    }
}

/// Reads switches that are on unless a save says otherwise.
pub fn on_by_default<'de, D: Deserializer<'de>>(deserializer: D) -> Result<Each<bool>, D::Error> {
    let saved = Each::<Option<bool>>::deserialize(deserializer)?;
    Ok(saved.map(|on| on.unwrap_or(true)))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn games_that_a_save_does_not_know_start_from_their_default() {
        let found: Each<f64> = serde_json::from_str("[1.5, 2.5]").unwrap();
        assert_eq!((found[GameId::Mines], found[GameId::Merge]), (1.5, 2.5));
        assert_eq!(found[GameId::Snake], 0.0);
        let text = serde_json::to_string(&found).unwrap();
        assert_eq!(serde_json::from_str::<Each<f64>>(&text).unwrap(), found);

        let mut reader = serde_json::Deserializer::from_str("[false, true]");
        let on = on_by_default(&mut reader).unwrap();
        assert_eq!((on[GameId::Mines], on[GameId::Snake]), (false, true));
    }
}
