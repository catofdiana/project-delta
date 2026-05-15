# File Deletion Safety

- Do not permanently delete user files by default. When a task requires removing files, move them to the operating system Recycle Bin or Trash whenever possible.
- Do not delete unrelated files, generated artifacts, caches, or directories unless they are clearly within the requested scope.
- Before deleting or moving many files, recursively deleting a directory, or removing anything outside the current workspace, explain the target paths and get explicit user confirmation.
- If a file cannot be moved to the Recycle Bin or Trash with the available tools, stop and ask the user before using permanent deletion.

# Project Instructions

- 本项目是《三角洲行动》烽火地带主题的 2D 文字搜打撤游戏原型。
- 当前阶段不实现曼德尔砖、破译站、全图暴露机制、PVP 联机。
- 优先完善地图、物资、枪械、弹药、护甲、背包、仓库、撤离、结算。
- 数据放在 `src/data`。
- 类型放在 `src/types`。
- 游戏逻辑放在 `src/game`。
- React 组件放在 `src/components`。
- 不要一次性大重构。
- 修改后运行 `npm run build`。
- 每次完成任务后汇报修改文件、完成内容、构建结果和下一步建议。

# 旧对话恢复上下文

旧 Codex thread/session id：`019e0665-f29f-7e41-885c-d172842baaeb`。

已定位旧记录：

- `C:\Users\23891\.codex\sessions\2026\05\08\rollout-2026-05-08T15-03-25-019e0665-f29f-7e41-885c-d172842baaeb.jsonl`
- `C:\Users\23891\.codex\state_5.sqlite`
- `C:\Users\23891\.codex\.codex-global-state.json`

旧对话已完成基础原型、行动体验优化、战利品装备、背包整理、弹药和医疗关键 bug 修复。最近一次旧对话记录显示 `npm run build` 通过，本地 Vite 页面返回 `200`。

后续继续开发时先读 `PROJECT_CONTEXT.md`，不要从零重新设计。保持现有 React + TypeScript + Vite、纯前端单机、localStorage 存档、数据配置和游戏逻辑分离的方向。
