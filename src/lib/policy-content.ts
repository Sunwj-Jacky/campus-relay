/**
 * Campus Relay — 规则 / 关于 页面内容源
 *
 * 所有数字均取自课程数据库 ruc_campus 的 17 张关系表实测结果
 * （见 src/lib/data/*.json），非虚构。
 * 快照时间：2026-12-05 00:00:00（北京时间）
 */

export type PolicyBlock =
  | { kind: "p"; text: string }
  | { kind: "h"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "flow"; steps: string[] }
  | { kind: "note"; text: string };

export interface PolicySection {
  id: string;
  num: string;
  title: string;
  en: string;
  blocks: PolicyBlock[];
}

export interface PolicyDoc {
  eyebrow: string;
  en: string;
  title: string;
  subtitle: string;
  updated: string;
  sections: PolicySection[];
}

/* ============================================================
   规则中心
   ============================================================ */

export const SCORING: PolicyDoc = {
  eyebrow: "CAMPUS RELAY / GUIDELINES",
  en: "规则中心",
  title: "计分标准",
  subtitle:
    "平台通过客观履约记录与双方评价，综合反映用户的履约表现。所有计分行为均由系统自动写入账本，不受人工干预。",
  updated: "2026-12",
  sections: [
    {
      id: "timeliness",
      num: "01",
      title: "履约时效",
      en: "Timeliness",
      blocks: [
        {
          kind: "p",
          text: "每一笔委托在发布时携带明确的截止时间（deadline）。代理人完成领取并交付后，系统比对交付时刻与截止时刻，据此判定该项履约记录的归属。",
        },
        {
          kind: "table",
          head: ["情形", "判定", "计分方向"],
          rows: [
            ["在截止时间前完成交付", "按时完成", "正向记录"],
            ["超过截止时间完成交付", "超时完成", "转入异常记录，不追加正分"],
            ["超过截止时间未完成", "任务过期", "任务状态置为 EXPIRED，不产生计分"],
          ],
        },
        {
          kind: "p",
          text: "在本课程数据集的 2,000 条委托中，1,250 条处于 COMPLETED 状态。经逐条比对交付时刻与截止时刻，这 1,250 条履约记录全部在截止时间前完成交付，准点履约率为 100.00%。",
        },
        {
          kind: "note",
          text: "说明：准点履约率在数据集中之所以为满分，是因为模拟数据的生成过程只写入按时完成的任务；它反映的是当前快照的事实，不构成对未来真实履约分布的预测。",
        },
      ],
    },
    {
      id: "review",
      num: "02",
      title: "双向评价",
      en: "Mutual Review",
      blocks: [
        {
          kind: "p",
          text: "委托成功后，双方各有一次评价机会。评价等级共三档，评价记录写入 Review 表，并同步在 CreditLedger 中生成对应的信誉分流水。",
        },
        {
          kind: "table",
          head: ["评价等级", "含义", "委托人评价代理人", "代理人评价委托人"],
          rows: [
            ["GOOD", "满意", "+1", "+1"],
            ["NEUTRAL", "一般，不加分也不扣分", "0", "0"],
            ["BAD", "不满意", "-3", "-3"],
          ],
        },
        {
          kind: "p",
          text: "当前快照中共有 1,000 条评价记录：GOOD 800 条、NEUTRAL 150 条、BAD 50 条。其中 850 条通过 ReviewCredit 关联到信誉分流水，其余为中性评价，不影响信誉分。",
        },
        {
          kind: "list",
          items: [
            "委托人对代理人的评价侧重服务的准时程度与物品完好状态；",
            "代理人对委托人的评价侧重描述准确程度与交接配合程度；",
            "评价一经提交不可自行修改，争议可通过申诉流程处理。",
          ],
        },
      ],
    },
    {
      id: "exception",
      num: "03",
      title: "异常与特殊情况",
      en: "Exceptions",
      blocks: [
        {
          kind: "p",
          text: "并非所有未完成的任务都代表失信。系统按接单记录的结束类型（end_type）区分责任归属，只有归属于责任方的异常才触发扣分。",
        },
        {
          kind: "table",
          head: ["结束类型", "责任归属", "信誉分", "数据集中条目数"],
          rows: [
            ["COMPLETED", "—", "+2", "1,250"],
            ["AGENT_WITHDRAW", "代理人", "-5", "410"],
            ["PUBLISHER_CANCEL", "委托人", "-5", "100"],
            ["TIMEOUT", "代理人", "-5", "49"],
            ["ADMIN_TERMINATE", "管理员裁定", "按裁定结果", "0"],
          ],
        },
        {
          kind: "p",
          text: "接单方主动放弃与委托人中途取消均属需记录在案的履约事实，二者扣分幅度相同，但扣分对象不同：接单前主动退出记在代理人身上，接单后由委托人取消记在委托人身上。",
        },
        {
          kind: "list",
          items: [
            "双方协商一致取消：由双方在订单页共同发起，取消记录保留在案，不单独扣分；",
            "不可抗力：可提交申诉并附证明材料，经管理员审核后恢复相应扣分；",
            "争议与申诉处理：依《申诉流程》页面所列条件与时限执行。",
          ],
        },
      ],
    },
  ],
};

