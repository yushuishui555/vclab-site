import SURVEY, {
  CONTACT_WILLING,
  getOptions,
  getVisibleQuestions,
  isQuestionVisible,
  pruneAnswers,
  validateAnswers,
  validateContact,
} from "./questions.js?v=20261217b";
import CONFIG from "./config.js?v=20261217b";

const DRAFT_KEY = "vclab-survey-ai-tools-2026-v1";
const app = document.getElementById("app");
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

const QUESTION_BY_ID = new Map(SURVEY.questions.map((question) => [question.id, question]));
const TOTAL_STEPS = SURVEY.sections.length;
const reduceMotion =
  typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  screen: "intro",
  step: 0,
  answers: {},
  contact: { name: "", value: "", consent: false },
  startedAt: null,
  errors: {},
  contactError: "",
  submitError: "",
  submitting: false,
  submissionId: null,
  draft: null,
};

const SUBMISSION_ID_PATTERN = /^[A-Za-z0-9_-]{8,80}$/;

// ---------- small helpers ----------

function createSubmissionId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isChecked(question, value, answers) {
  const current = answers[question.id];
  if (question.type === "multi") return Array.isArray(current) && current.includes(value);
  return current === value;
}

function isOptionDisabled(question, value, answers) {
  if (question.type !== "multi" || !question.max) return false;
  const selected = Array.isArray(answers[question.id]) ? answers[question.id] : [];
  if (selected.includes(value)) return false;
  if (selected.length < question.max) return false;
  const option = getOptions(question, answers).find((item) => item.value === value);
  return !(option && option.exclusive);
}

function getQuestionErrorText(question, code) {
  if (code === "required") return question.type === "multi" ? "请至少选择一项。" : "请选择一个选项。";
  if (code === "max") return `最多选择 ${question.max} 项，请取消一些选项。`;
  if (code === "exclusive") return "“以上都不会 / 没有”之类的选项不能和其他选项同时选择。";
  if (code === "too_long") return "内容太长了，请精简一下。";
  return "这个选项似乎无效，请重新选择。";
}

function getContactErrorText(code) {
  if (code === "contact_value") return "请填写一种联系方式，或改选“不愿意”。";
  if (code === "contact_consent") return "请先勾选同意，再提交联系方式。";
  if (code === "contact_too_long") return "联系方式有点长，请检查一下。";
  return "联系方式似乎有问题，请检查一下。";
}

function getQuestionNumber(question) {
  return SURVEY.questions.findIndex((item) => item.id === question.id) + 1;
}

// ---------- persistence ----------

function loadDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !parsed.answers || typeof parsed.answers !== "object") return null;
    if (parsed.savedAt && Date.now() - parsed.savedAt > 7 * 24 * 60 * 60 * 1000) return null;
    const answers = pruneAnswers(parsed.answers);
    if (!Object.keys(answers).length) return null;
    const step = Number.isInteger(parsed.step) ? Math.max(0, Math.min(TOTAL_STEPS - 1, parsed.step)) : 0;
    return {
      answers,
      step,
      startedAt: typeof parsed.startedAt === "number" ? parsed.startedAt : null,
      submissionId:
        typeof parsed.submissionId === "string" && SUBMISSION_ID_PATTERN.test(parsed.submissionId)
          ? parsed.submissionId
          : null,
    };
  } catch (error) {
    return null;
  }
}

function saveDraft() {
  try {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        answers: pruneAnswers(state.answers),
        step: state.step,
        startedAt: state.startedAt,
        submissionId: state.submissionId,
        savedAt: Date.now(),
      })
    );
  } catch (error) {
    // localStorage may be unavailable (private mode); the survey still works.
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch (error) {
    // ignore
  }
}

// ---------- option rendering ----------

function renderOptionLabel(question, option, answers) {
  const checked = isChecked(question, option.value, answers);
  const disabled = isOptionDisabled(question, option.value, answers);
  const inputType = question.type === "multi" ? "checkbox" : "radio";
  const classes = ["option"];
  if (checked) classes.push("is-checked");
  if (disabled) classes.push("is-disabled");
  return `<label class="${classes.join(" ")}">
    <input type="${inputType}" name="${esc(question.id)}" value="${esc(option.value)}" data-qid="${esc(question.id)}"${checked ? " checked" : ""}${disabled ? " disabled" : ""}>
    <span class="option-mark" aria-hidden="true"></span>
    <span class="option-text">${esc(option.label)}</span>
  </label>`;
}

