//! Lips that move with the words that appear. There is no sound, so the shapes
//! only have to look right for somebody who reads along.

use crate::{
    dial::{Dial, Dials, Face},
    math::{mix, smooth},
    spring::Spring,
};

/// What a letter does to the mouth
#[derive(Clone, Copy, Debug, PartialEq)]
struct Sound {
    /// How far the mouth opens
    open: f32,
    round: bool,
    /// Whether both lips touch.
    closed: bool,
    lasts: f32,
    pause: Pause,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Pause {
    None,
    /// Between two words
    Word,
    /// Long enough to breathe
    Breath,
}

/// The seconds for a letter, and for a sign that stands for a whole syllable
const LETTER: f32 = 0.041;
const SYLLABLE: f32 = 0.102;

impl Sound {
    const fn vowel(open: f32, round: bool, lasts: f32) -> Self {
        Self {
            open,
            round,
            closed: false,
            lasts,
            pause: Pause::None,
        }
    }

    const fn pause(lasts: f32, pause: Pause) -> Self {
        Self {
            pause,
            ..Self::vowel(0.0, false, lasts)
        }
    }

    const fn lips(lasts: f32) -> Self {
        Self {
            closed: true,
            ..Self::vowel(0.0, false, lasts)
        }
    }

    fn of(letter: char) -> Self {
        match letter {
            '.' | '!' | '?' | '。' | '！' | '？' => Self::pause(0.24, Pause::Breath),
            ',' | ':' | ';' | '…' | '—' | '，' | '、' | '：' | '；' => {
                Self::pause(0.13, Pause::Breath)
            }
            'ぁ'..='ヺ' => Self::kana(letter),
            '가'..='힣' => Self::hangul(letter),
            '\u{2e80}'..='\u{9fff}' => Self::hanzi(letter),
            _ if letter.is_whitespace() => Self::pause(LETTER, Pause::Word),
            _ => Self::latin(letter),
        }
    }

    const fn latin(letter: char) -> Self {
        match letter.to_ascii_lowercase() {
            'm' | 'b' | 'p' => Self::lips(LETTER),
            'a' | 'e' | 'i' | 'á' | 'à' | 'â' | 'ä' | 'é' | 'è' | 'ê' | 'í' | 'î' | 'ï' | 'y' => {
                Self::vowel(0.96, false, LETTER)
            }
            'o' | 'u' | 'ó' | 'ô' | 'ö' | 'ú' | 'ù' | 'û' | 'ü' => {
                Self::vowel(0.96, true, LETTER)
            }
            _ => Self::vowel(0.28, false, LETTER),
        }
    }

    /// Five vowels in a fixed order, though not all rows are complete.
    fn kana(letter: char) -> Self {
        const ROWS: [(&str, f32, bool); 5] = [
            ("ぁあかがさざただなはばぱまゃやらわ", 0.93, false),
            ("ぃいきぎしじちぢにひびぴみりゐ", 0.42, false),
            ("ぅうくぐすずつづぬふぶぷむゅゆるゔ", 0.5, true),
            ("ぇえけげせぜてでねへべぺめれゑ", 0.7, false),
            ("ぉおこごそぞとどのほぼぽもょよろを", 0.64, true),
        ];
        let hiragana = if letter >= 'ァ' {
            char::from_u32(letter as u32 - 0x60).unwrap_or(letter)
        } else {
            letter
        };
        let row = ROWS.iter().find(|(row, ..)| row.contains(hiragana));
        row.map_or(Self::lips(SYLLABLE), |&(_, open, round)| {
            Self::vowel(open, round, SYLLABLE)
        })
    }

    /// Syllables are sorted by their letters: 21 vowels with 28 endings each.
    const fn hangul(letter: char) -> Self {
        let vowel = (letter as u32 - '가' as u32) / 28 % 21;
        match vowel {
            0..=3 => Self::vowel(0.93, false, SYLLABLE),
            4..=7 => Self::vowel(0.7, false, SYLLABLE),
            8..=17 => Self::vowel(0.6, true, SYLLABLE),
            _ => Self::vowel(0.42, false, SYLLABLE),
        }
    }

    /// Nothing tells how these sound, but each always looks the same.
    const fn hanzi(letter: char) -> Self {
        match (letter as u32).wrapping_mul(0x9e37_79b9) >> 29 {
            0 | 1 => Self::vowel(0.42, false, SYLLABLE),
            2..=4 => Self::vowel(0.64, true, SYLLABLE),
            _ => Self::vowel(0.93, false, SYLLABLE),
        }
    }
}

/// How long it takes to say something, in seconds
pub fn length(text: &str) -> f32 {
    text.chars().map(|letter| Sound::of(letter).lasts).sum()
}

#[derive(Clone, Debug)]
pub struct Speech {
    /// Each sound with its end, and how much of the text is there by then
    sounds: Vec<(Sound, f32, u32)>,
    current: usize,
    time: f32,
    lips: Spring,
    round: Spring,
    touch: Spring,
    jaw: Spring,
    /// Goes up at the first loud vowel after a pause.
    accent: Spring,
    accented: f32,
    next_accent: f32,
}

impl Speech {
    pub const fn silent() -> Self {
        Self {
            sounds: Vec::new(),
            current: 0,
            time: 0.0,
            lips: Spring::new(950.0, 44.0),
            round: Spring::new(440.0, 31.0),
            touch: Spring::new(800.0, 40.0),
            jaw: Spring::new(360.0, 31.0),
            accent: Spring::new(122.0, 15.0),
            accented: f32::NEG_INFINITY,
            next_accent: 0.0,
        }
    }

