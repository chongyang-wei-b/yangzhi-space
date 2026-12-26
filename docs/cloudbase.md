# 微信登录与 PostgreSQL 云数据库

小程序按微信可信身份静默登录。首次进入云模式时自动在关系表中建立用户，并给一个可修改的临时昵称「用户XXXXXXXX」。不用用户手动填写姓名来注册，更不会自动读取微信头像、手机号或微信昵称。小程序仍支持本地体验模式；旧本地订单和之前 PG Document 中的数据不会自动迁移。不同微信用户的订单严格隔离；多人共享聚餐尚未开放。

## 1. 准备环境

- 小程序真实 AppID 与腾讯云 CloudBase 账号关联；当前网关只接受仓库 manifest 的 AppID（wxb966d5b1b6f43a01）。换小程序时需要同步服务端允许的 AppID。
- 在腾讯云 CloudBase 控制台确认 PG 环境、套餐、可用资源及到期时间。使用微信真实客户端验证，环境 ID 可以放小程序本地构建配置，但密钥不能放客户端。
- PG 模式用腾讯云侧控制台管理资源，不使用微信开发者工具的传统云开发控制台。

## 2. 执行建表 SQL

在 PostgreSQL → SQL 编辑器执行 `database/001_relational.sql`。脚本在事务中创建 public schema 的四张表和一个 PostgreSQL RPC 函数，不删除或修改 pgdoc_data 下的旧集合。

| 表 | 用途和关系 |
|---|---|
| users | 微信伪名身份、昵称、创建和更新时间 |
| orders | 订单主表，外键 user_id → users.id，唯一约束 user_id + client_order_id |
| order_items | 独立菜品明细，外键 order_id → orders.id |
| order_ingredients | 每个菜品的食材明细，复合外键 → order_items |

菜品名称、配料名称及用量保留为下单时的快照；将来引入菜品库或菜单维护时可另建 dishes / ingredients 表，不强行关联一份还不存在的共享目录。

权限：四表均开启 RLS，不允许匿名或普通认证客户端直接读写，只授予 service_role 必需读写权。RPC 使用 SECURITY INVOKER 且显式检查当前数据库角色，不靠网关的 EXECUTE 授权单独保护，避免从 RPC 越权。执行 SQL 后不公开表，不创建 HTTP 网关路由。

## 3. 更新已有普通云函数

保持原有名称 `yangzhiGateway` 和入口 `index.main`，上传新版目录内 index.js、package.json（ZIP 根目录直接包含两个文件），开启自动安装依赖。PG 云函数 V2 运行时 Node.js 24，最小实例规格。当前体验版执行超时为 3 秒；先测试小规模调用，超时再结合日志和实际套餐排查，不自动升级。

保持已开启的 API Key 设置，选择当前环境的服务端 Key；不要把 Key 值放在前端、Git 或聊天。SDK `@cloudbase/node-sdk` 4.2.4 使用环境注入的 API Key 接入本环境 PostgreSQL。网关使用 SDK 的 parseContext 读取本次调用的可信微信身份，而不是进程残留身份或 event 中的客户端自报身份。若运行时未提供对应上下文，应报错，不能降级为信任 event。

OPA 鉴权中拒绝匿名、未登录调用云函数（与已有规则合并，不覆盖无关规则）：

```rego
package authz.user
deny contains "请登录后访问" if {
    input.cloudbase.resource_type == "functions"
    input.subject.auth_type in {"anonymous", "unauthenticated", "anon"}
}
```

网关保持四个动作 login / saveProfile / saveOrder / listOrders。每个动作只调用一次 SQL RPC；下单在同一事务中写订单、菜品明细和食材明细。相同订单 ID 重试不会插入第二份，更改内容复用 ID 会被拒绝。个人查询按用户主键隔离并稳定分页。

## 4. 小程序配置和验证

项目根目录 `.env.local`（已忽略，不提交）配置：
```dotenv
VITE_CLOUDBASE_ENV=实际云环境ID
```
执行 `npm ci`（仅当依赖未安装或发生变更）与 `npm run build:mp-weixin`。将 `dist/build/mp-weixin` 导入微信开发者工具，首次打开自动登录。进入「我的」应看到临时昵称；改昵称不是下单前置条件。

验收：
1. cloud 控制台 public.users 出现新用户；第二次打开不是新账号；修改昵称后重新打开保留。
2. 下单后检查 orders、order_items、order_ingredients 记录及数量；重新打开小程序仍能查询、生成采购清单。
3. 同一账号相同订单 ID 重试不重复，变更订单内容复用 ID 失败。
4. 用另一个微信账号检查个人昵称和订单隔离；普通客户端直接请求关系表或 RPC 时应拒绝。无微信身份的调用不能使用残留身份。
5. 检查云端错误不产生伪造的本地成功。测试阶段只存测试数据；若原文档集合中有需要保留的记录，先制定迁移核验方案，不删除旧集合。

测试：本地 SQL 使用 PGlite（真实 PostgreSQL WASM）测试，可在独立临时目录安装 `@electric-sql/pglite`，设置 PGLITE_MODULE 指向其 dist/index.js，然后运行 `node tests/relational-sql.test.mjs`。网关使用 `node tests/relational-gateway.test.cjs` 验证 API 适配与身份隔离。实际腾讯云 SDK、OPA、微信运行时、资源点和生产数据仍需真机联调。

官方参考：[PG 小程序](https://docs.cloudbase.net/quick-start/pg-in-miniprogram) · [云函数 V2](https://docs.cloudbase.net/cloud-function/v2) · [数据库 RPC](https://docs.cloudbase.net/database/postgresql/rpc) · [数据库角色与权限](https://docs.cloudbase.net/database/postgresql/authorization-model)。
