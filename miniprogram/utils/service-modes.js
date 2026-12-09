/**
 * 服务模式配置 —— 与 Web 端 src/lib/service-modes.ts 完全一致
 * ------------------------------------------------------------
 * 首页与发布页共用的两种服务 Tab（物品代取 / 校园帮办）。
 * 字段名、快捷入口、说明语全部与网页手机版一致。
 */
/** 帮办类型 */
const ERRAND_TYPES = ["代买商品", "打印复印", "食堂带餐", "排队借还", "其他帮办"];
/** 服务模式配置 */
const SERVICE_MODES = {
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
            { key: "express", label: "取快递", category: "快递", icon: "package" },
            { key: "book", label: "书籍文件", category: "书籍", icon: "book" },
            { key: "food", label: "外卖餐食", category: "食物外卖", icon: "food" },
            { key: "other", label: "其他物品", category: "其他", icon: "add" },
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
            { key: "buy", label: "代买商品", category: "日用品", errandType: "代买商品", icon: "shop-bag" },
            { key: "print", label: "打印复印", category: "学习资料", errandType: "打印复印", icon: "document" },
            { key: "meal", label: "食堂带餐", category: "日用品", errandType: "食堂带餐", icon: "food" },
            { key: "queue", label: "排队借还", category: "其他", errandType: "排队借还", icon: "clock" },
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
const SERVICE_TABS = [SERVICE_MODES.pickup, SERVICE_MODES.errand];
/** 从 URL / 状态里安全解析服务模式 */
function parseServiceMode(raw) {
    return raw === "errand" ? "errand" : "pickup";
}
/** 首页分类筛选条（与 Web 端 FILTERS 完全一致） */
const HOME_FILTERS = ["全部", "书籍", "快递", "学习资料", "文具", "日用品", "食物外卖"];
/** 发布页物品分类（与 Web 端 ITEM_CATEGORIES 一致） */
const ITEM_CATEGORIES = [
    "快递",
    "书籍",
    "学习资料",
    "文具",
    "日用品",
    "食物外卖",
    "衣物",
    "活动物资",
    "电子配件",
    "其他",
];
/** 发布页提示标签（与 Web 端 ITEM_TAGS 一致） */
const ITEM_TAGS = ["注意防潮", "轻拿轻放"];
/** 申诉理由（与 Web 端 APPEAL_REASONS 一致） */
const APPEAL_REASONS = [
    "对信誉扣分提出异议",
    "因不可抗力无法按时完成",
    "对取消责任认定有异议",
    "接单方未按约定完成",
    "凭证或交接记录有误",
    "其他异议",
];
/** 申诉状态文案（与 Web 端 APPEAL_STATUS_TEXT 一致） */
const APPEAL_STATUS_TEXT = {
    PENDING: "待处理",
    APPROVED: "申诉成立",
    REJECTED: "申诉不成立",
    PENDING_COMPENSATION: "需补充材料",
    REPLIED: "已回复",
};
/** 申诉状态标签色（与 Web 端 APPEAL_STATUS_TONE 一致） */
const APPEAL_STATUS_TONE = {
    PENDING: "m-tag-orange",
    APPROVED: "m-tag-green",
    REJECTED: "m-tag-red",
    PENDING_COMPENSATION: "m-tag-gray",
    REPLIED: "m-tag-gray",
};
/** 申诉状态筛选（与 Web 端一致） */
const APPEAL_FILTERS = [
    { key: "ALL", label: "全部" },
    { key: "PENDING", label: "待处理" },
    { key: "APPROVED", label: "申诉成立" },
    { key: "REJECTED", label: "申诉不成立" },
    { key: "PENDING_COMPENSATION", label: "需补充材料" },
];
/** 交易类型文案（与 Web 端 TX_TYPE_TEXT 一致） */
const TX_TYPE_TEXT = {
    INITIAL: "注册记录",
    FREEZE: "委托发布记录",
    SETTLEMENT: "完成收益记录",
    REFUND: "取消记录",
    APPEAL_ADJUSTMENT: "申诉处理记录",
};
/** 报酬上限 / 下限（与 Web 端一致） */
const MAX_REWARD = 200;
const MIN_REWARD = 1;
module.exports = {
    ERRAND_TYPES,
    SERVICE_MODES,
    SERVICE_TABS,
    parseServiceMode,
    HOME_FILTERS,
    ITEM_CATEGORIES,
    ITEM_TAGS,
    APPEAL_REASONS,
    APPEAL_STATUS_TEXT,
    APPEAL_STATUS_TONE,
    APPEAL_FILTERS,
    TX_TYPE_TEXT,
    MAX_REWARD,
    MIN_REWARD,
};
