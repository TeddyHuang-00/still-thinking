# 思考中

[English](README.md) | 简体中文

[![思考中，下面是扫雷、2048 和汉诺塔的小棋盘](web/public/preview-zh.png)](https://teddyhuang.is-a.dev/still-thinking/zh/)

**在线游玩：[teddyhuang.is-a.dev/still-thinking/zh](https://teddyhuang.is-a.dev/still-thinking/zh/)**

AI 还在思考？来解几道小谜题。游戏从扫雷和一把沙子开始，这些沙子会变成什么，后面还有哪些谜题，等你自己来发现。可以亲手解，也可以部署智能体替你解。这是一款放置增量游戏，什么时候回来都有事可做。

游戏完全在浏览器里运行，电脑和手机都能玩，有中文和英文，还有随进度越来越丰富的 8 位芯片音乐。没有广告，没有跟踪，也不用注册。进度保存在你自己的浏览器里，愿意的话还可以同步到一个文件。更多内容正在制作中，较大的更新会在 [Releases](https://github.com/TeddyHuang-00/still-thinking/releases) 里公布。

遇到问题？点每一页顶部的气泡按钮，它会帮你填好反馈。

## 运行

需要 [Rust](https://rustup.rs) 和它的浏览器编译目标、Node 22.12 或更新的版本，以及 [pnpm](https://pnpm.io)。

```sh
rustup target add wasm32-unknown-unknown
cd web
pnpm install
pnpm dev
```

改了 Rust 代码之后运行 `pnpm wasm`，打开的页面会自动更新。

`pnpm build` 把做好的网站写到 `web/dist`。里面全是静态文件，放在任何服务器的任何目录下都能用。

## 检查

```sh
cargo test                 # 游戏规则
cargo clippy --all-targets --all-features
cargo +nightly fmt --all   # 排版 Rust 代码

cd web
pnpm check                 # 类型和格式
pnpm test                  # 主题、语言和旧存档
pnpm exec playwright install chromium firefox   # 只需一次
pnpm e2e                   # 在真实的浏览器里测试整个游戏
```

## 目录

| 目录               | 内容                                 |
| ------------------ | ------------------------------------ |
| `crates/engine`    | 全部游戏规则，不含浏览器代码         |
| `crates/wasm`      | 引擎和浏览器之间薄薄的一层           |
| `web/src/engine`   | 运行引擎、管理存档的 Worker          |
| `web/src/games`    | 每种谜题一个目录                     |
| `web/src/themes`   | 不同外观之间的一切差别               |
| `web/src/shell`    | 终端主题的命令行                     |
| `web/src/releases` | 每个版本的更新内容和旧存档的升级步骤 |
| `web/src/sound`    | 合成器、音效和音乐                   |
| `web/src/text`     | 各种语言的全部文字                   |

改了中文文字之后，要用 `pnpm fonts` 重新生成精简字体。`pnpm brand` 绘制其他网站展示这款游戏时用的图片。

推送到 `main` 的内容会先经过检查，再由[工作流](.github/workflows/site.yml)自动发布。

## 许可证

[MIT](LICENSE)。附带的字体 Besley、Libre Franklin、Noto Serif SC、JetBrains Mono、VT323 和 Fusion Pixel 使用 SIL Open Font License。
