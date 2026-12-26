//! A yes-or-no value for every cell of a grid.

use std::ops::{Deref, DerefMut};

use serde::{Deserialize, Deserializer, Serialize, Serializer, de::Error};

/// Saved as a string of `0` and `1`, which keeps save files small and readable.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Cells(Vec<bool>);

impl Cells {
    pub fn new(len: usize) -> Self {
        Self(vec![false; len])
    }

    pub fn count(&self) -> usize {
        self.0.iter().filter(|&&set| set).count()
    }
}

impl From<Vec<bool>> for Cells {
    fn from(cells: Vec<bool>) -> Self {
        Self(cells)
    }
}

impl Deref for Cells {
    type Target = [bool];

    fn deref(&self) -> &[bool] {
        &self.0
    }
}

impl DerefMut for Cells {
    fn deref_mut(&mut self) -> &mut [bool] {
        &mut self.0
    }
}

impl Serialize for Cells {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let text: String = self.0.iter().map(|&c| if c { '1' } else { '0' }).collect();
        serializer.serialize_str(&text)
    }
}

impl<'de> Deserialize<'de> for Cells {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let text = String::deserialize(deserializer)?;
        text.chars()
            .map(|c| match c {
                '0' => Ok(false),
                '1' => Ok(true),
                other => Err(D::Error::custom(format!("unexpected cell {other:?}"))),
            })
            .collect::<Result<_, _>>()
            .map(Self)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cells_survive_saving() {
        let cells = Cells::from(vec![true, false, true]);
        let text = serde_json::to_string(&cells).unwrap();
        assert_eq!(text, r#""101""#);
        assert_eq!(serde_json::from_str::<Cells>(&text).unwrap(), cells);
        assert!(serde_json::from_str::<Cells>(r#""1x""#).is_err());
    }
}
