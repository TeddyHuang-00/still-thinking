use engine::{
    game::{Action, Game},
    mines::{MinesMove, MinesSize},
    save::{self, LoadError},
};

fn played() -> Game {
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

#[test]
fn a_loaded_game_is_identical_and_continues_identically() {
    let mut original = played();
    let mut loaded = save::read(&save::write(&original)).unwrap();
    assert_eq!(loaded, original);
    for action in [
        MinesMove::New {
            size: MinesSize::Large,
        },
        MinesMove::Dig { cell: 100 },
    ] {
        original.act(Action::Mines(action)).unwrap();
        loaded.act(Action::Mines(action)).unwrap();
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
fn version_1_saves_keep_their_board() {
    let game = save::read(include_str!("saves/v1.json")).unwrap();
    assert_eq!(game.view(), played().view());
}

#[test]
fn damaged_saves_are_refused_without_crashing() {
    let good = save::write(&played());
    let bad = [
        String::new(),
        "{}".into(),
        good[..good.len() / 2].into(),
        good.replace(r#""version":1"#, r#""version":0"#),
        good.replace(r#""width":10"#, r#""width":0"#),
        good.replace(r#""width":10"#, r#""width":200"#),
        good.replace(r#""size":"medium""#, r#""size":"small""#),
        good.replace(r#""mines":20"#, r#""mines":65535"#),
        good.replacen("01", "0", 1),
        good.replacen("01", "11", 1),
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
    let text = save::write(&played()).replace(r#""version":1"#, r#""version":99"#);
    assert_eq!(save::read(&text), Err(LoadError::TooNew(99)));
}
