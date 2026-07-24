# 微信云开发部署指南

## 一、前置条件

1. 已安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 已有微信小程序 AppID（本项目：`wxb966d5b1b6f43a01`）
3. 小程序已开通「云开发」功能（工具栏 → 云开发 → 开通）

## 二、创建云环境

1. 打开微信开发者工具 → 导入项目（选择 `dist/dev/mp-weixin` 目录）
2. 点击工具栏「云开发」按钮 → 创建环境
3. 环境名称随意（如 `debt-life`），记下**环境 ID**
4. 打开 `src/App.vue`，将 `wx.cloud.init` 中的 `env` 替换为你的环境 ID

```js
wx.cloud.init({
  env: '你的环境ID',  // ← 替换这里
  traceUser: true,
});
```

## 三、创建数据库集合

在云开发控制台 → 数据库 → 创建以下两个集合：

### 集合 1：`debts`

| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | string | 自动生成 |
| `_openid` | string | 自动填充，用户隔离 |
| `name` | string | 债务名称 |
| `type` | string | `'loan'` 或 `'study'` |
| `total` | number | 总金额/总课时 |
| `paid` | number | 已还/已学 |
| `deadline` | number | 截止时间戳 |
| `remark` | string | 备注 |
| `createTime` | number | 创建时间戳 |

### 集合 2：`records`

| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | string | 自动生成 |
| `_openid` | string | 自动填充 |
| `debtId` | string | 关联 debts._id |
| `debtName` | string | 债务名称（冗余） |
| `amount` | number | 本次还款/学习量 |
| `type` | string | `'loan'` 或 `'study'` |
| `date` | number | 操作时间戳 |

## 四、设置数据库权限

两个集合均设置为：**仅创建者可读写**

云开发控制台 → 数据库 → 选择集合 → 权限设置 → 选「仅创建者可读写」

## 五、部署云函数

1. 在微信开发者工具中，右键 `cloudfunctions/login` 目录 → 「上传并部署：云端安装依赖」
2. 右键 `cloudfunctions/initDebts` 目录 → 「上传并部署：云端安装依赖」

> **注意：** `cloudfunctions` 目录需要在项目根目录下。如果开发者工具未识别到云函数目录，需在 `project.config.json` 中添加 `"cloudfunctionRoot": "cloudfunctions/"`。

## 六、配置 project.config.json

在 `dist/dev/mp-weixin/project.config.json`（或通过 HBuilderX/uni-app 构建配置）中确保包含：

```json
{
  "cloudfunctionRoot": "cloudfunctions/",
  "miniprogramRoot": "./",
  "appid": "wxb966d5b1b6f43a01"
}
```

> uni-app 构建时不会自动生成 `cloudfunctionRoot` 字段，需手动添加或使用 `copy` 配置。

## 七、验证

1. 运行 `npm run dev:mp-weixin` 构建小程序
2. 微信开发者工具导入 `dist/dev/mp-weixin`
3. 确认云开发控制台中环境已创建、集合已建好、云函数已部署
4. 打开小程序，首次启动会自动写入预置示例数据（车贷 + 驾考科目一）

## 八、常见问题

### Q: 报错 "云开发未初始化"
A: 检查 `App.vue` 中 `wx.cloud.init` 的 `env` 是否正确，确认云环境已开通。

### Q: 数据库查询返回空
A: 检查集合权限设置，确保为「仅创建者可读写」。确认 `_openid` 字段存在。

### Q: 云函数调用失败
A: 确认云函数已上传部署，且 `cloudfunctionRoot` 路径配置正确。

### Q: uni-app 构建后找不到 cloudfunctions
A: 需要手动将 `cloudfunctions` 目录复制到 `dist/dev/mp-weixin/` 同级，或在微信开发者工具中单独管理云函数。