export const APPEALS: PolicyDoc = {
  eyebrow: "CAMPUS RELAY / GUIDELINES",
  en: "规则中心",
  title: "申诉流程",
  subtitle:
    "申诉是平台内建的纠错机制。每一笔被拒绝的扣分或被冻结的结算，都存在一条可追溯的申诉路径。",
  updated: "2026-12",
  sections: [
    {
      id: "scope",
      num: "01",
      title: "可申诉范围",
      en: "Scope",
      blocks: [
        {
          kind: "p",
          text: "申诉仅针对已经产生的确定性记录，即已经写入账本的信誉分扣减或已经完成的资金结算。以下情形不在可申诉范围内：",
        },
        {
          kind: "list",
          items: [
            "委托尚未接单、尚未产生的评价与计分；",
            "对任务描述本身的内容偏好（例如希望报酬更高）；",
            "已经由同一申诉事项获得过补偿的重复申请；",
            "超出时限且无正当理由说明的申请。",
          ],
        },
        {
          kind: "table",
          head: ["申诉事由", "针对对象", "数据集中条目数"],
          rows: [
            ["对该次信誉扣分提出异议", "CreditLedger 流水", "50"],
            ["对已结算的服务质量及报酬提出争议", "Transaction 结算", "25"],
            ["对已结算任务的额外搬运报酬提出争议", "Transaction 结算", "5"],
          ],
        },
      ],
    },
    {
      id: "materials",
      num: "02",
      title: "提交材料",
      en: "Materials",
      blocks: [
        {
          kind: "p",
          text: "申诉单必须包含申诉事由、证据材料与联系方式三项。证据材料以文字说明为主，可以引用交接记录、聊天记录描述、平台内的接单凭证图片等。",
        },
        {
          kind: "flow",
          steps: [
            "在「我的接力」或订单详情页找到对应记录，选择「申诉 / 账本」；",
            "选择申诉类型，指明被申诉的流水或结算编号；",
            "填写申诉理由，并在证据栏说明情况经过；",
            "提交后申诉单进入 PENDING 状态，等待管理员处理。",
          ],
        },
        {
          kind: "note",
          text: "当前数据集的 80 条申诉全部附有证据说明（模拟情况说明及交接记录），这与材料要求一致。",
        },
      ],
    },
    {
      id: "review",
      num: "03",
      title: "处理步骤",
      en: "Review",
      blocks: [
        {
          kind: "p",
          text: "管理员在管理台逐条处理申诉。审核结论直接写入 Appeal 表的 status 与 resolution 字段，处理过程可追溯。",
        },
        {
          kind: "table",
          head: ["审核结论", "含义", "后续动作", "数据集中条目数"],
          rows: [
            ["APPROVED", "申诉成立", "恢复被扣信誉分或退还模拟币", "35"],
            ["REJECTED", "申诉不成立", "维持原判定，申诉结束", "25"],
            ["PENDING", "尚未处理", "等待管理员处理", "15"],
            ["PENDING_COMPENSATION", "成立但补偿待执行", "记录补偿方案，待余额可用时扣款", "5"],
          ],
        },
        {
          kind: "p",
          text: "信誉分申诉通过后，系统以一条新的 CreditLedger 流水冲抵原扣分。数据集中该类冲抵共 25 条，其中 24 条冲抵 5 分、1 条冲抵 3 分，与原扣分金额严格对应。",
        },
      ],
    },
    {
      id: "timeline",
      num: "04",
      title: "处理时限",
      en: "Timeline",
      blocks: [
        {
          kind: "p",
          text: "申诉自提交起进入待处理队列。管理员应当在同一工作日内完成审核；在数据集中，已完成审核的 65 条申诉从创建到审核完成的中位耗时为 0.12 小时，最长 0.13 小时。",
        },
        {
          kind: "list",
          items: [
            "申诉申请应在相关记录产生后的 7 个自然日内提出；",
            "审核结论一经写入 Appeal 表，申诉单不再变更；",
            "申诉补偿涉及模拟币扣款时，若委托人可用余额不足，补偿进入 PENDING_COMPENSATION，待余额恢复后执行；",
            "对审核结论仍有异议的，可在收到结论后向项目邮箱反映，由管理员复核。",
          ],
        },
      ],
    },
  ],
};

