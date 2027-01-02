// clippy.toml allows this in tests, but not in what they share.
#![allow(clippy::unwrap_used, clippy::expect_used)]

use engine::{
    arrows::{ArrowsMove, ArrowsSize},
    gallery::Set,
    game::{Action, Game, View},
    grid::Direction,
    hooks::{Hook, HookEffect, HookEvent},
    merge::MergeMove,
    mines::{Density, MinesMove, MinesSize},
    nonogram::{NonogramMove, NonogramSize},
    pipes::{PipesMove, PipesSize},
    save::{self, LoadError},
    shop::{GameId, Upgrade},
    snake::SnakeMove,
    sudoku::{SudokuMove, rules::SudokuSize, solver::Technique},
    tower::TowerMove,
    volume::Perk,
};
use serde_json::{Value, json};

/// A game in full swing: every desk open, and bots and tools at work.
fn played() -> Game {
    let mut game = Game::new(2026);
    game.advance(1e12);
    game.cheat(1e12);
    for level in 0..2 {
        while let Some(offer) = game
            .view()
            .offers
            .iter()
            .find(|offer| offer.level == level && offer.price.is_some())
        {
            game.act(Action::Buy(offer.upgrade)).unwrap();
        }
    }
    for action in [
        MinesMove::New {
            size: MinesSize::Medium,
            density: Density::Usual,
        },
        MinesMove::Dig { cell: 64 },
        MinesMove::Flag { cell: 2 },
    ] {
        game.act(Action::Mines(action)).unwrap();
    }
    game.act(Action::Merge(MergeMove::Slide {
        direction: Direction::Left,
    }))
    .or_else(|_| {
        game.act(Action::Merge(MergeMove::Slide {
            direction: Direction::Down,
        }))
    })
    .unwrap();
    game.act(Action::Tower(TowerMove::Carry { from: 0, to: 2 }))
        .unwrap();
    game.act(Action::Snake(SnakeMove::Turn {
        direction: Direction::Up,
    }))
    .unwrap();
    for second in 0..300 {
        game.advance(1e12 + f64::from(second) * 1000.0);
    }
    game
}

/// The start of the second volume, with every game open.
fn opened(twist: GameId) -> Game {
    let mut save: Value = serde_json::from_str(&save::write(&played()).unwrap()).unwrap();
    save["game"]["editions"]["acclaim"] = json!(u64::from(u32::MAX));
    let mut game = save::read(&save.to_string()).unwrap();
    game.act(Action::Volume {
        perk: Some(Perk::OpenDoors),
        twist: Some(twist),
    })
    .unwrap();
    game
}

/// The same with something going on in each game.
fn played_long() -> Game {
    let mut game = opened(GameId::Sudoku);
    game.cheat(1e30);
    for upgrade in Upgrade::ALL.repeat(3) {
        // Some have to wait for others.
        let _ = game.act(Action::Buy(upgrade));
    }
    game.act(Action::Sudoku(SudokuMove::New {
        size: SudokuSize::Large,
        grade: Technique::Pairs,
    }))
    .unwrap();
    game.act(Action::Pipes(PipesMove::New {
        size: PipesSize::Huge,
    }))
    .unwrap();
    let view = game.view();
    let (sudoku, pipes) = (view.sudoku.unwrap(), view.pipes.unwrap());
    let gap = sudoku.digits.iter().position(|&digit| digit == 0).unwrap();
    let dry = pipes.reach.iter().position(Option::is_none).unwrap();
    for action in [
        Action::Sudoku(SudokuMove::Cross {
            cell: gap,
            digit: 1,
        }),
        Action::Pipes(PipesMove::Loosen { cell: dry }),
        Action::Frame(Set::Odds),
        Action::Lay {
            game: GameId::Nonogram,
            at: Some(0),
        },
    ] {
        game.act(action.clone())
            .unwrap_or_else(|error| panic!("{action:?}: {error:?}"));
    }
    game.act(Action::Nonogram(NonogramMove::New {
        size: NonogramSize::Large,
    }))
    .unwrap();
    game.act(Action::Arrows(ArrowsMove::New {
        size: ArrowsSize::Large,
    }))
    .unwrap();
    let arrows = game.view().arrows.unwrap().arrows;
    let free = arrows.iter().find(|arrow| arrow.free == Some(true));
    let cell = free.unwrap().cells[0];
    game.act(Action::Arrows(ArrowsMove::Launch { cell }))
        .unwrap();
    for (at, event, effect) in [
        (0, HookEvent::Win, HookEffect::Solve),
        (2, HookEvent::Clock, HookEffect::Work),
    ] {
        let hook = Hook {
            event,
            from: GameId::Nonogram,
            effect,
            to: GameId::Tower,
            on: at == 0,
        };
        let hook = Some(hook);
        game.act(Action::Hook { at, hook }).unwrap();
    }
    let cell = game.view().nonogram.unwrap().cells.find('.').unwrap();
    game.act(Action::Nonogram(NonogramMove::Fill { cell }))
        .unwrap();
    for second in 400..430 {
        game.advance(1e12 + f64::from(second) * 1000.0);
    }
    game
}

