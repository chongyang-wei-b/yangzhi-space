# 拼一下 (DareHabit) · 项目长期记忆

## 产品定位（2026-07-31 用户拍板大转向）
- **产品名：DareHabit · 拼一下**（原名「陪你变好」已弃用）
- **主机制：社交赌注为主**——朋友监督 + 输赢机制 + 进度透明 + 损失厌恶驱动坚持
- **副机制：养成钱包**——自存自奖模式作为双轨并存（不能与赌注互斥，双模式都要）
- **用户痛点**：原版「陪你变好」太复杂没动力、与市面打卡 App 无差异、自奖没价值、没解决真实需要
- **目标用户**：自己 + 年轻打工人 + 学生备考（先服务好自己）
- **变现**：纯工具自己用 + 想清楚再说（暂不追求商业化）
- **画布策略**：原 11 屏养成副线保留并举，右侧新增赌注主线屏

## 文件信息
- Ardot fileId: 708281830583504
- URL: https://ardot.tencent.com/file/708281830583504
- 设计风格: Doraemon 蓝白（#4A90D9 主蓝 / #EBF4FA 背景 / #2C3E50 主文字 / #607D8B 辅文字）
  - 赌注主线新增色：警示红 #E74C3C（输/失败态）、胜利绿 #5BA847、赌注金 #F39C12
- 字体: Sarasa Gothic SC（中文 Regular）/ Inter（英文/数字 SemiBold）/ Outfit（Logo）
- 卡片规范: 白底圆角 16-20 + DROP_SHADOW 蓝 8%
- 字体坑: "Sarasa Gothic SC / Medium" 不可用，必须用 Regular

## 历史设计决策（2026-07-29，已被 2026-07-31 转向部分覆盖）
- 习惯 Tab: 汇总屏（日历热力图 + 周/月完成率 + 任务列表）
- 提现流程: 提现到微信钱包
- 充值流程: 充值独立页（微信支付）+「我的」加余额入口
- 添加新愿望: 物品名+目标积分，金额从余额扣

## 关键技术坑
- U() 不能改 svg 字段，svg 必须随 frame Insert 出现；改图标颜色须 D+I 重建
- SVG 用 type:"frame" + svg 属性（完整 SVG 字符串），不能直接用 vector/vectorData
- counterAxisAlignItems 不支持 STRETCH，用 MIN + fill_container 替代
- layoutMode:"NONE" 时不能设 primaryAxisAlignItems/counterAxisAlignItems
- text 必须 set fill 才有颜色（fill 是 hex string）
- fontWeight 用数字字符串 "400"/"600"/"700"
- padding 在 U() 里会被拆成 paddingLeft/Right/Top/Bottom
- batch_edit 跨调用绑定名会失效，每次新建独立绑定

## 未实现（2026-07-31 转向后）
- 优先：写产品定义文档（用户价值/主流程/屏清单）待重阳确认后再动画布
- 新增赌注主线屏：下注玩法屏 / 好友监督列表 / 战绩榜 / 输赢弹窗
- 旧养成副线屏保留，部分改造（今日主页/任务/我的标签微调，奖励成就页侧重战绩）
- 奖励成就页当前进行中的重做（卡 2/3 未建完）暂搁置，等文档定稿后整体规划