function renderOptionArea(question, answers) {
  const options = getOptions(question, answers);

  if (question.type === "single" || question.type === "contact") {
    const long = options.some((option) => option.label.length > 20);
    const attrType = question.type === "contact" ? "contact" : "single";
    return `<div class="option-list${long ? " option-list--stack" : ""}" data-type="${attrType}" role="radiogroup" aria-labelledby="q-title-${question.id}">
      ${options.map((option) => renderOptionLabel(question, option, answers)).join("")}
    </div>`;
  }

  if (question.type === "multi") {
    const hasGroups = options.some((option) => option.group);
    if (!hasGroups) {
      return `<div class="option-list" data-type="multi" role="group" aria-labelledby="q-title-${question.id}">
        ${options.map((option) => renderOptionLabel(question, option, answers)).join("")}
      </div>`;
    }

    const groups = [];
    const plain = [];
    for (const option of options) {
      if (option.group) {
        let group = groups.find((item) => item.name === option.group);
        if (!group) {
          group = { name: option.group, options: [] };
          groups.push(group);
        }
        group.options.push(option);
      } else {
        plain.push(option);
      }
    }

    return `<div class="option-groups" role="group" aria-labelledby="q-title-${question.id}">
      ${groups
        .map(
          (group) => `<div class="option-group">
            <p class="option-group-title">${esc(group.name)}</p>
            <div class="option-list option-list--tools" data-type="multi">
              ${group.options.map((option) => renderOptionLabel(question, option, answers)).join("")}
            </div>
          </div>`
        )
        .join("")}
      ${
        plain.length
          ? `<div class="option-list option-list--plain option-list--tools" data-type="multi">
              ${plain.map((option) => renderOptionLabel(question, option, answers)).join("")}
            </div>`
          : ""
      }
    </div>`;
  }

  return "";
}

function renderContactFields(question) {
  const willing = state.answers.q25 === CONTACT_WILLING;
  const contact = state.contact;
  return `<div class="contact-fields" data-contact-fields ${willing ? "" : "hidden"}>
    <div class="field">
      <label for="contact-name">${esc(question.nameLabel)}</label>
      <input id="contact-name" type="text" data-contact="name" maxlength="50" autocomplete="name" value="${esc(contact.name)}">
    </div>
    <div class="field">
      <label for="contact-value">${esc(question.valueLabel)}</label>
      <input id="contact-value" type="text" data-contact="value" maxlength="200" autocomplete="off" placeholder="例如：邮箱 / 微信号 / QQ 号" value="${esc(contact.value)}">
    </div>
    <label class="consent">
      <input type="checkbox" data-contact="consent"${contact.consent ? " checked" : ""}>
      <span>${esc(question.consentText)}</span>
    </label>
    <p class="q-error" data-contact-error role="alert" ${state.contactError ? "" : "hidden"}>${esc(
      state.contactError ? getContactErrorText(state.contactError) : ""
    )}</p>
  </div>`;
}

// ---------- screens ----------

function renderOrb() {
  return `<div class="orb" aria-hidden="true">
    <div class="ring ring--1"></div>
    <div class="ring ring--2"></div>
    <div class="core"><b>V</b></div>
  </div>`;
}