/// The same with something else in the part about editions.
fn with_edition(game: &Game, key: &str, value: Value) -> Game {
    let mut save: Value = serde_json::from_str(&save::write(game).unwrap()).unwrap();
    save["game"]["editions"][key] = value;
    save::read(&save.to_string()).unwrap()
}

/// The seventh volume, in the middle of a lock, of a board against the last
/// edition, and of a field.
fn played_with_guests() -> Game {
    let mut game = played_long();
    let hire = |game: &mut Game| {
        game.cheat(1e40);
        for upgrade in Upgrade::ALL.repeat(3) {
            let _ = game.act(Action::Buy(upgrade));
        }
    };
    for (perk, twist) in [
        (Perk::Masters, GameId::Tower),
        (Perk::Keepsakes, GameId::Mines),
        (Perk::Guild, GameId::Merge),
        (Perk::InForm, GameId::Snake),
        (Perk::Renown, GameId::Pipes),
    ] {
        game = with_edition(&game, "acclaim", json!(1_000_000_000_000_u64));
        let (perk, twist) = (Some(perk), Some(twist));
        game.act(Action::Volume { perk, twist }).unwrap();
        hire(&mut game);
    }
    game = with_edition(&game, "lifetime", json!(1e20));
    game.act(Action::Publish).unwrap();
    hire(&mut game);
    // Their desks come once there are enough bots to win boards for a lock.
    game.advance(1e12 + 430_000.0);
    hire(&mut game);
    let is_busy = |view: &View| {
        let lock = view.password.as_ref();
        let board = view.reversi.as_ref();
        let field = view.life.as_ref();
        lock.is_some_and(|lock| !lock.guesses.is_empty() && lock.won.is_some())
            && board.is_some_and(|board| board.latest.is_some() && board.turn.is_some())
            && field.is_some_and(|field| field.step.is_some_and(|step| step < field.steps))
    };
    let mut second = 430;
    while !is_busy(&game.view()) {
        second += 1;
        assert!(second < 5000, "nobody is doing anything");
        game.advance(1e12 + f64::from(second) * 1000.0);
    }
    game
}

#[test]
fn a_loaded_game_is_the_same_and_goes_on_the_same_way() {
    for played in [played(), played_long(), played_with_guests()] {
        let mut original = save::read(&save::write(&played).unwrap()).unwrap();
        let mut loaded = save::read(&save::write(&original).unwrap()).unwrap();
        assert!(are_alike(&loaded, &original));
        for game in [&mut original, &mut loaded] {
            let size = MinesSize::Medium;
            game.act(Action::Mines(MinesMove::New {
                size,
                density: Density::Usual,
            }))
            .unwrap();
            game.act(Action::Mines(MinesMove::Dig { cell: 100 }))
                .unwrap();
            game.advance(1e12 + 440_000.0);
            game.advance(1e12 + 90_000_000.0);
        }
        assert!(are_alike(&loaded, &original));
    }
}

fn content(save: &str) -> Value {
    serde_json::from_str::<Value>(save).unwrap()["game"].take()
}

/// Whether `new` holds everything in `old`, perhaps with more besides.
fn keeps(new: &Value, old: &Value) -> bool {
    match (new, old) {
        (Value::Object(new), Value::Object(old)) => old
            .iter()
            .all(|(key, old)| new.get(key).is_some_and(|new| keeps(new, old))),
        (Value::Array(new), Value::Array(old)) => {
            new.len() >= old.len() && old.iter().zip(new).all(|(old, new)| keeps(new, old))
        }
        // The last digit of a large number may change on the way.
        (Value::Number(new), Value::Number(old)) if new.is_f64() && old.is_f64() => {
            let (new, old) = (new.as_f64().unwrap(), old.as_f64().unwrap());
            (new - old).abs() <= 1e-9 * old.abs()
        }
        _ => new == old,
    }
}

fn are_alike(a: &Game, b: &Game) -> bool {
    let (a, b) = (
        content(&save::write(a).unwrap()),
        content(&save::write(b).unwrap()),
    );
    keeps(&a, &b) && keeps(&b, &a)
}

/// Turns a game into a sample, which is not a save: the game refuses it, and
/// there is nothing in it to spend. So nobody skips ahead with these files.
fn sample(game: &Game) -> String {
    let mut save: Value = serde_json::from_str(&save::write(game).unwrap()).unwrap();
    for amount in save["game"]["stock"].as_object_mut().unwrap().values_mut() {
        let rich = amount.as_f64().unwrap();
        if rich >= 10.0 {
            *amount = json!(rich / 10_f64.powf(rich.log10().floor()));
        }
    }
    json!({ "version": save::VERSION, "sample": save["game"].take() }).to_string()
}

/// The save that a sample was made from, but for its riches.
fn from_sample(text: &str) -> String {
    let mut sample: Value = serde_json::from_str(text).unwrap();
    json!({ "version": sample["version"], "game": sample["sample"].take() }).to_string()
}

