# DSH 插件生态

这里是 MakeEpoch 的 DSH 插件目录。本仓维护 MEK Events 公共事件插件和 MEK 项目看板。其他插件在各自仓库维护源码、版本和安装说明，可从下表进入。

| 插件 | 用途 |
| --- | --- |
| [dsh-mek-events](packages/dsh-mek-events/) | 为同一 DSH Web profile 中的插件提供共享实时事件。 |
| [dsh-mek-board](packages/dsh-mek-board/) | 从会话右上角打开项目看板，在同一工作区管理 DSH 和 Bot 的任务。 |
| [dsh-mek-codex](https://github.com/MakeEpoch/dsh-mek-codex) | 在 DSH 中浏览和继续 Codex 会话，支持流式输出、审批与断线核对。 |
| [dsh-mek-bot](https://github.com/MakeEpoch/dsh-mek-bot) | 原生集成 DS-Bot，提供长期 Bot、团队委派、群聊、任务派工与验收。 |
| [dsh-mek-mini-pet](https://github.com/MakeEpoch/dsh-mek-mini-pet) | DSH 会话状态宠物，提供小音、豆沙角色与交互设置。 |
| [dsh-mek-comfyui](https://github.com/MakeEpoch/dsh-mek-comfyui) | 接入 ComfyUI，在 DSH 中生成图片并查看队列与图库。 |
| [dsh-mek-conversation-journal](https://github.com/MakeEpoch/dsh-mek-conversation-journal) | 整理 DSH 与 Codex 对话，生成日报、知识库并可同步 Notion。 |
| [dsh-mek-media-workflow](https://github.com/MakeEpoch/dsh-mek-media-workflow) | 文章、图文与视频制作工作流，包含 DSH 工作台与评审。 |
| [dsh-mek-pidesk-sync](https://github.com/MakeEpoch/dsh-mek-pidesk-sync) | 将 DSH / Codex 任务状态推送到 PiDesk 信息屏，并可选手机通知。 |
| [dsh-mek-im](https://github.com/MakeEpoch/dsh-mek-im) | 微信消息接入 DSH。IM Base、WechatPad 和 iLink 三个包在同一仓库维护。 |

各项目的依赖、DSH 兼容版本、安装与使用限制以各自 README 为准。

## 安装 MEK Events

将 Events 和要使用的业务插件安装到同一个 DSH Web profile。以 Codex 为例，从发行页下载两个安装包，在下载目录运行以下命令。[Events 发行包](https://github.com/MakeEpoch/dsh-plugins/releases) · [Codex 发行包](https://github.com/MakeEpoch/dsh-mek-codex/releases)

```sh
dsh plugin --profile web add -w ./dsh-mek-events-0.1.1.tgz ./dsh-mek-codex-0.2.7.tgz --ignore-scripts
```

重启 DSH Web 后，从 Codex 等业务插件自己的面板使用实时更新。开发时按主题接入共享 SSE。[MEK 公共 SSE 接入规范](packages/dsh-mek-events/README.md)

## 关联项目

- [PiDesk](https://github.com/MakeEpoch/maker-pidesk)：树莓派桌面信息屏。

## 命名与贡献

生态目录采用 `dsh-plugins`，各插件仓库采用 `dsh-mek-<name>`。请在相应仓库提交 issue 或贡献；提交前移除凭据、私人数据、日志及本机生成的产物。