function renderIntro() {
  const draft = state.draft;
  const metaChips = SURVEY.meta
    .split(" · ")
    .map((item) => `<span class="meta-chip">${esc(item)}</span>`)
    .join("");
  app.innerHTML = `<section class="intro" aria-labelledby="intro-title">
    ${renderOrb()}
    <p class="intro-eyebrow">${esc(SURVEY.eyebrow)}</p>
    <h1 class="intro-title" id="intro-title">${
      Array.isArray(SURVEY.titleLines) && SURVEY.titleLines.length
        ? SURVEY.titleLines.map((line) => esc(line)).join("<br>")
        : esc(SURVEY.title)
    }</h1>
    <p class="intro-lead">${esc(SURVEY.lead)}</p>
    <div class="intro-meta">${metaChips}</div>
    <p class="intro-text">${esc(SURVEY.intro)}</p>
    <div class="privacy-box">
      <span class="privacy-label">隐私说明</span>
      <p>${esc(SURVEY.privacy)}</p>
    </div>
    <div class="intro-actions">
      <button type="button" class="btn btn--primary" data-action="start">${draft ? "继续填写" : "开始填写"} <span aria-hidden="true">→</span></button>
      ${draft ? '<button type="button" class="btn btn--ghost" data-action="restart">重新开始</button>' : ""}
    </div>
    ${draft ? '<p class="intro-note">检测到上次未提交的进度，可以接着填写；也可以重新开始。</p>' : ""}
    <p class="intro-footnote">问卷由 VCLab 制作 · <a href="../">返回首页</a></p>
  </section>`;
}

function renderQuestion(question, visible) {
  const number = getQuestionNumber(question);
  let typeLabel = "简答";
  if (question.type === "single") typeLabel = "单选";
  if (question.type === "multi") typeLabel = question.max ? `多选 · 最多 ${question.max} 项` : "多选";
  if (question.type === "contact") typeLabel = "单选";
  const pill = question.required ? "必答" : "选填";
  const pillClass = question.required ? "q-pill--req" : "q-pill--optional";
  const hintId = question.hint ? `q-hint-${question.id}` : "";

  let body = "";
  if (question.type === "textarea") {
    const maxLength = question.maxLength || 2000;
    const value = typeof state.answers[question.id] === "string" ? state.answers[question.id] : "";
    body = `<textarea class="answer-area" id="answer-${question.id}" data-qid="${question.id}" maxlength="${maxLength}" placeholder="${esc(
      question.placeholder || ""
    )}" aria-labelledby="q-title-${question.id}"${hintId ? ` aria-describedby="${hintId}"` : ""}>${esc(value)}</textarea>
      <div class="answer-foot"><span class="char-count" data-char-for="${question.id}">${value.length} / ${maxLength}</span></div>`;
  } else {
    const optionsMarkup = question.optionsBy
      ? `<div data-options-host="${question.id}" data-for-q1="${esc(state.answers.q1 || "")}">${renderOptionArea(question, state.answers)}</div>`
      : renderOptionArea(question, state.answers);
    body = optionsMarkup + (question.type === "contact" ? renderContactFields(question) : "");
  }

  const errorCode = state.errors[question.id];
  const errorText = errorCode ? getQuestionErrorText(question, errorCode) : "";

  return `<section class="q-card" data-qid="${question.id}" id="question-${question.id}"${visible ? "" : " hidden"}>
    <div class="q-meta">
      <span class="q-num">Q${number}</span>
      <span class="q-pill">${esc(typeLabel)}</span>
      <span class="q-pill ${pillClass}">${pill}</span>
    </div>
    <h2 class="q-title" id="q-title-${question.id}">${esc(question.title)}</h2>
    ${question.hint ? `<p class="q-hint" id="${hintId}">${esc(question.hint)}</p>` : ""}
    ${body}
    <p class="q-error" id="q-error-${question.id}" data-error-for="${question.id}" role="alert"${
      errorCode ? "" : " hidden"
    }>${esc(errorText)}</p>
  </section>`;
}