#[test]
fn nobody_skips_ahead_with_a_sample() {
    for file in std::fs::read_dir("tests/saves").unwrap() {
        let path = file.unwrap().path();
        let text = std::fs::read_to_string(&path).unwrap();
        let refused = matches!(save::read(&text), Err(LoadError::Damaged(_)));
        assert!(refused, "{path:?} is a save");
        let sample: Value = serde_json::from_str(&text).unwrap();
        let stock = sample["sample"]["stock"].as_object().unwrap();
        let is_poor = stock
            .values()
            .all(|amount| amount.as_f64().unwrap() <= 10.0);
        assert!(is_poor, "{path:?} has something to spend");
    }
}

/// Players have saves like these. If this fails, the format has changed, and
/// [`save`] says what to do about it. Never edit or replace the files.
#[test]
fn saves_of_this_version_still_load_and_lose_nothing() {
    for name in ["-new", "", "-opened", "-second-volume", "-guests"] {
        let path = format!("tests/saves/v{}{name}.json", save::VERSION);
        let old = from_sample(&std::fs::read_to_string(&path).unwrap());
        let game = save::read(&old).unwrap_or_else(|error| panic!("{path}: {error}"));
        let new = content(&save::write(&game).unwrap());
        let old = content(&old);
        assert!(keeps(&new, &old) && keeps(&old, &new), "{path}");
    }
}

#[test]
fn damaged_saves_are_refused_without_crashing() {
    let good = save::write(&played()).unwrap();
    let swap = |from: &str, to: &str| good.replacen(from, to, 1);
    let bad = [
        String::new(),
        "{}".into(),
        good[..good.len() / 2].into(),
        swap(&format!(r#""version":{}"#, save::VERSION), r#""version":0"#),
        swap(r#""width":10"#, r#""width":0"#),
        swap(r#""width":10"#, r#""width":200"#),
        swap(r#""size":"medium""#, r#""size":"small""#),
        swap(r#""mines":20"#, r#""mines":65535"#),
        swap(r#""mined":"0"#, r#""mined":""#),
        swap(r#""ore":"#, r#""ore":-"#),
        swap(r#""minesCrew":2"#, r#""minesCrew":9"#),
        swap(r#""mergeCrew":2"#, r#""mergeCrew":3"#),
        swap(r#""mergeDesk":1,"#, ""),
        swap(r#""turn":"#, r#""turn":-"#),
        swap(r#""side":5"#, r#""side":9"#),
        swap(r#""streak":0"#, r#""streak":99"#),
        swap(r#""talents":[]"#, r#""talents":["streak"]"#),
        swap(r#""disks":5"#, r#""disks":4"#),
        swap(r#""grip":3"#, r#""grip":0"#),
        swap(r#""veins":["#, r#""veins":[900,"#),
        swap(
            r#""past":[{"#,
            r#""past":[{"tiles":[],"combo":99,"paid":0.0},{"#,
        ),
        swap(r#""due":[0"#, r#""due":[7"#),
        swap(
            &format!(r#""news":{}"#, save::VERSION),
            &format!(r#""news":{}"#, save::VERSION + 1),
        ),
        swap(r#""pause":0.0"#, r#""pause":61.0"#),
        swap(
            r#""bindings":[]"#,
            &format!(r#""bindings":[["left","{}"]]"#, "x".repeat(65)),
        ),
        swap(
            r#""density":"usual","disks":5"#,
            r#""density":"usual","disks":200"#,
        ),
    ];
    for text in bad {
        assert_ne!(text, good, "the edit must change something");
        assert!(
            matches!(save::read(&text), Err(LoadError::Damaged(_))),
            "{text}"
        );
    }
}

#[test]
fn news_are_read_once() {
    let mut game = Game::new(2026);
    assert_eq!(game.view().news, save::VERSION, "a new player has none");
    let mut save: Value = serde_json::from_str(&save::write(&game).unwrap()).unwrap();
    save["game"]["news"] = json!(1);
    game = save::read(&save.to_string()).unwrap();
    assert_eq!(game.view().news, 1);
    for (read, news) in [(0, 1), (2, 2), (1, 2), (99, save::VERSION)] {
        game.act(Action::Read(read)).unwrap();
        assert_eq!(game.view().news, news);
    }
}

#[test]
fn saves_from_a_newer_game_are_recognised() {
    let text = save::write(&played()).unwrap().replace(
        &format!(r#""version":{}"#, save::VERSION),
        r#""version":99"#,
    );
    assert_eq!(save::read(&text), Err(LoadError::TooNew(99)));
}

#[test]
#[ignore = "writes the sample save for the current version, once, when the format changes"]
fn write_sample() {
    let write = |name: &str, game: &Game| {
        let path = format!("tests/saves/v{}{name}.json", save::VERSION);
        std::fs::write(path, sample(game) + "\n").unwrap();
    };
    write("-new", &Game::new(2026));
    write("", &played());
    write("-opened", &opened(GameId::Mines));
    write("-second-volume", &played_long());
    write("-guests", &played_with_guests());
}
