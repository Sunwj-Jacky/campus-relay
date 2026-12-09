/* ============================================================
   服务模式配置 —— 「物品代取」与「校园帮办」
   ------------------------------------------------------------
   两个模式共用同一套委托模型（不引入新的后端实体），
   差异只体现在：字段叫法、快捷选项、表单步骤标题与提示语。
   首页切换 → 带着 service 参数进入发布页 → 发布页按模式渲染表单。
   ============================================================ */

export type ServiceMode = "pickup" | "errand";

/** 帮办事项分类（校园帮办的快捷选项） */
export const ERRAND_TYPES = [
  "代买商品",
  "打印复印",
  "食堂带餐",
  "排队借还",
  "其他帮办",
] as const;
export type ErrandType = (typeof ERRAND_TYPES)[number];

export interface ServiceModeConfig {
  key: ServiceMode;
  /** Tab 上的标题 */
  label: string;
  /** Tab 上的副标题 */
  hint: string;
  /** 第一个地点字段的名字 */
  pickupLabel: string;
  /** 第二个地点字段的名字 */
  deliveryLabel: string;
  /** 第一个地点字段的占位提示 */
  pickupPlaceholder: string;
  /** 第二个地点字段的占位提示 */
  deliveryPlaceholder: string;
  /** 地点标记字（取 / 送 / 办 / 交） */
  pickupMark: string;
  deliveryMark: string;
  /** 首页快捷入口 */
  shortcuts: { key: string; label: string; category: string; errandType?: ErrandType }[];
  /** 分类下拉的默认值 */
  defaultCategory: string;
  /** 期望报酬快捷金额 */
  rewardPresets: number[];
  /** 发布按钮文案 */
  actionLabel: string;
  /** 流程标题（发布页顶部） */
  flowTitle: string;
  /** 流程副标题 */
  flowSub: string;
  /** 发布页「名称」字段标签 —— 物品代取叫物品名称，帮办叫事项名称 */
  itemNameLabel: string;
  /** 发布页「分类」字段标签 */
  itemCategoryLabel: string;
  /** 发布页条目区块标题（物品 / 帮办事项） */
  itemSectionLabel: string;
  /** 条目单位（件 / 项） */
  itemUnit: string;
  /** 添加条目按钮文案 */
  addItemLabel: string;
}

export const SERVICE_MODES: Record<ServiceMode, ServiceModeConfig> = {
  pickup: {
    key: "pickup",
    label: "物品代取",
    hint: "代领快递、书籍与物品",
    pickupLabel: "取件地点",
    deliveryLabel: "送达地点",
    pickupPlaceholder: "例如：明德楼、品园宿舍",
    deliveryPlaceholder: "选择校内目的地",
    pickupMark: "取",
    deliveryMark: "送",
    shortcuts: [
      { key: "express", label: "取快递", category: "快递" },
      { key: "book", label: "书籍文件", category: "书籍" },
      { key: "food", label: "外卖餐食", category: "食物外卖" },
      { key: "other", label: "其他物品", category: "其他" },
    ],
    defaultCategory: "快递",
    rewardPresets: [5, 10, 15, 20, 30],
    actionLabel: "发布代取委托",
    flowTitle: "发布代取委托",
    flowSub: "取件 · 送达 · 物品 · 时间 · 报酬",
    itemNameLabel: "物品名称",
    itemCategoryLabel: "物品分类",
    itemSectionLabel: "物品",
    itemUnit: "件",
    addItemLabel: "再加一件物品",
  },
  errand: {
    key: "errand",
    label: "校园帮办",
    hint: "代买、打印、带餐、排队",
    pickupLabel: "帮办地点",
    deliveryLabel: "交付地点",
    pickupPlaceholder: "例如：明德楼门口、图书馆",
    deliveryPlaceholder: "选择交接或送达地点",
    pickupMark: "办",
    deliveryMark: "交",
    shortcuts: [
      { key: "buy", label: "代买商品", category: "日用品", errandType: "代买商品" },
      { key: "print", label: "打印复印", category: "学习资料", errandType: "打印复印" },
      { key: "meal", label: "食堂带餐", category: "日用品", errandType: "食堂带餐" },
      { key: "queue", label: "排队借还", category: "其他", errandType: "排队借还" },
    ],
    defaultCategory: "其他",
    rewardPresets: [5, 8, 10, 15, 20],
    actionLabel: "发布帮办需求",
    flowTitle: "发布帮办需求",
    flowSub: "帮办 · 交付 · 需求 · 时间 · 报酬",
    itemNameLabel: "事项名称",
    itemCategoryLabel: "事项分类",
    itemSectionLabel: "帮办事项",
    itemUnit: "项",
    addItemLabel: "再加一项帮办事项",
  },
};

/** 首页与发布页共用的两种服务 Tab（顺序固定） */
export const SERVICE_TABS = [SERVICE_MODES.pickup, SERVICE_MODES.errand] as const;

/** 从 URL / 状态里安全解析服务模式 */
export function parseServiceMode(raw: unknown): ServiceMode {
  return raw === "errand" ? "errand" : "pickup";
}
