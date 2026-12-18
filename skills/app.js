(function () {
  "use strict";

  var API_BASE = "https://api.vclab.com.cfd";
  var STORAGE_KEY = "vclab_skills_token";

  var gate = document.getElementById("gate");
  var library = document.getElementById("library");
  var loginForm = document.getElementById("loginForm");
  var tokenInput = document.getElementById("tokenInput");
  var loginBtn = document.getElementById("loginBtn");
  var gateStatus = document.getElementById("gateStatus");
  var logoutBtn = document.getElementById("logoutBtn");
  var sessionLabel = document.getElementById("sessionLabel");
  var sessionExpiry = document.getElementById("sessionExpiry");
  var bulkEl = document.getElementById("bulk");
  var filtersEl = document.getElementById("filters");
  var categorySectionsEl = document.getElementById("categorySections");
  var resultCountEl = document.getElementById("resultCount");
  var searchInput = document.getElementById("search");
  var mcpDownloadBtn = document.getElementById("mcpDownload");
  var mcpGrid = document.getElementById("mcpGrid");
  var notesList = document.getElementById("notesList");
  var toastEl = document.getElementById("toast");
  var yearEl = document.getElementById("year");

  var token = localStorage.getItem(STORAGE_KEY) || "";
  var manifest = null;
  var state = { query: "", category: "全部" };
  var toastTimer = null;

  function $(selector) {
    return document.querySelector(selector);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function formatBytes(bytes) {
    var n = Number(bytes) || 0;
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB";
    return (n / 1048576).toFixed(1) + " MB";
  }

  function formatFiles(count) {
    return Number(count || 0).toLocaleString("zh-CN") + " 个文件";
  }

  function formatDate(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    var pad = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function setGateStatus(text, isError, isOk) {
    if (!gateStatus) return;
    gateStatus.textContent = text || "";
    gateStatus.classList.toggle("error", Boolean(isError));
    gateStatus.classList.toggle("ok", Boolean(isOk));
  }

  function showToast(text, isError) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.toggle("error", Boolean(isError));
    toastEl.hidden = false;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.hidden = true;
    }, 3600);
  }

  function errorMessage(code, status) {
    if (code === "invalid_token") return "令牌无效，请检查是否复制完整。";
    if (code === "token_expired") return "令牌已过期，请联系 VCLab 续期。";
    if (code === "token_revoked") return "令牌已被撤销，请联系 VCLab。";
    if (code === "missing_token") return "请输入访问令牌。";
    if (code === "payload_too_large") return "请求内容过大。";
    if (status === 503) return "服务暂不可用，请稍后再试。";
    if (status === 404) return "资源不存在。";
    return "网络异常或服务暂不可用，请稍后再试。";
  }

  async function api(path, options) {
    var opts = Object.assign({ method: "GET" }, options || {});
    opts.headers = Object.assign({ Authorization: "Bearer " + token }, opts.headers || {});
    var res;
    try {
      res = await fetch(API_BASE + path, opts);
    } catch (error) {
      var networkError = new Error("网络异常，无法连接服务器，请检查网络后重试。");
      networkError.network = true;
      throw networkError;
    }
    var data = null;
    try {
      data = await res.json();
    } catch (error) {
      data = null;
    }
    if (!res.ok || !data || data.ok !== true) {
      var code = data && data.error;
      var err = new Error(errorMessage(code, res.status));
      err.code = code;
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function clearLibraryDom() {
    if (bulkEl) bulkEl.innerHTML = "";
    if (filtersEl) filtersEl.innerHTML = "";
    if (categorySectionsEl) categorySectionsEl.innerHTML = "";
    if (mcpGrid) mcpGrid.innerHTML = "";
    if (notesList) notesList.innerHTML = "";
    if (resultCountEl) resultCountEl.textContent = "";
    if (sessionLabel) sessionLabel.textContent = "";
    if (sessionExpiry) sessionExpiry.textContent = "";
    manifest = null;
    state = { query: "", category: "全部" };
    if (searchInput) searchInput.value = "";
  }

  function showGate(message, isError, isOk) {
    if (library) library.hidden = true;
    if (gate) gate.hidden = false;
    if (logoutBtn) logoutBtn.hidden = true;
    clearLibraryDom();
    if (message) setGateStatus(message, isError, isOk);
    if (tokenInput) tokenInput.focus();
  }

  function handleSessionExpired(message) {
    token = "";
    localStorage.removeItem(STORAGE_KEY);
    showGate(message || "访问已失效，请重新输入令牌。", true);
  }

  function renderBulk(extras) {
    if (!bulkEl) return;
    bulkEl.innerHTML = "";
    for (var i = 0; i < extras.length; i += 1) {
      (function (extra) {
        var card = el("article", "bulk-card");
        card.appendChild(el("span", "tag", extra.id === "all" ? "ALL SKILLS" : "MCP PACK"));
        card.appendChild(el("h3", "", extra.title));
        card.appendChild(el("p", "", extra.description || ""));
        var foot = el("div", "bulk-foot");
        foot.appendChild(el("span", "meta", formatFiles(extra.files) + " · " + formatBytes(extra.zipBytes)));
        var btn = el("button", "btn btn-primary", extra.id === "all" ? "下载全部" : "下载配置包");
        btn.type = "button";
        btn.addEventListener("click", function () {
          downloadById(extra.id, btn);
        });
        foot.appendChild(btn);
        card.appendChild(foot);
        bulkEl.appendChild(card);
      })(extras[i]);
    }
  }

  function renderFilters() {
    if (!filtersEl || !manifest) return;
    filtersEl.innerHTML = "";
    var cats = ["全部"].concat(manifest.categories || []);
    for (var i = 0; i < cats.length; i += 1) {
      (function (cat) {
        var count = cat === "全部"
          ? manifest.items.length
          : manifest.items.filter(function (it) { return it.category === cat; }).length;
        var btn = el("button", "filter-btn" + (state.category === cat ? " active" : ""));
        btn.type = "button";
        btn.appendChild(document.createTextNode(cat));
        btn.appendChild(el("span", "n", String(count)));
        btn.addEventListener("click", function () {
          state.category = cat;
          renderFilters();
          renderSkills();
        });
        filtersEl.appendChild(btn);
      })(cats[i]);
    }
  }

  function makeSkillCard(item) {
    var card = el("article", "skill-card");
    var top = el("div", "skill-top");
    top.appendChild(el("h3", "skill-title", item.title));
    if (item.featured) top.appendChild(el("span", "featured-tag", "FEATURED"));
    card.appendChild(top);
    card.appendChild(el("div", "skill-id", item.name));
    card.appendChild(el("p", "skill-desc", item.description));
    if (item.note) card.appendChild(el("p", "skill-note", item.note));
    var foot = el("div", "skill-foot");
    var meta = el("div", "skill-meta");
    meta.appendChild(document.createTextNode(formatFiles(item.files)));
    meta.appendChild(el("span", "sep", "·"));
    meta.appendChild(document.createTextNode(formatBytes(item.zipBytes)));
    meta.appendChild(el("span", "sep", "·"));
    if (item.hasLicense) {
      meta.appendChild(el("span", "lic-ok", item.license || "已附许可"));
    } else {
      meta.appendChild(el("span", "lic-warn", "未标注许可"));
    }
    foot.appendChild(meta);
    var btn = el("button", "skill-dl", "下载");
    btn.type = "button";
    btn.setAttribute("aria-label", "下载 " + item.title);
    btn.addEventListener("click", function () {
      downloadById(item.id, btn);
    });
    foot.appendChild(btn);
    card.appendChild(foot);
    return card;
  }

  function renderSkills() {
    if (!categorySectionsEl || !manifest) return;
    var q = state.query.trim().toLowerCase();
    function matches(item) {
      if (state.category !== "全部" && item.category !== state.category) return false;
      if (!q) return true;
      var haystack = [item.title, item.name, item.description, item.note, item.category].join(" ").toLowerCase();
      return haystack.indexOf(q) !== -1;
    }
    categorySectionsEl.innerHTML = "";
    var shown = 0;
    var cats = manifest.categories || [];
    for (var i = 0; i < cats.length; i += 1) {
      var cat = cats[i];
      var items = manifest.items.filter(function (it) { return it.category === cat && matches(it); });
      if (!items.length) continue;
      shown += items.length;
      var block = el("section", "category-block");
      block.id = "cat-" + i;
      var head = el("div", "category-head");
      head.appendChild(el("h2", "", cat));
      head.appendChild(el("span", "count", items.length + " 个"));
      block.appendChild(head);
      var grid = el("div", "card-grid");
      for (var j = 0; j < items.length; j += 1) {
        grid.appendChild(makeSkillCard(items[j]));
      }
      block.appendChild(grid);
      categorySectionsEl.appendChild(block);
    }
    if (!shown) {
      var empty = el("div", "empty-state", "没有匹配的 Skill。试试换一个关键词，或清除筛选条件。");
      categorySectionsEl.appendChild(empty);
    }
    if (resultCountEl) {
      resultCountEl.textContent = "显示 " + shown + " / " + manifest.items.length + " 个 Skill";
    }
  }

  function renderMcp(items) {
    if (!mcpGrid) return;
    mcpGrid.innerHTML = "";
    for (var i = 0; i < items.length; i += 1) {
      (function (mcp) {
        var card = el("article", "mcp-card");
        var top = el("div", "mcp-top");
        top.appendChild(el("h3", "mcp-title", mcp.title));
        top.appendChild(el("span", "mcp-kind", mcp.kind));
        card.appendChild(top);
        card.appendChild(el("p", "mcp-desc", mcp.description));
        if (mcp.install) card.appendChild(el("p", "mcp-cmd", mcp.install));
        if (mcp.link) {
          var link = el("a", "mcp-link", "官方仓库 ↗");
          link.href = mcp.link;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          card.appendChild(link);
        }
        mcpGrid.appendChild(card);
      })(items[i]);
    }
  }

  function renderNotes(notes) {
    if (!notesList) return;
    notesList.innerHTML = "";
    for (var i = 0; i < notes.length; i += 1) {
      notesList.appendChild(el("li", "", notes[i]));
    }
  }

  function renderLibrary(data) {
    if (gate) gate.hidden = true;
    if (library) library.hidden = false;
    if (logoutBtn) logoutBtn.hidden = false;
    if (sessionLabel) sessionLabel.textContent = data.label || "已解锁";
    if (sessionExpiry) {
      sessionExpiry.textContent = data.expiresAt
        ? "有效期至 " + formatDate(data.expiresAt)
        : "长期有效";
    }
    renderBulk(manifest.extras || []);
    renderFilters();
    renderSkills();
    renderMcp(manifest.mcp || []);
    renderNotes(manifest.notes || []);
    setGateStatus("");
    window.scrollTo(0, 0);
  }

  async function loadCatalog() {
    var data = await api("/api/skills/catalog");
    manifest = data.manifest;
    if (!manifest || !Array.isArray(manifest.items)) {
      throw new Error("技能库数据格式异常，请稍后再试。");
    }
    renderLibrary(data);
  }

  async function enterWithToken(raw) {
    var clean = String(raw || "").trim();
    if (!clean) {
      setGateStatus("请输入访问令牌。", true);
      return;
    }
    loginBtn.disabled = true;
    setGateStatus("正在验证令牌…");
    try {
      var res = await fetch(API_BASE + "/api/skills/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: clean })
      });
      var data = null;
      try {
        data = await res.json();
      } catch (error) {
        data = null;
      }
      if (!res.ok || !data || data.ok !== true) {
        var code = data && data.error;
        throw new Error(errorMessage(code, res.status));
      }
      token = clean;
      localStorage.setItem(STORAGE_KEY, token);
      if (tokenInput) tokenInput.value = "";
      setGateStatus("验证通过，正在加载技能库…", false, true);
      await loadCatalog();
    } catch (error) {
      setGateStatus(error.message || "登录失败，请稍后再试。", true);
    } finally {
      loginBtn.disabled = false;
    }
  }

  async function downloadById(id, button) {
    if (!manifest) return;
    var item = manifest.items.find(function (it) { return it.id === id; });
    var extra = (manifest.extras || []).find(function (it) { return it.id === id; });
    var filename = (item && item.filename) || (extra && extra.filename) || (id + ".zip");
    var original = button.textContent;
    button.disabled = true;
    button.textContent = "准备中…";
    try {
      var res;
      try {
        res = await fetch(API_BASE + "/api/skills/file/" + encodeURIComponent(id), {
          headers: { Authorization: "Bearer " + token }
        });
      } catch (error) {
        throw new Error("网络异常，无法连接服务器，请检查网络后重试。");
      }
      if (res.status === 401) {
        var code = "";
        try {
          var errData = await res.json();
          code = errData && errData.error;
        } catch (error) {
          code = "";
        }
        handleSessionExpired(errorMessage(code, 401));
        return;
      }
      if (!res.ok) {
        var code2 = "";
        try {
          var errData2 = await res.json();
          code2 = errData2 && errData2.error;
        } catch (error) {
          code2 = "";
        }
        throw new Error(errorMessage(code2, res.status));
      }
      var blob = await res.blob();
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 15000);
      showToast("已开始下载：" + filename);
    } catch (error) {
      showToast(error.message || "下载失败，请稍后再试。", true);
    } finally {
      button.disabled = false;
      button.textContent = original;
    }
  }

  if (loginForm) {
    loginForm.addEventListener("submit", function (event) {
      event.preventDefault();
      enterWithToken(tokenInput ? tokenInput.value : "");
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      token = "";
      localStorage.removeItem(STORAGE_KEY);
      showGate("已退出，令牌已从当前浏览器清除。", false, true);
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      state.query = searchInput.value || "";
      renderSkills();
    });
  }

  if (mcpDownloadBtn) {
    mcpDownloadBtn.addEventListener("click", function () {
      downloadById("mcp-pack", mcpDownloadBtn);
    });
  }

  window.addEventListener("pointermove", function (event) {
    document.documentElement.style.setProperty("--mx", event.clientX + "px");
    document.documentElement.style.setProperty("--my", event.clientY + "px");
  }, { passive: true });

  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  (async function init() {
    if (!token) return;
    setGateStatus("正在恢复上次的访问…");
    try {
      await loadCatalog();
    } catch (error) {
      if (error.status === 401) {
        token = "";
        localStorage.removeItem(STORAGE_KEY);
        setGateStatus(error.message, true);
      } else {
        setGateStatus(error.message || "加载失败，请稍后再试。", true);
      }
    }
  })();
})();
