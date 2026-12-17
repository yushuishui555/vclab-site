// Shared definition and logic for the VCLab AI survey.
// Imported by both the static survey page and the Cloudflare Worker.

export const CONTACT_WILLING = "愿意，我会在下方填写一种联系方式";
export const CONTACT_REFUSED = "不愿意";

const STUDENT_STAGES = ["专科在读", "本科在读", "硕士研究生在读", "博士研究生在读"];
const NON_USERS = ["听说过，但没用过", "完全没听说过"];

function toolGroup(group, names) {
  return names.map((name) => ({
    value: name === "其他" ? `其他（${group}）` : name,
    label: name,
    group,
  }));
}

function exclusive(label) {
  return { value: label, label, exclusive: true };
}

export const SURVEY = {
  slug: "ai-tools-student-2026",
  title: "大学生 AI 工具使用与付费意愿调查",
  titleLines: ["大学生 AI 工具使用", "与付费意愿调查"],
  eyebrow: "VCLab Survey · 2026",
  lead: "AI 工具 · 使用现状 · 付费意愿",
  meta: "约 5 分钟 · 26 题 · 匿名",
  intro: "同学你好！我们正在了解大学生和研究生使用 AI 工具的实际情况、遇到的困难，以及大家对 AI 相关付费服务的看法。问卷匿名填写，约需 5 分钟；结果仅用于汇总分析，帮助我们设计更符合学生需求的 AI 工具支持服务。你可以随时退出。感谢你的时间！",
  privacy: "问卷不收集姓名、学号等身份信息；联系方式为选填，仅用于后续体验或优惠活动的联系，不会公开，也不会用于其他用途。",
  sections: [
    {
      id: "A",
      title: "基本信息",
      eyebrow: "PART 01",
      description: "先了解你的基本情况，方便按学历、专业等维度分组分析。",
    },
    {
      id: "B",
      title: "AI 工具使用现状",
      eyebrow: "PART 02",
      description: "你使用 AI 工具的频率、场景、工具和遇到的困难。",
    },
    {
      id: "C",
      title: "付费行为与意愿",
      eyebrow: "PART 03",
      description: "关于 AI 相关付费行为和服务意愿，请按真实想法作答。",
    },
    {
      id: "D",
      title: "最后几个问题",
      eyebrow: "PART 04",
      description: "决策因素、了解渠道、想学的技能，以及选填的联系方式。",
    },
  ],
  questions: [
    // ---------- A. 基本信息 ----------
    {
      id: "q1",
      section: "A",
      type: "single",
      required: true,
      title: "你目前的学历阶段是？",
      options: ["专科在读", "本科在读", "硕士研究生在读", "博士研究生在读", "已毕业 / 已工作", "其他"],
    },
    {
      id: "q2",
      section: "A",
      type: "single",
      required: true,
      title: "你目前的年级是？",
      hint: "会根据上一题自动显示对应年级。",
      optionsBy: {
        专科在读: ["大一", "大二", "大三", "其他"],
        本科在读: ["大一", "大二", "大三", "大四", "其他"],
        硕士研究生在读: ["研一", "研二", "研三及以上", "其他"],
        博士研究生在读: ["博一", "博二及以上", "其他"],
      },
    },
    {
      id: "q3",
      section: "A",
      type: "single",
      required: true,
      title: "你的专业类别是？",
      options: [
        "理工类（计算机、电子、数学、物理等）",
        "经管类（经济、管理、金融、会计等）",
        "人文社科类（文学、历史、哲学、法学、社会学、教育等）",
        "医学 / 生命科学类",
        "艺术设计类",
        "农林类",
        "其他",
      ],
    },
    {
      id: "q4",
      section: "A",
      type: "single",
      required: false,
      title: "你每月可自由支配的生活费大约是？",
      hint: "选填，帮助我们理解不同预算下的付费意愿。",
      options: ["1500 元以下", "1500–2500 元", "2500–3500 元", "3500–5000 元", "5000 元以上", "不愿透露"],
    },

    // ---------- B. AI 工具使用现状 ----------
    {
      id: "q5",
      section: "B",
      type: "single",
      required: true,
      title: "你使用 AI 工具（如 ChatGPT、DeepSeek、豆包、Kimi、Cursor 等）的情况是？",
      options: [
        "几乎每天",
        "每周 3–5 次",
        "每周 1–2 次",
        "偶尔用（每月几次）",
        "试过，但现在已经不用",
        "听说过，但没用过",
        "完全没听说过",
      ],
    },
    {
      id: "q6",
      section: "B",
      type: "multi",
      required: true,
      max: 3,
      title: "你主要在哪些任务中使用 AI？",
      options: [
        "学习 / 作业 / 答疑",
        "论文 / 文献阅读与写作",
        "查资料 / 信息搜索",
        "编程 / 调试",
        "翻译 / 润色",
        "制作 PPT / 图表 / 排版",
        "数据分析",
        "图片 / 视频 / 设计",
        "简历 / 求职 / 面试",
        "实习 / 兼职 / 学生工作",
        "日常 / 娱乐",
        "其他",
      ],
    },
    {
      id: "q7",
      section: "B",
      type: "multi",
      required: true,
      title: "你使用过哪些 AI 工具？",
      hint: "按类别勾选，可多选；不记得具体名字就选对应类别的“其他”。",
      options: [
        ...toolGroup("通用对话", [
          "ChatGPT",
          "Claude",
          "Gemini",
          "Grok",
          "DeepSeek",
          "豆包",
          "Kimi",
          "通义千问",
          "文心一言",
          "腾讯元宝",
          "智谱清言",
          "讯飞星火",
          "Perplexity",
          "其他",
        ]),
        ...toolGroup("编程开发", [
          "Cursor",
          "GitHub Copilot",
          "Claude Code",
          "Windsurf",
          "Trae",
          "通义灵码",
          "Codex",
          "其他",
        ]),
        ...toolGroup("科研 / 文献", [
          "NotebookLM",
          "秘塔 AI 搜索",
          "Elicit",
          "Scite",
          "Consensus",
          "Zotero 插件",
          "其他",
        ]),
        ...toolGroup("图像 / 视频 / 设计", [
          "Midjourney",
          "Stable Diffusion",
          "即梦",
          "可灵",
          "通义万相",
          "DALL·E",
          "Canva AI",
          "其他",
        ]),
        ...toolGroup("办公 / 效率", [
          "Notion AI",
          "飞书智能伙伴",
          "WPS AI",
          "Microsoft 365 Copilot",
          "Gamma",
          "其他",
        ]),
        ...toolGroup("本地部署 / API / 自动化", [
          "Ollama",
          "LM Studio",
          "Open WebUI",
          "Dify",
          "Coze",
          "n8n",
          "调用 API 自建应用",
          "MCP",
          "其他",
        ]),
        exclusive("以上都没用过"),
      ],
    },
    {
      id: "q8",
      section: "B",
      type: "single",
      required: true,
      title: "你觉得自己对 AI 工具的掌握程度是？",
      hint: "按真实感受选择即可，没有标准答案。",
      options: [
        "完全不会：几乎没用过",
        "入门：会用一两个对话类工具，能完成简单问答",
        "基础：会根据需求选择工具，完成写作、查资料、翻译等常规任务",
        "熟练：会组合多个工具处理复杂任务，能写较复杂的提示词，处理文件、数据或代码",
        "进阶：会本地部署、配置 API / 插件 / 自动化工作流，能教别人或帮别人配置",
      ],
    },
    {
      id: "q9",
      section: "B",
      type: "multi",
      required: true,
      title: "以下操作中，你能独立完成的有哪些？",
      options: [
        "注册、验证并登录 AI 账号",
        "根据需求挑选合适的 AI 工具",
        "写出效果不错的提示词（Prompt）",
        "用 AI 处理文档、PDF 或资料",
        "用 AI 写代码或调试",
        "用 AI 制作 PPT、图表或图片 / 视频",
        "用 AI 分析数据",
        "把 AI 接入日常学习 / 科研 / 工作流程（固定模板、工作流）",
        "本地部署开源模型（Ollama、LM Studio 等）",
        "配置 API、插件或自动化工作流（Dify、Coze、n8n 等）",
        "教别人使用 AI 工具",
        exclusive("以上都不会"),
      ],
    },
    {
      id: "q10",
      section: "B",
      type: "multi",
      required: true,
      title: "你在了解或使用 AI 工具时，遇到过哪些困难？",
      options: [
        "不知道有哪些工具，或不知道怎么选",
        "不知道从哪里开始，缺少入门指导",
        "注册账号、验证或登录比较麻烦",
        "网络不稳定 / 无法访问",
        "不会写提示词，问不出想要的效果",
        "不会把 AI 用到具体的专业或工作场景",
        "想本地部署、配置 API 或工作流，但不会装",
        "会员 / 订阅太贵",
        "支付或开通不方便",
        "担心隐私或数据泄露",
        "担心违反学术规范 / 被查重或判定作弊",
        "身边没人能指导",
        exclusive("没有明显困难"),
        exclusive("没有使用需求"),
        "其他",
      ],
    },
    {
      id: "q11",
      section: "B",
      type: "multi",
      required: true,
      title: "遇到困难时，你通常怎么解决？",
      options: [
        "自己搜教程（B 站 / 小红书 / 抖音 / 知乎 / 公众号）",
        "问同学、朋友或学长学姐",
        "问老师或课程助教",
        "直接问 AI 工具本身",
        "看官方文档 / 帮助中心",
        "去淘宝、闲鱼等平台找付费服务",
        "加群或逛社区找资源",
        "放弃不用",
        "其他",
      ],
    },
    {
      id: "q12",
      section: "B",
      type: "single",
      required: true,
      title: "你会帮同学 / 朋友解决 AI 工具使用上的问题吗（如推荐工具、注册、安装、教用）？",
      options: ["经常", "偶尔", "很少", "不会"],
    },

    // ---------- C. 付费行为与意愿 ----------
    {
      id: "q13",
      section: "C",
      type: "multi",
      required: true,
      title: "过去 12 个月，你为 AI 相关产品或服务花过钱吗？",
      options: [
        exclusive("没有任何付费"),
        "买过 AI 会员 / 订阅（如 ChatGPT Plus、Claude Pro、Midjourney、国内平台会员）",
        "买过 API / 额度 / 算力",
        "买过 AI 课程 / 教程 / 训练营",
        "买过共享账号 / 合租会员",
        "找人代注册 / 代充值 / 代安装 / 代配置 / 教学",
        "买过 AI 硬件 / 外设",
        "其他",
      ],
    },
    {
      id: "q14",
      section: "C",
      type: "single",
      required: true,
      title: "你平均每月在 AI 相关上的花费大约是？",
      options: ["0 元", "1–20 元", "21–50 元", "51–100 元", "101–200 元", "200 元以上", "不愿透露"],
    },
    {
      id: "q15",
      section: "C",
      type: "single",
      required: true,
      title: "未来半年，你为 AI 工具本身（会员、订阅、API 等）付费的意愿如何？",
      options: ["一定会", "很可能会", "不确定", "可能不会", "一定不会"],
    },
    {
      id: "q16",
      section: "C",
      type: "single",
      required: true,
      title:
        "如果有一个面向学生的付费服务：根据你的需求帮你选好 AI 工具，完成账号注册、安装和配置，并由专人远程（约 1 小时）手把手教你用到学习、科研或工作场景中，你会考虑购买吗？",
      options: ["一定会", "很可能会", "不确定", "可能不会", "一定不会"],
    },
    {
      id: "q17",
      section: "C",
      type: "single",
      required: true,
      title: "这项服务你最多愿意支付多少钱（单次，约 1 小时）？",
      hint: "即使不确定会不会购买，也请选择一个心理上能接受的最高价。",
      options: [
        "不愿意付费",
        "1–19 元",
        "20–39 元",
        "40–59 元",
        "60–79 元",
        "80–99 元",
        "100–149 元",
        "150 元以上",
      ],
    },
    {
      id: "q18",
      section: "C",
      type: "multi",
      required: true,
      max: 3,
      title: "以下 AI 相关的人工服务，你最愿意为哪些付费？",
      options: [
        "一对一远程安装 / 配置常用 AI 工具（电脑或手机）",
        "本地部署开源大模型，搭建本地知识库",
        "编程 / 科研效率工具链配置（如 Cursor、论文工具、插件）",
        "求职 / 简历 / 面试的 AI 应用辅导",
        "AI 使用教学、提示词 / 工作流定制",
        "账号注册、会员开通或支付设置指导",
        "工具选型或学习路径规划",
        "班级 / 社团 / 讲座形式的 AI 培训",
        "长期答疑 / 会员社群",
        exclusive("都不会付费"),
      ],
    },
    {
      id: "q19",
      section: "C",
      type: "single",
      required: true,
      title: "你更接受的付费方式是？",
      options: [
        "按次付费（单次）",
        "包月会员（含一定次数答疑）",
        "包季 / 包年",
        "一次性买断教程 + 群答疑",
        "先免费体验，满意再付费",
        "不愿付费",
      ],
    },
    {
      id: "q20",
      section: "C",
      type: "multi",
      required: true,
      title: "你更接受哪种服务方式？",
      options: [
        "线上远程（腾讯会议 / 向日葵 / 屏幕共享）",
        "线下当面（校内）",
        "图文教程 + 录屏",
        "视频课程（可回放）",
        "社群答疑（微信群 / QQ 群）",
        exclusive("都可以"),
        exclusive("都不接受"),
      ],
    },

    // ---------- D. 决策、渠道与开放题 ----------
    {
      id: "q21",
      section: "D",
      type: "multi",
      required: true,
      max: 3,
      title: "选择这类服务时，你最看重哪些因素？",
      options: [
        "价格是否划算",
        "能不能真的学会 / 解决问题",
        "售后保障（装不好可退、免费重装）",
        "同学或熟人推荐",
        "服务者的专业背景或作品",
        "隐私和数据安全",
        "服务响应速度",
        "是否提供录屏 / 资料",
        "是否线下当面",
        "其他",
      ],
    },
    {
      id: "q22",
      section: "D",
      type: "multi",
      required: true,
      title: "对于付费 AI 服务，你最担心哪些问题？",
      options: [
        "觉得不值这个价",
        "担心自己学不会",
        "担心被骗 / 服务者跑路",
        "隐私泄露 / 数据被乱动",
        "账号安全 / 被封号",
        "服务者不够专业",
        "售后没人管",
        exclusive("没有担心"),
        "其他",
      ],
    },
    {
      id: "q23",
      section: "D",
      type: "multi",
      required: true,
      title: "你通常从哪些渠道了解新的 AI 工具或服务？",
      options: [
        "小红书",
        "B 站",
        "抖音",
        "微信公众号",
        "知乎",
        "同学 / 朋友推荐",
        "学校课程 / 社团",
        "老师 / 学长学姐",
        "GitHub / 技术社区",
        "搜索引擎",
        "其他",
      ],
    },
    {
      id: "q24",
      section: "D",
      type: "multi",
      required: true,
      max: 3,
      title: "你目前最想学习或最需要帮助的 AI 技能是？",
      options: [
        "写论文 / 文献阅读与综述",
        "编程 / 开发",
        "做 PPT / 图表 / 排版",
        "图片 / 视频生成",
        "数据分析",
        "本地部署 / 私有化",
        "自动化工作流",
        "英语 / 翻译",
        "求职 / 简历 / 面试",
        "科研工具 / 文献管理",
        "其他",
        exclusive("暂时没有"),
      ],
    },
    {
      id: "q25",
      section: "D",
      type: "contact",
      required: false,
      title: "如果后续有 1 对 1 体验或优惠活动，是否愿意留下联系方式？",
      hint: "选填；选“愿意”后填写一种联系方式即可。",
      options: [CONTACT_WILLING, CONTACT_REFUSED],
      nameLabel: "怎么称呼你（选填）",
      valueLabel: "联系方式（邮箱 / 微信 / QQ，任选一种）",
      consentText: "我同意仅将以上信息用于本次调查后续的体验 / 优惠邀请，不用于其他用途。",
    },
    {
      id: "q26",
      section: "D",
      type: "textarea",
      required: false,
      title: "关于 AI 工具的使用、付费，或你希望有人帮忙的地方，还有什么想说的吗？",
      hint: "选填，最多 1000 字。",
      placeholder: "随便聊聊你的想法、困惑或建议……",
      maxLength: 1000,
    },
  ],
};