export const REPUTATION: PolicyDoc = {
  eyebrow: "CAMPUS RELAY / GUIDELINES",
  en: "规则中心",
  title: "信誉分说明",
  subtitle:
    "信誉分是平台对账户履约表现的量化刻度。它从账本流水实时汇总而来，不是一个可以人工直接编辑的字段。",
  updated: "2026-12",
  sections: [
    {
      id: "initial",
      num: "01",
      title: "初始分数",
      en: "Initial Score",
      blocks: [
        {
          kind: "p",
          text: "每个账户在注册时获得初始信誉分 100 分，并获得 100 枚模拟币作为初始赠予。数据库中的 StudentAccount 视图以固定基数 100 加上该账户全部信誉流水的累计值计算当前分数。",
        },
        {
          kind: "p",
          text: "初始赠予记录在 Transaction 表中，类型为 INITIAL。当前快照共 500 个学生账户，其中 495 个为 ACTIVE 状态，5 个为 SUSPENDED 状态。",
        },
      ],
    },
    {
      id: "changes",
      num: "02",
      title: "加减分规则",
      en: "Score Changes",
      blocks: [
        {
          kind: "p",
          text: "所有信誉分变动都以流水形式写入 CreditLedger 表，每条流水包含变动值、原因与发生时刻。当前快照共 2,635 条流水。",
        },
        {
          kind: "table",
          head: ["事件", "变动", "流水条数", "来源表"],
          rows: [
            ["成功完成代领", "+2", "1,250", "AcceptanceCredit"],
            ["委托者评价：GOOD", "+1", "800", "ReviewCredit"],
            ["委托者评价：NEUTRAL", "0", "150", "—"],
            ["委托者评价：BAD", "-3", "50", "ReviewCredit"],
            ["领取前主动退出", "-5", "410", "AcceptanceCredit"],
            ["接单后委托者取消", "-5", "100", "AcceptanceCredit"],
            ["申诉通过，恢复原扣分", "+5 / +3", "25", "AppealCredit"],
          ],
        },
        {
          kind: "note",
          text: "「领取前主动退出」与「接单后委托者取消」虽然扣分幅度相同，但扣分对象不同：前者记在代理人账上，后者记在委托人账上，由 AcceptanceCredit 的 event_type 字段区分。",
        },
      ],
    },
    {
      id: "levels",
      num: "03",
      title: "等级划分",
      en: "Levels",
      blocks: [
        {
          kind: "p",
          text: "信誉分不设固定等级标签，按分数区间呈现账户在当前快照中的分布情况。",
        },
        {
          kind: "table",
          head: ["分数区间", "人数", "占比", "说明"],
          rows: [
            ["0 – 79", "1", "0.2%", "严重失信，建议限制参与"],
            ["80 – 94", "46", "9.2%", "存在多次异常记录"],
            ["95 – 104", "315", "63.0%", "常规账户，主要分布区间"],
            ["105 – 119", "132", "26.4%", "履约记录良好"],
            ["120 及以上", "6", "1.2%", "长期稳定履约"],
          ],
        },
        {
          kind: "p",
          text: "500 个账户的信誉分最低为 77，最高为 137，中位数为 100，平均值 101.45。",
        },
      ],
    },
    {
      id: "recovery",
      num: "04",
      title: "恢复机制",
      en: "Recovery",
      blocks: [
        {
          kind: "p",
          text: "信誉分并非只增不减。系统在两种情况下自动恢复分数：",
        },
        {
          kind: "list",
          items: [
            "申诉成立：管理员审核通过后，系统写入一条与原扣分等额的冲抵流水，原扣分记录保留在账本中，不作删除；",
            "后续正常履约：代理人再次成功完成代领可获得 +2，委托人获得 GOOD 评价可获得 +1，分数随行为自然回升。",
          ],
        },
        {
          kind: "p",
          text:           "被扣分后信誉分低于 80 的账户，其累计扣除幅度等同于该账户当前分数距 80 分的差额。此阈值取自同一数据快照，仅作为课程演示中的参考口径，不代表任何正式产品的风控标准。",
        },
      ],
    },
  ],
};

