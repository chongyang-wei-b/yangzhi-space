# 还债人生 (debt-life)

> 将「还贷款」和「学习任务」统一抽象为「债务」，用「一笔一笔还清」的机制驱动自律

## 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| 框架 | uni-app (DCloudio) | 3.0.0-4080420251103001 |
| 前端 | Vue 3 (Composition API + `<script setup>`) | ^3.4.21 |
| 语言 | TypeScript | ^4.9.4 |
| 构建 | Vite + @dcloudio/vite-plugin-uni | 5.2.8 |
| 样式 | Sass (SCSS) | ^1.101.3 |
| 后端 | 微信云开发（云数据库 + 云函数） | — |
| 目标平台 | 微信小程序 (mp-weixin) | — |

## 页面结构

```
src/
  App.vue                          # 应用入口，wx.cloud.init()
  main.ts                          # createApp 工厂函数
  manifest.json                    # uni-app 配置（含 AppID）
  pages.json                       # 页面路由 + tabBar（债池/进度）
  uni.scss                         # 全局 SCSS 变量（深蓝黑暗色系）
  types/
    debt.ts                        # Debt / Record / DebtDisplay 类型
  utils/
    helpers.ts                     # 日期格式化、剩余天数、进度计算、励志换算
    cloud-db.ts                    # 云数据库封装层（debts + records 集合）
  components/
    progress-ring.vue              # Canvas 环形进度条
    debt-card.vue                  # 债务卡片（左边缘颜色条 + 进度条）
    repay-modal.vue                # "还一笔"底部弹窗（类型选择+债务选择+金额输入）
    confetti.vue                   # 全部结清撒花动画
  pages/
    index/index.vue                # 首页 — 我的债池（进度环+债务列表+还一笔）
    stats/stats.vue                # 统计页 — 我的进度（月总览+日历+励志换算+导出）
    add/add.vue                    # 新增债务页（表单写入云数据库）
  backup/                          # 旧页面备份（calendar/counter/note）
cloudfunctions/
  login/index.js                   # 云函数：获取 openid
  initDebts/index.js               # 云函数：冷启动预置数据
```

## 核心功能

| 功能 | 说明 |
|------|------|
| 债池首页 | 总完成率进度环 + 贷款/学习统计 + 按截止日期排序的债务列表 + 已结清折叠区 |
| 还一笔 | 底部弹窗选择类型→选债务→输入金额/时长→确认→震动反馈→自动刷新 |
| 统计进度 | 本月总览 + 日历视图（标记有记录的日期）+ 励志换算 + 最近记录 + JSON 导出 |
| 新增债务 | 表单输入名称/类型/总额/已还/截止日期/备注 → 写入云数据库 |
| 全部结清 | 触发撒花庆祝动画 |
| 冷启动 | 首次使用自动写入车贷+驾考科目一示例数据 |

## 数据库设计

### `debts` 集合
`_id` `_openid` `name` `type`(loan/study) `total` `paid` `deadline`(timestamp) `remark` `createTime`

### `records` 集合
`_id` `_openid` `debtId` `debtName` `amount` `type` `date`(timestamp)

> 权限：仅创建者可读写（基于 _openid 自动隔离）

## UI 风格

- 主色调：`#1a1a2e`（深蓝黑）
- 贷款红：`#e94560`
- 学习绿：`#4ecca3`
- 奖励金：`#f5a623`
- 卡片：圆角 16px + 轻阴影 + 左边缘颜色条

## 快速开始

```bash
npm install
npm run dev:mp-weixin   # → dist/dev/mp-weixin，用微信开发者工具导入
```

> 云开发部署详见 [CLOUD_SETUP.md](./CLOUD_SETUP.md)

## 应用标识

- uni-app AppID: `__UNI__079D8DD`
- 微信小程序 AppID: `wxb966d5b1b6f43a01`
