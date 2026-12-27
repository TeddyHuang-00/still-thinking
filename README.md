# Still Thinking

An incremental game about a puzzle page that learns to solve itself. You solve puzzles by hand, hire bots to solve them for you, and connect the puzzles into a network where each one feeds the others.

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
pnpm test                  # themes and number formats
pnpm exec playwright install chromium firefox   # once
pnpm e2e                   # the whole game in real browsers
```

## Where things are

| Folder | Contents |
|---|---|
| `crates/engine` | All game rules, with no browser code |
| `crates/wasm` | Thin bindings between the engine and the browser |
| `web/src/engine` | Worker that runs the engine and owns the save |
| `web/src/games` | One folder per puzzle |
| `web/src/themes` | Everything that differs between looks |
| `web/src/text` | All wording |

## License

[MIT](LICENSE). The bundled fonts, Besley and Libre Franklin, are under the SIL Open Font License.