export const PRIVACY: PolicyDoc = {
  eyebrow: "CAMPUS RELAY / LEGAL",
  en: "法律与隐私",
  title: "隐私政策",
  subtitle:
    "本政策说明校园接力在课程演示范围内如何收集、使用、存储与保护用户信息，以及用户对自身信息享有的权利。",
  updated: "2026-12",
  sections: [
    {
      id: "collect",
      num: "01",
      title: "信息收集",
      en: "Collection",
      blocks: [
        {
          kind: "p",
          text: "平台仅收集为完成代领服务所必需的信息，不收集与该目的无关的个人数据。",
        },
        {
          kind: "table",
          head: ["信息项", "来源", "用途", "对应表"],
          rows: [
            ["姓名", "注册时填写", "校内身份核验与交接识别", "Student.name"],
            ["学号", "注册时填写", "账户唯一标识，格式 S + 六位数字", "Student.student_id"],
            ["密码哈希", "注册时生成", "登录校验，平台不保存明文", "Student.password_hash"],
            ["注册时间", "系统写入", "账户生命周期记录", "Student.registered_at"],
            ["账户状态", "系统写入", "限制或恢复账户参与", "Student.account_status"],
          ],
        },
        {
          kind: "p",
          text: "委托与接单过程中产生的记录，包括物品描述、取送地点、时间节点、评价与凭证图片，属于履约过程数据，与账户一同保存。当前快照涉及 2,000 条委托、3,760 件物品、4,627 条图片记录。",
        },
      ],
    },
    {
      id: "purpose",
      num: "02",
      title: "使用目的",
      en: "Purpose",
      blocks: [
        {
          kind: "p",
          text: "所收集信息仅用于以下目的，不用于其他用途，亦不向第三方出售或共享：",
        },
        {
          kind: "list",
          items: [
            "认证用户身份并维持登录状态；",
            "在委托大厅中展示与地点、报酬、时间相关的委托信息；",
            "计算并记录信誉分与模拟币余额；",
            "处理申诉并生成处理结论；",
            "在校内范围内容忍被投诉的违规行为。",
          ],
        },
      ],
    },
    {
      id: "storage",
      num: "03",
      title: "存储方式",
      en: "Storage",
      blocks: [
        {
          kind: "p",
          text: "服务端数据存放于 MySQL 数据库 ruc_campus，使用 InnoDB 引擎与 utf8mb4 字符集，时间字段统一为北京时间（UTC+8）的 DATETIME 类型。",
        },
        {
          kind: "list",
          items: [
            "密码不以明文形式存储，而是使用 PBKDF2-HMAC-SHA256 算法加盐派生，迭代次数 120000，存储格式为 pbkdf2_sha256$迭代次数$盐值$摘要值；",
            "盐值在每次生成密码时随机产生，同一账户的多次注册不会产生相同摘要；",
            "会话信息存放于浏览器本地存储（localStorage），仅用于保持登录态，不包含密码；",
            "图片以文件形式存放于静态目录，数据库仅记录相对路径，不存储二进制内容。",
          ],
        },
        {
          kind: "note",
          text: "本项目为数据库课程演示作品，数据仅保存在课程实验环境中，不用于生产环境，也不构成任何形式的商业服务。",
        },
      ],
    },
    {
      id: "thirdparty",
      num: "04",
      title: "第三方服务",
      en: "Third Parties",
      blocks: [
        {
          kind: "p",
          text: "平台自身不接入第三方分析与广告服务。与平台相关的外部服务仅有两项：",
        },
        {
          kind: "table",
          head: ["服务", "提供方", "用途", "数据流向"],
          rows: [
            ["OpenStreetMap", "OpenStreetMap 基金会及贡献者", "校园地点底图数据", "仅读取公开地图数据，不上传用户信息"],
            ["Google Fonts", "Google", "网页字体文件", "请求由浏览器直接发出，不携带平台用户数据"],
          ],
        },
      ],
    },
    {
      id: "rights",
      num: "05",
      title: "用户权利",
      en: "User Rights",
      blocks: [
        {
          kind: "p",
          text: "用户对其在平台中的个人信息享有以下权利：",
        },
        {
          kind: "list",
          items: [
            "查阅权：可在「我的账户」中查看自身的账户信息、任务记录、账本流水与申诉记录；",
            "更正权：账户信息有误时，可通过项目邮箱提出更正请求；",
            "申诉权：对信誉分扣减或资金结算有异议时，可依《申诉流程》提交申诉；",
            "删除权：可要求删除与本人相关的数据记录，但为保持账本完整性，已结算交易的相关记录需保留其结算痕迹；",
            "拒绝进一步使用：可要求停止将本人信息用于除履约之外的其他用途。",
          ],
        },
        {
          kind: "p",
          text:           "行使上述权利的联系方式见页脚的「联系方式」入口。",
        },
      ],
    },
  ],
};

