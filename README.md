# yangzhi-space

仅面向微信小程序的 uni-app 基础模板，使用 Vue 3、TypeScript、Vite 和 Sass，提供可扩展的工具大厅，当前包含点菜助手、商品性价比与我的空间。

## 开发

使用 Node.js 18 或更高版本；本次验证使用 Node.js 24。

```bash
npm ci
npm run dev:mp-weixin
npm run type-check
npm run build:mp-weixin
```

微信开发者工具导入 `dist/dev/mp-weixin`；生产构建输出至 `dist/build/mp-weixin`。

## 文件

- `src/pages/index/index.vue`：工具大厅。
- `src/pages/menu/index.vue`：点菜助手、自定义菜品、食材采购清单。
- `src/pages/compare/index.vue`：商品图片识别、资料核对与同类单位价格排名；[AI 网关配置](docs/product-compare.md)。
- `src/pages/mine/index.vue`：昵称、点菜记录与选中多笔记录生成采购清单。
- `src/data/recipes.ts`：食材汇总与数量、单位校验。
- `src/App.vue`、`src/main.ts`：应用入口和基础样式。
- `src/pages.json`：路由和导航配置。
- `src/manifest.json`：应用配置；换 AppID 时同时更新云函数允许的 AppID。
- `database/001_relational.sql`：PostgreSQL 四张关系表、私有角色权限与事务 RPC。
- `src/uni.scss`：共享 SCSS 变量。
- `src/env.d.ts`、`src/shime-uni.d.ts`：类型声明。

默认本地体验，不上传本地记录。配置微信云开发环境、关系表及云函数后，可自动建立微信身份与个人云端记录；详见 [云开发配置](docs/cloudbase.md)。多人共享与权限模型需后续明确。部分框架依赖会间接安装 H5 等基础包，保留 uni-app 自身依赖链，不提供其他平台的开发或构建入口。

## 包体积与组件

目前页面使用 uni-app 原生组件，未使用第三方 UI 组件或国际化功能，因此移除未使用的 Wot UI、vue-i18n 依赖和相关配置。后续新增工具时再按需要引入依赖。图标为本地优化后的 81×81 PNG。首页和我的位于主包，点菜助手与商品性价比均为独立分包（/pages/menu/index、/pages/compare/index）；后续新工具按需独立分包，避免首页加载无关页面。保留 uni-app 运行时、Sass、TypeScript 等构建依赖，并使用生产构建进行体积核对。

微信小程序生产构建通过；实际微信客户端交互与云环境还需联调。
