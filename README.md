# cecilia-group-check-in

Cecilia 群打卡外部插件，基于 `@acidify/cecilia-plugin-sdk/protocol` 的 `defineOidbService` 与 `@saltify/typeproto` 实现 `OidbSvcTrpcTcp.0xeb7_1` 协议发包。

## 功能

- 群聊顶栏提供「群打卡」按钮与状态弹层，展示今日打卡状态、连续打卡天数、群内排名与打卡时间
- 群会话右键菜单提供「群打卡」快捷入口
- 命令面板提供「当前群打卡」命令

## 权限与安全前提

- 插件声明 `protocol:send`（白名单仅限 `OidbSvcTrpcTcp.0xeb7_1`）与 `storage`
- 使用前需在 Cecilia 的 **设置 → 插件 → 协议与安全** 中显式启用 **允许插件收发底层协议包**（远端模式同时需服务端传入 `--allow-plugin-protocol-packets`）

## 开发与构建

```bash
pnpm install
pnpm typecheck
pnpm lint
pnpm build
```

构建完成后：
- 开发期可在 Cecilia 开启 **设置 → 通用 → 开发者模式**，通过 **链接开发目录** 指向 `dist/`
- 生产安装可直接将生成的 `group-check-in-<version>.zip` 拖入 Cecilia 插件设置页
