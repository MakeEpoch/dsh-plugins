# MEK 项目看板

从 DSH 普通会话右上角的「更多」选择「项目看板」，即可在右侧查看当前工作区的待办、进行中、待验收和已完成卡片。安装支持项目看板的 MEK Bot 后，Bot 私聊和群聊的右上角也有同一入口。窄抽屉纵向排列，点「展开看板」可使用更宽的视图。

## 项目与卡片

看板使用 DSH 工作区 ID。项目改名后原卡仍在，同一项目的多个会话共用卡片。在未归属工作区的会话中，请在抽屉里选择项目。切换项目只切换查看范围。

- 普通卡支持设定完成标准、添加材料引用、前置依赖和排序。点击开始后进入进行中，填写结果及证据可提交验收。退回时记录修改意见，验收通过才进入已完成。
- 安装配套 MEK Bot 后，新卡可指定当前项目可用的 Bot 或群作为执行方。开始时才派工，原 Bot 提问、交付和验收沿用同一条任务记录。已有 Bot 任务会在所属项目中展示，可返回 Bot 查看原任务。
- 安装官方 Timeline 后，展开「会话任务树与报告」可按原会话查看已保存的任务树、步骤及报告，也可以打开官方时间线。只有正在查看的会话才会加载历史。
- 卡片保存于 DSH 数据目录的 `mek-board/boards.sqlite`。每次变更都校验版本，两个标签页同时编辑时会提示刷新重试。关闭看板后数据仍会保留。

## 安装

在本仓根目录打包。发布包包含已构建的客户端。

```sh
npm pack ./packages/dsh-mek-events
npm pack ./packages/dsh-mek-board
dsh plugin --profile web add -w ./dsh-mek-events-0.1.1.tgz ./dsh-mek-board-0.1.0.tgz --ignore-scripts
```

重启相应的 DSH Web 实例后进入一个已有会话。基础看板可单独安装，MEK Events 为打开看板的标签页提供实时同步。要接入 Bot，请把支持 `mekBoardBot` 的 MEK Bot 安装到同一 profile。

## 开发与验证

在本目录运行 `npm ci`、`npm run build:client`、`npm test` 和 `node build-client.mjs --check`。客户端修改后同步提交生成的 `client.js`。

读写走 DSH owner 网关的 `POST /api/mek/board`。实时更新使用公共 SSE 主题族 `mek.board`，每个项目的主题为 `mek.board.p-<workspaceId>`。Bot 为可选的 Cordis 服务，官方 Timeline 数据通过 DSH Session projection 读取。
