# MoviePilot-Plugins（TheOne-668 插件聚合库）

TheOne-668 的 MoviePilot 插件聚合分发仓：加一条插件源，即可在插件市场搜到下面三个插件。

## 插件源

在 MoviePilot 插件市场设置里添加插件源：

```
https://github.com/TheOne-668/MoviePilot-Plugins
```

## 包含插件

| 插件 | ID | 说明 | 源码仓 |
|---|---|---|---|
| MP-TTD联动 | `MpTtdLink` | MoviePilot × TgtoDrive 订阅联动：缺集补全、Re0 积分门控、智能洗版、整合通知、入库回写 | [MpTtdLink](https://github.com/TheOne-668/MpTtdLink) |
| 订阅助手（自用版） | `SubscribeAssistantPlus` | 订阅全生命周期管理，fork 自 InfinityPacer 的订阅助手（增强版）并含本地修复 | [SubscribeAssistantPlus](https://github.com/TheOne-668/SubscribeAssistantPlus) |
| Emby精准刷新增强 | `EmbyRefreshPlus` | 整理完成后通知 Emby 精准重扫对应目录，不依赖全库扫描 | [MP-EmbyRefreshPlus](https://github.com/TheOne-668/MP-EmbyRefreshPlus) |

## 配对关系

- **MP-TTD联动** 与 TTD 侧的 **ttd-toolbox（MP-TTD联动工具箱）** 成对使用：工具箱不是 MoviePilot 插件，不在本聚合仓内，请到 [MpTtdLink 仓](https://github.com/TheOne-668/MpTtdLink) 的 `ttd-toolbox/` 目录按说明安装到 TgtoDrive。
- 订阅助手（自用版）与 MP-TTD联动配合：订阅暂停/待定/洗版时限由订阅助手守卫，联动负责转存与回写。

## 说明

- 本仓为分发镜像，只含插件运行所需文件；源码、测试与文档在各自源码仓。
- 三个插件版本号独立，各自发版后由 `scripts/sync_plugins.py` 同步本仓。
- 已装插件按插件 ID 认领，换用本聚合源后不用重装、不丢配置与数据。
