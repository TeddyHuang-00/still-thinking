# Still Thinking

**Play it at [teddyhuang.is-a.dev/still-thinking](https://teddyhuang.is-a.dev/still-thinking/).** 中文版也有，会按浏览器的语言自动切换。

Small puzzles for while your AI is still thinking: Minesweeper, 2048, the Tower of Hanoi, Snake, Sudoku, Pipes and Nonogram. Solve them by hand, or hire bots that do. It is an incremental game, so there is always something to come back to.

It runs entirely in the browser, on a computer or a phone, in English and Chinese. There are no ads, no tracking and no account. More puzzles and an ending are on their way.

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

cd web
pnpm check                 # types and formatting
pnpm test                  # themes, languages and old saves
pnpm exec playwright install chromium firefox   # once
pnpm e2e                   # the whole game in real browsers
```

## Where things are

| Folder           | Contents                                         |
| ---------------- | ------------------------------------------------ |
| `crates/engine`  | All game rules, with no browser code             |
| `crates/wasm`    | Thin bindings between the engine and the browser |
| `web/src/engine` | Worker that runs the engine and owns the save    |
| `web/src/games`  | One folder per puzzle                            |
| `web/src/themes` | Everything that differs between looks            |
| `web/src/text`   | All wording, in each language                    |

`pnpm fonts` makes the small copies of the fonts again, which is needed after changing Chinese text. `pnpm brand` draws the pictures that other sites show for the game.

Whatever lands on `main` is checked and then published by [a workflow](.github/workflows/site.yml).

## License

[MIT](LICENSE). The bundled fonts, Besley, Libre Franklin and Noto Serif SC, are under the SIL Open Font License.