function renderStep() {
  const section = SURVEY.sections[state.step];
  const sectionQuestions = SURVEY.questions.filter((question) => question.section === section.id);
  const visibleIds = new Set(getVisibleQuestions(state.answers, section.id).map((question) => question.id));
  const isLast = state.step === TOTAL_STEPS - 1;
  const percent = Math.round(((state.step + 1) / TOTAL_STEPS) * 100);
  const stepLabel = `${String(state.step + 1).padStart(2, "0")} / ${String(TOTAL_STEPS).padStart(2, "0")}`;

  app.innerHTML = `<section class="step" aria-labelledby="step-title">
    <div class="step-head">
      <div class="step-eyebrow">${esc(section.eyebrow)} · ${stepLabel}</div>
      <h1 class="step-title" id="step-title" tabindex="-1">${esc(section.title)}</h1>
      <p class="step-desc">${esc(section.description)}</p>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-label="填写进度">
        <div class="progress-track"><span class="progress-fill" style="width:${percent}%"></span></div>
        <span class="progress-label">${percent}%</span>
      </div>
    </div>
    <form class="survey-form" id="survey-form" novalidate autocomplete="off">
      <input class="hp-field" type="text" name="website" id="website" tabindex="-1" aria-hidden="true" autocomplete="off">
      ${sectionQuestions.map((question) => renderQuestion(question, visibleIds.has(question.id))).join("")}
      <div class="submit-error" data-submit-error role="alert" tabindex="-1"${state.submitError ? "" : " hidden"}>${esc(
        state.submitError
      )}</div>
      <div class="form-nav">
        ${state.step > 0 ? '<button type="button" class="btn btn--ghost" data-action="back">← 上一步</button>' : '<span class="nav-spacer"></span>'}
        <button type="button" class="btn btn--primary" data-action="next" id="next-btn"${state.submitting ? " disabled" : ""}>${
          isLast ? (state.submitting ? "提交中…" : "提交问卷") : "下一步"
        } <span aria-hidden="true">→</span></button>
      </div>
    </form>
  </section>`;
  syncStepUI();
}

function renderThanks() {
  app.innerHTML = `<section class="thanks" aria-labelledby="thanks-title">
    <div class="thanks-icon" aria-hidden="true">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
    </div>
    <p class="intro-eyebrow">${esc(SURVEY.eyebrow)}</p>
    <h1 class="thanks-title" id="thanks-title" tabindex="-1">提交成功，谢谢参与！</h1>
    <p class="thanks-text">你的回答已经收到。感谢你花时间帮我们了解大学生使用 AI 工具的真实情况。</p>
    <div class="thanks-actions">
      <button type="button" class="btn btn--primary" data-action="copy-link">复制问卷链接，分享给同学</button>
      <a class="btn btn--ghost" href="../">返回 VCLab 首页</a>
    </div>
    <p class="thanks-note">VCLab · AI Tools Survey</p>
  </section>`;
  const title = app.querySelector("#thanks-title");
  if (title) {
    title.focus({ preventScroll: true });
  }
}

function render() {
  if (state.screen === "intro") renderIntro();
  else if (state.screen === "step") renderStep();
  else if (state.screen === "thanks") renderThanks();
}

// ---------- live DOM syncing ----------

function syncStepUI() {
  const root = app.querySelector(".step");
  if (!root) return;

  const q2Host = root.querySelector('[data-options-host="q2"]');
  if (q2Host) {
    const q1 = state.answers.q1 || "";
    if (q2Host.dataset.forQ1 !== q1) {
      q2Host.innerHTML = renderOptionArea(QUESTION_BY_ID.get("q2"), state.answers);
      q2Host.dataset.forQ1 = q1;
    }
  }

  for (const card of root.querySelectorAll(".q-card")) {
    const qid = card.dataset.qid;
    const question = QUESTION_BY_ID.get(qid);
    if (!question) continue;

    card.hidden = !isQuestionVisible(question, state.answers);

    for (const input of card.querySelectorAll("input[data-qid]")) {
      input.checked = isChecked(question, input.value, state.answers);
      input.disabled = isOptionDisabled(question, input.value, state.answers);
      const label = input.closest("label.option");
      if (label) {
        label.classList.toggle("is-checked", input.checked);
        label.classList.toggle("is-disabled", input.disabled);
      }
    }

    const errorNode = card.querySelector("[data-error-for]");
    if (errorNode) {
      const code = state.errors[qid];
      errorNode.hidden = !code;
      errorNode.textContent = code ? getQuestionErrorText(question, code) : "";
    }

    if (question.type === "contact") {
      const fields = card.querySelector("[data-contact-fields]");
      if (fields) {
        const willing = state.answers.q25 === CONTACT_WILLING;
        fields.hidden = !willing;
        const nameInput = fields.querySelector('[data-contact="name"]');
        const valueInput = fields.querySelector('[data-contact="value"]');
        const consent = fields.querySelector('[data-contact="consent"]');

        if (!willing) {
          if (nameInput) nameInput.value = "";
          if (valueInput) valueInput.value = "";
          if (consent) consent.checked = false;
          state.contact = { name: "", value: "", consent: false };
          state.contactError = "";
        } else {
          if (nameInput && document.activeElement !== nameInput) nameInput.value = state.contact.name;
          if (valueInput && document.activeElement !== valueInput) valueInput.value = state.contact.value;
          if (consent) consent.checked = state.contact.consent === true;
        }

        const contactError = fields.querySelector("[data-contact-error]");
        if (contactError) {
          contactError.hidden = !state.contactError;
          contactError.textContent = state.contactError ? getContactErrorText(state.contactError) : "";
        }
      }
    }

    const hasError = Boolean(state.errors[qid]) || (question.type === "contact" && Boolean(state.contactError));
    card.classList.toggle("has-error", hasError);
  }
}

