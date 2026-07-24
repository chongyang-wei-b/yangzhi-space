/**
 * 工具函数
 */
import type { Debt, DebtDisplay, StatsOverview } from '@/types/debt';

/** 驾校时薪（元/小时），用于励志换算 */
const TUTOR_RATE = 80;

/**
 * 计算剩余天数
 * @returns 正数=剩余天数，负数=已逾期天数
 */
export function calcRemaining(deadline: number): number {
  const now = Date.now();
  const diff = deadline - now;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

/** 剩余天数展示文本 */
export function remainingText(days: number): string {
  if (days < 0) return `已逾期 ${Math.abs(days)} 天`;
  if (days === 0) return '今日截止';
  return `剩余 ${days} 天`;
}

/** 计算进度百分比 0~100 */
export function calcProgress(paid: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((paid / total) * 100));
}

/** 是否已结清 */
export function isSettled(paid: number, total: number): boolean {
  return paid >= total;
}

/** 将 Debt 转为 DebtDisplay */
export function toDisplay(debt: Debt): DebtDisplay {
  const remaining = calcRemaining(debt.deadline);
  return {
    ...debt,
    remaining,
    remainingText: remainingText(remaining),
    progress: calcProgress(debt.paid, debt.total),
    isSettled: isSettled(debt.paid, debt.total),
  };
}

/** 计算统计概览 */
export function calcStats(debts: Debt[]): StatsOverview {
  let totalLoan = 0, paidLoan = 0, totalStudy = 0, paidStudy = 0;
  for (const d of debts) {
    if (d.type === 'loan') {
      totalLoan += d.total;
      paidLoan += d.paid;
    } else {
      totalStudy += d.total;
      paidStudy += d.paid;
    }
  }
  const totalAll = totalLoan + totalStudy;
  const paidAll = paidLoan + paidStudy;
  return {
    totalLoan, paidLoan, totalStudy, paidStudy,
    overallProgress: calcProgress(paidAll, totalAll),
  };
}

/**
 * 励志换算：学习分钟数 → 等效金额
 * 公式: Y = X/60 * 时薪
 */
export function studyToMoney(minutes: number): number {
  return Math.round((minutes / 60) * TUTOR_RATE);
}

/** 格式化日期为 YYYY-MM-DD */
export function formatDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 格式化日期为 M月D日 */
export function formatDateShort(ts: number): string {
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

/** 格式化日期+时间 M月D日 HH:MM */
export function formatDateTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** 获取某月天数 */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** 判断是否同一天 */
export function isSameDay(ts1: number, ts2: number): boolean {
  const d1 = new Date(ts1);
  const d2 = new Date(ts2);
  return d1.getFullYear() === d2.getFullYear()
    && d1.getMonth() === d2.getMonth()
    && d1.getDate() === d2.getDate();
}

/** 类型标签 */
export function typeLabel(type: string): string {
  return type === 'loan' ? '贷款' : '学习';
}

/** 类型颜色 */
export function typeColor(type: string): string {
  return type === 'loan' ? '#e94560' : '#4ecca3';
}