export const ABOUT: PolicyDoc = {
  eyebrow: "CAMPUS RELAY / ABOUT",
  en: "关于",
  title: "项目介绍",
  subtitle:
    "校园接力是中国人民大学中关村校区的物品代领对接平台，也是《数据库系统概论》课程的完整作品。",
  updated: "2026-12",
  sections: [
    {
      id: "background",
      num: "01",
      title: "项目背景",
      en: "Background",
      blocks: [
        {
          kind: "p",
          text: "在中关村校区的日常学习生活中，代取快递、代领教材、代带实验材料一类的小额委托高度分散，主要通过即时通讯群聊完成。这类委托缺少统一记录，委托方无法追踪进度，代理方也难以形成可复用的履约记录。",
        },
        {
          kind: "p",
          text: "校园接力试图为这类委托提供一个结构化的承接层：以委托单为基本单元，以履约记录与双向评价构成信誉体系，以模拟币完成校内结算。",
        },
      ],
    },
    {
      id: "goals",
      num: "02",
      title: "项目目标",
      en: "Goals",
      blocks: [
        {
          kind: "list",
          items: [
            "把散落在聊天记录中的校园代领需求，收敛为结构化、可检索、可追踪的委托；",
            "建立可量化、可追溯的信誉体系，使可靠的代理方能被优先识别；",
            "用完整的关系模型支撑业务，而不是用宽表或文档数据库回避建模问题；",
            "在真实 MySQL 实例上完成从数据导入、约束校验到前端交互的端到端验证。",
          ],
        },
      ],
    },
    {
      id: "features",
      num: "03",
      title: "核心功能",
      en: "Core Features",
      blocks: [
        {
          kind: "table",
          head: ["功能", "说明", "涉及表"],
          rows: [
            ["发布委托", "填写物品、取送地点、报酬与截止时间", "Task / ItemPackage / Item"],
            ["接单履约", "接单、领取、双方确认，全过程留痕", "TaskAcceptance / Image"],
            ["模拟币结算", "发布时冻结，完成后结算，异常时退款", "Transaction / CurrencyLedger"],
            ["双向评价", "三档评价，双方各一次机会", "Review / ReviewCredit"],
            ["信誉分体系", "履约与评价实时折算为信誉分", "CreditLedger"],
            ["申诉处理", "资金与信誉争议的管理员审核流程", "Appeal / AppealCredit"],
            ["校园地图", "87 个校内地点的定位与路线展示", "Location / LocationAlias"],
          ],
        },
      ],
    },
    {
      id: "audience",
      num: "04",
      title: "服务对象",
      en: "Audience",
      blocks: [
        {
          kind: "p",
          text: "服务对象为中国人民大学中关村校区的在校学生，以及承担申诉审核与数据维护工作的教师与助教。",
        },
        {
          kind: "p",
          text: "当前演示数据集包含 500 名学生、5 名管理员、87 个校内地点、2,000 条委托与 2,089 条接单记录。所有学生账户共享同一测试密码，仅限课程本地演示使用。",
        },
      ],
    },
  ],
};

