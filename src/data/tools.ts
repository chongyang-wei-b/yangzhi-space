export type ToolCategory = '生活' | '效率' | '开发';
export interface SpaceTool {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  icon: string;
  color: string;
  route?: string;
}

// A tool becomes active only when its independent page has been registered.
export const spaceTools: SpaceTool[] = [
  { id: 'menu', name: '点菜助手', description: '自由加菜、汇总采购食材', category: '生活', icon: '餐', color: 'green', route: '/pages/menu/index' },
  { id: 'compare', name: '商品性价比', description: '拍照识别规格，计算单位价格', category: '生活', icon: '比', color: 'amber', route: '/pages/compare/index' },
  { id: 'expenses', name: '随手记账', description: '记录日常收支', category: '生活', icon: '账', color: 'amber' },
  { id: 'todo', name: '待办清单', description: '安排今天的小事', category: '效率', icon: '✓', color: 'blue' },
  { id: 'convert', name: '单位换算', description: '常用数据快速换算', category: '开发', icon: '⇄', color: 'purple' }
];
