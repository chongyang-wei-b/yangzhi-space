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
  { id: 'menu', name: '点菜助手', description: '选菜、组合菜单、记录是谁点的', category: '生活', icon: '餐', color: 'green', route: '/pages/menu/index' },
  { id: 'expenses', name: '随手记账', description: '记录日常收支', category: '生活', icon: '账', color: 'amber' },
  { id: 'todo', name: '待办清单', description: '安排今天的小事', category: '效率', icon: '✓', color: 'blue' },
  { id: 'convert', name: '单位换算', description: '常用数据快速换算', category: '开发', icon: '⇄', color: 'purple' }
];