function clearQuestionError(qid) {
  delete state.errors[qid];
  const card = app.querySelector(`.q-card[data-qid="${qid}"]`);
  if (!card) return;
  const node = card.querySelector("[data-error-for]");
  if (node) {
    node.hidden = true;
    node.textContent = "";
  }
}

function hideContactError() {
  const node = app.querySelector("[data-contact-error]");
  if (node) {
    node.hidden = true;
    node.textContent = "";
  }
}

function hideSubmitError() {
  const node = app.querySelector("[data-submit-error]");
  if (node) {
    node.hidden = true;
    node.textContent = "";
  }
}

function removeErrorsForHiddenQuestions() {
  for (const question of SURVEY.questions) {
    if (!isQuestionVisible(question, state.answers)) delete state.errors[question.id];
  }
}

// ---------- navigation / validation ----------

function scrollToTop() {
  window.scrollTo(0, 0);
}

function focusStepHeading() {
  const heading = app.querySelector(".step-title");
  if (heading) {
    try {
      heading.focus({ preventScroll: true });
    } catch (error) {
      // ignore
    }
  }
}

function focusFirstError() {
  const cards = Array.from(app.querySelectorAll(".q-card")).filter((card) => !card.hidden);
  for (const card of cards) {
    const errorNode = card.querySelector(".q-error:not([hidden])");
    if (!errorNode) continue;
    card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    if (state.contactError && card.dataset.qid === "q25") {
      const valueFilled = state.contact.value && state.contact.value.trim();
      const target = valueFilled
        ? card.querySelector('[data-contact="consent"]')
        : card.querySelector('[data-contact="value"]');
      if (target) target.focus({ preventScroll: true });
    } else {
      const target = card.querySelector('input[data-qid]:not([disabled]), textarea[data-qid]');
      if (target) target.focus({ preventScroll: true });
    }
    return;
  }
  const banner = app.querySelector("[data-submit-error]");
  if (banner && !banner.hidden) {
    banner.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    banner.focus({ preventScroll: true });
  }
}

function validateCurrentStep() {
  const section = SURVEY.sections[state.step];
  const visible = getVisibleQuestions(state.answers, section.id);
  const allErrors = validateAnswers(state.answers);
  const errors = {};
  for (const question of visible) {
    if (allErrors[question.id]) errors[question.id] = allErrors[question.id];
  }
  let contactError = "";
  if (section.id === "D" && state.answers.q25 === CONTACT_WILLING) {
    contactError = validateContact(state.answers, state.contact) || "";
  }
  state.errors = errors;
  state.contactError = contactError;
  state.submitError = "";
  return Object.keys(errors).length === 0 && !contactError;
}

function startSurvey(reset) {
  if (reset || !state.draft) {
    state.answers = {};
    state.step = 0;
    state.startedAt = Date.now();
    state.submissionId = null;
    clearDraft();
  } else {
    state.answers = pruneAnswers(state.draft.answers);
    state.step = Math.max(0, Math.min(TOTAL_STEPS - 1, state.draft.step || 0));
    state.startedAt = state.draft.startedAt || Date.now();
    state.submissionId =
      typeof state.draft.submissionId === "string" && SUBMISSION_ID_PATTERN.test(state.draft.submissionId)
        ? state.draft.submissionId
        : null;
  }
  state.draft = null;
  state.contact = { name: "", value: "", consent: false };
  state.errors = {};
  state.contactError = "";
  state.submitError = "";
  state.submitting = false;
  state.screen = "step";
  saveDraft();
  render();
  scrollToTop();
  focusStepHeading();
}