// ---------- helpers ----------

export function isStudentStage(stage) {
  return STUDENT_STAGES.includes(stage);
}

export function isNonUser(answers) {
  return Boolean(answers) && NON_USERS.includes(answers.q5);
}

export function isQuestionVisible(question, answers) {
  answers = answers || {};
  if (question.id === "q2") return isStudentStage(answers.q1);
  if (question.id === "q10") return Boolean(answers.q5);
  if (["q6", "q7", "q8", "q9", "q11", "q12"].includes(question.id)) {
    return Boolean(answers.q5) && !isNonUser(answers);
  }
  return true;
}

export function getOptions(question, answers) {
  answers = answers || {};
  let list = [];
  if (question.optionsBy) {
    list = question.optionsBy[answers.q1] || [];
  } else {
    list = question.options || [];
  }
  return list.map((option) => (typeof option === "string" ? { value: option, label: option } : option));
}

export function getVisibleQuestions(answers, sectionId) {
  return SURVEY.questions.filter(
    (question) => (!sectionId || question.section === sectionId) && isQuestionVisible(question, answers)
  );
}

export function pruneAnswers(answers) {
  const next = { ...(answers || {}) };
  const knownIds = new Set(SURVEY.questions.map((question) => question.id));
  for (const key of Object.keys(next)) {
    if (!knownIds.has(key)) delete next[key];
  }
  for (const question of SURVEY.questions) {
    if (!isQuestionVisible(question, next)) {
      delete next[question.id];
      continue;
    }
    const value = next[question.id];
    if (value === undefined || value === null) continue;

    if (question.type === "single" || question.type === "contact") {
      const allowed = getOptions(question, next).map((option) => option.value);
      if (typeof value !== "string" || !allowed.includes(value)) delete next[question.id];
      continue;
    }

    if (question.type === "multi") {
      const options = getOptions(question, next);
      const allowed = new Set(options.map((option) => option.value));
      const exclusive = new Set(options.filter((option) => option.exclusive).map((option) => option.value));
      let values = Array.isArray(value) ? value.filter((item) => typeof item === "string" && allowed.has(item)) : [];
      values = Array.from(new Set(values));
      if (values.some((item) => exclusive.has(item))) {
        values = values.filter((item) => exclusive.has(item)).slice(0, 1);
      }
      if (question.max && values.length > question.max) values = values.slice(0, question.max);
      if (values.length) next[question.id] = values;
      else delete next[question.id];
      continue;
    }

    if (question.type === "textarea") {
      if (typeof value !== "string" || !value.trim()) delete next[question.id];
      else next[question.id] = value.slice(0, question.maxLength || 2000);
    }
  }
  return next;
}