export const DATA_SOURCES: PolicyDoc = {
  eyebrow: "CAMPUS RELAY / ABOUT",
  en: "关于",
  title: "数据来源",
  subtitle:
    "本页说明校园地点数据从何处来、如何采集、如何日常维护，以及使用这些数据时的注意事项。",
  updated: "每日更新",
  sections: [
    {
      id: "locations",
      num: "01",
      title: "校园地点数据",
      en: "Campus Locations",
      blocks: [
        {
          kind: "p",
          text: "平台内置 87 个校内地点，涵盖宿舍、教学科研楼、食堂、体育场馆、校门、办公楼、超市、便利店、餐饮与饮品店等类型，每个地点包含名称、WGS84 经纬度、类型与说明字段。",
        },
        {
          kind: "table",
          head: ["地点类型", "数量", "地点类型", "数量"],
          rows: [
            ["宿舍", "22", "教学科研楼", "16"],
            ["餐饮店", "10", "饮品店", "8"],
            ["食堂", "5", "体育场馆", "5"],
            ["活动场所", "3", "校门", "3"],
            ["办公楼", "2", "超市", "2"],
            ["生活服务", "2", "便利店", "2"],
            ["商业设施", "2", "餐饮设施", "2"],
          ],
        },
        {
          kind: "p",
          text: "另有 102 条地点别名记录（LocationAlias），用于支持「品1」「711」一类的简称检索。",
        },
      ],
    },
    {
      id: "collection",
      num: "02",
      title: "数据采集方式",
      en: "Collection Method",
      blocks: [
        {
          kind: "p",
          text: "地点数据主要来自 OpenStreetMap，通过 Overpass Turbo 按地理范围查询并导出 GeoJSON，随后在 QGIS 中完成几何修复、人工核验与坐标统一。",
        },
        {
          kind: "flow",
          steps: [
            "在 Overpass Turbo 中定位中国人民大学中关村校区，按建筑、道路、POI 分批查询；",
            "导出 GeoJSON 后导入 QGIS，检查并修复多边形自相交、重复点位等几何问题；",
            "将点位与校内官方名称清单逐条比对，确认别名与所属片区；",
            "取 WGS84 经纬度写入 Location 表，别名写入 LocationAlias 表；",
            "由 Location 与 LocationAlias 两张表导出前端所需的地点数据文件。",
          ],
        },
        {
          kind: "p",
          text: "校区边界采用原始文件中的 OSM 校园面。静园、北园、已停业商店以及靠近静园且归属不明确的商家已被排除在数据集之外。",
        },
      ],
    },
    {
      id: "update",
      num: "03",
      title: "数据维护",
      en: "Maintenance",
      blocks: [
        {
          kind: "p",
          text: "平台数据每日根据实际使用情况实时管理。委托的发布与接单、物品的增减、评价的写入、账本的变动，均在操作发生时同步落库；地点信息与申诉记录由管理员在核实后随时增删改。",
        },
        {
          kind: "p",
          text: "数据说明如下，表中各表相互独立，通过主键与外键关联，共同构成平台的业务数据体系。",
        },
        {
          kind: "table",
          head: ["数据表", "说明"],
          rows: [
            ["Student", "学生账户，含注册时间与账户状态"],
            ["Administrator", "管理员账户，承担申诉审核与数据维护"],
            ["Location / LocationAlias", "校内地点及其别名检索词"],
            ["Task", "委托单，含物品、取送地点、报酬与截止时间"],
            ["TaskAcceptance", "接单记录，含领取与双方确认时刻"],
            ["ItemPackage / Item", "物品包与其中的单件物品信息"],
            ["Image", "物品图片与接单凭证"],
            ["Transaction", "资金交易，含初始、冻结、结算、退款与申诉调整"],
            ["CurrencyLedger", "每笔交易对应的余额变动"],
            ["Review", "成功接单的双方评价"],
            ["CreditLedger", "全部信誉分变动流水"],
            ["Appeal / AppealCredit", "申诉记录及其带来的信誉分补偿"],
          ],
        },
      ],
    },
    {
      id: "usage",
      num: "04",
      title: "使用说明",
      en: "Usage Notes",
      blocks: [
        {
          kind: "list",
          items: [
            "地点数据版权归属 OpenStreetMap 贡献者，遵循 ODbL 协议公开许可；",
            "店铺是否仍营业、常用简称及准确入口尚未经实地核实，东西侧后缀是为区分同名点位所使用的项目标签，不是品牌官方店名；",
            "11 份物品图片为自制 SVG 占位图，不是真实物品照片或交付凭证；",
            "本项目为课程作品，数据仅用于教学演示，不可作为实际出行、购物或商业决策依据。",
          ],
        },
      ],
    },
  ],
};

export const CONTACT: PolicyDoc = {
  eyebrow: "CAMPUS RELAY / CONTACT",
  en: "联系我们",
  title: "联系方式",
  subtitle:
    "无论是使用问题、功能建议，还是订单争议，我们都希望听到你的反馈。",
  updated: "2026-12",
  sections: [
    {
      id: "owner",
      num: "01",
      title: "项目负责人",
      en: "Maintainer",
      blocks: [
        {
          kind: "p",
          text: "Weijie Sun（孙炜杰）",
        },
        {
          kind: "p",
          text: "中国人民大学 · 数据库系统概论课程项目",
        },
      ],
    },
    {
      id: "email",
      num: "02",
      title: "项目邮箱",
      en: "Email",
      blocks: [
        {
          kind: "p",
          text: "sunweijie2024201578@ruc.edu.cn",
        },
        {
          kind: "p",
          text: "来信请注明学号或管理员账号、涉及的委托编号或流水编号（如 CR-002481），以便定位记录。一般情况下会在两个工作日内回复。",
        },
      ],
    },
  ],
};

/* ============================================================
   规则 / 关于 目录
   ============================================================ */

export const RULE_LINKS = [
  { label: "计分标准", en: "Scoring", href: "/guidelines/scoring" },
  { label: "申诉流程", en: "Appeals", href: "/guidelines/appeals" },
  { label: "信誉分说明", en: "Reputation", href: "/guidelines/reputation" },
  { label: "使用条款", en: "Terms", href: "/legal/terms" },
  { label: "隐私政策", en: "Privacy", href: "/legal/privacy" },
];

