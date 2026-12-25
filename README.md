# yangzhi-space

基于 uni-app、Vue 3、TypeScript、Vite 和 Sass 的小程序基础项目，主要面向微信小程序。

目前仅保留空白首页，旧业务页面、组件、数据访问代码及云函数已移除。应用启动不再初始化或访问旧云环境，云端已有数据和已部署云函数未作修改。

## 项目结构

- `src/pages/index/index.vue`：空白首页，新功能开发入口。
- `src/App.vue`：应用根组件及全局基础样式。
- `src/main.ts`：uni-app 应用入口。
- `src/pages.json`：页面路由及导航配置。
- `src/manifest.json`：实际构建使用的应用配置，保留现有 AppID。
- `src/uni.scss`：共享 SCSS 变量入口。
- `dist/`：自动生成的构建产物，不手动修改。

## 开发与验证

```bash
npm install
npm run dev:mp-weixin
npm run dev:h5
npm run type-check
npm run build:mp-weixin
```

微信开发者工具导入 `dist/dev/mp-weixin`；生产构建输出至 `dist/build/mp-weixin`。

依赖、现有平台脚本及构建配置保持不变。开发新业务后，按需要添加页面、组件和数据服务。
