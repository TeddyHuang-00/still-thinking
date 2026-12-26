use engine::{
    game::{Action, Game},
    grid::Direction,
    merge::MergeMove,
    mines::{Density, MinesMove, MinesSize},
    power::Plug,
    save::{self, LoadError},
    shop::Upgrade,
    snake::SnakeMove,
    stock::Stock,
    tower::TowerMove,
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

fn sample(version: u32) -> String {
    std::fs::read_to_string(format!("tests/saves/v{version}.json")).unwrap()
}

#[test]
fn a_loaded_game_is_identical_and_continues_identically() {
    let mut original = save::read(&save::write(&played())).unwrap();
    let mut loaded = save::read(&save::write(&original)).unwrap();
    assert_eq!(loaded, original);
    for game in [&mut original, &mut loaded] {
        let size = MinesSize::Large;
        game.act(Action::Mines(MinesMove::New {
            size,
            density: Density::Usual,
        }))
        .unwrap();
        game.act(Action::Mines(MinesMove::Dig { cell: 100 }))
            .unwrap();
        game.advance(1e12 + 310_000.0);
        game.advance(1e12 + 90_000_000.0);
    }
    assert_eq!(loaded, original);
}

/// Never edit a file in `tests/saves`: each one stands for real players' saves.
#[test]
fn saves_from_every_version_still_load() {
    let mut versions = 0;
    for entry in std::fs::read_dir("tests/saves").unwrap() {
        let path = entry.unwrap().path();
        let text = std::fs::read_to_string(&path).unwrap();
        save::read(&text).unwrap_or_else(|error| panic!("{}: {error}", path.display()));
        versions += 1;
    }
    assert_eq!(
        versions,
        save::VERSION,
        "add a sample save for each version"
    );
}

#[test]
fn version_1_saves_keep_their_board_and_start_the_economy() {
    let view = save::read(&sample(1)).unwrap().view();
    assert_eq!((view.mines.size, view.mines.number), (MinesSize::Medium, 2));
    assert_eq!(view.mines.flags, 1);
    assert!(view.mines.cells.contains('0'), "part of it is open");
    assert_eq!(view.stock, Stock::default());
}

#[test]
fn version_2_saves_keep_what_they_had_and_get_the_tools_it_needs() {
    let view = save::read(&sample(2)).unwrap().view();
    assert!(view.stock.ore > 1e8 && view.stock.alloy > 1e8);
    assert_eq!(view.crews.boards.merge.len(), 2);
    assert_eq!(view.mines.size, MinesSize::Medium);
    let level = |upgrade| {
        let found = view.offers.iter().find(|offer| offer.upgrade == upgrade);
        found.map(|offer| offer.level)
    };
    assert_eq!(level(Upgrade::MinesPlots), Some(2));
    assert_eq!(level(Upgrade::MinesChain), Some(1), "larger boards need it");
    assert_eq!(level(Upgrade::MinesFuse), Some(0));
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
        _ => new == old,
    }
}

#[test]
fn version_3_saves_keep_everything() {
    let game = save::read(&sample(3)).unwrap();
    let content = |text: &str| serde_json::from_str::<Value>(text).unwrap()["game"].take();
    assert!(keeps(&content(&save::write(&game)), &content(&sample(3))));
    assert_eq!(game.view().snake, None, "it has to be earned first");
}

#[test]
fn a_surge_from_before_each_game_had_its_own_is_over() {
    let mut save: Value = serde_json::from_str(&save::write(&played())).unwrap();
    save["game"]["power"] = json!({ "plugged": ["merge"], "surge": 30.0 });
    let power = save::read(&save.to_string()).unwrap().view().power.unwrap();
    let merge = Plug::ALL.map(|plug| plug == Plug::Merge);
    assert_eq!(power.plugged, merge);
    let running = power.surge.unwrap().running;
    assert!(running.iter().all(|surge| surge.left == 0.0));
}

#[test]
fn damaged_saves_are_refused_without_crashing() {
    let good = save::write(&played());
    let swap = |from: &str, to: &str| good.replacen(from, to, 1);
    let bad = [
        String::new(),
        "{}".into(),
        good[..good.len() / 2].into(),
        swap(r#""version":4"#, r#""version":0"#),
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
fn saves_from_a_newer_game_are_recognised() {
    let text = save::write(&played()).replace(r#""version":4"#, r#""version":99"#);
    assert_eq!(save::read(&text), Err(LoadError::TooNew(99)));
}

#[test]
#[ignore = "writes the sample save for the current version, once, when the format changes"]
fn write_sample() {
    let path = format!("tests/saves/v{}.json", save::VERSION);
    std::fs::write(path, save::write(&played()) + "\n").unwrap();
}
