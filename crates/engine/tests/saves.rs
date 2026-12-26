use engine::{
    gallery::{Set, SetView},
    game::{Action, Game},
    grid::Direction,
    merge::MergeMove,
    mines::{Density, MinesMove, MinesSize},
    nonogram::{NonogramMove, NonogramSize},
    pipes::PipesMove,
    power::Plug,
    save::{self, LoadError},
    shop::{GameId, Upgrade},
    snake::SnakeMove,
    stock::Stock,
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

/// The same in the second volume, with every game open and something going on in
/// each of them.
fn played_long() -> Game {
    let mut save: Value = serde_json::from_str(&save::write(&played())).unwrap();
    save["game"]["editions"]["acclaim"] = json!(u64::from(u32::MAX));
    let mut game = save::read(&save.to_string()).unwrap();
    let volume = |perk, twist| Action::Volume {
        perk: Some(perk),
        twist,
    };
    game.act(volume(Perk::OpenDoors, GameId::Sudoku)).unwrap();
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
        Action::Nonogram(NonogramMove::New {
            size: NonogramSize::Small,
        }),
        Action::Nonogram(NonogramMove::Fill { cell: 12 }),
        Action::Lay {
            game: GameId::Nonogram,
            at: Some(0),
        },
    ] {
        game.act(action)
            .unwrap_or_else(|error| panic!("{action:?}: {error:?}"));
    }
    for second in 400..430 {
        game.advance(1e12 + f64::from(second) * 1000.0);
    }
    game
}

fn sample(name: &str) -> String {
    std::fs::read_to_string(format!("tests/saves/{name}.json")).unwrap()
}

#[test]
fn a_loaded_game_is_the_same_and_goes_on_the_same_way() {
    for played in [played(), played_long()] {
        let mut original = save::read(&save::write(&played)).unwrap();
        let mut loaded = save::read(&save::write(&original)).unwrap();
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

/// Never edit a file in `tests/saves`: each one stands for real players' saves.
#[test]
fn saves_from_every_version_still_load() {
    let mut files = 0;
    for entry in std::fs::read_dir("tests/saves").unwrap() {
        let path = entry.unwrap().path();
        let text = std::fs::read_to_string(&path).unwrap();
        save::read(&text).unwrap_or_else(|error| panic!("{}: {error}", path.display()));
        files += 1;
    }
    for version in 1..=save::VERSION {
        sample(&format!("v{version}"));
    }
    assert!(files > save::VERSION, "one of them is from the second act");
}

#[test]
fn version_1_saves_keep_their_board_and_start_the_economy() {
    let view = save::read(&sample("v1")).unwrap().view();
    assert_eq!((view.mines.size, view.mines.number), (MinesSize::Medium, 2));
    assert_eq!(view.mines.flags, 1);
    assert!(view.mines.cells.contains('0'), "part of it is open");
    assert_eq!(view.stock, Stock::default());
}

#[test]
fn version_2_saves_keep_what_they_had_and_get_the_tools_it_needs() {
    let view = save::read(&sample("v2")).unwrap().view();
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
    let (a, b) = (content(&save::write(a)), content(&save::write(b)));
    keeps(&a, &b) && keeps(&b, &a)
}

#[test]
fn version_3_saves_keep_everything() {
    let game = save::read(&sample("v3")).unwrap();
    assert!(keeps(
        &content(&save::write(&game)),
        &content(&sample("v3"))
    ));
    assert_eq!(game.view().snake, None, "it has to be earned first");
}

#[test]
fn saves_from_the_second_act_keep_everything() {
    let old = sample("v4-second-volume");
    let game = save::read(&old).unwrap();
    assert!(keeps(&content(&save::write(&game)), &content(&old)));
    let view = game.view();
    assert_eq!(view.volume.unwrap().twist, Some(GameId::Sudoku));
    assert!(view.main.unwrap().stops.len() > 2);
    let hung = |set: &SetView| set.pictures.len() + usize::from(set.on_easel);
    assert_eq!(
        view.gallery.unwrap().sets.iter().map(hung).sum::<usize>(),
        1
    );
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
    let write = |name: &str, game: &Game| {
        let path = format!("tests/saves/v{}{name}.json", save::VERSION);
        std::fs::write(path, save::write(game) + "\n").unwrap();
    };
    write("", &played());
    write("-second-volume", &played_long());
}
