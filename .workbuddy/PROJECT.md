# PROJECT.md — 项目上下文

> 供 AI 助手快速理解项目，每次会话自动加载

## 项目概要

**还债人生** — 将还贷与学习统一为"债务"，用一笔一笔还清驱动自律。微信小程序，云开发后端。

## 技术栈

- **框架:** uni-app 3.0 → 编译为微信小程序
- **前端:** Vue 3 Composition API (`<script setup lang="ts">`)
- **后端:** 微信云开发（云数据库 + 云函数）
- **构建:** Vite 5.2.8 + @dcloudio/vite-plugin-uni
- **样式:** Sass, 深蓝黑暗色系
- **路径别名:** `@/*` → `./src/*`

## 关键配置

| 项 | 值 |
|----|-----|
| uni-app AppID | `__UNI__079D8DD` |
| 微信小程序 AppID | `wxb966d5b1b6f43a01` |
| 实际 manifest | `src/manifest.json` |
| 页面路由 | `src/pages.json`（含 tabBar: 债池/进度） |
| 云函数目录 | `cloudfunctions/`（login + initDebts） |
| 云部署指南 | `CLOUD_SETUP.md` |

## 页面清单

| 路由 | 文件 | 功能 |
|------|------|------|
| `pages/index/index` | index.vue | 首页：进度环 + 债务列表 + 还一笔按钮 + 新增悬浮按钮 |
| `pages/stats/stats` | stats.vue | 统计：月总览 + 日历 + 励志换算 + 导出 |
| `pages/add/add` | add.vue | 新增债务表单 |

## 组件清单

| 组件 | 功能 |
|------|------|
| `progress-ring.vue` | Canvas 环形进度条 |
| `debt-card.vue` | 债务卡片（颜色条 + 进度条） |
| `repay-modal.vue` | "还一笔"底部弹窗 |
| `confetti.vue` | 全部结清撒花动画 |

## 数据层

- `src/utils/cloud-db.ts` — 封装 `wx.cloud.database()` 的 CRUD 操作
- `src/utils/helpers.ts` — 日期/进度/励志换算工具函数
- `src/types/debt.ts` — Debt / Record / DebtDisplay 类型定义
- 云数据库集合：`debts`（债务）、`records`（还款记录）
- 权限模型：仅创建者可读写（_openid 自动隔离）

## 设计体系

深蓝黑主色系：背景 `#1a1a2e` / 卡片 `#1e1e3a` / 贷款红 `#e94560` / 学习绿 `#4ecca3` / 奖励金 `#f5a623`

## 开发命令

```bash
npm run dev:mp-weixin    # 微信小程序开发 → dist/dev/mp-weixin
npm run build:mp-weixin  # 生产构建
npm run type-check       # 类型检查
```

## 开发约定

- `<script setup lang="ts">` + scoped SCSS
- 数据操作走 `src/utils/cloud-db.ts`，禁止前端缓存
- 颜色引用 uni.scss 变量
- 交互反馈：uni.showToast + uni.vibrateShort
- 旧页面备份在 `src/backup/`
