# GitHub Wrapped 2026

[English](README.md) · **简体中文**

把一整年的 GitHub 活动曝光成一张星轨。每道光都是一次真实的提交：角度是提交的时刻，离圆心的远近是日期，颜色是提交的种类。

线上地址是 [2026.cognia.cn](https://2026.cognia.cn)。输入 GitHub 用户名，或直接打开 `https://2026.cognia.cn/<用户名>`，可以看任何个人账号。

![视频里的四个画面：画完的星轨、穿越全年、24 小时表盘和年度称号](docs/preview.jpg)

## 能生成什么

- **滚动页面**：最多十五章，只有数据里有内容的章节才会出现。
- **分享卡片**：1080×1440 的 JPEG，有三种天色。
- **30 秒竖版视频**：带配乐，在浏览器里合成，不会上传。每个切点都落在小节的第一拍，音符来自每周、每小时和最亮那天的提交量。可以导出 30 帧（约 15 MB）或 60 帧（约 65 MB），需要支持 WebCodecs 的浏览器。

## 代码结构

没有构建步骤，也没有需要安装的运行时依赖。

| 路径 | 作用 |
| --- | --- |
| `public/` | 页面，使用原生 ES 模块和 WebGL2。`sky.js` 画天空，`chapters.js` 是文案和镜头，`persona.js` 是称号规则，`card.js` 画卡片，`film.js` 合成视频，`score.js` 写配乐。 |
| `worker/` | Cloudflare Worker。`/api/u/<用户名>` 查询 GitHub，结果缓存六小时，每个访客每分钟最多查询十二次。 |
| `shared/` | 查询语句和统计，Worker 与离线脚本共用，测试也在这里。 |
| `scripts/` | 更新首页数据，裁剪字体。 |

## 本地运行

需要 Node.js（在 26 上测试过）和 [Wrangler](https://developers.cloudflare.com/workers/wrangler/)。

```bash
npx wrangler dev
```

查询别人需要一个 GitHub 令牌。请使用**没有勾选任何权限**的 classic 令牌，它只能读公开数据。本地开发时，把 `GITHUB_TOKEN=<令牌>` 写进 `.dev.vars`；线上存成密钥：

```bash
npx wrangler secret put GITHUB_TOKEN
```

没有令牌时页面照常工作，只是不显示查询框。

```bash
node --test shared/
```

## 部署自己的版本

修改 `wrangler.jsonc` 里的 `name` 和 `routes`，然后运行 `npx wrangler deploy`。

首页展示的账号来自 `public/data.json`，它是离线统计的，覆盖每一次提交，并按 commit id 去重。要换成自己的数据，把提交邮箱写进 `.env` 的 `GH_EMAILS`，替换 `scripts/` 里的用户名和 `public/app.js` 开头的 `OWNER`，再运行 `scripts/update.sh`。它需要 `gh`、`git` 和 `jq`。

字体只包含页面用到的字，所以改过文案后要运行 `scripts/build-fonts.sh`。它需要 [uv](https://docs.astral.sh/uv/) 和原始字体：

- [得意黑 2.0.1](https://github.com/atelier-anchor/smiley-sans/releases/tag/v2.0.1)，放在 `.cache/fonts/smiley/SmileySans-Oblique.ttf`
- [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc)，放在 `.cache/fonts/noto/NotoSansSC.ttf`

## 数字的口径

- 只读取公开仓库。私有贡献只会以 GitHub 自己公布的总数出现。
- 查询别人时，总数来自 GitHub，时刻、词语和提交种类来自最活跃的十个公开仓库的抽样。
- 时刻以提交者当地时间为准。

## 许可

[AGPL-3.0](LICENSE)。内置的字体和 MP4 写入库保留各自的许可，见 [NOTICE](NOTICE)。
