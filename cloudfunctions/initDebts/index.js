// 云函数：initDebts
// 冷启动：首次使用时写入预置示例数据
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  // 检查是否已有数据
  const countResult = await db.collection('debts').where({ _openid: openid }).count();
  if (countResult.total > 0) {
    return { success: true, message: '已有数据，跳过初始化', initialized: false };
  }

  // 写入预置示例数据
  const presets = [
    {
      name: '车贷',
      type: 'loan',
      total: 40000,
      paid: 8000,
      deadline: new Date('2026-12-31T23:59:59').getTime(),
      remark: '预置示例',
      createTime: Date.now(),
    },
    {
      name: '驾考科目一',
      type: 'study',
      total: 10,
      paid: 2,
      deadline: new Date('2026-09-30T23:59:59').getTime(),
      remark: '预置示例',
      createTime: Date.now(),
    },
  ];

  for (const p of presets) {
    await db.collection('debts').add({ data: p });
  }

  return { success: true, message: '冷启动数据已初始化', initialized: true, count: presets.length };
};