function goBack() {
  if (state.submitting || state.step <= 0) return;
  state.step -= 1;
  state.errors = {};
  state.contactError = "";
  state.submitError = "";
  saveDraft();
  render();
  scrollToTop();
  focusStepHeading();
}

async function handleNext() {
  if (state.submitting) return;
  state.answers = pruneAnswers(state.answers);

  if (!validateCurrentStep()) {
    render();
    focusFirstError();
    return;
  }

  if (state.step < TOTAL_STEPS - 1) {
    state.step += 1;
    state.errors = {};
    state.contactError = "";
    state.submitError = "";
    saveDraft();
    render();
    scrollToTop();
    focusStepHeading();
    return;
  }

  const allErrors = validateAnswers(state.answers);
  const contactError = validateContact(state.answers, state.contact) || "";
  const firstId = SURVEY.questions.find((question) => allErrors[question.id])?.id;
  if (firstId || contactError) {
    let targetStep = TOTAL_STEPS - 1;
    if (firstId) {
      const question = QUESTION_BY_ID.get(firstId);
      const sectionIndex = SURVEY.sections.findIndex((section) => section.id === question.section);
      if (sectionIndex >= 0) targetStep = sectionIndex;
    }
    state.step = targetStep;
    state.errors = allErrors;
    state.contactError = contactError;
    state.submitError = "";
    render();
    focusFirstError();
    return;
  }

  await submitSurvey();
}

async function submitSurvey() {
  if (state.submitting) return;
  state.submitting = true;
  state.submitError = "";
  hideSubmitError();

  if (!state.submissionId) state.submissionId = createSubmissionId();
  saveDraft();

  const button = document.getElementById("next-btn");
  if (button) {
    button.disabled = true;
    button.textContent = "提交中…";
  }

  const answers = pruneAnswers(state.answers);
  const contact =
    answers.q25 === CONTACT_WILLING
      ? {
          name: (state.contact.name || "").trim(),
          value: (state.contact.value || "").trim(),
          consent: state.contact.consent === true,
        }
      : null;

  const payload = {
    answers,
    contact,
    submissionId: state.submissionId,
    meta: {
      startedAt: state.startedAt,
      elapsedMs: state.startedAt ? Math.max(0, Date.now() - state.startedAt) : null,
      source: "vclab.com.cfd/survey",
    },
    website: document.getElementById("website")?.value || "",
  };

  const MAX_ATTEMPTS = 3;
  let lastError = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    try {
      // text/plain keeps this a CORS "simple request": no OPTIONS preflight, which
      // avoids preflight/caching issues and saves a Worker request per submission.
      // The Worker parses the raw JSON body and sends it back with CORS headers.
      const response = await fetch(CONFIG.submitUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify(payload),
        signal: controller.signal,
        keepalive: true,
      });
      window.clearTimeout(timeoutId);
      const data = await response.json().catch(() => null);
      if (!response.ok || !data || data.ok !== true) {
        const error = new Error((data && data.error) || `HTTP ${response.status}`);
        error.status = response.status;
        error.code = data && data.error;
        error.retryable = !(
          response.status >= 400 &&
          response.status < 500 &&
          response.status !== 408 &&
          response.status !== 429
        );
        throw error;
      }
      clearDraft();
      state.submitting = false;
      state.submissionId = null;
      state.screen = "thanks";
      state.answers = {};
      state.contact = { name: "", value: "", consent: false };
      state.errors = {};
      state.contactError = "";
      state.submitError = "";
      render();
      scrollToTop();
      return;
    } catch (error) {
      window.clearTimeout(timeoutId);
      lastError = error;
      const retryable = !(error && error.retryable === false);
      console.error(`Survey submit attempt ${attempt} failed:`, error);
      if (attempt < MAX_ATTEMPTS && retryable) {
        await sleep(700 * attempt);
        continue;
      }
      break;
    }
  }

  state.submitting = false;
  if (lastError && lastError.retryable === false) {
    state.submitError = "提交失败：服务器没有接受这份答案。你的答案已保存在本机，请返回检查后重试。";
  } else {
    state.submitError = "提交失败，已自动重试 2 次。你的答案已保存在本机，不会丢失；请检查网络后再点一次“提交问卷”。";
  }
  render();
  const banner = app.querySelector("[data-submit-error]");
  if (banner) {
    banner.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    banner.focus({ preventScroll: true });
  }
}

