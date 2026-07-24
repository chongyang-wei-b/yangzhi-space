export {}

declare module "vue" {
  type Hooks = App.AppInstance & Page.PageInstance;
  interface ComponentCustomOptions extends Hooks {}
}

/** 微信小程序全局 API 声明（云开发等 wx.* 接口） */
declare const wx: any;