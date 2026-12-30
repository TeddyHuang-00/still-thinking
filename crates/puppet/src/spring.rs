//! Springs, which can be sent somewhere else at any time and lose no speed.

/// Longer steps would let the stiffest springs overshoot, in seconds.
pub const STEP: f32 = 1.0 / 120.0;

#[derive(Clone, Copy, Debug)]
pub struct Spring {
    pub stiffness: f32,
    pub damping: f32,
    pub at: f32,
    pub speed: f32,
}

impl Spring {
    pub const fn new(stiffness: f32, damping: f32) -> Self {
        Self {
            stiffness,
            damping,
            at: 0.0,
            speed: 0.0,
        }
    }

    /// Goes on for at most one [`STEP`], and returns where it is now.
    pub fn to(&mut self, target: f32, seconds: f32) -> f32 {
        self.speed += (self.stiffness * (target - self.at) - self.damping * self.speed) * seconds;
        self.at += self.speed * seconds;
        self.at
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn arrives_and_stays() {
        let mut spring = Spring::new(1400.0, 66.0);
        for _ in 0..60 {
            spring.to(1.0, STEP);
        }
        assert!((spring.at - 1.0).abs() < 1e-3);
        assert!(spring.speed.abs() < 1e-2);
    }
}