export function validateAnswers(answers) {
  const errors = {};
  for (const question of getVisibleQuestions(answers)) {
    const value = answers[question.id];
    const answered = Array.isArray(value)
      ? value.length > 0
      : typeof value === "string"
        ? value.trim() !== ""
        : false;

    if (question.required && !answered) {
      errors[question.id] = "required";
      continue;
    }
    if (!answered) continue;

    if (question.type === "single" || question.type === "contact") {
      const allowed = getOptions(question, answers).map((option) => option.value);
      if (typeof value !== "string" || !allowed.includes(value)) errors[question.id] = "invalid";
      continue;
    }

    if (question.type === "multi") {
      const options = getOptions(question, answers);
      const allowed = new Set(options.map((option) => option.value));
      const exclusive = new Set(options.filter((option) => option.exclusive).map((option) => option.value));
      if (!Array.isArray(value) || value.some((item) => !allowed.has(item))) {
        errors[question.id] = "invalid";
        continue;
      }
      if (question.max && value.length > question.max) {
        errors[question.id] = "max";
        continue;
      }
      if (value.some((item) => exclusive.has(item)) && value.length > 1) {
        errors[question.id] = "exclusive";
      }
      continue;
    }

    if (question.type === "textarea") {
      if (typeof value !== "string") errors[question.id] = "invalid";
      else if (value.length > (question.maxLength || 2000)) errors[question.id] = "too_long";
    }
  }
  return errors;
}

export function validateContact(answers, contact) {
  if (answers.q25 !== CONTACT_WILLING) return null;
  if (!contact || typeof contact.value !== "string" || !contact.value.trim()) return "contact_value";
  if (contact.value.trim().length > 200 || (contact.name || "").length > 50) return "contact_too_long";
  if (contact.consent !== true) return "contact_consent";
  return null;
}

export function cleanContact(answers, contact) {
  if (answers.q25 !== CONTACT_WILLING || !contact) return null;
  const name = typeof contact.name === "string" ? contact.name.trim().slice(0, 50) : "";
  const value = typeof contact.value === "string" ? contact.value.trim().slice(0, 200) : "";
  const consent = contact.consent === true;
  if (!value || !consent) return null;
  return { name, value, consent };
}

export default SURVEY;
