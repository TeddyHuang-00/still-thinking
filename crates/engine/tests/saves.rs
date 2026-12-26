use engine::{
    game::{Action, Game},
    merge::{MergeMove, slide::Direction},
    mines::{MinesMove, MinesSize},
    save::{self, LoadError},
    stock::Stock,
    tower::TowerMove,
};

/// The game that version 1 saves were made from.
fn first_milestone() -> Game {
    let mut game = Game::new(2026);
    let moves = [
        MinesMove::New {
            size: MinesSize::Medium,
        },
        MinesMove::Dig { cell: 64 },
        MinesMove::Flag { cell: 2 },
    ];
    for action in moves {
        game.act(Action::Mines(action)).unwrap();
    }
    game
}

/// A game in full swing: every desk open, bots at work and an edition behind it.
fn played() -> Game {
    let mut game = first_milestone();
    game.advance(1e12);
    game.cheat(1e9);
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
        game.act(Action::Mines(MinesMove::New { size })).unwrap();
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
    let game = save::read(&sample(1)).unwrap();
    assert_eq!(game.view().mines, first_milestone().view().mines);
    assert_eq!(game.view().stock, Stock::default());
}

#[test]
fn version_2_saves_keep_everything() {
    let game = save::read(&sample(2)).unwrap();
    // Compared as text because Minesweeper bots start new boards after loading.
    assert_eq!(save::write(&game), save::write(&played()));
}

#[test]
fn damaged_saves_are_refused_without_crashing() {
    let good = save::write(&played());
    let swap = |from: &str, to: &str| good.replacen(from, to, 1);
    let bad = [
        String::new(),
        "{}".into(),
        good[..good.len() / 2].into(),
        swap(r#""version":2"#, r#""version":0"#),
        swap(r#""width":10"#, r#""width":0"#),
        swap(r#""width":10"#, r#""width":200"#),
        swap(r#""size":"medium""#, r#""size":"small""#),
        swap(r#""mines":20"#, r#""mines":65535"#),
        swap("01", "0"),
        swap(r#""ore":"#, r#""ore":-"#),
        swap(r#""minesCrew":2"#, r#""minesCrew":9"#),
        swap(r#""mergeCrew":2"#, r#""mergeCrew":3"#),
        swap(r#""mergeDesk":1,"#, ""),
        swap(r#""turn":"#, r#""turn":-"#),
        swap(r#""side":5"#, r#""side":9"#),
        swap(r#""streak":0"#, r#""streak":99"#),
        swap(r#""talents":[]"#, r#""talents":["streak"]"#),
        swap(r#""disks":5"#, r#""disks":4"#),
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
    let text = save::write(&played()).replace(r#""version":2"#, r#""version":99"#);
    assert_eq!(save::read(&text), Err(LoadError::TooNew(99)));
}

#[test]
#[ignore = "writes the sample save for the current version, once, when the format changes"]
fn write_sample() {
    let path = format!("tests/saves/v{}.json", save::VERSION);
    std::fs::write(path, save::write(&played()) + "\n").unwrap();
}