export const ABOUT_LINKS = [
  { label: "项目介绍", en: "About", href: "/about" },
  { label: "数据来源", en: "Data Sources", href: "/about/data-sources" },
];

/* ============================================================
   使用条款 —— 注册时勾选确认的精简版
   ============================================================ */

/**
 * 注册页只展示 5 条要点（APP 常见做法），
 * 完整条款在「查看完整条款」弹层中呈现。
 */
export const TERMS_SUMMARY = [
  "本平台是《数据库系统概论》课程演示作品，不提供真实交易保障，报酬为模拟币。",
  "仅限人大中关村校区在校学生使用，学号用于校内身份核验，不向第三方出售信息。",
  "发布委托即冻结相应模拟币，完成后结算给接单人；取消则原路退回。",
  "请如实填写取送点与物品信息，因隐瞒或虚假信息造成的损失由发布方承担。",
  "完成代领 +2 分，主动退出或超时 −5 分；如对判定有异议可提交申诉。",
] as const;

/**
 * 手机端首页「平台规则」一句话摘要。
 * 控制在 150 字以内，只说用户真正需要知道的三件事：
 * 怎么结算、怎么计分、出问题找谁。
 */
export const HOME_RULES =
  "发布委托即冻结对应模拟币，双方确认后结算给接单人，取消原路退回；完成一次代领 +2 分，主动退出或超时 −5 分，对判定有异议可提交申诉。";

/**
 * 手机端首页规则抽屉的精简要点（3 条）。
 */
export const HOME_RULES_SUMMARY = [
  "发布委托冻结对应模拟币，双方确认后结算给接单人，取消原路退回。",
  "完成一次代领 +2 分；主动退出或超时 −5 分，收到差评 −3 分。",
  "对判定有异议，可在订单页提交申诉，管理员核实后处理。",
] as const;

export const TERMS: PolicyDoc = {
  eyebrow: "CAMPUS RELAY / LEGAL",
  en: "法律与隐私",
  title: "使用条款",
  subtitle:
    "校园接力是《数据库系统概论》课程的演示作品。本条款说明使用平台时的基本约定，以及课程环境下数据的处理方式。",
  updated: "2026-12",
  sections: [
    {
      id: "nature",
      num: "01",
      title: "平台性质",
      en: "Nature of Service",
      blocks: [
        {
          kind: "p",
          text: "校园接力是中国人民大学中关村校区的校园物品代领对接平台，也是《数据库系统概论》课程的完整作品。平台面向校内学生提供委托发布与接单对接功能。",
        },
        {
          kind: "note",
          text: "本项目为课程演示作品，报酬使用模拟币结算，不涉及真实资金流转，不构成任何形式的商业服务，也不提供真实交易保障。",
        },
      ],
    },
    {
      id: "account",
      num: "02",
      title: "账户与身份",
      en: "Account",
      blocks: [
        {
          kind: "list",
          items: [
            "注册需提供姓名与学号，学号格式为 S + 六位数字；",
            "学号仅用于校内身份核验，平台不收集与代领服务无关的个人数据；",
            "密码不以明文形式保存，采用 PBKDF2-HMAC-SHA256 加盐派生（迭代 120000 次）；",
            "一个学号对应一个账户，请勿出借他人使用。",
          ],
        },
      ],
    },
    {
      id: "conduct",
      num: "03",
      title: "发布与接单",
      en: "Conduct",
      blocks: [
        {
          kind: "p",
          text: "委托人应如实填写取物点、送达点、物品信息与截止时间。发布时报酬金额从可用余额转入冻结金额，双方确认完成后解冻并支付给接单人；委托取消则原路退回。",
        },
        {
          kind: "list",
          items: [
            "接单人应在截止时间前完成领取与交付，并按要求上传凭证；",
            "请自行保管随身物品，贵重、易碎或需特殊条件的物品请在描述中明确标注；",
            "因隐瞒或虚假信息造成的损失由发布方承担；",
            "冒用他人学号或伪造凭证的，平台将扣减信誉分并可暂停账户。",
          ],
        },
      ],
    },
    {
      id: "scoring",
      num: "04",
      title: "信誉分与申诉",
      en: "Reputation",
      blocks: [
        {
          kind: "p",
          text: "信誉分由系统根据履约记录与双向评价自动汇总，不是可以人工编辑的字段。",
        },
        {
          kind: "list",
          items: [
            "成功完成一次代领 +2 分；",
            "领取前主动退出 −5 分；",
            "接单后被委托方取消 −5 分；",
            "收到差评 −3 分；",
            "申诉成立可恢复被扣分数。",
          ],
        },
        {
          kind: "p",
          text: "对信誉扣减或资金结算有异议时，可依《申诉流程》提交申诉，管理员核实后作出结论，结论与处理人均会留痕。",
        },
      ],
    },
    {
      id: "data",
      num: "05",
      title: "数据与隐私",
      en: "Data & Privacy",
      blocks: [
        {
          kind: "p",
          text: "委托与接单过程中产生的记录（物品描述、取送地点、时间节点、评价、凭证图片）属于履约过程数据，与账户一同保存，用于争议追溯与信誉计算。",
        },
        {
          kind: "list",
          items: [
            "数据存放于课程实验环境的 MySQL 数据库 ruc_campus，时间字段统一为北京时间；",
            "会话信息仅存放于浏览器本地存储（localStorage），用于保持登录态，不含密码；",
            "图片以文件形式存放，数据库仅记录相对路径；",
            "用户可在「我的账户」中查阅自身信息，并可通过项目邮箱提出更正、更正或删除请求。",
          ],
        },
      ],
    },
    {
      id: "contact",
      num: "06",
      title: "联系与修订",
      en: "Contact",
      blocks: [
        {
          kind: "p",
          text: "本条款依据课程数据库的当前快照整理，随数据更新可能调整。如对条款内容有疑问或更正建议，请通过页脚的「联系方式」入口与我们联系，我们会复核后修订。",
        },
      ],
    },
  ],
};

