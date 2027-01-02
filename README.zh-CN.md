# 思考中

[English](README.md) | 简体中文

[![思考中，下面是扫雷、2048 和汉诺塔的小棋盘](web/public/preview-zh.png)](https://teddyhuang.is-a.dev/still-thinking/zh/)

**在线游玩：[teddyhuang.is-a.dev/still-thinking/zh](https://teddyhuang.is-a.dev/still-thinking/zh/)**

AI 还在思考？本来只想扫一局雷，结果挖了一堆沙子，还带出了一队会解谜的智能体。都到这儿了，要不再来一局？

《思考中》是一款免费的放置解谜游戏，完全在浏览器里运行，电脑和手机都能玩，还有随进度越来越丰富的 8 位芯片音乐。界面有中文、英文、日文、韩文、西班牙文、德文、法文和俄文。没有广告，没有跟踪，也不用注册。进度保存在你自己的浏览器里，愿意的话还可以同步到一个文件。更多内容正在制作中，较大的更新会在 [Releases](https://github.com/TeddyHuang-00/still-thinking/releases) 里公布。

在 Firefox 和 Safari 里，可以点「菜单 → 存档 → 下载存档」。这两个浏览器不支持自动更新存档文件，玩完记得再下载一份。要恢复进度，点同一页的「打开存档文件」，对比两份存档后再选要保留的那份。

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
pnpm e2e --last-failed --trace on   # 把没通过的再跑一遍，记下每一步
```

## 目录

| 目录               | 内容                                 |
| ------------------ | ------------------------------------ |
| `crates/engine`    | 全部游戏规则，不含浏览器代码         |
| `crates/wasm`      | 引擎和浏览器之间薄薄的一层           |
| `crates/puppet`    | 让主播动起来：骨骼、弹簧、口型和手势 |
| `web/src/engine`   | 运行引擎、管理存档的 Worker          |
| `web/src/games`    | 每种谜题一个目录                     |
| `web/src/themes`   | 不同外观之间的一切差别               |
| `web/src/cast`     | 主播：立绘、动作和台词               |
| `web/src/shell`    | 终端主题的命令行                     |
| `web/src/releases` | 每个版本的更新内容和旧存档的升级步骤 |
| `web/src/sound`    | 合成器、音效和音乐                   |
| `web/src/text`     | 各种语言的全部文字                   |

构建时会按游戏里实际用到的文字自动生成精简字体，改完文字不用另外处理。`pnpm brand` 绘制其他网站展示这款游戏时用的图片，`pnpm pages` 生成各种语言的网页。

## 修改主播

直播主题里的每位主播在 `web/src/cast` 里都有一个脚本和一个目录。开发服务器会马上显示改动，`pnpm test` 会把每个人的每段表演都演一遍。

- **动作**：`acting/<主播>.ts` 里有节奏、各种场合的手势、闲着时做的事，还有赢了之后的表演。手势是共用的，在 `gestures.ts`；各种表情的细节在 `faces.ts`。
- **台词**：`lines/<语言>/<主播>.ts`。
- **拼装**：`art/<主播>/rig.json` 写明每一块在哪里、挂在什么上面。
- **房间**：`rooms.ts` 给房间里的东西取了名字，道具可以固定在上面。

添加新主播需要这些文件，再加上 `hosts.ts` 里的一项；缺了什么，类型检查会告诉你。

推送到 `main` 的内容会先经过检查，再由[工作流](.github/workflows/site.yml)自动发布。

## 许可证

[MIT](LICENSE)，主播立绘除外：立绘采用 [CC BY-NC-SA 4.0](web/src/cast/art/LICENSE.md)，需署名，不可商用。附带的字体和部分图标也来自他人，各有各的许可证，见 [NOTICE.md](NOTICE.md)。
