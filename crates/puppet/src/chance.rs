//! Small differences, so that nothing ever happens twice in the same way.

#[derive(Clone, Debug)]
pub struct Chance(u32);

impl Chance {
    pub const fn new(seed: u32) -> Self {
        // This kind of generator would be stuck at 0.
        Self(seed ^ 0x9e37_79b9 | 1)
    }

    /// From 0 up to 1
    pub fn roll(&mut self) -> f32 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 17;
        self.0 ^= self.0 << 5;
        (self.0 >> 8) as f32 / (1 << 24) as f32
    }

    pub fn between(&mut self, least: f32, most: f32) -> f32 {
        least + (most - least) * self.roll()
    }

    /// One of so many
    pub fn pick(&mut self, count: usize) -> usize {
        ((self.roll() * count as f32) as usize).min(count.saturating_sub(1))
    }

    /// -1 or 1
    pub fn side(&mut self) -> f32 {
        if self.roll() < 0.5 { -1.0 } else { 1.0 }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn covers_the_whole_range() {
        let mut chance = Chance::new(0);
        let rolls: Vec<_> = (0..1000).map(|_| chance.roll()).collect();
        assert!(rolls.iter().all(|roll| (0.0..1.0).contains(roll)));
        let sum: f32 = rolls.iter().sum();
        assert!((450.0..550.0).contains(&sum));
        assert!((0..100).all(|_| chance.pick(3) < 3));
    }
}