// ---------- events ----------

function onChange(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;

  const qid = target.dataset.qid;
  if (qid) {
    const question = QUESTION_BY_ID.get(qid);
    if (!question) return;

    if (question.type === "multi") {
      const selected = Array.from(app.querySelectorAll(`input[data-qid="${qid}"]:checked`)).map((input) => input.value);
      let values = selected;
      if (target.checked) {
        const options = getOptions(question, state.answers);
        const changedOption = options.find((option) => option.value === target.value);
        if (changedOption && changedOption.exclusive) {
          values = [target.value];
        } else {
          const exclusiveValues = new Set(options.filter((option) => option.exclusive).map((option) => option.value));
          values = values.filter((value) => !exclusiveValues.has(value));
        }
      }
      values = Array.from(new Set(values));
      if (question.max && values.length > question.max) {
        if (target.checked && values.includes(target.value)) {
          values = values
            .filter((value) => value !== target.value)
            .slice(0, question.max - 1)
            .concat(target.value);
        } else {
          values = values.slice(0, question.max);
        }
      }
      state.answers[qid] = values;
    } else if (question.type === "single" || question.type === "contact") {
      state.answers[qid] = target.value;
    }

    delete state.errors[qid];
    if (qid === "q1") delete state.errors.q2;
    if (qid === "q5") ["q6", "q7", "q8", "q9", "q10", "q11", "q12"].forEach((id) => delete state.errors[id]);
    if (qid === "q25") state.contactError = "";
    state.submitError = "";

    state.answers = pruneAnswers(state.answers);
    removeErrorsForHiddenQuestions();

    if (qid === "q25" && state.answers.q25 !== CONTACT_WILLING) {
      state.contact = { name: "", value: "", consent: false };
    }

    saveDraft();
    syncStepUI();
    return;
  }

  const contactField = target.dataset.contact;
  if (contactField) {
    if (contactField === "consent") state.contact.consent = target.checked;
    else state.contact[contactField] = target.value;
    state.contactError = "";
    state.submitError = "";
    syncStepUI();
  }
}

function onInput(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;

  const qid = target.dataset.qid;
  if (qid === "q26") {
    if (target.value) state.answers.q26 = target.value;
    else delete state.answers.q26;
    const counter = app.querySelector(`[data-char-for="${qid}"]`);
    if (counter) counter.textContent = `${target.value.length} / ${QUESTION_BY_ID.get(qid).maxLength || 2000}`;
    clearQuestionError(qid);
    saveDraft();
    return;
  }

  const contactField = target.dataset.contact;
  if (contactField === "name" || contactField === "value") {
    state.contact[contactField] = target.value;
    state.contactError = "";
    state.submitError = "";
    hideContactError();
    hideSubmitError();
  }
}

function copySurveyLink(button) {
  const url = new URL("./", window.location.href).href;
  const done = () => {
    const original = button.textContent;
    button.textContent = "已复制，去分享吧";
    window.setTimeout(() => {
      button.textContent = original;
    }, 2000);
  };
  const fallback = () => {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = url;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
      done();
    } catch (error) {
      window.prompt("复制下面的问卷链接：", url);
    }
  };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(url).then(done).catch(fallback);
  } else {
    fallback();
  }
}

function onClick(event) {
  if (!(event.target instanceof Element)) return;
  const trigger = event.target.closest("[data-action]");
  if (!trigger || !app.contains(trigger)) return;
  const action = trigger.dataset.action;
  if (action === "start") {
    event.preventDefault();
    startSurvey(false);
  } else if (action === "restart") {
    event.preventDefault();
    startSurvey(true);
  } else if (action === "back") {
    event.preventDefault();
    goBack();
  } else if (action === "next") {
    event.preventDefault();
    handleNext();
  } else if (action === "copy-link") {
    event.preventDefault();
    copySurveyLink(trigger);
  }
}

app.addEventListener("change", onChange);
app.addEventListener("input", onInput);
app.addEventListener("click", onClick);

// ---------- boot ----------

state.draft = loadDraft();
state.screen = "intro";
render();