    /// Starts to say something, and returns how long it takes.
    pub fn say(&mut self, text: &str) {
        let (mut end, mut said) = (0.0, 0);
        self.sounds.clear();
        for letter in text.chars() {
            let sound = Sound::of(letter);
            end += sound.lasts;
            said += letter.len_utf16() as u32;
            self.sounds.push((sound, end, said));
        }
        self.current = 0;
        self.time = 0.0;
        self.accented = f32::NEG_INFINITY;
        self.next_accent = 0.0;
    }

    /// Seconds since the beginning
    pub const fn time(&self) -> f32 {
        self.time
    }

    pub fn lasts(&self) -> f32 {
        self.sounds.last().map_or(0.0, |&(_, end, _)| end)
    }

    /// How much of the text has been said, as JavaScript counts.
    pub fn said(&self) -> u32 {
        let current = self.sounds.get(self.current).or_else(|| self.sounds.last());
        current.map_or(0, |&(.., said)| said)
    }

    fn sound(&self) -> Option<(Sound, f32)> {
        let &(sound, end, _) = self.sounds.get(self.current)?;
        Some((sound, 1.0 - (end - self.time) / sound.lasts))
    }

    /// Turns the dials of the mouth, and returns how much a word is stressed.
    /// `tempo` is how fast somebody moves, not how fast they talk.
    pub fn step(&mut self, seconds: f32, tempo: f32, chance: f32, dials: &mut Dials) -> f32 {
        self.time += seconds;
        while (self.sounds.get(self.current)).is_some_and(|&(_, end, _)| end <= self.time) {
            self.current += 1;
        }
        let sound = self.sound();
        let mut target = 0.0;
        if let Some((sound, part)) = sound {
            let pulse = (std::f32::consts::PI * part).sin();
            let floor = if sound.lasts > 0.09 { 0.11 } else { 0.38 };
            target = match sound.pause {
                // A little breath
                Pause::Word => 0.095,
                _ => sound.open * mix(floor, 1.0, pulse),
            };
            if sound.open > 0.56 && self.time >= self.next_accent {
                self.accented = self.time;
                self.next_accent = self.time + (0.42 + 0.31 * chance) / tempo;
            } else if sound.pause == Pause::Breath {
                self.next_accent = self.time;
            }
        }
        let is = |yes: Option<bool>| if yes == Some(true) { 1.0 } else { 0.0 };
        // The gasp and the laugh are drawn with an open mouth, so it goes on
        // from there.
        let onset = smooth(0.6, 0.25, self.time);
        let (gasp, laugh) = (dials[Dial::MouthWow], dials[Dial::MouthLaugh]);
        let intake = onset * (0.57 * gasp + 0.51 * laugh);
        let lips = self.lips.to(target, seconds).clamp(0.0, 1.0);
        let round = is(sound.map(|(sound, _)| sound.round));
        let round = self.round.to(round, seconds).clamp(0.0, 1.0);
        let touch = is(sound.map(|(sound, _)| sound.closed));
        let open = lips.max(intake) * smooth(0.6, 0.0, self.touch.to(touch, seconds));
        let voice = smooth(0.0, 0.145, open);
        dials[Dial::Jaw] = self.jaw.to(target.max(intake), seconds).clamp(0.0, 1.0);
        dials[Dial::Open] = open;
        dials[Dial::Voice] = voice;
        dials[Dial::Round] = voice * round.max(onset * 0.85 * gasp);
        let since = self.time - self.accented;
        self.accent.to(smooth(0.18, 0.06, since), seconds)
    }
}

/// While somebody talks, only mouths that can close are used in between.
/// `lines` tells whether the mouth of a face is a line.
pub fn close(dials: &mut Dials, lines: impl Fn(Face) -> bool) {
    for face in Face::ALL {
        if lines(face) && face != Face::Laugh {
            continue;
        }
        let closed = match face {
            Face::Wow => Face::Calm,
            Face::Sad | Face::Pout => Face::Serious,
            _ => Face::Smile,
        };
        let choices = [closed, Face::Shy, Face::Serious];
        let instead = choices.into_iter().find(|&face| lines(face));
        let amount = std::mem::take(&mut dials[face.mouth()]);
        dials[instead.unwrap_or(Face::Serious).mouth()] += amount;
    }
    let silent = 1.0 - dials[Dial::Voice];
    for face in Face::ALL {
        dials[face.mouth()] *= silent;
    }
    // Closed mouths have curves of their own.
    dials[Dial::Smile] *= 1.0 - silent;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn letters_have_shapes() {
        assert!(Sound::of('b').closed);
        assert!(Sound::of('o').round);
        assert!(Sound::of('ん').closed);
        assert_eq!(Sound::of('カ'), Sound::of('か'));
        assert!(Sound::of('오').round);
        assert_eq!(Sound::of('아').open, 0.93);
        assert_eq!(Sound::of('。').pause, Pause::Breath);
        assert_eq!(Sound::of('ü'), Sound::of('u'));
    }

    #[test]
    fn a_line_is_said_from_beginning_to_end() {
        let text = "Oh, 你好🐳!";
        let mut speech = Speech::silent();
        speech.say(text);
        let lasts = speech.lasts();
        assert!((lasts - length(text)).abs() < 1e-6);
        assert_eq!(speech.said(), 1);
        let mut dials = Dials::default();
        let mut heard = 0.0_f32;
        let mut said = 0;
        for _ in 0..(lasts * 120.0) as usize + 2 {
            speech.step(1.0 / 120.0, 1.0, 0.5, &mut dials);
            heard = heard.max(dials[Dial::Voice]);
            assert!(speech.said() >= said);
            said = speech.said();
        }
        assert!(heard > 0.9);
        assert_eq!(said as usize, text.encode_utf16().count());
    }
}
