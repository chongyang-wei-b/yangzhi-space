# 微信身份与云数据库（待配置环境 / 未部署）

工具空间保留本地版，同时提供微信小程序原生云开发接口。配置环境后，仅同步当前微信账号自己的昵称和新订单。**这不是多人共用餐桌功能**；不同用户的订单严格隔离，未配置环境的旧订单不会自动上传。H5 预览始终本地运行。

## 1. 准备条件

- 注册微信小程序，取得真实 AppID，并在微信开发者工具用已有管理员/开发者微信扫码登录。
- 微信小程序与腾讯云云开发环境需要按官方流程关联。同一环境可独立设置用量和权限。环境 ID 可放前端配置，不要提交 AppSecret、腾讯云密钥、数据库密码。
- 先在控制台确认环境可用及套餐、到期时间、费用；免费体验不等于长期发布免费，不需要为本例先开通付费或自动续费。
- 新环境请核对控制台的实际模式。官方 2026-10-30 更新后，新建环境的文档集合由 PostgreSQL + PG Document 提供；存量传统环境仍可使用。PG 环境先启用 PG Document 并在腾讯云侧管理集，不应误用老 IDE 控制台。此实现使用文档数据库兼容 API，云函数依赖官方 PG 支持的 wx-server-sdk 5.0.1-beta.1。该版本是预发行版本，真实云环境仍需联调验证。

参考：
- [微信小程序快速开始](https://docs.cloudbase.net/quick-start/frameworks/wechat-miniprogram)
- [PG 环境接入小程序](https://docs.cloudbase.net/quick-start/pg-in-miniprogram)
- [PG Document 数据调用与权限](https://docs.cloudbase.net/database/postgresql/pg-doc-usage)
- [云环境创建](https://docs.cloudbase.net/quick-start/create-env)
- [官方计费说明](https://cloud.tencent.com/document/product/876/75213)

## 2. 创建两个私有文档集合

| 集合 | 文档结构（不含自动系统字段） | 用途 |
|---|---|---|
| yangzhi_users | _id, ownerKey, nickname, updatedAt | 登录、昵称 |
| yangzhi_orders | _id, ownerKey, clientOrderId, payloadHash, nickname, createdAt, items | 私有订单 |

权限要求：**禁止小程序客户端直接读写两个集合**，不要选择所有人可读写或仅本人读写。传统模式可用「仅管理端可读写」/安全规则（客户端读写均 false）；PG Document 设置集合基础权限「无权限」。云函数使用服务端管理身份完成读写，所有业务操作都在函数内部按微信可信身份校验。如果云函数出现权限问题，先确认调用身份、SDK、环境配置和服务端运行角色，不要放开客户端权限。云函数调用权限限制为已认证的小程序客户端；PG 模式按 OPA 鉴权策略配置，传统模式按函数安全规则配置。

订单集合建议创建组合索引 `ownerKey ASC + _id ASC`，用于当前账号的稳定分页查询。每份订单的菜品份数及单份配料量保存在 `items` 数组。服务端根据微信 SDK 的 `getWXContext()` 获取 APPID/OPENID，生成内部归属键，不接收客户端提供的用户身份；不在列表响应中暴露 OpenID 或归属键。新增订单按归属键+客户端订单 ID 生成唯一主键，复用同一 ID 重试不会产生第二份订单。不同内容复用同一 ID 会报错。

## 3. 部署云函数

将仓库 `cloudfunctions/yangzhiGateway` 整个目录（含 index.js、package.json）部署为同名 Node.js 云函数，建议使用环境支持的 Node.js 18 或更新 LTS 运行时。安装云端依赖，云函数不需要 HTTP 触发器。勿用测试事件里的 openid 伪装用户身份；真实登录必须由小程序调用。

传统云环境：在微信开发者工具打开带 cloudfunctionRoot 的项目，选择目标环境，右键函数目录上传部署并云端安装依赖。为了避免 uni-app 的 dist 目录清空云函数代码，也可将仓库根目录作为开发者工具项目根，设置小程序根目录为 `dist/build/mp-weixin/`（开发构建则使用 `dist/dev/mp-weixin/`），云函数根目录为 `cloudfunctions/`，使用自己的真实 AppID。

PG 环境：微信开发者工具云开发控制台目前不支持展示/操作 PG 环境，需从腾讯云 CloudBase 控制台创建函数及部署代码（或官方 CLI），并按第 2 节配置集合权限和 OPA 调用策略。

[调用小程序云函数官方说明](https://docs.cloudbase.net/recipes/add-cloud-function-wechat-miniprogram) · [云函数访问控制](https://docs.cloudbase.net/cloud-function/security-rules)

## 4. 启用小程序云端模式

在项目根目录新建私有本地配置 `.env.local`：
```dotenv
VITE_CLOUDBASE_ENV=你的真实云环境ID
```

此文件已被 .gitignore 的 `*.local` 排除，环境 ID 是定位配置而不是身份凭证。构建：
```bash
npm ci
npm run build:mp-weixin
```

用微信开发者工具导入微信小程序构建结果，通过真实微信账号测试「我的」、设置昵称、点菜、历史记录。若去掉配置并重新构建则返回本地模式；云端模式遇到网络、权限或云函数错误时不应该悄悄写到本地，以免造成数据丢失的误解。

## 5. 验收（真实云环境尚未验证）

1. 微信 A 登录后设置昵称、点菜，另一个设备登录同一账号，确认该订单存在。
2. 微信 B 登录，确认不出现 A 的昵称和订单；B 创建的订单反过来也不应出现在 A 的页面。
3. 验证真实函数调用、直接用小程序数据库 API 访问两集合均被拒绝；检查函数只允许已认证的微信调用。
4. 用相同订单 ID 重试相同数据只存在一条记录，更改内容复用 ID 必须失败。
5. 断网/函数不可用时提示失败，不能显示「已保存到云端」。
6. 检查未配置环境的本地历史仍保留；没有被自动上传。多人共享需要额外设计聚餐房间、加入方式、所有者权限和邀请流程。

当前仓库内是前端适配及云函数代码，不代表实际 CloudBase 资源已经创建或通过真实微信客户端测试。
