/**
 * 云数据库服务层
 * 封装 wx.cloud.database() 操作，禁止前端缓存
 */
import type { Debt, Record } from '@/types/debt';

const DB = () => {
  if (typeof wx === 'undefined' || !wx.cloud) {
    throw new Error('云开发未初始化，请在微信开发者工具中开通云开发');
  }
  return wx.cloud.database();
};

const _ = () => DB().command;

// ==================== debts 集合 ====================

/** 获取当前用户所有债务 */
export async function getDebts(): Promise<Debt[]> {
  const db = DB();
  const res = await db.collection('debts')
    .orderBy('deadline', 'asc')
    .get();
  return res.data as Debt[];
}

/** 新增债务 */
export async function addDebt(debt: Omit<Debt, '_id' | '_openid'>): Promise<string> {
  const db = DB();
  const res = await db.collection('debts').add({
    data: {
      ...debt,
      createTime: Date.now(),
    },
  });
  return res._id as string;
}

/** 更新债务已还金额 */
export async function updateDebtPaid(debtId: string, newPaid: number): Promise<void> {
  const db = DB();
  await db.collection('debts').doc(debtId).update({
    data: { paid: newPaid },
  });
}

/** 删除债务 */
export async function deleteDebt(debtId: string): Promise<void> {
  const db = DB();
  await db.collection('debts').doc(debtId).remove();
}

// ==================== records 集合 ====================

/** 新增还款记录 */
export async function addRecord(record: Omit<Record, '_id' | '_openid'>): Promise<string> {
  const db = DB();
  const res = await db.collection('records').add({
    data: record,
  });
  return res._id as string;
}

/** 获取本月还款记录 */
export async function getRecordsThisMonth(): Promise<Record[]> {
  const db = DB();
  const cmd = _();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();

  const res = await db.collection('records')
    .where(cmd.and([
      cmd.gte('date', monthStart),
      cmd.lt('date', monthEnd),
    ]))
    .orderBy('date', 'desc')
    .get();
  return res.data as Record[];
}

/** 获取所有还款记录（用于日历展示 + 导出） */
export async function getAllRecords(): Promise<Record[]> {
  const db = DB();
  const res = await db.collection('records')
    .orderBy('date', 'desc')
    .get();
  return res.data as Record[];
}

// ==================== 用户 ====================

/** 通过云函数获取 openid */
export async function getOpenId(): Promise<string> {
  const res = await wx.cloud.callFunction({ name: 'login' });
  return (res.result as { openid: string }).openid;
}

// ==================== 冷启动 ====================

/** 检查是否需要冷启动初始化 */
export async function checkAndInit(): Promise<boolean> {
  const debts = await getDebts();
  if (debts.length > 0) return false;

  // 写入预置示例数据
  const presets: Omit<Debt, '_id' | '_openid'>[] = [
    {
      name: '车贷',
      type: 'loan',
      total: 40000,
      paid: 8000,
      deadline: new Date('2026-12-31').getTime(),
      remark: '预置示例',
      createTime: Date.now(),
    },
    {
      name: '驾考科目一',
      type: 'study',
      total: 10,
      paid: 2,
      deadline: new Date('2026-09-30').getTime(),
      remark: '预置示例',
      createTime: Date.now(),
    },
  ];

  for (const p of presets) {
    await addDebt(p);
  }
  return true;
}

// ==================== 导出 ====================

/** 导出所有数据为 JSON */
export async function exportAllData(): Promise<string> {
  const [debts, records] = await Promise.all([getDebts(), getAllRecords()]);
  return JSON.stringify({ debts, records, exportTime: Date.now() }, null, 2);
}
