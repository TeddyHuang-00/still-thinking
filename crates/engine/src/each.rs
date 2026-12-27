//! One value for every game.

use std::ops::{Index, IndexMut};

use serde::{Deserialize, Serialize};

use crate::shop::GameId;

/// Saved as a list in the order of [`GameId`].
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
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
    pub const fn all(value: T) -> Self {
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
