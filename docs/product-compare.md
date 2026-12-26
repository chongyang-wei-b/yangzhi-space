# 商品性价比工具：图片与 AI 网关
独立生活工具，不影响点菜、采购和云订单。本版提供 1–4 张图片（选择相册/拍照），微信端压缩并以内联 Base64 传给云函数（每张最多 160,000 个编码字符，4 张上限 640,000；不直接存云数据库或公开文件）。AI 网关只提取可见的名称、分类、人民币价格、整包规格及证据/不确定项。用户确认、补填后，由小程序计算同类且相同计量单位维度的单位价（元/100g、元/100ml、元/个、元/份）。重量与容量不能换算；不把“最便宜”当成最健康。手工填写无需 AI 或云端。

## 1. 云函数与网关
和原有点菜云函数独立部署 `cloudfunctions/yangzhiProductCompare`（包含 index.js、handler.js、package.json，云端安装依赖，无 HTTP 触发器）。版本/部署路径与现有环境实际类型相匹配；PG 环境在腾讯云控制台部署或使用官方 CLI，参考 [CloudBase 部署指南](https://docs.cloudbase.net/recipes/add-cloud-function-wechat-miniprogram)。函数设为已认证微信小程序可调用，必要时配置 PG OPA；函数内部也校验微信可信 APPID/OPENID、已授权 APPID。传统 V1 使用平台支持的 Node.js LTS；V2 使用 Node.js 24，参考[官方微信开发工具说明](https://docs.cloudbase.net/cloud-function/v2/wechat-devtools)。函数超时至少 35 秒（函数内部对上游请求 25 秒绝对超时；客户端及免费套餐实际限制需实测）。

在云函数控制台设置以下**服务端环境变量**：

| 变量 | 说明 |
|---|---|
| PRODUCT_AI_ENABLED | 默认为禁用；完成配置、费用控制后才设置 `true` |
| PRODUCT_AI_APPID | 实际已绑定的微信小程序 AppID |
| PRODUCT_AI_URL | 网关提供的完整 OpenAI 兼容 Chat Completions HTTPS 地址，如 `https://YOUR-GATEWAY/v1/chat/completions` |
| PRODUCT_AI_MODEL | 网关支持的多模态（图片输入）模型名称 |
| PRODUCT_AI_TOKEN_PARAM | 可选：默认 max_tokens；根据实际模型/网关协议改为 max_completion_tokens |
| PRODUCT_AI_API_KEY | 网关密钥，仅在云函数服务端配置，勿进代码、Git、前端或聊天 |

本适配使用 Chat Completions 兼容协议（`messages[].content` 里的 `image_url` 为 JPEG/PNG/WebP Data URL），并要求非流式文本 JSON 响应。具体网关可能仅支持其他接口（例如 Responses、私有上传协议）；需依据网关说明调整。当前未配置真实网关，未向外部发图或消耗 API 额度。ChatGPT Plus 并不自动提供 API 额度；普通 Gemini 网页订阅同样不能直接当 API Key 使用。API 用量和账户权限需独立核对。

可选服务端配置（模型名称用实际账户中可调用、支持视觉的模型）：
- OpenAI 官方 API：`PRODUCT_AI_URL=https://api.openai.com/v1/chat/completions`；[API 计费说明](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform)。
- Gemini 官方 OpenAI 兼容 API：`PRODUCT_AI_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`；[兼容图片输入说明](https://aistudio.google.com/docs/openai#image-understanding)、[API 计费](https://aistudio.google.com/docs/billing)。部分模型有免费额度，但需检查账号、地区、项目和限额；免费层内容可能用于改进产品，不传隐私图片。
- 自有网关：填写完整的 HTTPS Chat Completions 地址，不自动拼接路径；需确认网关支持 Base64 图片、对应模型以及云函数能连通公网 HTTPS。

[小程序云函数专用文档](https://docs.cloudbase.net/recipes/add-cloud-function-wechat-miniprogram)的 data 上限为 5 MB；[通用 CloudBase 负载错误文档](https://docs.cloudbase.net/error-code/EXCEED_MAX_PAYLOAD_SIZE)也给出不同入口限制，须真机联调确认。当前客户端等待上限为 45 秒，云函数上游请求 25 秒，不自动重试。
    
请为网关的专用 API Key 设置低额度预算、速率限制及用量告警，限制模型与调用路径后再启用；小程序测试版仅开放体验成员。仅靠前端禁用按钮无法防止滥用，正式开放前需在网关实施可靠的限额/限流和监控（需要按用户限额时追加服务端持久化计数，而不是依赖云函数实例内存）。函数不会自动重试或跟随 HTTP 重定向。不要记录入参、图片、模型原始响应、密钥或 OpenID；云平台、AI 网关自身是否留存数据需另行确认和告知用户。未加入图片暂存或分析历史功能。

## 2. 联调验收
1. 使用原有正确云环境，确保小程序绑定及微信登录已通过。构建方式见 `docs/cloudbase.md`。
2. 在入口「商品性价比」选择自备测试图，禁止提交含私人地址或账号信息的照片。确认端上可预览/删图。
3. 先手动填两种酸奶：8 元/800g 与 10 元/1000g，均为 1 元/100g，并列；把第二个改为 11 元后，第一种单价最低。相同分类的毫升规格必须另列；缺字段不参与排名。
4. 启用已设置预算的网关后，使用真实微信账号分析两款测试商品，检查 AI 图片证据、整包价/规格是否正确，手动修正后再比较。只看实际识别匹配结果，不用模拟响应声称联调成功。错误、断网、超限、网关不支持图片时应明确报错，不生成假结果。
5. 校验未授权调用被拒绝、关闭 PRODUCT_AI_ENABLED 后完全不发模型请求、请求与日志不泄露密钥或照片。实际微信调用链和网关接口尚未验证。
