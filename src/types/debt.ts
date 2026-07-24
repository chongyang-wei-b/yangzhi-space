/**
 * 《还债人生》类型定义
 */

/** 债务类型 */
export type DebtType = 'loan' | 'study';

/** 债务记录 — 对应云数据库 debts 集合 */
export interface Debt {
  _id?: string;
  _openid?: string;
  name: string;           // 债务名称，如"房贷"、"驾考科目一"
  type: DebtType;         // 'loan' 贷款 | 'study' 学习
  total: number;          // 总金额(loan) 或 总课时数(study)
  paid: number;           // 已还金额 或 已学课时
  deadline: number;       // 截止日期时间戳
  remark?: string;        // 备注
  createTime: number;     // 创建时间戳
}

/** 还款记录 — 对应云数据库 records 集合 */
export interface Record {
  _id?: string;
  _openid?: string;
  debtId: string;         // 关联 debts._id
  debtName: string;       // 冗余存储债务名称
  amount: number;         // 本次还款金额 或 学习分钟数
  type: DebtType;         // 'loan' | 'study'
  date: number;           // 操作日期时间戳
}

/** 债务卡片展示用结构 */
export interface DebtDisplay extends Debt {
  remaining: number;      // 剩余天数（负数=已逾期）
  remainingText: string;  // 剩余天数展示文本
  progress: number;       // 进度百分比 0~100
  isSettled: boolean;     // 是否已结清
}

/** 统计概览 */
export interface StatsOverview {
  totalLoan: number;      // 贷款总额
  paidLoan: number;       // 已还贷款
  totalStudy: number;     // 学习总课时
  paidStudy: number;      // 已学课时
  overallProgress: number; // 总体完成率 0~100
}
