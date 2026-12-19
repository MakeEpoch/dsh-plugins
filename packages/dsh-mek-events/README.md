# MEK 插件实时接入

`dsh-mek-events` 是 DSH Web 侧的公共事件插件。Bot 和 WechatPad 与它安装到同一 DSH profile 后，通过 `/api/mek/events` 接收更新。同一可见页面使用一条 MEK SSE。支持 BroadcastChannel 的浏览器中，同一站点和部署路径下的可见标签页共享连接，隐藏标签页暂停订阅并在恢复可见时重新同步。无订阅时释放连接。

## 安装

在本目录执行 `npm pack`。将公共包和要启用的业务插件显式交给同一条 DSH 安装命令。

```sh
dsh plugin --profile web add -w ./dsh-mek-events-0.1.1.tgz ./dsh-mek-codex-0.2.7.tgz --ignore-scripts
```

DSH 会把本次显式添加的 bundle 加入当前 profile。npm 的传递依赖负责安装文件，DSH 仍需单独选中 bundle 才会启动它的 Host 与浏览器模块。发布新的实时插件时，安装入口可以要求公共包并一次提交两个 bundle。直接单装当前 Bot 或 WechatPad 时，两者使用各自的兼容路径。

## 插件如何接入

通过 Cordis 在 Host 和浏览器分别注入 `mekEvents` 服务，核对 `version === 1`。共享插件应在独立运行时作为可选能力；接入方可以用 `ctx.inject(['mekEvents'], scope => …)` 在服务出现时启动，并将注册或订阅的解除函数交给 `scope.effect` 管理。为每个主题使用 `插件名.用途`，例如 `wechatpad.conversations`。

Host 示例

```js
ctx.inject(['mekEvents'], scope => {
  const events = scope.get('mekEvents');
  if (events.version !== 1) return;
  scope.effect(() => events.register('example.jobs', (out, { peer, signal }) => {
    // followJobs synchronously publishes its baseline before any change.
    return followJobs(peer, signal, {
      initial: jobs => out.snapshot('jobs', jobs),
      update: jobs => out.patch('jobs', 'jobs-patch', jobs),
    });
  }));
});
```

浏览器示例

```js
ctx.inject(['mekEvents'], scope => {
  const events = scope.get('mekEvents');
  if (events.version !== 1) return;
  scope.effect(() => events.subscribe('example.jobs', (event, data) => {
    if (event === 'jobs') setJobs(data);
    if (event === 'jobs-patch') setJobs(previous => ({ ...previous, ...data }));
    if (event === 'lost') markDisconnected();
  }));
});
```

- `register(topic, open)` 只在某条连接订阅该主题时调用 `open`。回调可以异步初始化，接收该请求的 `peer`、`locale` 和 `signal`，返回清理函数。已有连接也能收到稍后注册的主题。按 `peer` 做业务权限检查，并使用和同功能 RPC 相同的可见性约束。
- `registerFamily(prefix, open)` 匹配 `prefix.<资源标识>`。后缀是单个合法主题段，完整主题最长 192 字符。回调可用第二个参数的 `topic` 提取资源，注册者负责校验并按资源共享观察；浏览器检查 `topicFamilies` 后再订阅。
- `snapshot(event, data)` 会缓存最新快照。SDK 为后来加入的订阅者提供当前快照。`patch(base, event, data)` 以浅合并更新指定快照，订阅者收到增量。同一个主题内可以维护多个命名快照。删除字段或修改数据结构时发送新快照。用 `emit(event, data)` 发送只消费一次的事件，恢复时由插件用已有的数据读取或游标补齐。
- 打开相应界面时订阅，关闭时解除。向已有连接添加或删除主题只发送一次订阅变更请求。避免在宿主入口就订阅所有主题。变更通知合并成合理批次，大对象和文件通过按需 API 读取。写入操作继续使用插件现有 RPC。
- 断线以退避策略重连，各主题重新发送快照。需要续传时，业务插件保留游标和有限事件缓冲。首次订阅和重连各补读一次，按游标合并同步期间收到的事件并去重。浏览器和 Host 的连接生命周期独立于任意一个插件；退订、卸载和请求中止会释放对应资源。共享服务缺失时，现有插件可以保留各自兼容路径；共享服务可用时关闭旧连接和定时轮询，由公共连接重连。
- SSE 与订阅变更均经过 DSH 的浏览器认证。变更请求须匹配同一个活跃流和 DSH Peer。事件数据仅包含前端所需投影，排除配置密钥、令牌和凭据。

## 回归验收

在隔离 DSH 的同一 Web profile 启用公共包和相关业务插件，检查实际网络请求。在普通页面和 Bot 面板内各观察至少两个原侧栏轮询周期。在共用服务可用时，同一页面的 SSE 只完成一次建连，进入和离开 Bot 面板仅更改主题；`conversations.list` 定时请求为 0。侧栏分组新建、改名应即时更新；断线重连后应重新呈现最新分组。用两个同源标签页确认共用与接管，并核对没有订阅的主题不会产生业务帧。正常连接下，已迁移主题的空闲定时 POST 应为 0。对串流与审批，断线期间产生事件，恢复后检查补读结果无遗漏、重复或乱序。新增插件还需观察代表性活跃场景的响应体积、帧频和页面渲染耗时。

已接入的主题包括 `bot.events`、`bot.team`、`wechatpad.conversations`、`codex.events` 和 `codex.thread.*`。Codex 面板全局事件沿用业务游标补读，单个只读会话的首屏快照与后续增量走会话主题。
