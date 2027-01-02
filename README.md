# Still Thinking

English | [简体中文](README.zh-CN.md)

[![Still Thinking, with small boards of Minesweeper, 2048 and the Tower of Hanoi](web/public/preview.png)](https://teddyhuang.is-a.dev/still-thinking/)

**Play it at [teddyhuang.is-a.dev/still-thinking](https://teddyhuang.is-a.dev/still-thinking/).**

Your AI is still thinking. You’ve played one round of Minesweeper. Somehow you now have a pile of sand and a team of agents solving puzzles for you. Surely there’s time for one more round.

Still Thinking is a free idle puzzle game that runs entirely in the browser, on a computer or a phone, with chiptunes that grow along with the game. It speaks English, Chinese, Japanese, Korean, Spanish, German, French and Russian. There are no ads, no tracking and no account. Your progress stays in your browser, and in a file of yours if you like. More is on its way, and larger updates are announced as [releases](https://github.com/TeddyHuang-00/still-thinking/releases).

On Firefox and Safari, go to **Menu → Save → Download a copy**. These browsers can’t keep the file up to date, so download a fresh copy after playing. Use **Open a copy…** in the same menu to compare it with your current game and choose which to keep.

Something wrong? The speech bubble opens a feedback form. You can also flag any wording that sounds odd. So far, only the English and Chinese versions have had a native speaker review them.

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
pnpm e2e --last-failed --trace on   # again what has failed, with a record of every step
```

## Where things are

| Folder             | Contents                                            |
| ------------------ | --------------------------------------------------- |
| `crates/engine`    | All game rules, with no browser code                |
| `crates/wasm`      | Thin bindings between the engine and the browser    |
| `crates/puppet`    | Moves the hosts: bones, springs, speech, gestures   |
| `web/src/engine`   | Worker that runs the engine and owns the save       |
| `web/src/games`    | One folder per puzzle                               |
| `web/src/themes`   | Everything that differs between looks               |
| `web/src/cast`     | The hosts: drawings, what they do and what they say |
| `web/src/shell`    | The command line of the terminal themes             |
| `web/src/releases` | News of each version, and its step for old saves    |
| `web/src/sound`    | The synthesiser, the effects and the music          |
| `web/src/text`     | All wording, in each language                       |

Building the game also makes small copies of the fonts, with only the letters that its texts use. `pnpm brand` draws the pictures that other sites show for the game, and `pnpm pages` writes the page that each language has.

## Change a host

Each host of the livestream theme is a script and a folder in `web/src/cast`. The dev server shows changes at once, and `pnpm test` plays every scene of everybody.

- **What they do**: `acting/<host>.ts` has their tempo, a gesture for each occasion, their pastimes and the scene after a win. Gestures are shared, in `gestures.ts`, and what a face asks for is in `faces.ts`.
- **What they say**: `lines/<language>/<host>.ts`.
- **How they are put together**: `art/<host>/rig.json` says where each piece belongs and what it hangs on.
- **Where they are**: `rooms.ts` names the things in a room, so that props can be fastened to them.

A new host needs these files and an entry in `hosts.ts`; the types tell what is missing.

Whatever lands on `main` is checked and then published by [a workflow](.github/workflows/site.yml).

## License

[MIT](LICENSE), but for the drawings of the hosts, which are under
[CC BY-NC-SA 4.0](web/src/cast/art/LICENSE.md) and may not be used commercially. The
bundled fonts and some icons are by others, too, under licences of their own: see
[NOTICE.md](NOTICE.md).
