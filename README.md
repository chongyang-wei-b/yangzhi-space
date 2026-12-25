# yangzhi-space

仅面向微信小程序的 uni-app 基础模板，使用 Vue 3、TypeScript、Vite 和 Sass，保留一个空白首页。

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
