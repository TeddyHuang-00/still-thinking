# Still Thinking

English | [简体中文](README.zh-CN.md)

[![Still Thinking, with small boards of Minesweeper, 2048 and the Tower of Hanoi](web/public/preview.png)](https://teddyhuang.is-a.dev/still-thinking/)

**Play it at [teddyhuang.is-a.dev/still-thinking](https://teddyhuang.is-a.dev/still-thinking/).**

Small puzzles for while your AI is still thinking. It starts with Minesweeper and a handful of sand. What comes of it, and which puzzles follow, is for you to find out. Solve them by hand, or deploy agents that do. It is an idle, incremental game, so there is always something to come back to.

It runs entirely in the browser, on a computer or a phone, with chiptunes that grow along with the game. It speaks English, Chinese, Japanese, Korean, Spanish, German and French. There are no ads, no tracking and no account. Your progress stays in your browser, and in a file of yours if you like. More is on its way, and larger updates are announced as [releases](https://github.com/TeddyHuang-00/still-thinking/releases).

Something wrong? The speech bubble at the top of every page fills in a report for you. The same goes for words that sound odd: apart from English and Chinese, no native speaker has checked the languages yet.

## Run it

You need [Rust](https://rustup.rs) with the browser target, Node 22.12 or later, and [pnpm](https://pnpm.io).

```sh
rustup target add wasm32-unknown-unknown
cd web
pnpm install
pnpm dev
```

After changing Rust code, run `pnpm wasm` and the open page updates.

`pnpm build` writes the finished site to `web/dist`. It is plain static files and works from any folder on any host.

## Check it

```sh
cargo test                 # game rules
cargo clippy --all-targets --all-features
cargo +nightly fmt --all   # lays out the Rust code

cd web
pnpm check                 # types and formatting
pnpm test                  # themes, languages and old saves
pnpm exec playwright install chromium firefox   # once
pnpm e2e                   # the whole game in real browsers
```

## Where things are

| Folder             | Contents                                         |
| ------------------ | ------------------------------------------------ |
| `crates/engine`    | All game rules, with no browser code             |
| `crates/wasm`      | Thin bindings between the engine and the browser |
| `web/src/engine`   | Worker that runs the engine and owns the save    |
| `web/src/games`    | One folder per puzzle                            |
| `web/src/themes`   | Everything that differs between looks            |
| `web/src/shell`    | The command line of the terminal themes          |
| `web/src/releases` | News of each version, and its step for old saves |
| `web/src/sound`    | The synthesiser, the effects and the music       |
| `web/src/text`     | All wording, in each language                    |

`pnpm fonts` makes the small copies of the fonts again, which is needed after changing Chinese, Japanese or Korean text. `pnpm brand` draws the pictures that other sites show for the game, and `pnpm pages` writes the page that each language has.

Whatever lands on `main` is checked and then published by [a workflow](.github/workflows/site.yml).

## License

[MIT](LICENSE). The bundled fonts and some icons are by others, under licences of their own:
see [NOTICE.md](NOTICE.md).
