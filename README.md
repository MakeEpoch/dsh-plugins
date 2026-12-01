# MEK Events

`dsh-mek-events` 为 MakeEpoch 的 DSH Web 插件提供共享实时事件。同一 Web profile 中的插件按主题订阅更新，共用 `/api/mek/events` 的 SSE 连接。

把 Events 和需要的业务插件安装到同一个 Web profile。例如，将下载的 Events 与 Codex 安装包一起加入。

```sh
dsh plugin --profile web add -w ./dsh-mek-events-0.1.1.tgz ./dsh-mek-codex-0.2.7.tgz --ignore-scripts
```

[下载 Events 发行包](https://github.com/MakeEpoch/dsh-plugins/releases) · [Codex 插件](https://github.com/MakeEpoch/dsh-mek-codex) · [开发与接入规范](packages/dsh-mek-events/README.md)
