# yangzhi-space

仅面向微信小程序的 uni-app 基础模板，使用 Vue 3、TypeScript、Vite、Sass 和 Wot UI，首页提供可交互的组件示例。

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

- `src/pages/index/index.vue`：首页。
- `src/App.vue`、`src/main.ts`：应用入口和基础样式。
- `src/pages.json`：路由和导航配置。
- `src/manifest.json`：应用配置，使用模板时替换现有 AppID。
- `src/uni.scss`：共享 SCSS 变量。
- `src/env.d.ts`、`src/shime-uni.d.ts`：类型声明。

未配置业务服务或云环境。部分框架依赖会间接安装 H5 等基础包，保留 uni-app 自身依赖链，不提供其他平台的开发或构建入口。

## Wot UI

使用 Wot UI 2 的 npm 包 `@wot-ui/ui`。`src/pages.json` 已配置 easycom 按需引入，`tsconfig.json` 已配置全局组件类型，无需在 `main.ts` 中注册组件。

```vue
<wd-button @click="handleClick">开始体验</wd-button>
```

首页包含按钮、昵称输入、开关与底部弹出层示例。昵称和开关仅用于当前页面演示，不保存数据。

官方文档：https://wot-ui.cn/guide/quick-use

接入验证：微信小程序生产构建通过；当前 TypeScript 4.9 / vue-tsc 1 工具链下，`npm run type-check` 会报告 Wot UI 2.6.0 源码中的类型错误，尚未解决。未放宽类型检查规则。实际页面及交互需在微信开发者工具中验证。
