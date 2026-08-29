# 砚台 · 小说工作台

面向中文网文作者的本地优先 Windows 桌面工作台。当前版本提供章节编辑、句段级 AI 腔风险提示、原因解释、修改思路、真人旧稿风格画像，以及本地文本文件的打开和保存。

## 设计原则

- 检查结果是写作辅助信号，不冒充任何平台检测器的确定结论。
- 优先指出可解释的文本现象，不用一个无法追溯的总分替代编辑判断。
- 不使用错别字、随机断句等破坏阅读体验的手段。
- 正文与风格样本默认只在本机处理。

## 本地开发

需要 Bun、Node.js 和 Electron 支持的桌面环境。

```bash
cd novel-workbench
bun install
bun run dev
```

## 验证与构建

```bash
bun run typecheck
bun run lint
bun run test
bun run build:web
bun run build:win
```

Windows 构建产物位于 `novel-workbench/release/`，包含 NSIS 安装包和便携版。

## 当前边界

本地检查器目前是可解释的规则与风格偏差引擎。模型复核、整书知识库、角色口吻档案和基于作者选择反馈的个性化排序将在后续版本接入。