/**
 * 手机端首页「平台规则」抽屉的完整文档。
 * 只保留用户真正要用的三块：结算、计分、申诉；
 * 详细的数据库口径仍放在 /guidelines/* 与 /legal/* 独立页面。
 */
export const HOME_RULES_DOC: PolicyDoc = {
  eyebrow: "CAMPUS RELAY / GUIDELINES",
  en: "平台规则",
  title: "平台规则",
  subtitle:
    "发布、接单、结算与计分的核心约定。详细口径见各规则专页，争议可随时提交申诉。",
  updated: "2026-12",
  sections: [
    {
      id: "settle",
      num: "01",
      title: "委托与结算",
      en: "Task & Settlement",
      blocks: [
        {
          kind: "p",
          text: "委托人填写物品、取送地点、报酬与截止时间后发布委托。发布时报酬金额从可用余额转入冻结金额，双方确认完成后解冻并支付给接单人；委托取消则原路退回。",
        },
        {
          kind: "list",
          items: [
            "接单人应在截止时间前完成领取与交付，并按要求上传凭证；",
            "请如实填写取送点与物品信息，因隐瞒或虚假信息造成的损失由发布方承担；",
            "本平台为课程演示作品，报酬为模拟币，不涉及真实资金流转。",
          ],
        },
      ],
    },
    {
      id: "credit",
      num: "02",
      title: "信誉分",
      en: "Reputation",
      blocks: [
        {
          kind: "p",
          text: "信誉分由系统根据履约记录与双向评价自动汇总，初始 100 分。",
        },
        {
          kind: "table",
          head: ["情形", "变动"],
          rows: [
            ["成功完成一次代领", "+2"],
            ["收到差评", "−3"],
            ["领取前主动退出", "−5"],
            ["接单后被委托方取消", "−5"],
          ],
        },
      ],
    },
    {
      id: "appeal",
      num: "03",
      title: "申诉",
      en: "Appeals",
      blocks: [
        {
          kind: "p",
          text: "对信誉扣减或资金结算有异议时，可在订单详情页选择「申诉 / 账本」提交申诉单，写明申诉事由与情况经过。",
        },
        {
          kind: "flow",
          steps: [
            "在「我的接力」或订单详情页找到对应记录，选择「申诉 / 账本」；",
            "选择申诉类型，指明被申诉的流水或结算编号；",
            "填写申诉理由并说明情况经过，提交后进入待处理队列；",
            "管理员核实后作出结论，成立的可恢复被扣信誉分。",
          ],
        },
        {
          kind: "note",
          text: "申诉应在相关记录产生后的 7 个自然日内提出；结论一经写入不再变更，对结论仍有异议可通过页脚的「联系方式」入口反映。",
        },
      ],
    },
  ],
};

/**
 * 手机端规则页复用的文档索引。
 */
export const POLICY_DOCS = {
  scoring: SCORING,
  appeals: APPEALS,
  reputation: REPUTATION,
  privacy: PRIVACY,
  terms: TERMS,
} as const;
