import { importShared } from './__federation_fn_import-JrT3xvdd.js';

// API 层 —— 反推自备份 v252（AppPage.vue_vue_type_style_index_0_lang-v252.js:3-52）。
// 行为与备份一致：createApi(client, pluginId)，base 为 `plugin/${pluginId}`。
// client 由联邦宿主注入（MoviePilot 的 axios 实例）；本文件不引入任何 HTTP 库。
function unwrap(raw) {
  const r = raw;
  if (r && typeof r.success === "boolean") {
    return r;
  }
  if (r && r.data && typeof r.data.success === "boolean") {
    return r.data;
  }
  return { success: false, message: "响应格式异常", data: void 0 };
}
function createApi(client, pluginId) {
  const base = `plugin/${pluginId}`;
  // 默认 60 秒超时；快照构建后端实测 90–190 秒，调用方须传更长的 timeoutMs。
  const DEFAULT_TIMEOUT_MS = 60000;
  function withTimeout(promise, ms) {
    let timer = null;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("请求超时，请重试")), ms);
    });
    return Promise.race([promise, timeout]).finally(() => {
      if (timer) clearTimeout(timer);
    });
  }
  async function call(method, path, body, opts, retried) {
    const timeoutMs = Number(opts && opts.timeoutMs) || DEFAULT_TIMEOUT_MS;
    let raw;
    try {
      raw = method === "get" ? await withTimeout(client.get(`${base}${path}`), timeoutMs) : await withTimeout(client.post(`${base}${path}`, body ?? {}), timeoutMs);
    } catch (e) {
      // 只对幂等 GET 重试一次；/snapshot 触发后端全量构建，重试会重复建快照，故不重试。
      const status = Number(e && e.response && e.response.status) || 0;
      if (method === "get" && !retried && path !== "/snapshot" && (!status || status >= 500)) {
        return call(method, path, body, opts, true);
      }
      const detail = e && e.response && e.response.data && (e.response.data.message || e.response.data.detail);
      throw detail ? new Error(String(detail)) : e;
    }
    const env = unwrap(raw);
    if (!env.success) {
      throw new Error(env.message || "操作失败");
    }
    return env.data;
  }
  return {
    get: (path, opts) => call("get", path, void 0, opts),
    post: (path, body, opts) => call("post", path, body, opts)
  };
}

// 共享纯函数 —— 最初反推自备份 v252，此后多版在此演进（2.4.21–2.4.38）。
// 原名保留；各组件 import 后使用。
const SEL_ON_STYLE = { "border": "1px solid rgba(var(--v-theme-primary), 0.85)", "font-weight": "700" };

// 连续数字合并成区间（输入须已排序；输出 [[start, end], ...]）。
// 不排序、不去重，各调用方保留自己的归一化逻辑。
function mergeRanges(nums) {
  const ranges = [];
  if (!nums.length) return ranges
  let start = nums[0];
  let prev = nums[0];
  for (const n of nums.slice(1)) {
    if (n === prev + 1) prev = n;
    else {
      ranges.push([start, prev]);
      start = prev = n;
    }
  }
  ranges.push([start, prev]);
  return ranges
}

function fmtEpRanges(missing) {
  let nums;
  try {
    nums = [...new Set((missing || []).map((x) => Number(x)).filter((n) => Number.isFinite(n)))].sort((a, b) => a - b);
  } catch {
    return `缺 ${(missing || []).length} 集`;
  }
  if (!nums.length) return "不缺";
  const ranges = mergeRanges(nums);
  const parts = ranges.slice(0, 6).map(([a, b]) => a === b ? `第 ${a} 集` : `第 ${a}–${b} 集`);
  if (ranges.length > 6) parts.push("等");
  return `缺 ${nums.length} 集（${parts.join("、")}）`;
}
function countEps(epsStr) {
  const s = String(epsStr ?? "").trim();
  if (!s || s === "—") return 0;
  let total = 0;
  const re = /E(\d+)(?:\s*-\s*E?(\d+))?/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    if (m[2] !== undefined) {
      total += Math.max(0, parseInt(m[2], 10) - parseInt(m[1], 10) + 1);
    } else {
      total += 1;
    }
  }
  return total;
}
// 2.6.26 集数区间压缩（终稿）：连续集自动合并区间，分段逗号分隔，
// 如 S01 E107-E113 / S01 E01-E10, E12；共X集由调用方放具体集数前面。
function compressEps(epsVal) {
  const s = String(epsVal ?? "").trim();
  if (!s || s === "—" || s === "电影" || s === "整季") return s;
  const bySeason = {};
  if (!parseEpsIntoMap(s, bySeason) || !Object.keys(bySeason).length) return s;
  const out = [];
  for (const season of Object.keys(bySeason).map(Number).sort((a, b) => a - b)) {
    const nums = [...new Set(bySeason[season])].sort((a, b) => a - b);
    if (!nums.length) continue;
    const segs = mergeRanges(nums).map(([a, b]) =>
      a === b ? `E${String(a).padStart(2, "0")}` : `E${String(a).padStart(2, "0")}-E${String(b).padStart(2, "0")}`);
    out.push(`S${String(season).padStart(2, "0")} ${segs.join(", ")}`);
  }
  return out.length ? out.join("; ") : s;
}
function shortEps(epsVal, maxLen = 16) {
  const s = compressEps(epsVal) || "—";
  if (s.length <= maxLen) return s;
  const parts = s.split(/[,;、]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length > 1 && parts[0].length <= maxLen - 4) {
    // 2.6.25（哥哥定）：共X集放具体集数前面单独标亮，这里只留具体集数（暗色显示）。
    return `${parts[0]} 等…`;
  }
  return s.slice(0, maxLen - 1).replace(/[、,; ]+$/, "") + "…";
}
function shortReason(msg) {
  let text = String(msg ?? "").trim();
  if (!text) return "";
  let cat = "";
  for (const [kw, short] of [["动态范围", "动态范围"], ["资源类型", "片源"], ["文件大小", "文件大小"], ["画质", "画质"], ["分辨率", "分辨率"]]) {
    if (text.includes(kw)) {
      cat = short;
      break;
    }
  }
  let comp = "";
  const m = text.match(/[（(]([^）)]*[>][^）)]*)[）)]/);
  if (m) {
    comp = m[1].split("（")[0].split("，")[0].trim();
    if (comp.includes(">") && (text.includes("保留现有版本") || text.includes("删除新文件"))) {
      const idx = comp.indexOf(">");
      comp = `${comp.slice(idx + 1).trim()}<${comp.slice(0, idx).trim()}`;
    }
  }
  if (!comp && text.includes("新文件更大")) comp = "新文件更大";
  if (!comp && text.includes("保留现有版本")) comp = "已有更好版本";
  if (comp) comp = comp.replace(/\s*(>=|<=|>|<)\s*/g, " $1 ").replace(/\s+/g, " ").trim();
  if (cat && comp) return `${cat} ${comp}`;
  if (comp) return comp;
  for (const p of ["保留现有版本，删除新文件：", "洗版成功：", "洗版覆盖：", "洗版：", "worth_paid：", "worth_free：", "gapfill："]) {
    if (text.startsWith(p)) {
      text = text.slice(p.length);
      break;
    }
  }
  text = text.replace(/\s*(>=|<=|>|<)\s*/g, " $1 ").replace(/\s+/g, " ").trim();
  const mCode = text.match(/^[a-z0-9_]+[（(](.+)[）)]$/);
  if (mCode && mCode[1].trim()) text = mCode[1].trim();
  const head = text.split(/[，：：(（]/)[0].trim();
  if (head && head.length <= 16) return head;
  return text.slice(0, 16) + (text.length > 16 ? "…" : "");
}
function fmtEpisodeList(epsBySeason) {
  const seasons = Object.keys(epsBySeason).map(Number).sort((a, b) => a - b);
  const out = [];
  for (const s of seasons) {
    const nums = [...new Set(epsBySeason[s])].sort((a, b) => a - b);
    if (!nums.length) continue;
    const ranges = mergeRanges(nums);
    const segs = ranges.map(([a, b]) => a === b
      ? `E${String(a).padStart(2, "0")}`
      : `E${String(a).padStart(2, "0")}-E${String(b).padStart(2, "0")}`);
    out.push(`S${String(s).padStart(2, "0")} ${segs.join(", ")}`);
  }
  return out.join("；");
}
function parseRecTime(s) {
  if (s === null || s === void 0) return null;
  const txt = String(s).trim();
  if (!txt) return null;
  let ms = Date.parse(txt.replace(/Z$/i, "+00:00"));
  if (Number.isNaN(ms)) {
    const m = txt.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
    if (m) {
      ms = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] || 0)).getTime();
    } else {
      const m2 = txt.match(/^(\d{2})-(\d{2}) (\d{2}):(\d{2})/);
      if (m2) {
        const now = /* @__PURE__ */ new Date();
        ms = new Date(now.getFullYear(), Number(m2[1]) - 1, Number(m2[2]), Number(m2[3]), Number(m2[4])).getTime();
      } else {
        const m3 = txt.match(/^(\d{2}):(\d{2})/);
        if (m3) {
          const now = /* @__PURE__ */ new Date();
          ms = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(m3[1]), Number(m3[2])).getTime();
        }
      }
    }
  }
  return Number.isNaN(ms) ? null : ms / 1e3;
}
function parseEpsIntoMap(epsStr, epsBySeason) {
  const s = String(epsStr ?? "").trim();
  if (!s) return false;
  const segments = s.split(/[;；]/);
  let matchedAny = false;
  let curSeason = null;
  for (const rawSeg of segments) {
    const seg = rawSeg.trim();
    if (!seg) continue;
    const sm = seg.match(/^S(\d{1,2})\s*(.*)$/i);
    let body = seg;
    if (sm) {
      curSeason = Number(sm[1]);
      body = sm[2].trim();
    }
    if (curSeason === null || !body) continue;
    // 支持 E1-E58、E143、E167、E170 等顿号/逗号分隔列表
    const tokens = body.split(/[、,，\s]+/).filter(Boolean);
    for (const tk of tokens) {
      const em = tk.match(/^E(\d{1,4})(?:-E?(\d{1,4}))?$/i);
      if (!em) continue;
      const a = Number(em[1]);
      const b = em[2] ? Number(em[2]) : a;
      if (b < a || b - a > 2000) continue;
      const arr = epsBySeason[curSeason] = epsBySeason[curSeason] || [];
      for (let e = a; e <= b; e++) arr.push(e);
      matchedAny = true;
    }
  }
  return matchedAny;
}
function isOrgPackMergeable(it) {
  if (!it || it.is_failed) return false;
  const st = String(it.status ?? "").trim();
  return ["已入库", "最新入库", "已洗版", "洗版入库", "已整理", "已整理·待确认"].includes(st);
}
function groupPackRecords(items) {
  // 2.6.28 收官⑦：归一化 source_cat/sub 后再分组，防同源异写双胞胎；
  // 同 (channel,id) 严格去重只留第一条。
  const _seenIds = new Set();
  const clean = (items || []).filter((it) => it && typeof it === "object")
    .filter((it) => {
      if (it.id == null || it.id === "") return true;
      const k = `${it.channel || ""}|${it.id}`;
      if (_seenIds.has(k)) return false;
      _seenIds.add(k);
      return true;
    })
    .map((it) => ({
      ...it,
      source_cat: String(it.source_cat || "").trim() === "频道监控"
        ? "115频道监控" : String(it.source_cat || "").trim(),
      source_sub: String(it.source_sub || "").trim(),
    }));
  // Pass 1（第 2 项）：把「转存待整理 / 已转存」与同剧后续整理结果联动
  const orgByTitle = new Map();
  for (const it of clean) {
    const t = String(it.title ?? "").trim();
    if (!t) continue;
    const st = String(it.status ?? "").trim();
    const isOrgDone = isOrgPackMergeable(it);
    const isOrgFail = Boolean(it.is_failed) && (st.includes("整理") || st.includes("失败"));
    if (isOrgDone || isOrgFail) {
      if (!orgByTitle.has(t)) orgByTitle.set(t, []);
      orgByTitle.get(t).push(it);
    }
  }
  const nowSec = Date.now() / 1e3;
  const absorbedTransferAtByKey = new Map();
  const afterCorrelate = [];
  for (const it of clean) {
    const st = String(it.status ?? "").trim();
    const isPendingTransfer = (st === "已转存" || st === "转存待整理") && !it.is_failed && !String(it.organize_at || "").trim();
    if (!isPendingTransfer) {
      afterCorrelate.push(it);
      continue;
    }
    const t = String(it.title ?? "").trim();
    const tTs = parseRecTime(it.transfer_at ?? it.at_raw ?? it.at);
    const cands = orgByTitle.get(t) || [];
    const matchedDone = [];
    const matchedFail = [];
    for (const c of cands) {
      const cTs = parseRecTime(c.organize_at ?? c.at_raw ?? c.at);
      if (tTs !== null && cTs !== null && cTs >= tTs - 60 && cTs <= tTs + 4 * 3600) {
        if (c.is_failed) matchedFail.push(c);
        else matchedDone.push(c);
      }
    }
    if (matchedDone.length) {
      const sameSrcDone = matchedDone.find((c) => String(c.source || "") === String(it.source || ""));
      if (sameSrcDone) {
        // 同渠道已有后续整理卡片，吸收该「转存待整理」并把转存时间透传给整理包
        const tk = `${t}||${String(it.source || "")}`;
        const prev = absorbedTransferAtByKey.get(tk);
        // 2.6.28 收口：转存时间只取真实 transfer_at，
        // 不把整理/记录行 at_raw 填成 transfer_at 冒充转存时刻。
        const rawT = String(it.transfer_at || "");
        if (!prev || (tTs !== null && prev.ts !== null && tTs < prev.ts)) {
          absorbedTransferAtByKey.set(tk, { raw: rawT, ts: tTs });
        }
        continue;
      }
      // 整理记录在另一渠道（如 115/网盘整理/分享整理）：升级为整理记录的最终状态并继承缺失的集数/画质/体积/Emby 信息
      const latestOrg = matchedDone[0];
      const origEps = String(it.eps || "").trim();
      const inheritEps = (!origEps || origEps === "—" || origEps === "整包") && latestOrg.eps ? latestOrg.eps : it.eps;
      const orgSt = String(latestOrg.status || "已入库").trim();
      const isWashFinal = ["已洗版", "洗版入库"].includes(orgSt);
      // 2.6.58：本地整理无 Emby 验真证据不冒充已入库
      const pendingLocal = orgSt === "已整理·待确认" ||
        (["已整理", "已入库", "最新入库"].includes(orgSt) &&
         inferStageFromRec(latestOrg) === "LOCAL" &&
         !latestOrg.emby_at && !latestOrg.emby_path &&
         !latestOrg.emby_preexisting && !it.emby_at && !it.emby_path && !it.emby_preexisting);
      afterCorrelate.push({
        ...it,
        eps: inheritEps,
        kind: it.kind || latestOrg.kind,
        resolution: it.resolution || latestOrg.resolution || "",
        quality: it.quality || latestOrg.quality || "",
        size: it.size || latestOrg.size || "",
        torrent_name: it.torrent_name || latestOrg.torrent_name || "",
        storage_stage: latestOrg.storage_stage || it.storage_stage || "",
        emby_at: it.emby_at || latestOrg.emby_at || "",
        emby_path: it.emby_path || latestOrg.emby_path || "",
        emby_preexisting: Boolean(it.emby_preexisting || latestOrg.emby_preexisting),
        status: isWashFinal ? "已洗版" : (pendingLocal ? "已整理·待确认" : "已入库"),
        organize_at: String(latestOrg.organize_at || latestOrg.at_raw || latestOrg.at || ""),
        reason: isWashFinal ? String(latestOrg.reason || it.reason || "") : String(latestOrg.reason || "")
      });
      continue;
    }
    if (matchedFail.length) {
      const f = matchedFail[0];
      const fMsg = String(f.error_msg || f.reason || "整理异常").trim();
      afterCorrelate.push({
        ...it,
        status: "整理异常",
        is_failed: true,
        error_msg: fMsg,
        reason: fMsg
      });
      continue;
    }
    // 未匹配到整理日志但 Emby 已确认在库：直接升级为最终状态「已入库」
    if (String(it.emby_at || "").trim() || String(it.emby_path || "").trim() || it.emby_preexisting) {
      afterCorrelate.push({
        ...it,
        status: "已入库"
      });
      continue;
    }
    if (tTs !== null && nowSec - tTs > 1800 && nowSec - tTs < 48 * 3600) {
      afterCorrelate.push({
        ...it,
        status: "整理超时",
        warn: String(it.warn || "").trim() || "转存超 30 分钟未整理"
      });
      continue;
    }
    if (tTs !== null && nowSec - tTs >= 48 * 3600) {
      afterCorrelate.push({
        ...it,
        _historical_transfer: true
      });
      continue;
    }
    afterCorrelate.push(it);
  }

  // Pass 2（第 4 项方案 A）：同剧名 + 同渠道 + 同分辨率 + 5 分钟批次窗内的入库/洗版记录合为 1 张包卡片
  const grouped = [];
  const packBuckets = new Map();
  for (const it of afterCorrelate) {
    const ts = parseRecTime(it.at_raw ?? it.at);
    if (isOrgPackMergeable(it)) {
      // 2.6.26（终稿）：不同版本洗版永不与新入库合并，洗版单独成行。
      const _isWashPack = ["已洗版", "洗版入库"].includes(String(it.status ?? "").trim());
      const pKey = `${String(it.title ?? "")}||${String(it.source ?? "")}||${String(it.resolution ?? "")}||${_isWashPack ? "wash" : "in"}`;
      const list = packBuckets.get(pKey) || [];
      const hit = list.find((g) => {
        if (ts === null || g.ts === null) return String(it.at ?? "") === String(g.items[0].at ?? "");
        return Math.abs(ts - g.minTs) <= 300 || Math.abs(ts - g.maxTs) <= 300;
      });
      if (hit) {
        hit.items.push(it);
        if (ts !== null) {
          hit.minTs = hit.minTs === null ? ts : Math.min(hit.minTs, ts);
          hit.maxTs = hit.maxTs === null ? ts : Math.max(hit.maxTs, ts);
        }
        continue;
      }
      const ng = { isPack: true, key: pKey, items: [it], ts, minTs: ts, maxTs: ts };
      grouped.push(ng);
      list.push(ng);
      packBuckets.set(pKey, list);
      continue;
    }
    const key = JSON.stringify([
      String(it.title ?? ""),
      String(it.source ?? ""),
      String(it.status ?? ""),
      String(it.reason ?? ""),
      String(it.resolution ?? ""),
      String(it.quality ?? "")
    ]);
    const last = grouped[grouped.length - 1];
    if (last && !last.isPack && last.key === key) {
      const prevTs = last.ts;
      const prevAt = String(last.items[last.items.length - 1].at ?? "");
      if (ts === null || prevTs === null) {
        if (String(it.at ?? "") === prevAt) {
          last.items.push(it);
          if (ts !== null) last.ts = ts;
          continue;
        }
      } else if (Math.abs(ts - prevTs) <= 1800) {
        last.items.push(it);
        last.ts = ts;
        continue;
      }
    }
    grouped.push({ isPack: false, key, items: [it], ts, minTs: ts, maxTs: ts });
  }

  const out = [];
  for (const g of grouped) {
    if (g.items.length === 1) {
      const single = { ...g.items[0] };
      const tk = `${String(single.title ?? "").trim()}||${String(single.source ?? "")}`;
      const absT = absorbedTransferAtByKey.get(tk);
      if (absT && !String(single.transfer_at || "").trim()) single.transfer_at = absT.raw;
      out.push(single);
      continue;
    }
    // 优先选一条非洗版或最新记录作 base；若混合入库+洗版，以「已入库」为主状态并附「含洗版 N 集」
    const inItems = g.items.filter((it) => !["已洗版", "洗版入库"].includes(String(it.status ?? "").trim()));
    const washItems = g.items.filter((it) => ["已洗版", "洗版入库"].includes(String(it.status ?? "").trim()));
    const base = { ...(inItems[0] || g.items[0]) };
    const epsBySeason = {};
    let parsedAny = false;
    for (const it of g.items) {
      if (parseEpsIntoMap(it.eps, epsBySeason)) parsedAny = true;
    }
    if (parsedAny && Object.keys(epsBySeason).length) {
      base.eps = fmtEpisodeList(epsBySeason);
    } else if (new Set(g.items.map((it) => String(it.eps ?? ""))).size === 1) {
      base.eps = String(g.items[0].eps ?? "");
    } else {
      base.eps = [...new Set(g.items.map((it) => String(it.eps ?? "")).filter(Boolean))].join("、");
    }
    base.group_n = g.items.length;
    // 混合入库+洗版 / 多洗版原因：生成结构化明细供悬浮窗展示
    if (g.isPack && (washItems.length > 0 || inItems.length > 1)) {
      const inMap = {};
      const washMap = {};
      for (const it of inItems) parseEpsIntoMap(it.eps, inMap);
      for (const it of washItems) parseEpsIntoMap(it.eps, washMap);
      const inN = Object.values(inMap).reduce((a, b) => a + new Set(b).size, 0) || inItems.length;
      const washN = Object.values(washMap).reduce((a, b) => a + new Set(b).size, 0) || washItems.length;
      const washReasons = [...new Set(washItems.map((it) => String(it.reason || "").trim()
        .replace(/^(?:洗版覆盖|洗版成功|洗版入库)[：:]\s*/g, "")
        .replace(/文件大小优先\([^)]*新文件更大[^)]*\)/g, "文件大小 新文件更大")
        .trim()).filter(Boolean))];
      const washEpsTxt = fmtEpisodeList(washMap);
      const breakdown = [];
      if (inItems.length) breakdown.push({ label: "新入库", value: `共 ${inN} 集` });
      if (washItems.length) {
        // 2.6.28（终极规格#6）：洗版覆盖只列集数与共几集，
        // 不重复拼洗版原因（理由已在决策/理由行）。
        const val = washEpsTxt ? `${washEpsTxt}（共 ${washN} 集）` : `共 ${washN} 集`;
        breakdown.push({ label: "洗版覆盖", value: val });
      }
      if (breakdown.length) base.pack_breakdown = breakdown;
      if (inItems.length && washItems.length) {
        base.status = inItems[0].status || "已入库";
        base.pack_note = `含洗版 ${washN} 集`;
      } else if (!inItems.length && washItems.length > 1 && washReasons.length > 1) {
        base.reason = washReasons.slice(0, 2).join("；");
      }
    }
    // 继承组内已确认的 Emby 入库状态（避免合并包误显示「待入库」）
    if (!base.emby_at) {
      const withEmby = g.items.find((it) => String(it.emby_at || "").trim());
      if (withEmby) base.emby_at = withEmby.emby_at;
    }
    if (!base.emby_preexisting && g.items.some((it) => it.emby_preexisting)) {
      base.emby_preexisting = true;
    }
    if (!base.emby_path) {
      const withPath = g.items.find((it) => String(it.emby_path || "").trim());
      if (withPath) base.emby_path = withPath.emby_path;
    }
    // 保留最新的整理时间与最早的转存时间
    const tk = `${String(base.title ?? "").trim()}||${String(base.source ?? "")}`;
    const absT = absorbedTransferAtByKey.get(tk);
    if (absT && !String(base.transfer_at || "").trim()) base.transfer_at = absT.raw;
    if (!String(base.torrent_name || "").trim()) {
      const named = g.items.find((it) => String(it.torrent_name || "").trim());
      if (named) base.torrent_name = String(named.torrent_name).trim();
    }
    out.push(base);
  }
  // 2.6.28（终极规格#11）：同批拆出的已入库行扣除已洗版集数，
  // 避免同一集在洗版行与入库行重复计数；扣空的入库行由洗版行代表。
  const washPacks = out.filter((r) => ["已洗版", "洗版入库"].includes(String(r.status ?? "").trim()));
  if (washPacks.length) {
    const kept = [];
    for (const r of out) {
      const st = String(r.status ?? "").trim();
      if (["已入库", "最新入库", "已整理"].includes(st)) {
        const rTs = parseRecTime(r.at_raw ?? r.at);
        const washMap = {};
        let hit = false;
        for (const w of washPacks) {
          if (String(w.title ?? "") !== String(r.title ?? "")) continue;
          if (String(w.source ?? "") !== String(r.source ?? "")) continue;
          const wTs = parseRecTime(w.at_raw ?? w.at);
          if (rTs !== null && wTs !== null && Math.abs(rTs - wTs) > 300) continue;
          if (parseEpsIntoMap(w.eps, washMap)) hit = true;
        }
        if (hit) {
          const inMap = {};
          if (parseEpsIntoMap(r.eps, inMap)) {
            let removed = 0;
            for (const season of Object.keys(inMap)) {
              const washSet = new Set(washMap[season] || []);
              const before = new Set(inMap[season]).size;
              inMap[season] = [...new Set(inMap[season])].filter((e) => !washSet.has(e));
              removed += before - inMap[season].length;
            }
            if (removed > 0) {
              const remain = Object.values(inMap).reduce((a, b) => a + b.length, 0);
              // 全重叠时洗版与入库仍各自独立成行（永不合并），不删行。
              if (remain > 0) r.eps = fmtEpisodeList(inMap);
            }
          }
        }
      }
      kept.push(r);
    }
    return kept;
  }
  return out;
}
function movieSets(shows) {
  const list = (shows || []).filter((s) => s.kind === 'movie');
  return {
    sids: new Set(list.map((s) => String(s.sid))),
    titles: new Set(list.map((s) => String(s.title)))
  }
}

// 'YYYY-MM-DD' -> 周日..周六（无效返回 ''；按日历日期算，与时区无关）
function weekdayZh(dateStr) {
  const m = String(dateStr || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) return "";
  return ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][d.getDay()];
}
// 目标日期相对今天所在的周（周一起）：0=本周，1=下周，2=下下周及以后，负数=过去；无效返回 null
function weekOffset(dateStr, todayStr) {
  const m1 = String(dateStr || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const m2 = String(todayStr || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m1 || !m2) return null;
  const a = new Date(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]));
  const b = new Date(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]));
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
  const mondayOf = (d) => {
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    t.setDate(t.getDate() - ((t.getDay() + 6) % 7));
    return t.getTime();
  };
  return Math.round((mondayOf(a) - mondayOf(b)) / (7 * 864e5));
}
function todayCst() {
  return cstDateOffset(0)
}
// 2.4.38：Intl formatter 提为模块级单例（构造是毫秒级，批量调用时可观）。
const CST_DATE_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});
const CST_HM_FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Shanghai",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false
});
function cstDateOffset(daysOffset = 0) {
  return CST_DATE_FMT.format(new Date(Date.now() + daysOffset * 864e5));
}
function isRecFailedCommon(r, stText) {
  // Phase 2C 定稿：主动删除、下载失败（中途主动删种）、超时切源均不算红色系统失败，
  // 不计入顶部失败数字、不标红告警。
  const st = String(stText || "").trim();
  const rs = String((r && r.reason) || "").trim();
  // 2.6.28（#10）：只有主动删除/超时切源不算红色失败；普通下载失败算失败。
  if (st === "主动删除" || st === "超时切源" || rs.includes("主动删除") || rs.includes("超时切源")) {
    return false;
  }
  if (st === "下载失败") return true;
  if (r && r.is_failed) return true;
  return ["失败", "异常", "错误", "告警"].some((k) => st.includes(k));
}
// 从种子标题/备注提取画质标记（2.4.36，用户定稿）：高码类标记（HQ / 高码率 / 高码 /
// EDR / 60fps / HFR / 高帧率，2.4.37 与 MP 规则 HQ 六种标记对齐）任意一个出现，
// 统一只显示一个 HQ 标签；10bit 与动态范围单独显示。动态范围认杜比视界 P7/P5/P8、
// HDR10+、HDR10、HDR Vivid、普通 HDR、HLG（2.4.64 补普通 HDR，此前只认 HDR10+
// 导致标题含 HDR 也不显示）。
// 显示顺序：HQ、10bit、动态范围。
// 提取范围覆盖标题 + 备注：记录 torrent_name 含备注括号；TTD 候选 source_title /
// source_msg + 技术/规格标签；MP 候选 title（带 site_name 才认，避免把剧名当种子名）；
// 后端 high_bitrate 标记优先。中文词不用 \b（对中文失效）；英文词加边界防误伤
// （QHstudio 不含独立 HQ、160fps 不是 60fps、“高清”不含“高码”不误判）。
function bitrateTags(r) {
  const parts = [r.torrent_name, r.src_file, r.source_title, r.source_msg, r.quality,
    r.resource_effect, r.resource_specification, r.video_range, r.dyn_text];
  if (r.site_name !== undefined || r.pack_key !== undefined) parts.push(r.title);
  if (Array.isArray(r.technical_tags)) parts.push(r.technical_tags.join(" "));
  if (Array.isArray(r.resource_spec_tags)) parts.push(r.resource_spec_tags.join(" "));
  const text = parts.filter(Boolean).join(" ");
  const out = [];
  const high = r.high_bitrate === true
    || /高码|高帧率/.test(text)
    || /(^|[^0-9])60\s*fps([^a-z0-9]|$)/i.test(text)
    || /60\s*帧/.test(text)
    || /(^|[^a-z0-9])(hq|edr|hfr)([^a-z0-9]|$)/i.test(text);
  if (high) out.push("HQ");
  if (/\b10\s*bit\b/i.test(text)) out.push("10bit");
  let dyn = "";
  const dvM = text.match(/(?:dovi|dolby[ .]?vision|杜比视界|(?<![a-z0-9])dv(?![a-z0-9]))\s*(?:p\s*([578])|profile\s*([578]))?/i);
  if (dvM || r.dolby_vision === true || /(^|[^a-z0-9])dv([^a-z0-9]|$)/i.test(text)) {
    const profile = dvM && (dvM[1] || dvM[2]);
    dyn = profile ? `杜比视界 P${profile}` : "杜比视界";
  } else if (/\bHDR10\+/i.test(text)) dyn = "HDR10+";
  else if (/\bHDR10\b/i.test(text)) dyn = "HDR10";
  else if (/\bHDR[\s-]?Vivid\b/i.test(text)) dyn = "HDR Vivid";
  else if (/\bHDR\b/i.test(text)) dyn = "HDR";
  else if (/\bHLG\b/i.test(text)) dyn = "HLG";
  else if (Number(r.dyn_tier) >= 6) dyn = "杜比视界";
  else if (Number(r.dyn_tier) === 5) dyn = "HDR10+";
  else if (Number(r.dyn_tier) === 4) dyn = "HDR Vivid";
  else if (Number(r.dyn_tier) === 3) dyn = "HDR10";
  else if (Number(r.dyn_tier) === 2) dyn = "HDR";
  if (dyn) out.push(dyn);
  return out;
}
function qualityWithTags(r) {
  let q = [r.resolution, r.quality].filter(Boolean).join(" ").trim();
  // Phase 2C 定稿：杜比视界绝不同时堆叠 HDR10+/HDR10/HDR 标签（如 "HDR10+ · 杜比视界" → "杜比视界"）。
  const hasDv = /(dovi|dolby[ .]?vision|杜比视界|\bDV\b)/i.test(q) || bitrateTags(r).some((t) => t.startsWith("杜比视界"));
  if (hasDv && q) {
    q = q.replace(/\bHDR(?:10\+?|[\s-]?Vivid)?\b/gi, "").replace(/\s*·\s*·\s*/g, " · ").replace(/^\s*·\s*|\s*·\s*$/g, "").replace(/\s{2,}/g, " ").trim();
  }
  const tags = bitrateTags(r).filter((tag) => {
    if (hasDv && /^HDR/i.test(tag)) return false;
    if (!q) return true;
    if (q.toLowerCase().includes(tag.toLowerCase())) return false;
    // quality 已带 DV/HDR10+ 等等价标签时不重复拼动态范围。
    if (tag.startsWith("杜比视界") && /(dovi|dolby|杜比视界|\bDV\b)/i.test(q)) return false;
    if (tag === "HDR" && /\bHDR/i.test(q)) return false;
    if (tag === "HDR10" && /\bHDR10/i.test(q)) return false;
    return true;
  });
  return tags.length ? (q ? q + " · " + tags.join(" · ") : tags.join(" · ")) : q;
}
function computeQualPts(r) {
  const q = qualityWithTags(r);
  const sz = String(r.size || "").trim();
  if (r.channel === "cloud") {
    const pts = r.points;
    if (pts !== null && pts !== void 0) {
      const ptsS = Number(pts) === 0 ? "0 分" : `${pts} 分`;
      const txt = [q, sz, ptsS].filter(Boolean).join(" · ") || "—";
      return { q, size: sz, pts: ptsS, isPaid: Number(pts) > 0, text: txt };
    }
    const txt = [q, sz].filter(Boolean).join(" · ") || "—";
    return { q, size: sz, pts: null, isPaid: false, text: txt };
  }
  // 2.6.28（终极规格#14）：画质为空显 —，绝不拿 downloader（如 TTD）当画质。
  const txt = [q, sz].filter(Boolean).join(" · ") || "—";
  return { q, size: sz, pts: null, isPaid: false, text: txt };
}
// 2.4.21：画质紧凑显示默认不显示 WEB-DL（用户 2026-12-11 定）。
// quality 字段实际写法有 WEB-DL / WEBDL / WEB DL / WEB（独立词）等变体；WEBRip 不动
// （\b 边界保证 WEBRip 里的 WEB 不会被误去）；动态范围标签（DoVi P5 / HDR10+ 等）保留。
// 2.4.25：从 RecordsCard.vue 移到共享 helper，供 ShowDetail、GapfillCard 复用（同一规则）。
// 只用于紧凑显示；悬浮窗/详情处用未过滤原值。
function stripWebDl(text) {
  let s = String(text || "");
  s = s.replace(/\bWEB[\s-]?DL\b/gi, "");
  s = s.replace(/\bWEB\b/gi, "");
  s = s.replace(/\s*·\s*·\s*/g, " · ").replace(/^\s*·\s*|\s*·\s*$/g, "").replace(/\s{2,}/g, " ").trim();
  return s;
}
// 2.4.28：纠错——2.4.27 把渠道（大类）颜色也改白了，用户纠正“渠道颜色不要变，只改来源”。catColor 恢复 2.4.26 原值（按渠道分支）；subColor 只改来源（非 Re0 白 0.65、Re0 金色）。2.4.29：用户 06:50 纠正 Re0 就是金色（2.4.28 的深橙已撤回）、主动订阅改蓝色 var(--mpt-blue)。
// 2.4.38：记录画质格 + 悬浮窗行统一入口（原 RecordsCard 与 ShowDetail 各一份逐字重复）。
// 格子过滤 WEB-DL（2.4.21 用户定）；悬浮窗完整含 WEB-DL（2.4.22 用户定）。
// 悬浮窗行：画质 / 体积 / 积分（仅云盘且 points 非空；0 分按 is_unlocked 区分
// “已解锁”与“免费”，>0 分为“付费”；MP-PT 无积分行）。
function qualAndTip(r) {
  const base = computeQualPts(r);
  const qual = { ...base, q: stripWebDl(base.q), text: stripWebDl(base.text) };
  const tip = [{ label: "画质", value: base.q || "—", tone: "value" }];
  const sz = String(r.size || "").trim();
  if (sz) tip.push({ label: "体积", value: sz, tone: "value" });
  if (r.channel === "cloud" && r.points !== null && r.points !== undefined) {
    const pts = Number(r.points);
    const note = pts > 0 ? "付费" : (r.is_unlocked ? "已解锁" : "免费");
    const ptsS = pts === 0 ? "0 分" : `${r.points} 分`;
    tip.push({ label: "积分", value: `${ptsS}（${note}）`, tone: pts > 0 ? "gold" : "value" });
  }
  return { qual, tip };
}
function sourceColors(cat, sub) {
  const c = String(cat || "").trim();
  const s = String(sub || "").trim();
  const WHITE = "rgba(255, 255, 255, 0.65)";
  const RE0 = "var(--mpt-gold)";
  const HAVEN = "#2dd4bf";
  let catColor;
  if (c === "主动订阅" || c === "TTD搜索") catColor = "var(--mpt-blue)";
  else if (["MP-PT", "MP", "MP搜索", "MP-RSS"].includes(c)) catColor = "var(--mpt-purple-2)";
  else if (c.includes("频道监控")) catColor = "var(--mpt-blue-2)";
  else if (c === "115" || c === "115网盘" || c === "115存量") catColor = "var(--mpt-blue)";
  else catColor = "var(--mpt-text-3)";
  if (c.includes("Re0")) catColor = RE0;
  if (c.includes("栖影")) catColor = HAVEN;
  return {
    catColor,
    subColor: s.includes("栖影") ? HAVEN : s.includes("Re0") ? RE0 : WHITE,
  };
}
function latestAirDate(b) {
  let maxAired = Number(b.max_aired || 0);
  const airDates = b.air_dates || {};
  let latest = String(b.latest_air_date || "").trim();
  if (!latest && maxAired > 0) latest = String(airDates[String(maxAired)] || "").trim();
  if (!latest && Object.keys(airDates).length) {
    const todayStr = todayCst();
    const dated = Object.entries(airDates).filter(([k, v]) => /^\d+$/.test(k) && String(v || "").trim() && String(v).trim() <= todayStr).map(([k, v]) => [Number(k), String(v).trim()]);
    if (dated.length) {
      dated.sort((a, b2) => a[0] - b2[0]);
      const [ep, d] = dated[dated.length - 1];
      latest = d;
      if (!maxAired) maxAired = ep;
    }
  }
  return [maxAired, latest];
}
function nextAirDate(b) {
  const airDates = b.air_dates || {};
  const unairedList = (b.unaired_list || []).map((x) => Number(x)).filter((n) => Number.isFinite(n));
  let nxtEp = Number(b.next_ep || 0);
  let nxtD = String(b.next_air_date || "").trim();
  if ((!nxtEp || !nxtD) && Object.keys(airDates).length) {
    for (const epU of [...unairedList].sort((a, b2) => a - b2)) {
      const uDate = String(airDates[String(epU)] || "").trim();
      if (uDate) {
        nxtEp = epU;
        nxtD = uDate;
        break;
      }
    }
  }
  return [nxtEp, nxtD];
}
function inferStageFromRec(rec) {
  if (!rec || typeof rec !== "object") return "";
  const explicit = String(rec.storage_stage || "").trim();
  const src = `${rec.source || ""} ${rec.source_cat || ""} ${rec.source_sub || ""}`;
  // 2.6.18：后端旧阶段 LOCAL 与来源矛盾时以来源为准（主动订阅/115 不标本地）
  if (explicit === "LOCAL" && (src.includes("115") || src.includes("网盘") || src.includes("主动订阅") || src.includes("TTD搜索") || src.includes("频道监控") || rec.is_ttd_history)) return "CD2_115";
  if (explicit) return explicit;
  if (src.includes("分享整理") || /strm/i.test(src) || String(rec.organize_method || "") === "115/分享整理") return "SHARE_STRM";
  // 2.6.18：来源优先于渠道，115/主动订阅不得因 channel=pt 标本地
  if (src.includes("115") || src.includes("网盘") || src.includes("主动订阅") || src.includes("TTD搜索") || src.includes("频道监控") || rec.is_ttd_history) return "CD2_115";
  if (rec.channel === "pt" || src.includes("MP-PT") || src.includes("MP 整理")) return "LOCAL";
  // 2.6.26：终态统一带存储后缀，渠道兜底（云盘=115 / PT=本地），不裸标已入库。
  if (rec.channel === "cloud") return "CD2_115";
  return "";
}
function normStatusText(statusText, rec = null) {
  const s = String(statusText ?? "").trim();
  if (s.toLowerCase() === "unrecognized") return "未识别";
  const reason = String((rec && rec.reason) || "").trim();
  // 1) 主动删种与超时切源直白展示，不标红误导
  if (s === "下载失败" && reason.includes("主动删除")) return "主动删除";
  if (reason.includes("超时切源")) return "超时切源";
  // 2) 下载中细分：带洗版/提升理由直接展示「洗版下载中」，磁力离线展示「离线下载中」
  if (s === "下载中") {
    if (/洗版|提升|更优|规则组/.test(reason)) return "洗版下载中";
    if (rec && String(rec.source || "").toLowerCase().includes("offline")) return "离线下载中";
    return "下载中";
  }
  // 3) 转存与整理中间态清晰分层（超过 48h 的历史转存项显示中性「已转存」）
  if (s === "已转存") return (rec && rec._historical_transfer) ? "已转存" : "转存待整理";
  if (s === "VERIFY_WARN" || s === "入库告警") return "入库告警";
  if (s === "ORGANIZED" || s === "待验真" || s === "待Emby验真") return "待 Emby 验真";
  // 4) 已入库 / 已洗版统一附加 5 阶段存储位置后缀（·本地 / ·115 / ·STRM / STRM 冲突）
  const stg = inferStageFromRec(rec);
  const stgSuffix = stg === "STRM_CONFLICT" ? "·双源" : stg === "SHARE_STRM" ? "·STRM" : stg === "CD2_115" ? "·115" : stg === "LOCAL" ? "·本地" : "";
  if (s === "已整理·待确认") return "已整理·待确认";
  if (s === "已整理" && rec && !rec.emby_at && !rec.emby_path && !rec.emby_preexisting) return "待 Emby 验真";
  // 2.6.58 防御：LOCAL 已入库/最新入库无验真证据不冒充已入库（存量同效）
  if ((s === "已入库" || s === "最新入库") && stg === "LOCAL" && rec &&
      !rec.emby_at && !rec.emby_path && !rec.emby_preexisting) {
    return "已整理·待确认";
  }
  if (s === "洗版入库" || s === "已洗版") return "已洗版" + stgSuffix;
  // 2.6.26（终稿）：原「最新入库」统一合并为已入库·STRM/115/本地。
  if (s === "已整理" || s === "已入库" || s === "最新入库") return "已入库" + stgSuffix;
  return s || "—";
}
function statusBadgeStyle(statusText, isFailed = false) {
  const st = normStatusText(statusText);
  if (st === "洗版下载中") return ["var(--mpt-purple-2)", true];
  // 2.6.28（终极规格#10）：进行中金、已删除/主动删除/未识别/超时切源/
  // 历史已转存灰、非主动删除的下载/整理/分享失败红。
  if (st === "下载中" || st === "离线下载中" || st === "转存待整理") {
    return ["var(--mpt-gold)", false];
  }
  if (["主动删除", "已删除", "未识别", "超时切源", "已转存", "已下载"].includes(st)) {
    return ["var(--mpt-text-3)", false];
  }
  if (["下载失败", "整理失败", "分享失败", "整理异常"].includes(st)) {
    return ["var(--mpt-red)", true];
  }
  if (st === "待 Emby 验真" || st === "入库告警" || st === "整理超时" || st === "已整理·待确认") {
    return ["var(--mpt-gold)", st === "入库告警" || st === "整理超时"];
  }
  if (isFailed || ["失败", "异常", "错误"].some((k) => st.includes(k))) return ["var(--mpt-red)", true];
  if (st.startsWith("已入库")) return ["var(--mpt-green)", true];
  if (st.startsWith("已洗版") || st.startsWith("洗版入库")) return ["var(--mpt-purple)", true];
  return ["var(--mpt-text-3)", false];
}
// 2.6.42 哥哥定：记录展示层「主动订阅」改名「TTD搜索」——该大类
// 实为 TTD 订阅搜索检查（定时/手动检查、自动转存、观影/Re0/
// SeedHub 等渠道）触发的转存，与「首次订阅自动补全/新增订阅」
// 行为区分。仅展示映射，内部 source_cat 仍为「主动订阅」，
// 筛选谓词/快筛/claims 锁定口径不变。
// 2.6.44 渠道定稿：按钮紧凑 全部|MP搜索|MP-RSS|TTD搜索|频道监控|
// 手动链接|115网盘；悬浮/TG 全称 MP-PT 主动搜索/MP-PT RSS 监控；
// MP 历史无触发证据记录列只显 MP-PT/站点，悬浮写触发方式：未知。
const CHANNEL_COMPACT = { mp_search: "MP搜索", mp_rss: "MP-RSS", ttd_search: "TTD搜索", channel_monitor: "频道监控", manual_link: "手动链接", pan115_stock: "115网盘", unknown: "MP-PT" };
const CHANNEL_FULL = { mp_search: "MP搜索", mp_rss: "MP-RSS", ttd_search: "TTD搜索", channel_monitor: "频道监控", manual_link: "手动链接", pan115_stock: "115网盘", unknown: "MP-PT" };
function channelCodeOf(r) {
  // 渠道看触发行为不看归属：re0_gate=Re0 频道帖推来→频道监控，
  // 存量旧标 ttd_search 也按此重分类；TTD 主动搜到 Re0 仍 TTD搜索。
  const owner = String((r && (r.owner || r.claim_owner)) || "").trim().toLowerCase();
  const trig = String((r && r.trigger_type) || "").trim().toLowerCase();
  if (owner === "re0_gate" || trig === "channel_monitor" || trig === "re0_gate") return "channel_monitor";
  const act = String((r && r.subscription_activity) || "").trim().toLowerCase();
  if (["refresh", "rss", "rss_refresh"].includes(act)) return "mp_rss";
  const code = String((r && r.origin_channel) || "").trim();
  if (CHANNEL_COMPACT[code]) return code;
  const cat = String((r && r.source_cat) || "").trim();
  const src = `${String((r && r.source) || "")} ${String((r && r.origin_source) || "")}`;
  if (src.includes("MP-RSS") || src.includes("RSS 监控")) return "mp_rss";
  if (src.includes("MP搜索") || src.includes("主动搜索")) return "mp_search";
  if (src.includes("TTD搜索")) return "ttd_search";
  if (cat === "手动链接" || src.includes("手动链接")) return "manual_link";
  if (cat.includes("频道监控") || src.includes("频道监控")) return "channel_monitor";
  // 2.6.48：MP 下载证据优先于 is_ttd_history（整理阶段不覆盖
  // 最初来源）；真 TTD 行 cat=TTD搜索/主动订阅仍归 ttd_search。
  if (cat === "MP-PT" || cat === "MP" || src.includes("MP-PT")) {
    if (r && (r.plugin_direct || String(r.note_source || "") === "Manual")) return "mp_search";
    return "unknown";
  }
  if (cat === "主动订阅" || cat === "TTD搜索" || src.includes("主动订阅") || (r && r.is_ttd_history)) return "ttd_search";
  if (r && r.channel === "pt") {
    if (r.plugin_direct || String(r.note_source || "") === "Manual") return "mp_search";
    return "unknown";
  }
  if (["115", "115存量", "115网盘"].includes(cat) || src.includes("115存量")) return "pan115_stock";
  return "unknown";
}
function dispRecordCat(r) {
  return String((r && r.display_cat) || "").trim() || CHANNEL_COMPACT[channelCodeOf(r)];
}
function dispRecordSub(r) {
  let sub = String((r && r.source_sub) || "").trim();
  if (sub === "多渠道") sub = "多来源";
  if (sub === "RE0") sub = "Re0";
  if (sub === "115频道") sub = "频道未知";
  if (!sub) {
    const om = String((r && r.origin_source) || "").match(/[·/]([^·/]+)$/);
    if (om && om[1].trim() && !["TTD", "MP-PT"].includes(om[1].trim())) sub = om[1].trim();
  }
  if (!sub) {
    const d = String((r && r.origin_detail) || "").trim();
    if (d && !d.includes("构成") && !d.includes("详细来源") && d.length <= 40) sub = d;
  }
  const code = channelCodeOf(r);
  if (!sub && code === "channel_monitor") sub = "频道未知";
  if (!sub && code === "pan115_stock") sub = "115存量";
  if (!sub && code === "manual_link") sub = "机器人";
  return sub;
}
function channelFullOf(r) {
  return String((r && r.channel_full) || "").trim() || CHANNEL_FULL[channelCodeOf(r)];
}
// 2.6.54 触发细化：悬浮「触发方式」与 TG 来源行触发段同值。
// 旧粗文案展示层归一（定期/手动搜索（fallback）→定时检查等），
// 无证据不猜、显未知。
const MP_SEARCH_TRIGGER = { new: "新增订阅搜索", fallback: "定时检查", manual: "手动订阅搜索", targeted: "定向补搜", automatic: "自动订阅搜索", search: "自动订阅搜索", resume: "队列恢复搜索", inline: "自动订阅搜索" };
const OWNER_TRIGGER = { wash_execute: "一键洗版", auto_gapfill: "首次订阅自动补全", movie_oneshot: "电影一次性搜索", selection_driver: "选片执行", re0_gate: "频道新帖", gapfill_execute: "补全执行" };
function explicitTriggerOf(r) {
  const d = String((r && r.trigger_detail) || "").trim();
  const t = String((r && r.trigger_type) || "").trim().toLowerCase();
  const o = String((r && (r.owner || r.claim_owner)) || "").trim().toLowerCase();
  const a = String((r && r.activity_source) || "").trim().toLowerCase();
  const m = d.match(/^定期\/手动搜索[（(]([^）)]+)[）)]/);
  if (m) return MP_SEARCH_TRIGGER[m[1].trim().toLowerCase()] || "自动订阅搜索";
  if (d.startsWith("插件直提")) return OWNER_TRIGGER[o] || "插件直提";
  if (d === "定期/手动搜索" || d === "定期/手动搜索（订阅洗版/补全）") return MP_SEARCH_TRIGGER[a] || "自动订阅搜索";
  if (d === "RSS 推送" || d === "RSS推送") return a === "manual" ? "手动RSS刷新" : "RSS推送";
  if (d === "频道新帖命中") return "频道新帖";
  if (d === "手动提交") return "手动提交链接";
  if (d === "非联动存量整理") return "存量整理";
  if (["TTD 搜索转存", "TTD搜索转存", "订阅搜索"].includes(d)) {
    if (t === "scheduled") return "TTD定时检查";
    if (t === "manual") return "TTD手动检查";
    return OWNER_TRIGGER[o] || "订阅搜索";
  }
  if (d && d !== "触发方式：未知" && d !== "未知") return d;
  if (t === "scheduled") return "TTD定时检查";
  if (t === "manual") return "TTD手动检查";
  if (t === "channel_monitor" || t === "re0_gate") return "频道新帖";
  if (t === "rss_refresh") return a === "manual" ? "手动RSS刷新" : "RSS推送";
  if (t === "mp_search") return MP_SEARCH_TRIGGER[a] || "自动订阅搜索";
  if (t === "plugin_direct") return OWNER_TRIGGER[o] || "插件直提";
  if (t === "stock") return "存量整理";
  if (OWNER_TRIGGER[o]) return OWNER_TRIGGER[o];
  const code = channelCodeOf(r);
  if (code === "mp_rss") return "RSS推送";
  if (code === "mp_search") return MP_SEARCH_TRIGGER[a] || "自动订阅搜索";
  if (code === "ttd_search") return "订阅搜索";
  if (code === "channel_monitor") return "频道新帖";
  if (code === "manual_link") return "手动提交链接";
  if (code === "pan115_stock") return "存量整理";
  return "触发方式：未知";
}
function triggerTextOf(r) {
  return explicitTriggerOf(r);
}
function cleanOriginDetail(s) {
  return String(s ?? "").replace(/主动订阅\//g, "TTD搜索/").replace(/主动订阅·/g, "TTD搜索·")
    .replace(/多渠道构成/g, "多来源构成").replace(/多渠道/g, "多来源");
}
function dispSourceCat(cat) {
  const c = String(cat ?? "").trim();
  if (c === "主动订阅") return "TTD搜索";
  if (c.startsWith("主动订阅·") || c.startsWith("主动订阅/")) return "TTD搜索" + c.slice(4);
  if (c === "115频道监控" || c === "频道监控") return "频道监控";
  if (c === "115存量" || c === "115") return "115网盘";
  return c;
}
function dispSourceText(s) {
  let t = cleanOriginDetail(String(s ?? "").replace(/主动订阅/g, "TTD搜索")
    .replace(/115频道监控/g, "频道监控"));
  // 来源简化：旧三层「MP·站点下载（MP-PT·观众）」→「MP-PT · 观众」，
  // 「TTD·115网盘整理（频道监控 · Re0）」→「频道监控 · Re0」。
  t = t.replace(/^(?:MP·站点下载|TTD·115(?:网盘整理|转存))（(.+)）$/, "$1")
    .replace(/MP-PT 主动搜索/g, "MP搜索").replace(/MP-PT RSS 监控/g, "MP-RSS")
    .replace(/TTD 搜索/g, "TTD搜索");
  return t;
}
function splitSource(source, sourceCat, sourceSub) {
  const cat = String(sourceCat ?? "").trim();
  const sub = String(sourceSub ?? "").trim();
  const src = String(source ?? "").trim();
  // 2.6.19 详细来源兜底：source_cat 非空但 source_sub 为空时，
  // 仍解析 source 括号/最初来源串里的渠道（观影/SeedHub/Re0 等），
  // 不再直接返回吞掉详细来源。
  if (cat && sub) return { cat, sub };
  if (cat && !sub) {
    const m = src.match(/[（(]([^）)]+)[）)]/) || src.match(/^(?:主动订阅|频道监控|手动链接)\s*·\s*(.+)$/) || src.match(/^(?:MP-PT|115监控|115频道监控)\/(.+)$/);
    return { cat, sub: m && m[1] ? m[1].trim() : sub };
  }
  if (src.startsWith("MP-PT/")) return { cat: "MP-PT", sub: src.slice(6).trim() || sub };
  if (src.startsWith("115监控/") || src.startsWith("115频道监控/")) return { cat: "115频道监控", sub: src.split("/").slice(1).join("/").trim() || sub };
  const dotM = src.match(/^(主动订阅|频道监控|手动链接|MP搜索|MP-RSS|TTD搜索|115网盘)\s*·\s*(.+)$/);
  if (dotM) return { cat: dotM[1] === "频道监控" ? "115频道监控" : dotM[1], sub: dotM[2].trim() || sub };
  if (src.includes("主动订阅") || src.includes("TTD搜索")) {
    const m = src.match(/[（(]([^）)]+)[）)]/);
    return { cat: src.includes("TTD搜索") ? "TTD搜索" : "主动订阅", sub: m && m[1] ? m[1].trim() : sub };
  }
  if (src === "115 频道监控" || src === "115频道监控") return { cat: "115频道监控", sub };
  if (src === "115 网盘整理") return { cat: "115", sub: "网盘整理" };
  if (src === "115 分享整理") return { cat: "115", sub: "分享整理" };
  if (src === "MP 整理") return { cat: "MP", sub: "整理" };
  if (src.includes("MP-PT")) return { cat: "MP-PT", sub };
  return { cat: src || "—", sub };
}
function normRecEps(rec, movieSids, movieTitles) {
  const raw = String(rec.eps ?? "—").trim();
  const rsid = String(rec.sid ?? "");
  const rtitle = String(rec.title ?? "").trim();
  // Phase 2C 定稿：电影绝不显示「共 1 集 S01E07」等剧集格式，统一只显示「电影」。
  if (rec.kind === "movie" || (rsid && movieSids.has(rsid)) || (rtitle && movieTitles.has(rtitle))) {
    return "电影";
  }
  if (raw === "整片/整季" || raw === "整片/分享") {
    return raw === "整片/分享" ? "电影" : "整季";
  }
  // 2.6.26：剧集连续集区间压缩（S01 E107-E113），禁止逗号平铺撑爆。
  return compressEps(raw);
}
// 2.4.30：集数悬浮详情带总集数。完整集数串 +（共 N 集），count>0 才拼后缀；
// “电影”/“整季”/“—”时 countEps 为 0，原样返回。
function epsTitleWithCount(rec, movieSids, movieTitles) {
  const full = normRecEps(rec, movieSids, movieTitles);
  const n = countEps(full);
  return n > 0 ? `${full}（共 ${n} 集）` : full;
}
function fmtRecTime(atRaw, atFallback = "") {
  const raw = String(atRaw ?? "").trim();
  if (/T|\+|Z$/.test(raw)) {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const hh = String(d.getHours()).padStart(2, "0");
      const mi = String(d.getMinutes()).padStart(2, "0");
      return `${mm}-${dd} ${hh}:${mi}`;
    }
  }
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/);
  if (m) return `${m[2]}-${m[3]} ${m[4]}:${m[5]}`;
  return atFallback || "—";
}

// 2.4.26（F-S7）：上海日期/时间统一入口（原 RecordsCard isTodayRec 与 AppPage fmtBgTime 各写一份 Intl）。
// 入参为 Date；fmtRecTime 的本地时区口径不动。
function fmtCstDate(d) {
  return CST_DATE_FMT.format(d);
}
function fmtCstHm(d) {
  return CST_HM_FMT.format(d);
}
// 2.4.26（F-S1）：MP/TTD 搜索跳转统一入口（原 ShowDetail 与 GapfillCard 各写一份）。
// MP：/#/resource?keyword=..&type=..；TTD：作品详情页深链 md_work_id/md_work_type/md_work_title。
// 2.5.16：TTD/Emby 深链 host 派生。ttd_base 是 MP 容器内地址
// （172.19.0.1/127.0.0.1/localhost），浏览器打不开；旧版写死局域网 IP，
// 脱敏推 GitHub 时被误改成 127.0.0.1，商店版装回线上后深链全跳回环被拒。
// 治本：内网/回环 host 换成浏览器当前 window.location.hostname——用局域网
// 开 MP 就跳局域网、用 Tailscale 开就跳 Tailscale（同机不同端口），不写死
// 任何内网 IP。hostname 为空（非浏览器环境）时保持原样。显式配置的真实
// host（如 emby_public_host 填的地址）不在改写名单内，不覆盖用户配置。
const INNER_HOSTS = new Set(["172.19.0.1", "127.0.0.1", "localhost", "host.docker.internal"]);
function browserHostname(explicit) {
  if (explicit !== undefined) return String(explicit || "").trim();
  try {
    return (typeof window !== "undefined" && window.location && window.location.hostname) || "";
  } catch { return ""; }
}
function rewriteInnerHost(url, hostname) {
  const raw = String(url || "");
  if (!raw) return raw;
  const host = browserHostname(hostname);
  if (!host) return raw;
  try {
    const u = new URL(raw);
    if (!INNER_HOSTS.has(u.hostname.toLowerCase())) return raw;
    u.hostname = host;
    return u.toString();
  } catch {
    return raw.replace(/^(https?:\/\/)(172\.19\.0\.1|127\.0\.0\.1|localhost|host\.docker\.internal)(?=[:/?#]|$)/i, `$1${host}`);
  }
}
function mpSearchUrl(title, isMovie, origin) {
  const kw = String(title || "").trim();
  if (!kw) return "";
  const base = String(origin || "");
  return `${base}/#/resource?keyword=${encodeURIComponent(kw)}&type=${isMovie ? "movie" : "tv"}`;
}
function ttdSearchUrl({ title = "", tmdbId = "", isMovie = false, ttdBase = "", hostname } = {}) {
  let base = String(ttdBase || "").replace(/\/$/, "");
  if (!base) return "";
  base = rewriteInnerHost(base, hostname).replace(/\/$/, "");
  const tmdb = String(tmdbId || "").trim();
  if (!tmdb) return base + "/";
  const q = new URLSearchParams({
    md_work_id: tmdb,
    md_work_type: isMovie ? "movie" : "tv"
  });
  const kw = String(title || "").trim();
  if (kw) q.set("md_work_title", kw);
  return `${base}/?${q.toString()}`;
}
// 2.4.26（F-S2/F-S9）：转存/下载记录归一化统一入口（原 RecordsCard 与 ShowDetail 各写一份近 90 行）。
// 以 RecordsCard 版为准：预拆 source_cat/sub；ShowDetail 的三个 fallback 参数（title/sid/poster）
// 由 fallbacks 传入，RecordsCard 传 posterByTitle（按剧名查 sid/poster）。只做归一化，不改口径。

// 2.4.88 时间悬浮明细（老板 13:39）：MP-PT 下载提交/下载完成/整理完成/Emby 入库；
// TTD 转存/整理/Emby 入库。未入库显示待入库（失败未入库、洗版换版旧登记显示已在库）；
// 耗时为提交（或转存/整理）到 Emby 入库，未入库为已等待时长。
function fmtFullTime(raw) {
  const txt = String(raw || "").trim();
  if (!txt) return "";
  const m = txt.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (m && !/[+Z]/.test(txt.slice(10))) return `${m[2]}-${m[3]} ${m[4]}:${m[5]}:${m[6] || "00"}`;
  const d = new Date(txt);
  if (Number.isNaN(d.getTime())) return txt;
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
function fmtDuration(sec) {
  if (sec === null || sec === undefined || Number.isNaN(sec) || sec < 0) return "";
  const m = Math.floor(sec / 60);
  if (m < 1) return "不到 1 分钟";
  if (m < 60) return `${m} 分钟`;
  const h = Math.floor(m / 60);
  if (h < 24) return m % 60 ? `${h} 小时 ${m % 60} 分钟` : `${h} 小时`;
  const d = Math.floor(h / 24);
  return h % 24 ? `${d} 天 ${h % 24} 小时` : `${d} 天`;
}
// 2.6.28（终极规格#2/#3/#4/#5）：唯一主时间 display_at——成功终态取
// organize_at||at_raw，其余取本条原 at_raw；排序/判今日/卡片显示共用。
function recDisplayAt(r) {
  if (!r || r.is_backfill) return "";
  if (String(r.display_at || "").trim()) return String(r.display_at).trim();
  const eff = String(r.final_status || r.status || "");
  if (["已入库", "最新入库", "洗版入库", "已洗版", "已整理"].includes(eff)
      && String(r.organize_at || "").trim()) return String(r.organize_at).trim();
  return String(r.at_raw || r.real_at || "").trim();
}
function recDisplayText(r) {
  if (r && r.is_backfill) return "历史补录";
  return fmtRecTime(recDisplayAt(r), String((r && r.at) || ""));
}
function recTimeTip(r) {
  const rows = [];
  const effStatus = String(r.final_status || r.status || "");
  const stDisp = normStatusText(effStatus, r);
  // 2.6.28（#2）：中止/中性终态显式隔离——禁待整理/待入库/总耗时/
  // 已等待，当前位置不借替代版（已删除写已删除，其余隐藏）。
  const isAborted = ["主动删除", "已删除", "未识别", "超时切源"].includes(stDisp)
    || (stDisp === "已转存" && !!r._historical_transfer);
  const failed = !isAborted && (!!r.is_failed
    || ["下载失败", "整理失败", "分享失败", "整理异常"].includes(stDisp));
  const doneInLibrary = ["已入库", "最新入库", "洗版入库", "已洗版", "已整理"].includes(effStatus);
  // 2.6.30 isTtdOrigin：TTD 回写历史行 channel=pt、downloader=TTD 或
  // 最初来源为网盘类（主动订阅/手动链接/频道监控/115存量）都不是
  // MP-PT 下载，排除其误标「下载提交」；真 PT 来源（MP-PT）才算 PT。
  const _originBlob = [r.origin_source, r.source_cat, r.source]
    .map((x) => String(x || "")).join(" ");
  const isTtdOrigin = !!r.is_ttd_history
    || String(r.downloader || "") === "TTD"
    || (/主动订阅|TTD搜索|手动链接|频道监控|115监控|115存量/.test(_originBlob)
        && !_originBlob.includes("MP-PT"));
  const isPt = !isTtdOrigin && (r.channel === "pt"
    || String(r.source_cat || r.source || "").includes("MP-PT")
    || _originBlob.includes("MP-PT"));
  // #3：最初来源只显示渠道名，不拼时间；裸 TTD 不是来源渠道，
  // 归一为「主动订阅 / TTD」，不把下载器名当最初来源展示。
  const _subDisp = dispRecordSub(r);
  rows.push({ label: "最初来源", value: _subDisp ? `${channelFullOf(r)} / ${_subDisp}` : channelFullOf(r) });
  const _trig = triggerTextOf(r);
  if (_trig) rows.push({ label: "触发方式", value: _trig.replace(/^触发方式：/, "") });
  if (isAborted) {
    if (stDisp === "已删除" || stDisp === "主动删除") {
      rows.push({ label: "当前位置", value: "已删除" });
    }
  } else if (!failed) {
    const stgMap = { LOCAL: "本地盘", CD2_115: "115 网盘挂载", SHARE_STRM: "分享 STRM", STRM_CONFLICT: "实文件 + 分享 STRM（双源并存）" };
    const effStg = inferStageFromRec(r);
    if (effStg && stgMap[effStg]) rows.push({ label: "当前位置", value: stgMap[effStg] });
  }
  const hasPackBreakdown = Array.isArray(r.pack_breakdown) && r.pack_breakdown.length > 0;
  let rawReason = String(r.decision_reason || r.reason || "").replace(/无冲突/g, "").replace(/^[·，,\s]+|[·，,\s]+$/g, "").trim();
  // #11：MP-PT 来源不标 TTD转存入库；#8：理由与状态词相同不重复。
  if (isPt) rawReason = rawReason.replace(/TTD转存入库/g, "MP-PT下载入库");
  else if (!/主动订阅|TTD搜索/.test(String(r.origin_source || r.source_cat || ""))) {
    rawReason = rawReason.replace(/TTD转存入库/g, "转存入库");
  }
  if (rawReason && rawReason !== stDisp && !(hasPackBreakdown && rawReason === "源文件已清理")) {
    rows.push({ label: "决策/理由", value: rawReason });
  }
  if (hasPackBreakdown) {
    for (const pb of r.pack_breakdown) {
      if (pb && pb.label && pb.value) rows.push({ label: pb.label, value: dispSourceText(pb.value) });
    }
  }
  // 2.6.30 校验前置：初始/整理/Emby 时间先全部校验完，再 rows.push，
  // 杜绝校验前已把冒充的初始时间（如整理时刻抄成转存/提交）推上悬停。
  // 初始时间严格分源：MP-PT 真 submit_at（或溯源 origin_at_raw）/
  // 网盘真 transfer_at（或 origin_at_raw），不拿 at_raw 冒充——整理行
  // at_raw 就是整理时刻。拿不到写 —。
  let startRaw = isPt
    ? String(r.submit_at || r.origin_at_raw || "")
    : String(r.transfer_at || r.origin_at_raw || "");
  const _startReal = !!r.submit_evidence || (isPt
    ? !!String(r.submit_at || "").trim()
    : !!String(r.transfer_at || "").trim());
  const _nowSec = Date.now() / 1e3;
  let _startTs = parseRecTime(startRaw);
  if (_startTs && _startTs > _nowSec + 43200) { startRaw = ""; _startTs = null; }
  let orgRaw = String(r.organize_at || "");
  let embyRaw = String(r.emby_at || "");
  const _orgTs = parseRecTime(orgRaw);
  if (_orgTs && _orgTs > _nowSec + 43200) orgRaw = "";
  else if (_orgTs && _startTs && _orgTs < _startTs - 60) {
    if (_startReal && orgRaw !== String(r.display_at || "").trim()) orgRaw = "";
    else { startRaw = ""; _startTs = null; }
  }
  // 2.6.30 非已转存阶段（已整理/已入库等）且有整理时间时，初始时间
  // 不早于整理前 2 秒（_startTs >= _orgTs-2）又无真实提交证据的，
  // 是整理时刻被抄成转存/提交，清为 —，整理时间 orgRaw 保留。
  const _isTransferredStage = ["已转存", "转存中"].includes(effStatus)
    || ["已转存", "转存中"].includes(stDisp);
  if (!_isTransferredStage && orgRaw && _orgTs && _startTs
      && _startTs >= _orgTs - 2 && !_startReal) {
    startRaw = ""; _startTs = null;
  }
  if (isPt) {
    if (startRaw) rows.push({ label: "下载提交", value: fmtFullTime(startRaw) });
    else if (!isAborted && !failed) rows.push({ label: "下载提交", value: "—" });
    if (r.download_done_at && !isAborted) rows.push({ label: "下载完成", value: fmtFullTime(r.download_done_at) });
    else if (!failed && !isAborted && String(r.status || "") === "下载中") rows.push({ label: "下载完成", value: "下载中", tone: "warn" });
  } else {
    if (startRaw) rows.push({ label: "网盘转存", value: fmtFullTime(startRaw) });
    else if (!isAborted && !failed) rows.push({ label: "网盘转存", value: "—" });
  }
  const _embyTs = parseRecTime(embyRaw);
  if (_embyTs && _embyTs > _nowSec + 43200) embyRaw = "";
  if (doneInLibrary && !isAborted && !failed) {
    rows.push({ label: "整理完成", value: orgRaw ? fmtFullTime(orgRaw) : "已完成（时间未记录）" });
    // #4：emby_at 为空绝不抄 organize_at；洗版倒挂标已刷新（原建档）。
    if (embyRaw && orgRaw && (parseRecTime(embyRaw) || 0) < (parseRecTime(orgRaw) || 0)) {
      rows.push({ label: "Emby 入库", value: `已刷新（原建档 ${fmtRecTime(embyRaw, "")}）` });
    } else if (embyRaw) {
      rows.push({ label: "Emby 入库", value: fmtFullTime(embyRaw) });
    } else if (r.emby_preexisting) {
      rows.push({ label: "Emby 入库", value: "已在库（旧版登记）" });
    } else {
      rows.push({ label: "Emby 入库", value: "已入库（时间未记录）" });
    }
    // 总耗时 = max(整理, Emby) − 初始，首尾真实且 >0 才显示；禁已等待。
    const t0 = parseRecTime(startRaw);
    const tEnd = Math.max(parseRecTime(orgRaw) || 0, parseRecTime(embyRaw) || 0);
    if (t0 && tEnd > t0) {
      const dur = fmtDuration(tEnd - t0);
      if (dur) rows.push({ label: "总耗时", value: dur });
    }
  } else if (!isAborted && !failed) {
    // 进行中：待整理/待入库 + 已等待。
    if (orgRaw) rows.push({ label: "整理完成", value: fmtFullTime(orgRaw) });
    else rows.push({ label: "整理完成", value: "待整理", tone: "warn" });
    if (embyRaw) rows.push({ label: "Emby 入库", value: fmtFullTime(embyRaw) });
    else if (r.emby_preexisting) rows.push({ label: "Emby 入库", value: "已在库（旧版登记）" });
    else rows.push({ label: "Emby 入库", value: "待入库", tone: "warn" });
    const t0 = parseRecTime(startRaw || r.at_raw);
    if (t0) {
      const dur = fmtDuration(Date.now() / 1e3 - t0);
      if (dur) rows.push({ label: "已等待", value: dur, tone: "warn" });
    }
  } else if (failed && orgRaw) {
    // 失败终态：只展示真实失败阶段时间，缺失阶段隐藏，不算耗时。
    rows.push({ label: "整理失败", value: fmtFullTime(orgRaw) });
  }
  return rows;
}
// 2.5.18（哥哥定）：分享整理来源悬停文案「最初来源：MP-PT/观众 · 12-11 10:14」；
// 无最初来源标注返回空串（不挂 tooltip、不编造）。
function originTip(r) {
  const src = String((r && r.origin_source) || "").trim();
  const prev = String((r && r.prev_origin_source) || "").trim();
  const org = String((r && r.organize_method) || "").trim();
  // 2.6.28 收口：悬停只写来源与整理方式，不拼整理/来源时间；
  // stage_chain 按阶段+来源去重。
  if (!src && !prev && !(r && (r.origin_channel || r.source_cat || r.source))) return org ? `整理方式：${org}` : "";
  const st = String((r && r.status) || "").trim();
  if (st === "洗版入库" || st === "已洗版") {
    const rows = [];
    if (src) rows.push(`洗版版本：${dispSourceText(src)}`);
    const _d1 = String((r && r.origin_detail) || "").trim();
    if (_d1) rows.push(dispSourceText(_d1));
    if (prev) rows.push(`被洗版本：${dispSourceText(prev)}`);
    if (org) rows.push(`整理方式：${org}`);
    return rows.join("\n");
  }
  if (st === "已删除") {
    const rows = [];
    if (src) rows.push(`删除版本：${dispSourceText(src)}`);
    if (prev) rows.push(`保留版本：${dispSourceText(prev)}`);
    if (org) rows.push(`整理方式：${org}`);
    return rows.join("\n");
  }
  const rows2 = [];
  const _sub2 = dispRecordSub(r);
  rows2.push(`最初来源：${channelFullOf(r)}${_sub2 ? " / " + _sub2 : ""}`);
  const _trig2 = triggerTextOf(r);
  if (_trig2) rows2.push(_trig2.startsWith("触发方式") ? _trig2 : `触发方式：${_trig2}`);
  const _srcDisp = dispSourceText(src).replace(/\s*·\s*/g, " / ");
  if (src && _srcDisp !== rows2[0].slice(5)
      && !rows2[0].includes(_srcDisp.split(" / ")[0])) rows2.push(dispSourceText(src));
  // 2.6.41 哥哥定：多站/多来源悬浮详细表述——后端 origin_detail
  // 按来源列明集数构成（哪几集来自哪），原样逐行展示。
  const detail = String((r && r.origin_detail) || "").trim();
  if (detail) rows2.push(dispSourceText(detail));
  if (org) rows2.push(`整理方式：${org}`);
  const chain = Array.isArray(r.stage_chain) ? r.stage_chain : [];
  const seen = new Set();
  for (const c of chain) {
    if (!c || !c.stage) continue;
    const key = `${c.stage}|${c.source || ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (String(c.stage) === org || String(c.source || "") === src) continue;
    rows2.push(`${c.stage}：${dispSourceText(c.source || "")}`);
  }
  return rows2.join("\n");
}
function normalizeRecord(r, channel, fallbacks = {}) {
  const fb = fallbacks || {};
  const ref = fb.posterByTitle ? (fb.posterByTitle.get(String(r.title || fb.title || "")) || {}) : {};
  const t = String(r.title || fb.title || "");
  const atRaw = String(r.at_raw || "");
  const sid = r.sid !== null && r.sid !== undefined ? r.sid : (fb.sid !== null && fb.sid !== undefined ? fb.sid : ref.sid);
  const poster = String(r.poster || fb.poster || ref.poster || "").trim();
  if (channel === "pt") {
    const stText = String(r.status || "已下载");
    const rawSrc = String(r.source || "").trim();
    const src = rawSrc.includes("整理") ? rawSrc : "MP-PT";
    const parts = splitSource(src, r.source_cat, r.source_sub);
    return {
      id: String(r.id || "").trim(),
      title: t,
      sid,
      poster,
      eps: String(r.eps || "—"),
      at: fmtRecTime(atRaw, String(r.at || "")),
      at_raw: atRaw,
      source: src,
      source_cat: parts.cat,
      source_sub: parts.sub,
      downloader: String(r.downloader || ""),
      resolution: String(r.resolution || ""),
      quality: String(r.quality || ""),
      size: String(r.size || ""),
      torrent_name: String(r.torrent_name || ""),
      points: null,
      submit_at: String(r.submit_at || ""),
      submit_evidence: !!r.submit_evidence,
      download_done_at: String(r.download_done_at || ""),
      organize_at: String(r.organize_at || ""),
      emby_at: String(r.emby_at || ""),
      emby_path: String(r.emby_path || ""), // 2.6.73：验真证据透传，丢弃会误判待确认
      emby_preexisting: !!r.emby_preexisting,
      status: stText,
      status_dim: !!r.status_dim,
      storage_stage: String(r.storage_stage || "").trim(),
      decision_reason: String(r.decision_reason || "").trim(),
      origin_source: String(r.origin_source || "").trim(),
      origin_detail: cleanOriginDetail(String(r.origin_detail || "").trim()),
      origin_channel: String(r.origin_channel || "").trim(),
      trigger_type: String(r.trigger_type || "").trim(),
      trigger_detail: String(r.trigger_detail || "").trim(),
      display_cat: String(r.display_cat || "").trim(),
      channel_full: String(r.channel_full || "").trim(),
      note_source: String(r.note_source || "").trim(),
      plugin_direct: !!r.plugin_direct,
      organize_method: String(r.organize_method || "").trim(),
      stage_chain: Array.isArray(r.stage_chain) ? r.stage_chain : [],
      stage_hidden_default: !!r.stage_hidden_default,
      final_status: String(r.final_status || "").trim(),
      final_storage_stage: String(r.final_storage_stage || "").trim(),
      origin_at_raw: String(r.origin_at_raw || ""),
      prev_origin_source: String(r.prev_origin_source || "").trim(),
      prev_origin_at_raw: String(r.prev_origin_at_raw || ""),
      // 2.6.26 记录标注终稿字段：真实时间/历史补录/阶段角色与分组
      real_at: String(r.real_at || ""),
      display_at: String(r.display_at || ""),
      is_backfill: !!r.is_backfill,
      stage_role: String(r.stage_role || ""),
      stage_group: String(r.stage_group || ""),
      organized_via: String(r.organized_via || ""),
      is_ttd_history: !!r.is_ttd_history,
      transfer_at: String(r.transfer_at || ""),
      kind: String(r.kind || ""),
      warn: String(r.warn || "").trim(),
      is_failed: isRecFailedCommon(r, stText),
      error_msg: String(r.error_msg || "").trim(),
      reason: String(r.reason || "").replace(/无冲突/g, "").replace(/^[·，,\s]+|[·，,\s]+$/g, "").trim(),
      channel: "pt"
    };
  }
  const stText = String(r.status || "已转存");
  const src = String(r.source || "主动订阅");
  const parts = splitSource(src, r.source_cat, r.source_sub);
  return {
    id: String(r.id || "").trim(),
    title: t,
    sid,
    poster,
    eps: String(r.eps || "—"),
    at: fmtRecTime(atRaw, String(r.at || "")),
    at_raw: atRaw,
    source: src,
    source_cat: parts.cat,
    source_sub: parts.sub,
    // 2.5.18：分享整理最初来源（后端标注），来源列仍写 115/分享整理，
    // 悬停来源字体 tooltip 显示最初来源与时间。
    origin_source: String(r.origin_source || "").trim(),
    origin_detail: cleanOriginDetail(String(r.origin_detail || "").trim()),
    origin_channel: String(r.origin_channel || "").trim(),
    trigger_type: String(r.trigger_type || "").trim(),
    trigger_detail: String(r.trigger_detail || "").trim(),
    display_cat: String(r.display_cat || "").trim(),
    channel_full: String(r.channel_full || "").trim(),
    note_source: String(r.note_source || "").trim(),
    plugin_direct: !!r.plugin_direct,
      organize_method: String(r.organize_method || "").trim(),
      stage_chain: Array.isArray(r.stage_chain) ? r.stage_chain : [],
      stage_hidden_default: !!r.stage_hidden_default,
      final_status: String(r.final_status || "").trim(),
      final_storage_stage: String(r.final_storage_stage || "").trim(),
    origin_at_raw: String(r.origin_at_raw || ""),
    prev_origin_source: String(r.prev_origin_source || "").trim(),
    prev_origin_at_raw: String(r.prev_origin_at_raw || ""),
    real_at: String(r.real_at || ""),
      display_at: String(r.display_at || ""),
    is_backfill: !!r.is_backfill,
    stage_role: String(r.stage_role || ""),
    stage_group: String(r.stage_group || ""),
    organized_via: String(r.organized_via || ""),
    is_ttd_history: !!r.is_ttd_history,
    kind: String(r.kind || ""),
    resolution: String(r.resolution || ""),
    quality: String(r.quality || ""),
    size: String(r.size || ""),
    // 2.4.40：云盘记录保留自己的文件名/资源名，剧名悬浮与 MP-PT 同口径
    // （完整名称优先）；旧版归一化把该字段丢掉，悬浮只剩体积。
    torrent_name: String(r.torrent_name || "").trim(),
    points: r.points,
    submit_at: String(r.submit_at || ""),
    submit_evidence: !!r.submit_evidence,
    download_done_at: String(r.download_done_at || ""),
    downloader: String(r.downloader || ""),
    transfer_at: String(r.transfer_at || ""),
    organize_at: String(r.organize_at || ""),
    emby_at: String(r.emby_at || ""),
    emby_path: String(r.emby_path || ""), // 2.6.73：验真证据透传
    emby_preexisting: !!r.emby_preexisting,
    is_unlocked: !!r.is_unlocked,
    status: stText,
    status_dim: !!r.status_dim,
    storage_stage: String(r.storage_stage || "").trim(),
    decision_reason: String(r.decision_reason || "").trim(),
    warn: String(r.warn || "").trim(),
    is_failed: isRecFailedCommon(r, stText),
    error_msg: String(r.error_msg || "").trim(),
    reason: String(r.reason || "").trim(),
    channel: "cloud"
  };
}
// 2.6.26 来源子阶段标注：最初来源标签（大类/具体源）与阶段名。
function originLabel(r) {
  const orig = String((r && r.origin_source) || "").trim();
  if (orig) return dispSourceText(orig).replace(/\s*·\s*/g, "/");
  const cat = String((r && r.source_cat) || "").trim();
  const sub = dispRecordSub(r);
  if (cat && cat !== "115") return sub ? `${dispRecordCat(r)}/${sub}` : dispRecordCat(r);
  // 2.6.28（#13）：无上游证据的存量分享行标 115存量，不叫未知来源。
  if (String((r && r.organize_method) || "") === "115/分享整理"
      || String((r && r.stage_role) || "") === "strm") return "115存量";
  return dispSourceText(String((r && r.source) || "").trim()) || "115存量";
}
function stageLabel(r) {
  const org = String((r && r.organize_method) || "");
  if (org === "115/分享整理" || String((r && r.stage_role) || "") === "strm") return "分享STRM";
  if (org === "115/网盘整理" || String((r && r.stage_role) || "") === "organize") return "115整理";
  return "";
}
// 排序时间：真实发生时间优先；历史补录排最后，绝不洗屏最新记录。
function recSortTs(r) {
  if (!r || r.is_backfill) return 0;
  // 2.6.28（#5）：排序与卡片显示/判今日共用同一主时间 display_at。
  return parseRecTime(recDisplayAt(r) || r.at) || 0;
}
// 2.6.38 双排序口径（哥哥定稿）：
// 口径 A 按首次获取 first_at = 第一次下载提交/网盘转存真实时间
// （submit_at/transfer_at/origin_at_raw 取最早真实值；全缺时退回
// 本条原时间 at_raw/real_at 只作排序键，不冒充展示时间）；
// 口径 B 按最终入库 final_at = 最新整理完成/Emby 入库真实时间
// （organize_at/emby_at 取最晚；全缺退回 display_at/first）。
// 补录恒排末尾。原地演进同一行只随所选口径时间排序。
function _recTsList(r, fields) {
  const out = [];
  for (const f of fields) {
    const raw = String((r && r[f]) || "").trim();
    const ts = parseRecTime(raw);
    if (ts) out.push({ raw, ts });
  }
  return out;
}
// 2.6.40 左侧时间与排序键同源（哥哥截图：两种口径左侧都不严格
// 倒序）：根因是左侧恒显 display_at（整理时间），排序键却是
// first_at/final_at，显示≠排序必然乱序。改定：按首次获取左侧
// 显首次提交转存/下载时间（submit/transfer/origin 最早真实值），
// 按最终入库左侧显入库时间（organize/emby 最晚真实值）；排序键
// 直接 parse 同一 raw，左侧严格倒序。真实值全缺时退回本条原
// 时间 at_raw/real_at（first）或 display_at/at_raw（final）作
// 显示与排序同源兜底，不跨行借时间；补录恒末尾显历史补录。
function recFirstAt(r) {
  if (!r || r.is_backfill) return "";
  const ts = _recTsList(r, ["submit_at", "transfer_at", "origin_at_raw"]);
  if (ts.length) return ts.reduce((a, b) => (b.ts < a.ts ? b : a)).raw;
  return String(r.at_raw || r.real_at || "").trim() || recDisplayAt(r);
}
function recFinalAt(r) {
  if (!r || r.is_backfill) return "";
  const ts = _recTsList(r, ["organize_at", "emby_at"]);
  if (ts.length) return ts.reduce((a, b) => (b.ts > a.ts ? b : a)).raw;
  return recDisplayAt(r) || String(r.at_raw || r.real_at || "").trim();
}
function recModeAt(r, mode) {
  return mode === "final" ? recFinalAt(r) : recFirstAt(r);
}
function recModeText(r, mode) {
  if (r && r.is_backfill) return "历史补录";
  return fmtRecTime(recModeAt(r, mode), "");
}
function recFirstTs(r) {
  if (!r || r.is_backfill) return 0;
  return parseRecTime(recFirstAt(r)) || 0;
}
function recFinalTs(r) {
  if (!r || r.is_backfill) return 0;
  return parseRecTime(recFinalAt(r)) || 0;
}
function recSortTsMode(r, mode) {
  return mode === "final" ? recFinalTs(r) : recFirstTs(r);
}
// 2.6.39 明细显隐完全由双排序口径控制（哥哥改定，无手动开关）：
// 「按最终入库」=显示各阶段明细，「按首次获取」=只显示最初来源
// 主行；localStorage 恢复口径时明细状态随口径（同此函数派生）。
function stageDetailForSortMode(mode) {
  return mode === "final";
}
// 2.6.40 明细平排严格倒序（哥哥改定）：2.6.39 同文件成组锚定
// 会让组内旧阶段行排在下一组新行之前，左侧时间全局不倒序；
// 改为全部行按当前口径时间（=左侧显示时间）平排倒序，阶段行
// 按各自入库/整理时间落位，同刻主行在前、原序兜底。
function sortStageDetailRows(rows, mode) {
  return (rows || []).map((r, idx) => ({ r, idx })).sort((a, b) =>
    recSortTsMode(b.r, mode) - recSortTsMode(a.r, mode)
    || (a.r.stage_hidden_default ? 1 : 0) - (b.r.stage_hidden_default ? 1 : 0)
    || a.idx - b.idx).map((x) => x.r);
}
// 2.6.39 海报右下「⬇相对时间」：last_update 距今文案，无时间/未来
// 时间不显（返回空串）；nowMs 可注入供单测。
function downloadRelText(lastUpdate, nowMs) {
  const ts = parseRecTime(String(lastUpdate || "").trim());
  if (!ts) return "";
  const diffSec = (Number(nowMs) || Date.now()) / 1000 - ts; // parseRecTime 返回秒
  if (diffSec < 0) return "";
  const min = Math.floor(diffSec / 60);
  if (min < 60) return "⬇刚刚";
  const hr = Math.floor(min / 60);
  if (hr < 24) return `⬇${hr}小时前`;
  const day = Math.floor(hr / 24);
  if (day === 1) return "⬇昨天";
  return `⬇${day}天前`;
}
const posterStateMap = { R: "在追(R)", S: "已暂停(S)", P: "待入库(P)", N: "初始化(N)" };
// 2.4.26（F-S4）：海报右上角角标统一入口（原 PosterWall 与 ShowDetail 各写一份，且“已暂停”文字色
// 一处 '#e2e8f0'、一处 'var(--mpt-text-2)'；统一用 PosterWall 的 '#e2e8f0'，深色徽标底上两主题都可读）。
// 自然周徽标（catText）只在墙上有，不在这里；返回 [文案，背景，文字色] 或 null（无角标）。
// 2.5.4（老板 2026-12-14 09:50）海报墙专用口径（posterWall=true，详情页不传、保持原样）：
// 只有今日新播集本身还没入库（todayMissN>0）才显示文字「缺 N 集」（N=今日播出未入库集数）；
// 其他缺集不再显示文字，由 PosterWall 在右上角叠黄色小点。已完结但缺集时状态角标照常
// 显示「已完结」再叠黄点；暂停/待定/未开始同理（黄点在 PosterWall 叠加）。
function posterTopBadge({ state = "", isMovie = false, missN = 0, unairedN = 0, posterWall = false, todayMissN = 0, bestVersion = 0, obtained = false, priority = 0, haveN = 0, maxAired = 0 } = {}) {
  const s = String(state || "");
  if (s === "S") return ["已暂停", "rgba(51, 65, 85, 0.86)", "#e2e8f0"];
  if (s === "P") return ["待定", "rgba(58, 110, 165, 0.78)", "#dbeafe"];
  if (s === "N") return ["未开始", "rgba(71, 85, 105, 0.75)", "#cbd5e1"];
  // 2.6.39 海报角标（哥哥定）：电影 已暂停/待定/未开始 > 顶档
  // （绿，best_version=1 且已入库且 priority>=100）> 洗版（紫，
  // best_version=1 且已入库未顶档）；未开洗版/未入库留白。
  if (isMovie) {
    if (posterWall && Number(bestVersion) === 1 && obtained) {
      if (Number(priority) >= 100) return ["顶档", "rgba(22, 163, 74, 0.88)", "#ffffff"];
      return ["洗版", "rgba(124, 58, 237, 0.88)", "#ffffff"];
    }
    return null;
  }
  if (posterWall) {
    // 剧集链：已暂停/待定/未开始 > 今日缺N集 > 已完结 > 洗版
    // （best_version=1 且已有入库集数）；历史缺集黄点由墙叠加贴边。
    if (Number(todayMissN) > 0) return [`缺 ${Number(todayMissN)} 集`, "rgba(217, 119, 6, 0.90)", "#fffbeb"];
    // 已完结须无缺集、无待播且已播集数已知（maxAired>0）；缺集或
    // 已播未知（如 TMDB 膨胀尾集/日期取不到）不标已完结，落洗版/留白。
    if (Number(missN) === 0 && Number(unairedN) === 0 && Number(maxAired) > 0) return ["已完结", "rgba(71, 85, 105, 0.86)", "#e2e8f0"];
    if (Number(bestVersion) === 1 && Number(haveN) > 0) return ["洗版", "rgba(124, 58, 237, 0.88)", "#ffffff"];
    return null;
  }
  if (Number(missN) > 0) return [`缺 ${Number(missN)} 集`, "rgba(217, 119, 6, 0.90)", "#fffbeb"];
  if (Number(unairedN) > 0) return null;
  if (Number(maxAired) <= 0) return null;
  return ["已完结", "rgba(71, 85, 105, 0.86)", "#e2e8f0"];
}

const _export_sfc = (sfc, props) => {
  const target = sfc.__vccOpts || sfc;
  for (const [key, val] of props) {
    target[key] = val;
  }
  return target;
};

const {toDisplayString:_toDisplayString$7,createElementVNode:_createElementVNode$7,createTextVNode:_createTextVNode$7,resolveComponent:_resolveComponent$7,withCtx:_withCtx$7,openBlock:_openBlock$9,createBlock:_createBlock$8,createCommentVNode:_createCommentVNode$7,normalizeStyle:_normalizeStyle$6,createElementBlock:_createElementBlock$7,renderList:_renderList$6,Fragment:_Fragment$6,normalizeClass:_normalizeClass$6,renderSlot:_renderSlot} = await importShared('vue');


const _hoisted_1$7 = { class: "d-flex align-center justify-space-between ga-1" };
const _hoisted_2$7 = {
  class: "text-caption",
  style: {"color":"var(--mpt-text-3)","font-weight":"500"}
};
const _hoisted_3$7 = { class: "mt-1" };
const _hoisted_4$7 = { style: {"display":"inline-flex","align-items":"baseline"} };
const _hoisted_5$7 = { style: {"margin-top":"auto","padding-top":"8px"} };
const _hoisted_6$7 = {
  key: 0,
  class: "kpi-bar mb-2"
};
const _hoisted_7$7 = {
  class: "text-caption",
  style: {"line-height":"1.45","color":"var(--mpt-text-3)"}
};

const {computed: computed$6} = await importShared('vue');



const _sfc_main$a = {
  __name: 'KpiBox',
  props: {
  label: {},
  value: {},
  sub: {},
  accent: {},
  valColor: {},
  pct: {},
  muted: { type: Boolean },
  badge: {}
},
  setup(__props) {

const props = __props;

const valueParts = computed$6(() => {
  const parts = String(props.value || '').match(/[0-9][0-9./%]*|[^\d\s]+|\s+/g) || [String(props.value || '')];
  return parts.map((part) => ({
    text: part,
    isNum: !/^\s+$/.test(part) && /^[0-9][0-9./%]*$/.test(part)
  }))
});

return (_ctx, _cache) => {
  const _component_v_chip = _resolveComponent$7("v-chip");

  return (_openBlock$9(), _createElementBlock$7("div", {
    class: _normalizeClass$6(['kpi-box', { 'kpi-box-muted': __props.muted }])
  }, [
    _createElementVNode$7("div", _hoisted_1$7, [
      _createElementVNode$7("div", _hoisted_2$7, _toDisplayString$7(__props.label), 1),
      (__props.badge)
        ? (_openBlock$9(), _createBlock$8(_component_v_chip, {
            key: 0,
            size: "x-small",
            variant: "outlined"
          }, {
            default: _withCtx$7(() => [
              _createTextVNode$7(_toDisplayString$7(__props.badge), 1)
            ]),
            _: 1
          }))
        : (_openBlock$9(), _createElementBlock$7("span", {
            key: 1,
            class: "kpi-dot",
            style: _normalizeStyle$6({ background: __props.accent })
          }, null, 4))
    ]),
    _createElementVNode$7("div", _hoisted_3$7, [
      _createElementVNode$7("span", _hoisted_4$7, [
        (_openBlock$9(true), _createElementBlock$7(_Fragment$6, null, _renderList$6(valueParts.value, (part, i) => {
          return (_openBlock$9(), _createElementBlock$7("span", {
            key: i,
            class: _normalizeClass$6(part.isNum ? 'kpi-num font-weight-bold text-no-wrap' : ''),
            style: _normalizeStyle$6(part.isNum ? (__props.muted ? 'opacity: 0.78;' : `color: ${__props.valColor || 'var(--mpt-text-1)'};`) : 'font-size: 12px; opacity: 0.85; color: var(--mpt-text-1);')
          }, _toDisplayString$7(part.text), 7))
        }), 128)),
        _renderSlot(_ctx.$slots, "value-tip", {}, undefined, true)
      ])
    ]),
    _createElementVNode$7("div", _hoisted_5$7, [
      (__props.pct !== null && __props.pct !== undefined)
        ? (_openBlock$9(), _createElementBlock$7("div", _hoisted_6$7, [
            _createElementVNode$7("div", {
              class: "kpi-bar-fill",
              style: _normalizeStyle$6({ width: `${__props.pct}%`, background: __props.accent || (Number(__props.pct) >= 100 ? 'var(--mpt-green)' : 'rgb(var(--v-theme-primary))') })
            }, null, 4)
          ]))
        : _createCommentVNode$7("", true),
      _createElementVNode$7("div", _hoisted_7$7, [
        _renderSlot(_ctx.$slots, "sub", {}, () => [
          _createTextVNode$7(_toDisplayString$7(__props.sub), 1)
        ], true)
      ])
    ])
  ], 2))
}
}

};
const KpiBox = /*#__PURE__*/_export_sfc(_sfc_main$a, [['__scopeId',"data-v-e2ffc06c"]]);

const {toDisplayString:_toDisplayString$6,createTextVNode:_createTextVNode$6,resolveComponent:_resolveComponent$6,withCtx:_withCtx$6,createVNode:_createVNode$6,createElementVNode:_createElementVNode$6,normalizeStyle:_normalizeStyle$5,openBlock:_openBlock$8,createElementBlock:_createElementBlock$6,createCommentVNode:_createCommentVNode$6} = await importShared('vue');


const _hoisted_1$6 = { class: "status-tile" };
const _hoisted_2$6 = { class: "d-flex align-center justify-space-between ga-1" };
const _hoisted_3$6 = { class: "d-flex align-center ga-1" };
const _hoisted_4$6 = { style: {"font-size":"12px","color":"var(--mpt-text-3)","font-weight":"500"} };
const _hoisted_5$6 = ["title"];
const _hoisted_6$6 = ["innerHTML"];
const _hoisted_7$6 = { key: 1 };
const _hoisted_8$6 = ["title"];
const _hoisted_9$6 = ["innerHTML"];
const _hoisted_10$6 = { key: 1 };


const _sfc_main$9 = {
  __name: 'StatusTile',
  props: {
  icon: {},
  label: {},
  value: {},
  sub: {},
  accent: {},
  subTitle: {},
  valColor: {},
  subHtml: {},
  valueHtml: {}
},
  setup(__props) {



return (_ctx, _cache) => {
  const _component_v_icon = _resolveComponent$6("v-icon");

  return (_openBlock$8(), _createElementBlock$6("div", _hoisted_1$6, [
    _createElementVNode$6("div", _hoisted_2$6, [
      _createElementVNode$6("div", _hoisted_3$6, [
        _createVNode$6(_component_v_icon, {
          size: "15",
          style: {"color":"var(--mpt-text-3)"}
        }, {
          default: _withCtx$6(() => [
            _createTextVNode$6(_toDisplayString$6(__props.icon), 1)
          ]),
          _: 1
        }),
        _createElementVNode$6("span", _hoisted_4$6, _toDisplayString$6(__props.label), 1)
      ]),
      _createElementVNode$6("span", {
        class: "status-dot",
        style: _normalizeStyle$5({ background: __props.accent })
      }, null, 4)
    ]),
    _createElementVNode$6("div", {
      title: __props.value,
      style: _normalizeStyle$5(`font-size: 20px; font-weight: 700; color: ${__props.valColor}; margin-top: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums;`)
    }, [
      (__props.valueHtml)
        ? (_openBlock$8(), _createElementBlock$6("span", {
            key: 0,
            innerHTML: __props.valueHtml
          }, null, 8, _hoisted_6$6))
        : (_openBlock$8(), _createElementBlock$6("span", _hoisted_7$6, _toDisplayString$6(__props.value), 1))
    ], 12, _hoisted_5$6),
    _createElementVNode$6("div", {
      title: __props.subTitle || __props.sub,
      class: "text-caption mt-1",
      style: {"color":"var(--mpt-text-3)","white-space":"nowrap","overflow":"hidden","text-overflow":"ellipsis"}
    }, [
      (__props.subHtml)
        ? (_openBlock$8(), _createElementBlock$6("span", {
            key: 0,
            innerHTML: __props.subHtml
          }, null, 8, _hoisted_9$6))
        : (_openBlock$8(), _createElementBlock$6("span", _hoisted_10$6, _toDisplayString$6(__props.sub), 1))
    ], 8, _hoisted_8$6)
  ]))
}
}

};
const StatusTile = /*#__PURE__*/_export_sfc(_sfc_main$9, [['__scopeId',"data-v-0fc62dc3"]]);

const {createTextVNode:_createTextVNode$5,resolveComponent:_resolveComponent$5,withCtx:_withCtx$5,createVNode:_createVNode$5,createElementVNode:_createElementVNode$5,renderList:_renderList$5,Fragment:_Fragment$5,openBlock:_openBlock$7,createElementBlock:_createElementBlock$5,toDisplayString:_toDisplayString$5,normalizeClass:_normalizeClass$5,vModelText:_vModelText,withDirectives:_withDirectives,createCommentVNode:_createCommentVNode$5,normalizeStyle:_normalizeStyle$4,unref:_unref$3,createBlock:_createBlock$7} = await importShared('vue');


const _hoisted_1$5 = { class: "poster-toolbar" };
const _hoisted_2$5 = {
  class: "poster-filters",
  role: "group",
  "aria-label": "订阅筛选"
};
const _hoisted_3$5 = ["aria-pressed", "onClick"];
const _hoisted_4$5 = { class: "poster-filter-count" };
const _hoisted_5$5 = { class: "poster-search" };
const _hoisted_6$5 = {
  key: 0,
  class: "poster-stats"
};
const _hoisted_7$5 = { class: "stat-today" };
const _hoisted_8$5 = { class: "stat-miss" };
const _hoisted_9$5 = ["onClick"];
const _hoisted_10$5 = { class: "poster-group-head" };
const _hoisted_11$4 = { class: "poster-group-title" };
const _hoisted_12$4 = { class: "poster-group-count" };
const _hoisted_13$4 = { class: "poster-group-note" };
const _hoisted_14$4 = {
  key: 0,
  class: "poster-fold-more"
};
const _hoisted_15$4 = {
  key: 2,
  class: "text-center text-medium-emphasis py-6"
};
const _hoisted_16$4 = {
  key: 3,
  class: "text-center text-medium-emphasis py-6"
};
const _hoisted_17$4 = {
  class: "fold-summary",
  style: {"font-size":"13.5px","color":"var(--mpt-text-2c)"}
};
const _hoisted_18$4 = { style: {"width":"100%","overflow":"auto","border-top":"1px solid rgba(128,128,128,0.14)"} };
const _hoisted_19$4 = {
  class: "font-weight-medium text-no-wrap",
  style: {"width":"26%","padding":"0 12px","overflow":"hidden","text-overflow":"ellipsis"}
};
const _hoisted_20$4 = {
  class: "text-center text-no-wrap",
  style: {"width":"12%","padding":"0 12px"}
};
const _hoisted_21$4 = {
  class: "text-center text-no-wrap",
  style: {"width":"12%","padding":"0 12px"}
};
const _hoisted_22$4 = {
  class: "text-start text-medium-emphasis",
  style: {"width":"34%","padding":"0 12px"}
};
const _hoisted_23$4 = {
  class: "text-center text-no-wrap",
  style: {"width":"16%","padding":"0 12px"}
};
const _hoisted_24$4 = {
  key: 2,
  class: "text-medium-emphasis"
};

const {computed: computed$5,defineComponent: defineComponent$3,h: h$3,ref: ref$7} = await importShared('vue');


const _sfc_main$8 = {
  __name: 'PosterWall',
  props: {
  snapshot: {},
  api: {},
  onShow: { type: Function },
  onNotice: { type: Function },
  onRefresh: { type: Function }
},
  setup(__props) {

const props = __props;

const stateMap = posterStateMap;
const query = ref$7('');
const filter = ref$7('all');

function isTodayShow(s, today) {
  return String(s.kind || '') !== 'movie' && String(s.state || 'R') === 'R' &&
    (latestAirDate(s)[1] === today || nextAirDate(s)[1] === today)
}
// 2.4.99 已完结口径：与分组「暂停·完结」里的已完结追齐一致——剧集、
// 非暂停/待定/未开始、无缺集、无待播、无下集、已播大于 0（同右上
// 已完结角标与下方已完结行判定）；电影/已暂停/缺集未补齐不算。
function isFinishedShow(s) {
  const st = String(s.state || 'R');
  return String(s.kind || '') !== 'movie' && st !== 'S' && st !== 'P' && st !== 'N' &&
    Number(s.missing_eps || 0) === 0 && Number(s.unaired_eps || 0) === 0 &&
    Number(s.max_aired || 0) > 0 && Number(nextAirDate(s)[0] || 0) === 0
}
// 2.4.93 分组口径（见文件头）：四组互斥、全覆盖，不漏任何一部。
function groupKeyOf(s, today) {
  const st = String(s.state || 'R');
  if (isTodayShow(s, today)) return 'today'
  const isMovie = String(s.kind || '') === 'movie';
  const missN = Number(s.missing_eps || 0);
  const unairedN = Number(s.unaired_eps || 0);
  const nextEp = Number(nextAirDate(s)[0] || 0);
  if (!isMovie && st === 'R' && (unairedN > 0 || nextEp > 0)) return 'week'
  if (!isMovie && missN > 0) return 'missing'
  return 'paused'
}

const posterShows = computed$5(() => {
  const today = todayCst();
  // 排序保持定稿：① 今日播出排最前面；② 同组内按下一集播出日期升序（无下集/无日期排最后）。
  const nextD = (s) => String(nextAirDate(s)[1] || '').trim() || '9999-99-99';
  return [...props.snapshot.shows || []].sort((a, b) => {
    const aToday = isTodayShow(a, today) ? 0 : 1;
    const bToday = isTodayShow(b, today) ? 0 : 1;
    if (aToday !== bToday) return aToday - bToday
    const da = nextD(a);
    const db = nextD(b);
    if (da !== db) return da < db ? -1 : 1
    return 0
  })
});
const unlinked = computed$5(() => props.snapshot.unlinked || []);
const wallMiss = computed$5(() => posterShows.value.reduce((s, b) => s + Number(b.missing_eps || 0), 0));
const todayCount = computed$5(() => {
  const today = todayCst();
  return posterShows.value.filter((s) => groupKeyOf(s, today) === 'today').length
});
// 本周待播集数：集号大于最新已播、播出日在今天至本周日（自然周，周一起）之间的集数。
const weekPendingEps = computed$5(() => {
  const today = todayCst();
  const m = today.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return 0
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const sunday = new Date(d);
  sunday.setDate(d.getDate() + (7 - ((d.getDay() + 6) % 7) - 1));
  const pad = (n) => String(n).padStart(2, '0');
  const sundayStr = `${sunday.getFullYear()}-${pad(sunday.getMonth() + 1)}-${pad(sunday.getDate())}`;
  let n = 0;
  for (const s of posterShows.value) {
    if (String(s.kind || '') === 'movie') continue
    const maxAired = Number(s.max_aired || 0);
    for (const [ep, date] of Object.entries(s.air_dates || {})) {
      const ds = String(date || '').trim();
      if (Number(ep) > maxAired && ds >= today && ds <= sundayStr) n += 1;
    }
  }
  return n
});
const warnSidSet = computed$5(() => {
  const s = new Set();
  const bySid = props.snapshot?.v2_summary?.by_sid || {};
  for (const [k, list] of Object.entries(bySid)) {
    if (Array.isArray(list) && list.some((c) => c && c.state === 'VERIFY_WARN')) s.add(String(k));
  }
  return s
});
const filterDefs = computed$5(() => {
  const today = todayCst();
  const all = posterShows.value;
  const warnCnt = all.filter((s) => warnSidSet.value.has(String(s.sid))).length;
  const defs = [
    { key: 'all', label: '全部', count: all.length },
    { key: 'today', label: '今日', count: all.filter((s) => groupKeyOf(s, today) === 'today').length },
    { key: 'missing', label: '缺集', count: all.filter((s) => Number(s.missing_eps || 0) > 0).length },
    { key: 'movie', label: '电影', count: all.filter((s) => String(s.kind || '') === 'movie').length },
    { key: 'tv', label: '剧集', count: all.filter((s) => String(s.kind || '') !== 'movie').length },
    { key: 'paused', label: '暂停', count: all.filter((s) => String(s.state || '') === 'S').length },
    { key: 'finished', label: '已完结', count: all.filter((s) => isFinishedShow(s)).length }
  ];
  if (warnCnt > 0) defs.splice(2, 0, { key: 'alert', label: '告警', count: warnCnt });
  return defs
});
const filteredShows = computed$5(() => {
  const today = todayCst();
  const q = query.value.toLowerCase();
  return posterShows.value.filter((s) => {
    if (q && !String(s.title || '').toLowerCase().includes(q)) return false
    switch (filter.value) {
      case 'today': return groupKeyOf(s, today) === 'today'
      case 'alert': return warnSidSet.value.has(String(s.sid))
      case 'missing': return Number(s.missing_eps || 0) > 0
      case 'movie': return String(s.kind || '') === 'movie'
      case 'tv': return String(s.kind || '') !== 'movie'
      case 'paused': return String(s.state || '') === 'S'
      case 'finished': return isFinishedShow(s)
      default: return true
    }
  })
});
const groups = computed$5(() => {
  const today = todayCst();
  const defs = [
    { key: 'today', title: '今日更新', color: '#38bdf8', note: '' },
    { key: 'week', title: '本周更新', color: '#a78bfa', note: '按下一集播出日排' },
    { key: 'missing', title: '已播缺集', color: '#fb923c', note: '播完还没补齐' },
    { key: 'paused', title: '电影 · 暂停与完结', color: '#94a3b8', note: '' } // 2.6.39 分组标题改名（哥哥定） // 2.4.96（老板 01:12）：删分组头标注文案，降饱和效果本身保留
  ];
  return defs
    .map((d) => ({ ...d, items: filteredShows.value.filter((s) => groupKeyOf(s, today) === d.key) }))
    .filter((g) => g.items.length)
    .map((g) => (g.key === 'today' ? { ...g, note: `今天追这 ${g.items.length} 部` } : g))
});
const posterBusy = ref$7({});
const unlinkedOpen = ref$7(false);
const pausedExpanded = ref$7(false);
const pausedCols = ref$7(8);
let pausedGridRo = null;
function updatePausedCols(el) {
  if (!el) return
  const w = el.clientWidth || 0;
  if (w > 0) pausedCols.value = Math.max(2, Math.floor((w + 14) / (148 + 14)));
}
function setPausedGridEl(el) {
  if (pausedGridRo) {
    pausedGridRo.disconnect();
    pausedGridRo = null;
  }
  if (!el) return
  updatePausedCols(el);
  if (typeof ResizeObserver !== 'undefined') {
    pausedGridRo = new ResizeObserver(() => updatePausedCols(el));
    pausedGridRo.observe(el);
  }
}
const pausedLimit = computed$5(() => pausedCols.value * 2);
function visibleGroupItems(g) {
  if (g.key === 'paused' && !pausedExpanded.value && g.items.length > pausedLimit.value) {
    return g.items.slice(0, pausedLimit.value)
  }
  return g.items
}
// 2.6.39 点空白快速收起（哥哥截图）：展开的「电影·暂停与完结」
// 分组下方大片空白，点空白即收起，不必滚到底部收起钮。只认空白
// 本身：点海报卡片/按钮/链接/输入框一律不误触（closest 拦截）。
function onGroupBlankClick(g, e) {
  if (!g || g.key !== 'paused' || !pausedExpanded.value) return
  const el = e && e.target;
  if (el && typeof el.closest === 'function'
      && el.closest('.poster-card-item, button, a, input, select, textarea, [role="button"]')) return
  pausedExpanded.value = false;
}
function onUnlinkedToggle(e) {
  unlinkedOpen.value = e.target.open;
}
async function onSearch(sid) {
  if (posterBusy.value[sid]) return
  posterBusy.value[sid] = true;
  try {
    const r = await props.api.post('/search_missing', {
      subscribe_id: sid
    });
    props.onNotice(`已开始一次性搜索（订阅 ${r.subscribe_id}），完成后发通知`, true);
  } catch (e) {
    props.onNotice(e instanceof Error ? e.message : '搜索失败', false);
  } finally {
    posterBusy.value[sid] = false;
  }
}
async function onLink(sid) {
  if (posterBusy.value[sid]) return
  posterBusy.value[sid] = true;
  try {
    await props.api.post('/link_disabled', { subscribe_id: sid });
    props.onNotice(`订阅 ${sid} 已联动（启用），正在刷新快照`, true);
    props.onRefresh();
  } catch (e) {
    props.onNotice(e instanceof Error ? e.message : '联动失败', false);
  } finally {
    posterBusy.value[sid] = false;
  }
}

const PosterItem = defineComponent$3({
  props: {
    show: { type: Object, required: true },
    onShow: { type: Function, required: true }
  },
  setup(props2) {
    return () => {
      const b = props2.show;
      const haveN = Number(b.have_eps || 0);
      Number(b.range_eps || 0);
      const missN = Number(b.missing_eps || 0);
      const unairedN = Number(b.unaired_eps || 0);
      const title = String(b.title || '');
      const poster = String(b.poster || '').trim();
      const sid = b.sid;
      const [nextEp, nextAirD] = nextAirDate(b);
      const [latestEp, latestAirD] = latestAirDate(b);
      const today = todayCst();
      const isMovie = String(b.kind || '') === 'movie';
      const movieUnobtained = isMovie && !b.movie_obtained;
      const st = String(b.state || 'R');
      const isPaused = st === 'S';
      const isToday = !isMovie && st === 'R' && (latestAirD === today || nextAirD === today);
      const seasonN = Number(b.season || 1);
      const multiSeason = Number(b.seasons_total || 0) > 1;
      const seasonPrefix = multiSeason ? `S${String(seasonN).padStart(2, '0')}` : '';
      const airDates = b.air_dates || {};
      if (nextEp > 0 && nextAirD) {
        let e = nextEp + 1;
        while (String(airDates[String(e)] || '').trim() === nextAirD) {
          e += 1;
        }
      }
      const whenText = (dateStr) => {
        if (!dateStr) return '待定'
        if (dateStr === today) return '今天'
        const off = weekOffset(dateStr, today);
        if (off === 0) return weekdayZh(dateStr)
        if (off === 1) return '下' + weekdayZh(dateStr)
        return dateStr.length >= 10 ? dateStr.slice(5) : dateStr
      };
      const badges = [];
      const wOff = nextEp > 0 && nextAirD ? weekOffset(nextAirD, today) : null;
      let nextWeekday = '';
      if (wOff === 0) nextWeekday = weekdayZh(nextAirD);
      else if (wOff === 1) nextWeekday = '下' + weekdayZh(nextAirD);
      if (isMovie) {
        badges.push(h$3('div', { class: 'poster-badge-movie' }, '电影'));
      } else if (isToday) {
        badges.push(h$3('div', { class: 'poster-badge-today' }, '今日'));
      } else if (nextWeekday) {
        badges.push(
          h$3(
            'div',
            {
              style: 'position: absolute; top: 6px; left: 6px; padding: 1.5px 6px; border-radius: 6px; font-size: 10.5px; font-weight: 600; line-height: 1.35; background: rgba(37, 99, 235, 0.82); border: 1px solid rgba(147, 197, 253, 0.42); backdrop-filter: blur(6px); color: #ffffff; z-index: 3; pointer-events: none;'
            },
            nextWeekday
          )
        );
      }
      // 2.5.4（老板 2026-12-14 09:50）：今日新播集还没入库才显示文字「缺 N 集」
      // （N=今日播出且不在 have_list 的集数）；其他情况当前季有缺集只在右上角
      // 叠黄色小点（有状态角标叠在其右上角、无则单独在右上角）。电影不加。
      const haveSet = new Set((b.have_list || []).map((x) => Number(x)));
      const todayMissN = isMovie ? 0 : Object.entries(airDates).filter(
        ([ep, date]) => String(date || '').trim().slice(0, 10) === today && !haveSet.has(Number(ep))
      ).length;
      const showTodayMissText = !isMovie && st !== 'S' && st !== 'P' && st !== 'N' && todayMissN > 0;
      const topR = posterTopBadge({ state: st, isMovie, missN, unairedN, posterWall: true, todayMissN: showTodayMissText ? todayMissN : 0, bestVersion: Number(b.best_version || 0), obtained: !!b.movie_obtained, priority: Number(b.current_priority || 0), haveN, maxAired: Number(b.max_aired || 0) });
      if (topR) {
        badges.push(
          h$3(
            'div',
            {
              style: `position: absolute; top: 6px; right: 6px; padding: 2px 7px; border-radius: 999px; font-size: 11px; font-weight: 600; line-height: 1.35; background: ${topR[1]}; backdrop-filter: blur(6px); color: ${topR[2]}; z-index: 3; pointer-events: none;`
            },
            topR[0]
          )
        );
      }
      if (!isMovie && missN > 0 && !showTodayMissText) {
        badges.push(
          h$3('div', {
            class: 'poster-badge-miss-dot',
            title: `缺 ${missN} 集`,
            style: `position: absolute; top: ${topR ? 1 : 6}px; right: ${topR ? 1 : 6}px; width: 10px; height: 10px; border-radius: 50%; background: #facc15; border: 1.5px solid rgba(15, 23, 42, 0.85); box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45); z-index: 4; pointer-events: none;`
          })
        );
      }
      if (movieUnobtained) {
        badges.push(h$3('div', { class: 'poster-badge-unobtained', title: '尚未入库' }, '未入库'));
      }
      const haveNums = (b.have_list || []).map((x) => Number(x)).filter((n) => Number.isFinite(n));
      const maxHave = haveNums.length ? Math.max(...haveNums) : 0;
      const totalN = Number(b.total || 0);
      // 已播未知（max_aired=0）不回退 total 显假「新 E{total}」
      const maxAired = Number(b.max_aired || 0);
      if (!isMovie && maxHave > 0) {
        badges.push(
          h$3(
            'div',
            {
              title: `媒体库最新一集：${seasonPrefix}E${maxHave}`,
              style: 'position: absolute; bottom: 10px; left: 6px; padding: 2px 5px; border-radius: 5px; font-size: 11px; font-weight: 600; line-height: 1.3; background: rgba(15, 23, 42, 0.76); backdrop-filter: blur(4px); color: rgba(248, 250, 252, 0.92); z-index: 3;'
            },
            `库 ${seasonPrefix}E${maxHave}`
          )
        );
      } else if (!isMovie && totalN > 0) {
        badges.push(
          h$3(
            'div',
            {
              title: '媒体库暂无已入库集数',
              class: 'poster-badge-unobtained'
            },
            '未入库'
          )
        );
      }
      // 2.6.39 右下角标：剧集「新E{N}」优先；已追齐且 7 天内入库
      // 才显「⬇相对时间」（last_update），超 7 天隐藏。电影已入库
      // 显「⬇相对时间」，无时间不显。左下库/未入库定稿不变。
      const relText = downloadRelText(b.last_update);
      const relDays = (() => {
        const ts = Date.parse(String(b.last_update || '').replace(' ', 'T'));
        return Number.isFinite(ts) ? (Date.now() - ts) / 86400000 : Infinity
      })();
      const bottomRight = (!isMovie && maxAired > maxHave)
        ? { text: `新 E${maxAired}`, title: `TMDB 最新已播：E${maxAired}`, color: '#FBBF24' }
        : (isMovie && b.movie_obtained && relText)
          ? { text: relText, title: `最近入库：${b.last_update}`, color: 'rgba(248, 250, 252, 0.92)' }
          : (!isMovie && maxHave > 0 && maxHave >= maxAired && missN === 0 && relText && relDays <= 7)
            ? { text: relText, title: `最近入库：${b.last_update}`, color: 'rgba(248, 250, 252, 0.92)' }
            : null;
      if (bottomRight) {
        badges.push(
          h$3(
            'div',
            {
              title: bottomRight.title,
              // 深底前景保留字面量（主题令牌铁律4）：新E亮黄 color: #FBBF24
              style: bottomRight.color === '#FBBF24'
                ? 'position: absolute; bottom: 10px; right: 6px; padding: 2px 5px; border-radius: 5px; font-size: 11px; font-weight: 600; line-height: 1.3; background: rgba(15, 23, 42, 0.76); backdrop-filter: blur(4px); color: #FBBF24; z-index: 3; pointer-events: none;'
                : `position: absolute; bottom: 10px; right: 6px; padding: 2px 5px; border-radius: 5px; font-size: 11px; font-weight: 600; line-height: 1.3; background: rgba(15, 23, 42, 0.76); backdrop-filter: blur(4px); color: ${bottomRight.color}; z-index: 3; pointer-events: none;`
            },
            bottomRight.text
          )
        );
      }
      const releaseDate = isMovie ? String(b.release_date || '').trim().slice(0, 10) : '';
      const go = () => {
        if (sid !== null && sid !== undefined) props2.onShow(sid);
      };
      const thumbInner = poster ? h$3('img', {
        src: poster,
        loading: 'lazy',
        decoding: 'async',
        alt: '',
        onError: (e) => { e.target.style.display = 'none'; },
        style: `width: 100%; height: 100%; object-fit: cover; display: block;${isPaused ? ' filter: saturate(0.32) brightness(0.86);' : ''}`
      }) : h$3(
        'div',
        { class: 'd-flex align-center justify-center text-h4 font-weight-bold text-medium-emphasis', style: `width: 100%; height: 100%;${isPaused ? ' filter: saturate(0.32);' : ''}` },
        title.slice(0, 1) || '?'
      );
      // 2.4.95 去重复：库/新/缺只在海报角标，下方不再重复；下集行与评分行分开，
      // 最下行完整显示不截断。今日播与「今日」角标重复，下集行只写下集时间。
      // 2.4.98：下方不标已入库/未入库（只留未入库角标），电影只留上映日期、
      // 无日期整行不显示不占位；已暂停/待定/未开始剧集补状态行凑齐三行。
      let nextText;
      let nextEpPart = '';
      let nextWhenPart = '';
      if (isMovie) nextText = releaseDate ? `上映 ${releaseDate}` : '';
      else if (isPaused) nextText = '已暂停';
      else if (st === 'P') nextText = '待定';
      else if (st === 'N') nextText = '未开始';
      else if (nextEp > 0) {
        nextEpPart = `下集·${seasonPrefix}E${String(nextEp).padStart(2, '0')}`;
        nextWhenPart = whenText(nextAirD);
        nextText = nextWhenPart ? `${nextEpPart} ${nextWhenPart}` : nextEpPart;
      }
      else if (unairedN > 0) {
        nextEpPart = '下集';
        nextWhenPart = '待定';
        nextText = '下集 待定';
      }
      else if (missN > 0) nextText = '已播缺集';
      else if (maxAired > 0) nextText = '已完结';
      else nextText = '播出待定';
      const ratingNum = Number(b.rating) > 0 ? Number(b.rating).toFixed(1) : '';
      const metaRest = [];
      if (b.year && !releaseDate) metaRest.push(String(b.year));
      if ((b.genres || []).length) metaRest.push(String(b.genres[0]));
      const line2Text = nextText;
      const line3Text = [ratingNum ? `★ ${ratingNum}` : '', ...metaRest].filter(Boolean).join(' · ');
      const line2Node = nextEpPart && nextWhenPart
        ? h$3('div', { class: 'poster-line2 poster-line2--split', title: line2Text }, [
            h$3('span', null, nextEpPart),
            h$3('span', { class: 'poster-line2-when' }, nextWhenPart)
          ])
        : h$3('div', { class: 'poster-line2', title: line2Text }, line2Text);
      const line3Node = line3Text
        ? h$3('div', { class: 'poster-line3', title: line3Text }, [
            ratingNum ? h$3('span', { class: 'poster-star' }, `★ ${ratingNum}`) : null,
            ratingNum && metaRest.length ? h$3('span', null, ` · ${metaRest.join(' · ')}`) : (!ratingNum ? h$3('span', null, metaRest.join(' · ')) : null)
          ])
        : null;
      return h$3(
        'div',
        { class: `poster-card-item${isToday ? ' is-today' : ''}${isPaused ? ' is-paused' : ''}` },
        [
          h$3(
            'div',
            {
              class: 'poster-thumb',
              style: sid !== null && sid !== undefined ? 'cursor: pointer;' : '',
              onClick: go
            },
            [
              thumbInner,
              h$3('div', { class: 'poster-fade' }),
              ...badges
            ]
          ),
          h$3(
            'div',
            { class: 'poster-info' },
            [
              h$3(
                'div',
                {
                  title,
                  class: 'text-body-2 font-weight-bold poster-title'
                },
                title
              ),
              ...(line2Text ? [line2Node] : []),
              ...(line3Node ? [line3Node] : [])
            ]
          )
        ]
      )
    }
  }
});

return (_ctx, _cache) => {
  const _component_v_icon = _resolveComponent$5("v-icon");
  const _component_v_card_title = _resolveComponent$5("v-card-title");
  const _component_v_spacer = _resolveComponent$5("v-spacer");
  const _component_v_btn = _resolveComponent$5("v-btn");
  const _component_v_table = _resolveComponent$5("v-table");
  const _component_v_card_text = _resolveComponent$5("v-card-text");
  const _component_v_card = _resolveComponent$5("v-card");

  return (_openBlock$7(), _createBlock$7(_component_v_card, { class: "mb-4 plugin-card" }, {
    default: _withCtx$5(() => [
      _createVNode$5(_component_v_card_title, { class: "poster-head" }, {
        default: _withCtx$5(() => [
          _createVNode$5(_component_v_icon, {
            size: "18",
            class: "mr-2 card-title-icon"
          }, {
            default: _withCtx$5(() => [...(_cache[3] || (_cache[3] = [
              _createTextVNode$5("mdi-television-play", -1)
            ]))]),
            _: 1
          }),
          _cache[5] || (_cache[5] = _createElementVNode$5("span", { class: "card-title-text" }, "订阅中心", -1)),
          _createElementVNode$5("div", _hoisted_1$5, [
            _createElementVNode$5("div", _hoisted_2$5, [
              (_openBlock$7(true), _createElementBlock$5(_Fragment$5, null, _renderList$5(filterDefs.value, (f) => {
                return (_openBlock$7(), _createElementBlock$5("button", {
                  key: f.key,
                  type: "button",
                  class: _normalizeClass$5(["poster-filter-chip", { active: filter.value === f.key }]),
                  "aria-pressed": filter.value === f.key,
                  onClick: $event => (filter.value = f.key)
                }, [
                  _createTextVNode$5(_toDisplayString$5(f.label) + " ", 1),
                  _createElementVNode$5("span", _hoisted_4$5, _toDisplayString$5(f.count), 1)
                ], 10, _hoisted_3$5))
              }), 128))
            ]),
            _createElementVNode$5("label", _hoisted_5$5, [
              _createVNode$5(_component_v_icon, { size: "16" }, {
                default: _withCtx$5(() => [...(_cache[4] || (_cache[4] = [
                  _createTextVNode$5("mdi-magnify", -1)
                ]))]),
                _: 1
              }),
              _withDirectives(_createElementVNode$5("input", {
                "onUpdate:modelValue": _cache[0] || (_cache[0] = $event => ((query).value = $event)),
                type: "search",
                placeholder: "搜索剧名",
                "aria-label": "搜索剧名"
              }, null, 512), [
                [
                  _vModelText,
                  query.value,
                  void 0,
                  { trim: true }
                ]
              ])
            ])
          ])
        ]),
        _: 1
      }),
      _createVNode$5(_component_v_card_text, null, {
        default: _withCtx$5(() => [
          (posterShows.value.length)
            ? (_openBlock$7(), _createElementBlock$5("div", _hoisted_6$5, [
                _createElementVNode$5("span", null, [
                  _cache[6] || (_cache[6] = _createTextVNode$5("共 ", -1)),
                  _createElementVNode$5("b", null, _toDisplayString$5(posterShows.value.length), 1),
                  _cache[7] || (_cache[7] = _createTextVNode$5(" 部", -1))
                ]),
                _createElementVNode$5("span", null, [
                  _cache[8] || (_cache[8] = _createTextVNode$5("今日更新 ", -1)),
                  _createElementVNode$5("b", _hoisted_7$5, _toDisplayString$5(todayCount.value), 1),
                  _cache[9] || (_cache[9] = _createTextVNode$5(" 部", -1))
                ]),
                _createElementVNode$5("span", null, [
                  _cache[10] || (_cache[10] = _createTextVNode$5("已播缺 ", -1)),
                  _createElementVNode$5("b", _hoisted_8$5, _toDisplayString$5(wallMiss.value), 1),
                  _cache[11] || (_cache[11] = _createTextVNode$5(" 集", -1))
                ]),
                _createElementVNode$5("span", null, [
                  _cache[12] || (_cache[12] = _createTextVNode$5("本周待播 ", -1)),
                  _createElementVNode$5("b", null, _toDisplayString$5(weekPendingEps.value), 1),
                  _cache[13] || (_cache[13] = _createTextVNode$5(" 集", -1))
                ])
              ]))
            : _createCommentVNode$5("", true),
          (groups.value.length)
            ? (_openBlock$7(true), _createElementBlock$5(_Fragment$5, { key: 1 }, _renderList$5(groups.value, (g) => {
                return (_openBlock$7(), _createElementBlock$5("section", {
                  key: g.key,
                  class: "poster-group",
                  onClick: $event => (onGroupBlankClick(g, $event))
                }, [
                  _createElementVNode$5("div", _hoisted_10$5, [
                    _createElementVNode$5("span", {
                      class: "poster-group-bar",
                      style: _normalizeStyle$4({ background: g.color })
                    }, null, 4),
                    _createElementVNode$5("span", _hoisted_11$4, _toDisplayString$5(g.title), 1),
                    _createElementVNode$5("span", _hoisted_12$4, _toDisplayString$5(g.items.length) + " 部", 1),
                    _createVNode$5(_component_v_spacer),
                    _createElementVNode$5("span", _hoisted_13$4, _toDisplayString$5(g.note), 1)
                  ]),
                  _createElementVNode$5("div", {
                    ref_for: true,
                    ref: g.key === 'paused' ? setPausedGridEl : undefined,
                    class: "poster-grid"
                  }, [
                    (_openBlock$7(true), _createElementBlock$5(_Fragment$5, null, _renderList$5(visibleGroupItems(g), (b) => {
                      return (_openBlock$7(), _createBlock$7(_unref$3(PosterItem), {
                        key: b.sid,
                        show: b,
                        "on-show": __props.onShow
                      }, null, 8, ["show", "on-show"]))
                    }), 128))
                  ], 512),
                  (g.key === 'paused' && g.items.length > pausedLimit.value)
                    ? (_openBlock$7(), _createElementBlock$5("div", _hoisted_14$4, [
                        _createElementVNode$5("button", {
                          type: "button",
                          class: "poster-fold-btn",
                          onClick: _cache[1] || (_cache[1] = $event => (pausedExpanded.value = !pausedExpanded.value))
                        }, _toDisplayString$5(pausedExpanded.value ? '收起 ▴' : `展开其余 ${g.items.length - pausedLimit.value} 部 ▾`), 1)
                      ]))
                    : _createCommentVNode$5("", true)
                ], 8, _hoisted_9$5))
              }), 128))
            : (posterShows.value.length)
              ? (_openBlock$7(), _createElementBlock$5("div", _hoisted_15$4, [
                  _cache[14] || (_cache[14] = _createTextVNode$5(" 暂无符合条件的订阅。 ", -1)),
                  _createElementVNode$5("button", {
                    type: "button",
                    class: "poster-clear",
                    onClick: _cache[2] || (_cache[2] = $event => {query.value = ''; filter.value = 'all';})
                  }, "清除筛选")
                ]))
              : (_openBlock$7(), _createElementBlock$5("div", _hoisted_16$4, "暂无订阅，请先在 MoviePilot 里添加订阅，再回来查看海报墙。")),
          (unlinked.value.length)
            ? (_openBlock$7(), _createElementBlock$5("details", {
                key: 4,
                class: "fold-box",
                style: {"margin-top":"12px"},
                onToggle: onUnlinkedToggle
              }, [
                _createElementVNode$5("summary", _hoisted_17$4, _toDisplayString$5((unlinkedOpen.value ? ' ▾ 收起未联动 / 未监控清单（' : ' ▸ 展开未联动 / 未监控清单（') + unlinked.value.length + ' 部：电影、待定或未关联剧集） '), 1),
                _createElementVNode$5("div", _hoisted_18$4, [
                  _createVNode$5(_component_v_table, {
                    hover: "",
                    density: "compact",
                    class: "unlinked-table",
                    style: {"width":"100%","table-layout":"fixed"}
                  }, {
                    default: _withCtx$5(() => [
                      _cache[17] || (_cache[17] = _createElementVNode$5("thead", null, [
                        _createElementVNode$5("tr", null, [
                          _createElementVNode$5("th", {
                            class: "text-start text-no-wrap",
                            style: {"width":"26%","padding":"0 12px"}
                          }, "剧名"),
                          _createElementVNode$5("th", {
                            class: "text-center text-no-wrap",
                            style: {"width":"12%","padding":"0 12px"}
                          }, "状态"),
                          _createElementVNode$5("th", {
                            class: "text-center text-no-wrap",
                            style: {"width":"12%","padding":"0 12px"}
                          }, "缺集"),
                          _createElementVNode$5("th", {
                            class: "text-start text-no-wrap",
                            style: {"width":"34%","padding":"0 12px"}
                          }, "原因"),
                          _createElementVNode$5("th", {
                            class: "text-center text-no-wrap",
                            style: {"width":"16%","padding":"0 12px"}
                          }, "操作")
                        ])
                      ], -1)),
                      _createElementVNode$5("tbody", null, [
                        (_openBlock$7(true), _createElementBlock$5(_Fragment$5, null, _renderList$5(unlinked.value, (u) => {
                          return (_openBlock$7(), _createElementBlock$5("tr", {
                            key: u.sid
                          }, [
                            _createElementVNode$5("td", _hoisted_19$4, "《" + _toDisplayString$5(u.title || u.sid) + "》", 1),
                            _createElementVNode$5("td", _hoisted_20$4, _toDisplayString$5(_unref$3(stateMap)[u.state] || u.state || '—'), 1),
                            _createElementVNode$5("td", _hoisted_21$4, _toDisplayString$5(u.kind === 'movie' ? '—' : (u.missing_eps !== null && u.missing_eps !== undefined ? String(u.missing_eps) : '—')), 1),
                            _createElementVNode$5("td", _hoisted_22$4, _toDisplayString$5(u.reason || '未联动'), 1),
                            _createElementVNode$5("td", _hoisted_23$4, [
                              (u.suggestion === 'link' || u.suggestion === 'link_disabled')
                                ? (_openBlock$7(), _createBlock$7(_component_v_btn, {
                                    key: 0,
                                    size: "small",
                                    color: "primary",
                                    loading: posterBusy.value[u.sid],
                                    disabled: posterBusy.value[u.sid],
                                    onClick: $event => (onLink(u.sid))
                                  }, {
                                    default: _withCtx$5(() => [...(_cache[15] || (_cache[15] = [
                                      _createTextVNode$5("立即联动", -1)
                                    ]))]),
                                    _: 1
                                  }, 8, ["loading", "disabled", "onClick"]))
                                : (u.suggestion === 'search')
                                  ? (_openBlock$7(), _createBlock$7(_component_v_btn, {
                                      key: 1,
                                      size: "small",
                                      color: "primary",
                                      loading: posterBusy.value[u.sid],
                                      disabled: posterBusy.value[u.sid],
                                      onClick: $event => (onSearch(u.sid))
                                    }, {
                                      default: _withCtx$5(() => [...(_cache[16] || (_cache[16] = [
                                        _createTextVNode$5("一次性搜索", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["loading", "disabled", "onClick"]))
                                  : (_openBlock$7(), _createElementBlock$5("span", _hoisted_24$4, "暂不处理"))
                            ])
                          ]))
                        }), 128))
                      ])
                    ]),
                    _: 1
                  })
                ])
              ], 32))
            : _createCommentVNode$5("", true)
        ]),
        _: 1
      })
    ]),
    _: 1
  }))
}
}

};

const {createTextVNode:_createTextVNode$4,resolveComponent:_resolveComponent$4,withCtx:_withCtx$4,createVNode:_createVNode$4,createElementVNode:_createElementVNode$4,normalizeClass:_normalizeClass$4,renderList:_renderList$4,Fragment:_Fragment$4,openBlock:_openBlock$6,createElementBlock:_createElementBlock$4,toDisplayString:_toDisplayString$4,createBlock:_createBlock$6,unref:_unref$2,createCommentVNode:_createCommentVNode$4,withModifiers:_withModifiers$2,withKeys:_withKeys$1,normalizeStyle:_normalizeStyle$3} = await importShared('vue');


const _hoisted_1$4 = {
  class: "rec-sort-toggle",
  role: "group",
  "aria-label": "最新记录排序口径"
};
const _hoisted_2$4 = ["aria-pressed"];
const _hoisted_3$4 = ["aria-pressed"];
const _hoisted_4$4 = {
  class: "d-flex flex-wrap align-center justify-space-between ga-2 mb-3 pb-2",
  style: {"border-bottom":"1px solid var(--mpt-w-005)"}
};
const _hoisted_5$4 = { class: "d-flex flex-wrap align-center ga-2" };
const _hoisted_6$4 = { class: "d-flex align-center justify-space-between mb-2 px-1" };
const _hoisted_7$4 = { class: "d-flex align-center ga-1" };
const _hoisted_8$4 = { class: "d-flex align-center justify-space-between mb-2 px-1" };
const _hoisted_9$4 = { class: "d-flex align-center ga-1" };
const _hoisted_10$4 = {
  key: 1,
  class: "d-flex justify-center mt-1 mb-2"
};
const _hoisted_11$3 = { class: "d-flex align-center flex-wrap" };
const _hoisted_12$3 = { style: {"color":"var(--mpt-gold)"} };
const _hoisted_13$3 = { style: {"color":"var(--mpt-text-0)","font-weight":"400"} };
const _hoisted_14$3 = {
  class: "d-flex flex-wrap align-center",
  style: {"width":"100%","padding":"8px 14px 4px","gap":"10px"}
};
const _hoisted_15$3 = {
  key: 0,
  class: "d-flex align-center",
  style: {"width":"100%","padding":"0 14px 10px","gap":"10px"}
};
const _hoisted_16$3 = {
  class: "d-flex flex-wrap align-center",
  style: {"flex":"1 1 auto","min-width":"0","gap":"10px"}
};
const _hoisted_17$3 = { style: {"width":"100%","padding":"4px 0 8px"} };
const _hoisted_18$3 = { style: {"width":"100%","max-height":"680px","overflow":"auto","padding":"0 8px"} };
const _hoisted_19$3 = { style: {"height":"38px","border-bottom":"1px solid var(--mpt-w-01)"} };
const _hoisted_20$3 = {
  class: "text-center text-no-wrap",
  style: {"width":"10%","padding":"0 8px","font-weight":"600","font-size":"13px"}
};
const _hoisted_21$3 = {
  class: "text-center text-no-wrap",
  style: {"width":"10%","padding":"0 8px"}
};
const _hoisted_22$3 = {
  class: "text-center font-weight-medium",
  style: {"width":"15%","padding":"0 8px","overflow":"hidden","text-overflow":"ellipsis","white-space":"nowrap"}
};
const _hoisted_23$3 = { style: {"padding":"4px 2px","min-width":"200px","font-size":"10px","line-height":"1.7","white-space":"normal","word-break":"break-word","overflow-wrap":"anywhere"} };
const _hoisted_24$3 = {
  class: "text-center text-no-wrap font-weight-medium",
  style: {"width":"13%","padding":"0 8px"}
};
const _hoisted_25$3 = { style: {"padding":"4px 2px","min-width":"240px","font-size":"10px","line-height":"1.7","white-space":"pre-line","word-break":"break-word","overflow-wrap":"anywhere"} };
const _hoisted_26$3 = {
  class: "text-center text-no-wrap",
  style: {"width":"13%","padding":"0 22px 0 8px"}
};
const _hoisted_27$3 = {
  key: 0,
  style: {"font-weight":"600","color":"var(--mpt-text-2c)","white-space":"nowrap"}
};
const _hoisted_28$3 = { style: {"padding":"4px 2px","font-size":"10px","line-height":"1.7","white-space":"normal","word-break":"break-word","overflow-wrap":"anywhere"} };
const _hoisted_29$3 = {
  class: "text-center text-no-wrap",
  style: {"width":"18%","padding":"0 22px"}
};
const _hoisted_30$3 = { key: 0 };
const _hoisted_31$3 = { key: 1 };
const _hoisted_32$3 = { style: {"padding":"4px 2px","min-width":"240px","white-space":"normal","word-break":"break-word","overflow-wrap":"anywhere"} };
const _hoisted_33$3 = { style: {"color":"var(--mpt-text-3)","flex-shrink":"0"} };
const _hoisted_34$3 = { style: {"padding":"4px 2px","min-width":"240px","white-space":"normal","word-break":"break-word","overflow-wrap":"anywhere"} };
const _hoisted_35$3 = { style: {"color":"var(--mpt-text-3)","flex-shrink":"0"} };
const _hoisted_36$3 = {
  class: "text-center text-medium-emphasis rec-reason-td",
  style: {"width":"19%","padding":"0 8px 0 4px","white-space":"pre-line"}
};
const _hoisted_37$3 = {
  key: 0,
  style: { color: 'var(--mpt-gold)', fontWeight: '600' }
};
const _hoisted_38$3 = {
  key: 0,
  style: { color: 'var(--mpt-purple-2)' }
};
const _hoisted_39$3 = { key: 0 };
const _hoisted_40$3 = { class: "rec-reason-short" };
const _hoisted_41$3 = { class: "rec-reason-full" };
const _hoisted_42$3 = { style: {"padding":"4px 2px","font-size":"10px","line-height":"1.7","white-space":"normal","word-break":"break-word","overflow-wrap":"anywhere"} };

const {computed: computed$4,defineComponent: defineComponent$2,h: h$2,ref: ref$6,nextTick,resolveComponent: resolveComponent$1,watch: watch$3} = await importShared('vue');


const _sfc_main$7 = {
  __name: 'RecordsCard',
  props: {
  snapshot: {},
  onShow: { type: Function },
  api: { type: Object, default: null }
},
  setup(__props) {

const props = __props;

// 2.6.38 双排序一键切换（哥哥定稿）：默认按首次获取（first_at
// 倒序、时间线稳定），可切按最终入库（final_at 倒序）；
// 选择 localStorage 记忆。最新记录与总表同口径排序，
// 原地演进同一行不重复新增、只随所选口径时间排位。
const sortMode = ref$6((() => {
  try { return localStorage.getItem('mpttdlink-rec-sort') === 'final' ? 'final' : 'first' } catch (e) { return 'first' }
})());
watch$3(sortMode, (v) => {
  try { localStorage.setItem('mpttdlink-rec-sort', v); } catch (e) {}
});
function sortRecs(arr) {
  const mode = sortMode.value;
  return arr.sort((a, b) => recSortTsMode(b, mode) - recSortTsMode(a, mode))
}
const posterByTitle = computed$4(() => {
  const m = new Map();
  for (const s of props.snapshot.shows || []) {
    if (s.title) m.set(String(s.title), { sid: s.sid, poster: s.poster });
  }
  return m
});
const movieSids = computed$4(() => movieSets(props.snapshot.shows).sids);
const movieTitles = computed$4(() => movieSets(props.snapshot.shows).titles);
// 2.4.26（F-S2/F-S9）：记录归一化已抽 helpers.js normalizeRecord（以本文件版为准，含 source_cat/sub 预拆）；
// 此处只传 posterByTitle 回退（ShowDetail 传 title/sid/poster 回退，共用同一入口）。
function normCloudRec(r) {
  return normalizeRecord(r, 'cloud', { posterByTitle: posterByTitle.value })
}
function normPtRec(r) {
  return normalizeRecord(r, 'pt', { posterByTitle: posterByTitle.value })
}
const cloudItems = computed$4(
  () => sortRecs((props.snapshot.recent_transfers || []).filter((x) => x && typeof x === 'object').map(normCloudRec))
);
const ptItems = computed$4(
  () => sortRecs((props.snapshot.recent_downloads || []).filter((x) => x && typeof x === 'object').map(normPtRec))
);
const merged = computed$4(
  () => sortRecs(groupPackRecords(
    sortRecs([...cloudItems.value, ...ptItems.value])
  ))
);
// 2.6.35 阶段2：快照只留近 7 天 ≤300 条；查看全部/筛选时走
// /records_page 90 天索引分页拉全量历史（claims PG + 收集缓存），
// 拉到后 filtered 数据源切历史行，首屏/芯片仍用快照近 7 天。
const historyRows = ref$6(null);
const historyLoading = ref$6(false);
let historyReloadQueued = false;
async function loadHistoryRows() {
  if (!props.api) return
  if (historyLoading.value) { historyReloadQueued = true; return }
  // 2.6.37：partial（90 天缓存未就绪）不锁死缓存——同 gen
  // 再次进入查看全部/筛选或快照刷新时允许重拉；非 partial
  // 才按 gen 命中缓存。
  if (historyRows.value && !historyRows.value.partial
      && historyRows.value.gen === props.snapshot.generated_at) return
  historyLoading.value = true;
  const gen = props.snapshot.generated_at;
  try {
    const rows = [];
    let partial = false;
    // 2.6.37：去掉 6 页硬上限，拉到 has_more=false 为止；
    // 200 页（10 万条）高安全上限 + 空页即停防死循环。
    // groupPackRecords 跨页合包口径不变（拉全量再合包）。
    for (let page = 1; page <= 200; page++) {
      const data = await props.api.post('/records_page', { page, page_size: 500, days: 90 });
      const batch = (data && data.rows) || [];
      rows.push(...batch);
      if (data && data.partial) partial = true;
      if (!data || !data.has_more || !batch.length) break
    }
    historyRows.value = { gen, rows, partial };
  } catch (e) {
    // 拉取失败保留快照近 7 天，不白屏
  } finally {
    historyLoading.value = false;
    if (historyReloadQueued) {
      historyReloadQueued = false;
      loadHistoryRows();
    }
  }
}
const historyMerged = computed$4(() => {
  if (!historyRows.value) return null
  const norm = historyRows.value.rows
    .filter((x) => x && typeof x === 'object')
    .map((r) => (r.channel === 'pt' ? normPtRec(r) : normCloudRec(r)));
  return sortRecs(groupPackRecords(sortRecs(norm)))
});
// 2.5.17：后端 api_snapshot 将 recent_transfers/recent_downloads 各截最近 200 条，
// 并下发 recent_*_total（存储总数）；标题计数改读 total，缺失/非法回退已下发列表长度，
// 避免截断后计数掉到 ≤200。total 小于已下发长度时以已下发为准（防不一致）。
function recentTotal(total, delivered) {
  const n = Number(total);
  return Number.isFinite(n) && n >= 0 ? Math.max(n, delivered) : delivered
}
const cloudTotal = computed$4(() => recentTotal(props.snapshot.recent_transfers_total, cloudItems.value.length));
const ptTotal = computed$4(() => recentTotal(props.snapshot.recent_downloads_total, ptItems.value.length));
// merged 是 groupPackRecords 分组后条数，截断外记录的分组结果前端无从得知；
// 「共 N 条」= 已下发分组数 + 截断外原始条数：未截断时与原 merged.length 完全一致，
// 截断时仅多算截断外本会被分组合并的条数，量级恢复。
const mergedTotal = computed$4(
  () => merged.value.length + (cloudTotal.value - cloudItems.value.length) + (ptTotal.value - ptItems.value.length)
);
// 2.6.17：带订阅 sid 且已入库/洗版入库的 115 整理记录是用户订阅成果，
 // 默认「全部」必须可见；无 sid 的批量整理/分享整理仍按原口径隐藏降噪。
// 同文件已有最初来源行（带 final_status）时，重复中间整理行默认也隐藏
function finalStageKeys(rows) {
  const keys = new Set();
  for (const x of rows || []) {
    if (x.final_status) keys.add(`${x.sid ?? x.title}|${x.eps}`);
  }
  return keys
}
function isDuplicateIntermediate(x, keys) {
  return isOrganizeRow(x) && !x.final_status && keys.has(`${x.sid ?? x.title}|${x.eps}`)
}
function isOrganizeRow(x) {
  return String(x.source_cat || '') === '115' || ['115/分享整理', '115/网盘整理'].includes(String(x.organize_method || ''))
}
function isSubscribedLibraryRecord(x) {
  return Boolean(x && x.sid) && ['已入库', '洗版入库', '已洗版'].includes(String(x.status || ''))
}
// 2.6.26 最新记录终稿：当日 00:00 起全部真实记录（同文件多阶段合并 1 行、
 // 洗版分开、历史补录不进）；首屏 20 条两列各 10，超出展开剩余；
 // 当日 0 条回退最近 6 条并标注「今日暂无，展示最近记录」。
const latestExpanded = ref$6(false);
const latestBase = computed$4(() => {
  const fKeys = finalStageKeys(merged.value);
  // 2.6.28（终极规格#7）：最新记录过滤主动删除/已删除/过滤/补录/中间行。
  return merged.value.filter((x) => !x.is_backfill && !x.stage_hidden_default && !isDuplicateIntermediate(x, fKeys) && (!isOrganizeRow(x) || isSubscribedLibraryRecord(x)) && String(x.status || '') !== '过滤' && !['已删除', '主动删除', '下载失败', '整理失败', '分享失败', 'ignored', 'unrecognized'].includes(String(x.final_status || x.status || '')) && normStatusText(x.final_status || x.status, x) !== '主动删除')
    .map((x) => x.final_status ? { ...x, status: x.final_status, storage_stage: x.final_storage_stage || x.storage_stage } : x)
});
const latestAll = computed$4(() => latestBase.value.filter((x) => isTodayRec(x)));
computed$4(() => latestAll.value.length === 0);
const preview = computed$4(() => {
  // 2.6.28（#7）：固定首屏 20 条（左右各 10）；今日不足顺延历史补满，
  // 今日超 20 条展开当日剩余。
  if (latestAll.value.length >= 20) {
    return latestExpanded.value ? latestAll.value : latestAll.value.slice(0, 20)
  }
  const todaySet = new Set(latestAll.value);
  const fill = latestBase.value.filter((x) => !todaySet.has(x));
  return [...latestAll.value, ...fill].slice(0, 20)
});
// 2.5.26（哥哥定）：双列固定一列 10 个（共 20 个），不再按实测高度
// 分列偏离 10/10；不足 20 条时左右按条数对半均衡，右列为空时模板隐藏。
const splitIdx = computed$4(() => latestExpanded.value && latestAll.value.length > 20
  ? Math.ceil(preview.value.length / 2)
  : Math.min(10, Math.ceil(preview.value.length / 2)));
const leftItems = computed$4(() => preview.value.slice(0, splitIdx.value));
const rightItems = computed$4(() => preview.value.slice(splitIdx.value));
const hint = computed$4(
  () => `115 网盘 ${cloudTotal.value} 条 · MP 下载 ${ptTotal.value} 条`
);
// 2.6.26 今日网盘转存谓词：快筛数字与点击明细严格同一口径（含电影、按条、补录不计）。
function isTransferTodayRow(r) {
  if (!r || r.is_backfill || r.channel !== 'cloud') return false
  if (r.stage_hidden_default) return false
  const s = String(r.status || '');
  if (s === '过滤' || r.is_failed) return false
  const raw = String(r.transfer_at || '').trim();
  if (raw) return isTodayRaw(raw)
  if (String(r.origin_at_raw || '').trim()) return isTodayRaw(String(r.origin_at_raw))
  // 2.6.28（#9）：transfer_at 为空的主动订阅/频道监控今日入库
  // （含电影）同样计入今日网盘转存，不再漏算成 0。
  const cat = dispCat(r);
  if (['TTD搜索', '频道监控'].includes(cat)
      && ['已入库', '洗版入库', '已洗版', '已整理', '待Emby验真', '已整理·待确认'].includes(String(r.final_status || s))
      && String(r.organize_at || '').trim()) {
    return isTodayRaw(String(r.organize_at))
  }
  return (s === '已转存' || s === '转存待整理') && isTodayRec(r)
}
function isTodayRaw(raw) {
  const todayStr = todayCst();
  if (/T|\+|Z$/.test(raw)) {
    const d = new Date(raw);
    return !Number.isNaN(d.getTime()) && fmtCstDate(d) === todayStr
  }
  return raw.slice(0, 10) === todayStr
}
// 2.6.28（终极规格#9）：5 枚快筛芯片与点击明细共用同一谓词
// chipPredicate，数字与明细条数严格相等（含电影、补录不计）。
function chipPredicate(preset, r, fKeys) {
  if (!r || r.is_backfill) return false
  const s = String(r.status || '');
  if (preset === 'organize_today') {
    // 今日 115 整理：整理阶段行（含默认隐藏中间行）今日整理完成。
    if (r.channel !== 'cloud') return false
    if (!isOrganizeRow(r) && !stageLabel(r)) return false
    const orgAt = String(r.organize_at || '').trim();
    return orgAt ? isTodayRaw(orgAt) : (isTodayRec(r) && ['已入库', '洗版入库', '已洗版', '已删除'].includes(s))
  }
  if (r.stage_hidden_default || isDuplicateIntermediate(r, fKeys)) return false
  if (preset === 'pt_today') {
    return ['MP搜索', 'MP-RSS', 'MP-PT'].includes(dispCat(r)) && !r.is_ttd_history && isTodayRec(r)
  }
  if (preset === 'monitor_today') {
    return dispCat(r) === '频道监控' && isTodayRec(r)
  }
  if (preset === 'transfer_today') {
    return isTransferTodayRow(r)
  }
  if (preset === 'failed') {
    // 近 7 日失败（口径标清）：is_failed 且主时间在近 7 日内。
    if (!r.is_failed) return false
    const d = String(recDisplayAt(r) || '').slice(0, 10);
    return !!d && d >= cstDateOffset(-6)
  }
  return false
}
function chipRows(preset) {
  const fKeys = finalStageKeys(merged.value);
  return merged.value.filter((r) => chipPredicate(preset, r, fKeys))
}
const transferTodayRows = computed$4(() => chipRows('transfer_today'));
const topChips = computed$4(() => {
  const ptN = chipRows('pt_today').length;
  const monRows = chipRows('monitor_today');
  const monFiltered = monRows.filter((r) => String(r.status || '') === '过滤').length;
  const trToday = transferTodayRows.value.length;
  const orgToday = chipRows('organize_today').length;
  const failN = chipRows('failed').length;
  return [
    { text: `今日 MP-PT ${ptN} 条`, preset: 'pt_today' },
    { text: monFiltered ? `今日频道监控 ${monRows.length} 条(含过滤 ${monFiltered})` : `今日频道监控 ${monRows.length} 条`, preset: 'monitor_today' },
    { text: `今日网盘转存 ${trToday} 条`, preset: 'transfer_today' },
    { text: `今日 115 整理 ${orgToday} 条`, preset: 'organize_today' },
    // 失败标口径，>0 柔和红显。
    { text: `近7日失败 ${failN} 条`, preset: 'failed', color: failN > 0 ? 'error' : undefined }
  ]
});
const statusOptions = [
  { label: '全部', value: 'all' },
  { label: '已入库', value: '入库' },
  { label: '待验真', value: '待验真' },
  { label: '进行中', value: '已下载' },
  { label: '洗版', value: '洗版' },
  { label: '已删除', value: '已删除' },
  { label: '失败', value: '失败' }
];
// 2.6.41 哥哥定：渠道筛选「主动订阅」改名「TTD搜索」（与首次订阅
// 的主动订阅概念区分，实为 TTD 搜索转存渠道），排 MP-PT 后面；
// value 仍用「主动订阅」内部口径，筛选谓词/快筛预设不变。
// 2.6.44 哥哥拍板：紧凑按钮序 全部|MP搜索|MP-RSS|TTD搜索|
// 频道监控|手动链接|115网盘（手动链接在频道监控后、115 前）；
// MP 历史无触发证据行 display_cat=MP-PT，归 MP搜索/MP-RSS 之外
// 单列匹配（见 filtered catHit），不猜触发方式。
const channelOptions = [
  { label: '全部', value: 'all' },
  { label: 'MP搜索', value: 'MP搜索' },
  { label: 'MP-RSS', value: 'MP-RSS' },
  { label: 'TTD搜索', value: 'TTD搜索' },
  { label: '频道监控', value: '频道监控' },
  { label: '手动链接', value: '手动链接' },
  { label: '115网盘', value: '115网盘' }
];
// 显示分类：后端 source_cat=115（网盘整理/分享整理）归到「115网盘」，所有「主动订阅*」统一归到「主动订阅」
function dispCat(r) {
  return dispRecordCat(r)
}
// 2.6.48 来源选项按渠道联动白名单：TTD搜索只观影/Re0/扣积分
// （扣积分恒末位），MP搜索/MP-RSS 只 PT 站点+多站，频道监控只
// 频道名，手动链接只机器人，115网盘只整理方式/115存量；
// 渠道「全部」隐藏来源行（2.6.49 哥哥定）。防 MP 站点串入 TTD。
function channelSubAllowed(cat, sub) {
  if (!sub || sub === '过滤') return false
  if (cat === 'all') return true
  if (cat === 'TTD搜索') return ['观影', 'Re0', '栖影', '扣积分'].includes(sub)
  if (cat === 'MP搜索' || cat === 'MP-RSS') {
    return !['观影', 'Re0', '栖影', '扣积分', '多来源', '机器人', '频道未知',
      '115存量', '网盘整理', '分享整理', 'TTD', '直转兜底'].includes(sub)
  }
  if (cat === '频道监控') {
    // 栖影转发识别走频道监控，允许「栖影」子来源（Re0 旧排除口径不变）
    return !['观影', 'Re0', '扣积分', '多来源', '多站', '机器人',
      '115存量', '网盘整理', '分享整理'].includes(sub)
  }
  if (cat === '手动链接') return sub === '机器人'
  if (cat === '115网盘') return ['网盘整理', '分享整理', '115存量'].includes(sub)
  return false
}
const channelSubOptions = computed$4(() => {
  const cat = filterChannel.value;
  const subs = new Set();
  // 2.6.49 根因修复：选项须与列表同源——列表筛选走 90 天
  // historyMerged，选项原只扫近 7 天快照 merged，旧站点（彩虹岛/
  // 天空/憨憨等）漏显。历史未拉到时先用快照兜底，拉到自动补全；
  // 白名单只做渠道类别过滤，不写死站名，各渠道同口径。
  const sourceRows = historyMerged.value || merged.value;
  for (const r of sourceRows) {
    const rCat = dispCat(r);
    if ((cat === 'all' || rCat === cat) && dispRecordSub(r)) {
      if ((cat === 'TTD搜索' || cat === 'all') && rCat === 'TTD搜索'
          && Number(r.points) > 0) subs.add('扣积分');
      if (channelSubAllowed(cat, dispRecordSub(r))) {
        subs.add(dispRecordSub(r));
      }
    }
    // 115网盘筛选仍可按整理方式细分（分享整理行来源列已显示最初来源）
    if ((cat === '115网盘' || cat === 'all') && r.organize_method) {
      const orgSub = String(r.organize_method).replace('115/', '');
      if (channelSubAllowed(cat, orgSub)) subs.add(orgSub);
    }
  }
  // 按 MP 站点管理顺序排，只用快照 site_order（2.4.26 F-M4：AppPage 不传 api，/site_order 实时拉取
  // 永远走不到，已删 onMounted 拉取）；不在列表的放最后、字母序兜底
  const order = (props.snapshot && props.snapshot.site_order) || [];
  const rank = new Map(order.map((n, i) => [String(n), i]));
  // 115网盘渠道：网盘整理在前、分享整理在后（不跟字母序）
  if (cat === '115网盘') {
    rank.set('网盘整理', 0);
    rank.set('分享整理', 1);
  }
  const sorted = [...subs].sort((a, b) => {
    // 2.6.40（哥哥定）：来源筛选「扣积分」恒放最后一位。
    if (a === '扣积分') return 1
    if (b === '扣积分') return -1
    const ra = rank.has(a) ? rank.get(a) : 1e9;
    const rb = rank.has(b) ? rank.get(b) : 1e9;
    return ra !== rb ? ra - rb : a.localeCompare(b)
  });
  return [{ label: '全部', value: 'all' }, ...sorted.map((s) => ({ label: s, value: s }))]
});
function setChannel(v) {
  filterChannel.value = v;
  filterChannelSub.value = 'all';
}
// 2.4.26（U-M4）：总表横条键盘可达——Enter/空格切换展开；guard 只放行直接落在横条本身的按键，
// 内层按钮（查看全部等）上的按键不冒泡触发，避免一次按键既点按钮又折叠。点击行为不变（仍整条可点）。
function onRecSummaryKeydown(e) {
  if (e.target !== e.currentTarget) return
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    showFullTable.value = !showFullTable.value;
  }
}
function isTodayRec(r) {
  if (!r || r.is_backfill) return false
  // 2.6.28（#5）：判今日与排序/卡片显示共用 display_at。
  const raw = String(recDisplayAt(r) || '').trim();
  if (!raw) return false
  const todayStr = todayCst();
  if (/T|\+|Z$/.test(raw)) {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return false
    return fmtCstDate(d) === todayStr
  }
  return raw.slice(0, 10) === todayStr
}
const showFullTable = ref$6(false);
const showAllRows = ref$6(false);
const allLimit = ref$6(200);
const filteredLimit = ref$6(120); // 2.4.87：筛选结果超过 120 条可加载更多
const recBoxRef = ref$6(null);
const filterStatus = ref$6('all');
const filterChannel = ref$6('all');
const filterChannelSub = ref$6('all');
const filterPoints = ref$6('all');
const filterToday = ref$6(false);
// 2.6.39 哥哥改定：无手动明细开关，明细显隐完全由双排序口径
// 控制——按最终入库显示各阶段明细，按首次获取只显示最初来源
// 主行；localStorage 恢复口径时明细状态随口径（computed 派生）。
const showStageDetail = computed$4(() => stageDetailForSortMode(sortMode.value));
const chipPreset = ref$6('');
const keyword = ref$6('');
const keywordInput = ref$6('');
function applyKeyword() {
  keyword.value = String(keywordInput.value || '').trim().slice(0, 40);
  // 2.6.45 搜索框在「转存记录」行右侧，表格收起时搜了自动展开看结果
  if (keyword.value) showFullTable.value = true;
}
function clearKeyword() {
  keywordInput.value = '';
  keyword.value = '';
}
function resetFilter() {
  showAllRows.value = false;
  filterStatus.value = 'all';
  filterChannel.value = 'all';
  filterChannelSub.value = 'all';
  filterPoints.value = 'all';
  filterToday.value = false;
  chipPreset.value = '';
  keyword.value = '';
  keywordInput.value = '';
}
function applyChipFilter(preset) {
  resetFilter();      showFullTable.value = true;
  // 2.6.28（#9）：五芯片统一 chipPreset 谓词，明细与数字同源。
  chipPreset.value = preset;
  // 今日 115 整理快筛要看阶段行：切到按最终入库（明细随口径显示）
  if (preset === 'organize_today') sortMode.value = 'final';
  filteredLimit.value = 100000;
  // 自动滚到转存记录表格（等展开渲染完）
  nextTick(() => {
    nextTick(() => {
      try {
        const el = recBoxRef.value;
        if (el && typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } catch (e) {}
    });
  });
}
const isFiltered = computed$4(
  () => filterStatus.value !== 'all' || filterChannel.value !== 'all' || filterChannelSub.value !== 'all' || filterPoints.value !== 'all' || filterToday.value || !!chipPreset.value || !!keyword.value
);
const filtered = computed$4(() => {
  const st = filterStatus.value;
  const ch = filterChannel.value;
  const chSub = filterChannelSub.value;
  const ptsF = filterPoints.value;
  const todayOnly = filterToday.value;
  const kw = keyword.value.toLowerCase();
  const sourceRows = ((showAllRows.value || isFiltered.value) && historyMerged.value)
    ? historyMerged.value : merged.value;
  const fKeys = finalStageKeys(sourceRows);
  return sourceRows.filter((r) => {
    // 2.6.28（#9）：快筛明细与芯片数字同一谓词。
    if (chipPreset.value) {
      if (!chipPredicate(chipPreset.value, r, fKeys)) return false
      if (kw) {
        const hay = ['title', 'reason', 'error_msg', 'eps', 'source'].map((k) => String(r[k] || '')).join(' ').toLowerCase();
        if (!hay.includes(kw)) return false
      }
      return true
    }
    const s = String(r.status || '');
    const stDisp = normStatusText(r.status, r);
    if (st === '入库') {
      if (!stDisp.startsWith('已入库') && !stDisp.startsWith('已洗版') && !['已入库', '洗版入库', '已洗版'].includes(s)) return false
    } else if (st === '待验真') {
      if (!['待 Emby 验真', '已整理·待确认', '入库告警', '转存待整理', '整理超时'].includes(stDisp)) return false
    } else if (st === '已下载') {
      if (!['已下载', '下载中', '洗版下载中', '离线下载中', '转存待整理', '已转存'].includes(stDisp) && !['已下载', '下载中', '已转存'].includes(s)) return false
    } else if (st === '失败') {
      // 2.6.48：失败筛选含下载/整理失败与 ignored/unrecognized
      // 终态（默认隐藏，筛选时可见）。
      if (!r.is_failed && !['下载失败', '整理失败', '分享失败',
        'ignored', 'unrecognized'].includes(s)) return false
    } else if (st === '已删除') {
      if (s !== '已删除' && stDisp !== '主动删除') return false
    } else if (st === '洗版') {
      if (!stDisp.startsWith('已洗版') && stDisp !== '洗版下载中' && !['洗版入库', '已洗版'].includes(s) && !r.pack_note) return false
    }
    // 2.6.26 五视图：转存记录（近7日）与筛选默认隐藏中间阶段；
    // 查看全部或筛选开启「显示各阶段明细」才展开全部阶段行。
    const stagesVisible = showStageDetail.value; // 2.6.39 明细完全由口径控制，查看全部不再单独展开阶段
    if (!stagesVisible) {
      if (r.stage_hidden_default || isDuplicateIntermediate(r, fKeys)) return false
      if (st === 'all' && ch === 'all' && !chipPreset.value && isOrganizeRow(r) && !isSubscribedLibraryRecord(r)) return false
      if (st === 'all' && ch === 'all' && !chipPreset.value && String(r.status || '') === '过滤') return false
    }
    // 2.6.48 终态（已删除/失败/ignored/unrecognized）默认隐藏：
    // 无任何筛选且未查看全部时不进总表；状态/渠道/来源/关键词
    // 等任一筛选开启或查看全部时可见（已删除/失败走状态筛选）。
    const terminalStatus = ['已删除', '主动删除', '下载失败',
      '整理失败', '分享失败', 'ignored', 'unrecognized']
      .includes(String(r.final_status || s));
    if (terminalStatus && st === 'all' && ch === 'all'
        && chSub === 'all' && ptsF === 'all' && !todayOnly
        && !kw && !chipPreset.value && !showAllRows.value) {
      return false
    }
    if (ch !== 'all') {
      const orgSub = String(r.organize_method || '').replace('115/', '');
      // 渠道按最初来源匹配；选「115网盘」同时匹配含 115 整理/分享STRM 阶段的记录
      const catHit = dispCat(r) === ch || (ch === '115网盘' && (isOrganizeRow(r) || !!stageLabel(r)));
      if (!catHit) return false
      if (ch === 'TTD搜索' && chSub === '扣积分') {
        if (!(Number(r.points) > 0)) return false
      } else if (chSub !== 'all' && dispRecordSub(r) !== chSub && orgSub !== chSub) return false
    } else if (chSub !== 'all') {
      // 2.6.48 全部渠道下来源筛选同样生效（全部显全部来源）。
      const orgSub = String(r.organize_method || '').replace('115/', '');
      if (chSub === '扣积分') {
        if (!(Number(r.points) > 0)) return false
      } else if (dispRecordSub(r) !== chSub && orgSub !== chSub) return false
    }
    if (todayOnly && !isTodayRec(r)) return false
    if (ptsF === 'paid') {
      const p = r.points;
      if (p === null || p === undefined || Number(p) <= 0) return false
    }
    if (kw) {
      const hay = ['title', 'reason', 'error_msg', 'eps', 'source'].map((k) => String(r[k] || '')).join(' ').toLowerCase();
      if (!hay.includes(kw)) return false
    }
    return true
  })
});
// 2.4.87：近 7 日 = 今天往前 6 天（原 -7 实际含 8 天）；
const recentRows = computed$4(() => {
  const cutoffStr = cstDateOffset(-6);
  const d7 = filtered.value.filter((r) => String(r.at_raw || '').slice(0, 10) >= cutoffStr);
  return { rows: (d7.length ? d7 : filtered.value.slice(0, 80)).slice(0, 200),
           fallback: !d7.length }
});
watch$3([filterStatus, filterChannel, filterChannelSub, filterPoints,
       filterToday, chipPreset, keyword],
      () => { if (!chipPreset.value) filteredLimit.value = 120; });
watch$3([showAllRows, isFiltered], ([all, filteredNow]) => {
  if (all || filteredNow) loadHistoryRows();
});
// 2.6.37：查看全部/筛选态下快照刷新（generated_at 变化）
// 自动重拉历史行，partial 残缺结果随缓存就绪被全量替换。
watch$3(() => props.snapshot.generated_at, () => {
  if (showAllRows.value || isFiltered.value) loadHistoryRows();
});
const displayRows = computed$4(() => {
  const showStages = showStageDetail.value;
  const rows = showAllRows.value ? filtered.value.slice(0, allLimit.value)
    : isFiltered.value ? filtered.value.slice(0, filteredLimit.value)
    : recentRows.value.rows;
  const mapped = rows.map((r) => {
    if (!showStages && r.final_status) {
      // 默认只显示最初来源那条 + 最终状态
      return { ...r, status: r.final_status, storage_stage: r.final_storage_stage || r.storage_stage }
    }
    if (showStages && r.organize_method && r.stage_hidden_default) {
      // 2.6.28 收口：总表来源只显纯最初来源，不拼「→STRM」箭头尾巴；
      // 子阶段在悬停（整理方式）可见。
      const orig = originLabel(r);
      const parts = splitSource(orig, '', '');
      return { ...r, source_cat: parts.cat, source_sub: parts.sub }
    }
    return r
  });
  // 2.6.40 明细平排：全部行按当前口径时间（=左侧显示时间）严格
  // 倒序，阶段行按各自入库时间落位（helpers sortStageDetailRows）。
  return showStages ? sortStageDetailRows(mapped, sortMode.value) : mapped
});
// 2.4.26（F-S5）：总表行级派生字段一次算好（画质/悬浮窗/状态样式/来源色），模板不再每格反复调同一函数；
// computed 派生，响应性不变；RecItemCard 仍用原始 rec（卡片内各算一次，不重复）。
const tableRows = computed$4(() => displayRows.value.map((r) => {
  const colors = sourceColors(dispRecordCat(r), dispRecordSub(r));
  const stText = normStatusText(r.status, r);
  return {
    ...r,
    _qual: recQual(r),
    _qualTip: recQualTip(r),
    _timeTip: recTimeTip(r),
    _statusText: stText,
    _statusStyle: statusBadgeStyle(stText, !!r.is_failed),
    _catColor: colors.catColor,
    _subColor: colors.subColor,
    _epsFull: normRecEps(r, movieSids.value, movieTitles.value),
    _epsTitle: epsTitleWithCount(r, movieSids.value, movieTitles.value),
    // 2.6.25（哥哥定）：共X集放具体集数前面（如 共2集 · S01E165,E166），共X集标亮、具体集数暗色，同行不单独起行。
    _epsCount: countEps(normRecEps(r, movieSids.value, movieTitles.value)),
    _epsDetail: shortEps(normRecEps(r, movieSids.value, movieTitles.value)),
    // 2.6.28（#8）：原因与状态词相同时隐藏（不重复两遍主动删除）。
    _reasonDisp: (() => {
      const full = String(r.reason || r.error_msg || '');
      return (full.trim() === stText || shortReason(full) === stText) ? '' : full
    })()
  }
}));
function recKey(r) {
  return `${r.channel}|${r.title}|${r.eps}|${r.at_raw}|${r.status}|${r.source}|${r.id || ''}`
}
// 2.4.38：画质格/悬浮窗统一走 helpers qualAndTip（与 ShowDetail 同口径）。
function recQual(r) { return qualAndTip(r).qual }
function recQualTip(r) { return qualAndTip(r).tip }

const RecItemCard = defineComponent$2({
  props: {
    rec: { type: Object, required: true },
    movieSids: { type: Object, required: true },
    movieTitles: { type: Object, required: true },
    onShow: { type: Function },
    sortMode: { type: String, default: 'first' }
  },
  setup(props2) {
    return () => {
      const r = props2.rec;
      const isCloud = r.channel === 'cloud';
      const isFail = !!r.is_failed;
      const rTitle = String(r.title || '未知剧集');
      const rPoster = String(r.poster || '');
      const stDisp = normStatusText(r.status, r);
      const [stFg0] = statusBadgeStyle(stDisp, isFail);
      const stFg = r.status_dim ? 'var(--mpt-text-3)' : stFg0;
      const srcParts = { cat: dispRecordCat(r), sub: dispRecordSub(r) };
      const { catColor: srcCatFg, subColor: srcSubFg } = sourceColors(srcParts.cat, srcParts.sub);
      const epFull = normRecEps(r, props2.movieSids, props2.movieTitles);
      const epDisp = shortEps(epFull, 40);
      // 2.4.21：卡片第三行的画质同样默认不显示 WEB-DL（与表格格子同一规则）。
      const qualText = stripWebDl(qualityWithTags(r));
      const reasonFull0 = String(r.reason || r.error_msg || '').trim();
      // 2.6.28（#8）：副行与状态词相同（如两遍主动删除）直接隐藏。
      const reasonFull = (reasonFull0 === stDisp || shortReason(reasonFull0) === stDisp) ? '' : reasonFull0;
      const reason = reasonFull ? shortReason(reasonFull) : '';
      // 2.4.21：已下载超 24 小时未整理的 warn，金色显示（优先于原因）。
      const warnText = String(r.warn || '').trim();
      const hoverTip = String(r.error_msg || r.torrent_name || r.size || r.source || '');
      const pts = r.points;
      const cardBd = isFail ? '1px solid rgba(248,113,113,0.35)' : '1px solid var(--mpt-w-007)';
      const cardBl = isFail ? '3px solid rgba(248,113,113,0.75)' : '3px solid var(--mpt-w-014)';
      const cardBg = isFail ? 'rgba(248,113,113,0.06)' : 'var(--mpt-w-0025)';
      const clickable = r.sid !== null && r.sid !== undefined;
      const go = () => {
        if (clickable) props2.onShow?.(r.sid);
      };
      // 2.6.25（哥哥定）：共X集放具体集数前面（如 共2集 · S01E165,E166），共X集标亮、具体集数暗色，同行不单独起行。
      const epTotal = countEps(epFull);
      const midSpans = [];
      const epTipTxt = epTotal > 0 ? `${epFull}（共 ${epTotal} 集）` : epFull;
      midSpans.push(
        h$2('span', { style: 'font-size: 12.5px; white-space: nowrap;' }, [
          epTotal > 1 ? h$2('span', { style: 'font-weight: 600; color: var(--mpt-text-2c);' }, `共${epTotal}集 · `) : null,
          h$2('span', { style: epTotal >= 1 ? 'color: var(--mpt-text-3);' : 'font-weight: 600; color: var(--mpt-text-2c);' }, epDisp),
          epTipTxt ? h$2(resolveComponent$1('v-tooltip'), { activator: 'parent', location: 'top', openDelay: 120, maxWidth: 480 }, {
            default: () => [h$2('div', { style: 'padding: 4px 2px; font-size: 10px; line-height: 1.7; white-space: normal; word-break: break-word; overflow-wrap: anywhere;' }, epTipTxt)]
          }) : null
        ])
      );
      // 第三行：渠道/来源后面接画质 · 体积 · 积分。
      const tailSpans = [];
      if (qualText) {
        tailSpans.push(h$2('span', { style: 'font-size: 12px; color: var(--mpt-text-3); white-space: nowrap;' }, qualText));
      }
      if (r.size) {
        tailSpans.push(h$2('span', { style: 'font-size: 12px; color: var(--mpt-text-3); white-space: nowrap;' }, r.size));
      }
      if (isCloud && pts !== null && pts !== undefined) {
        const ptsTxt = Number(pts) === 0 ? '0 分' : `${pts} 分`;
        tailSpans.push(
          h$2('span', { style: `font-size: 12px; font-weight: 600; white-space: nowrap; color: ${Number(pts) ? 'var(--mpt-gold)' : 'var(--mpt-text-3)'};` }, ptsTxt)
        );
      }
      return h$2(
        'div',
        {
          class: 'rounded-lg pa-3 mb-2',
          style: `width: 100%; min-height: 96px; display: flex; flex-direction: column; justify-content: center; background: ${cardBg}; border: ${cardBd}; border-left: ${cardBl};`
        },
        [
          h$2('div', { style: 'display: flex; align-items: center; gap: 12px; width: 100%;' }, [
            h$2(
              'div',
              {
                style: `width: 44px; min-width: 44px; aspect-ratio: 2 / 3; border-radius: 6px; overflow: hidden; background: var(--mpt-w-006);${clickable ? ' cursor: pointer;' : ''}`,
                onClick: go
              },
              [
                rPoster ? h$2('img', { src: rPoster, loading: 'lazy', decoding: 'async', onError: (e) => { e.target.style.display = 'none'; }, style: 'width: 100%; height: 100%; object-fit: cover; display: block;' }) : h$2('div', { class: 'd-flex align-center justify-center text-subtitle-1 font-weight-bold text-medium-emphasis', style: 'width: 100%; height: 100%;' }, rTitle.slice(0, 1) || '?')
              ]
            ),
            h$2('div', { style: 'flex: 1; min-width: 0;' }, [
              h$2('div', { class: 'd-flex align-center justify-space-between ga-2' }, [
                h$2(
                  'div',
                  {
                    // 2.4.47（老板 19:28）：只有点击海报才跳详情，标题点击不跳；统一 120ms 紧凑悬浮窗替代慢原生 title。
                    style: 'font-size: 14px; font-weight: 600; color: var(--mpt-text-1); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; min-width: 0;'
                  },
                  [
                    h$2('span', null, [
                      `《${rTitle}》`,
                      hoverTip ? h$2(resolveComponent$1('v-tooltip'), { activator: 'parent', location: 'top', openDelay: 120, maxWidth: 480 }, {
                        default: () => [h$2('div', { style: 'padding: 4px 2px; min-width: 200px; font-size: 10px; line-height: 1.7; white-space: normal; word-break: break-word; overflow-wrap: anywhere; overflow-wrap: anywhere;' }, hoverTip)]
                      }) : null
                    ])
                  ]
                ),
                h$2('div', { class: 'd-flex align-center flex-shrink-0' }, [
                  // 2.4.46：已入库理由不直写，悬浮窗只挂状态文字 span 本身（activator=parent），
                  // 子节点为 VNode 数组（文字 + tooltip），不用 TEXT patchFlag（h() 默认 patchFlag 0）。
                  h$2('span', { style: `font-size: 12px; font-weight: ${r.status_dim ? '400' : '600'}; color: ${stFg}; white-space: nowrap;` }, [
                    stDisp,
                    h$2(resolveComponent$1('v-tooltip'), { activator: 'parent', location: 'top', maxWidth: 480 }, {
                      default: () => [h$2('div', { style: 'padding: 4px 2px; min-width: 240px; white-space: normal; word-break: break-word; overflow-wrap: anywhere;' }, recTimeTip(r).map((row) =>
                        h$2('div', { style: 'display: flex; gap: 8px; font-size: 10px; line-height: 1.7;' }, [
                          h$2('span', { style: 'color: var(--mpt-text-3); flex-shrink: 0;' }, row.label),
                          h$2('span', { style: (row.tone === 'warn' ? 'color: var(--mpt-orange);' : 'color: var(--mpt-text-1);') + ' min-width: 0; white-space: normal; word-break: break-word; overflow-wrap: anywhere;' }, row.value)
                        ])
                      ))]
                    })
                  ])
                ])
              ]),
              h$2('div', { class: 'd-flex align-center justify-space-between ga-2 mt-1' }, [
                h$2('div', { class: 'd-flex flex-wrap align-center ga-1', style: 'flex: 1; min-width: 0;' }, midSpans),
                h$2(
                  'span',
                  {
                    class: isFail ? 'text-caption text-error text-right flex-shrink-0' : 'text-caption text-medium-emphasis text-right flex-shrink-0',
                    style: `white-space: nowrap; overflow: hidden; text-overflow: ellipsis; width: 42%; flex-shrink: 0; text-align: right;${warnText ? ' color: var(--mpt-gold); font-weight: 600;' : (stDisp.startsWith('已入库') && r.pack_note ? ' color: var(--mpt-purple-2);' : '')}`
                  },
                  (() => {
                    const rDisp = warnText || (stDisp.startsWith('已入库') ? String(r.pack_note || '') : reason) || '';
                    const rTip = stDisp.startsWith('已入库') ? (warnText || String(r.pack_note || '')) : (warnText || reasonFull);
                    return [
                      rDisp,
                      rTip ? h$2(resolveComponent$1('v-tooltip'), { activator: 'parent', location: 'top', openDelay: 120, maxWidth: 480 }, {
                        default: () => [h$2('div', { style: 'padding: 4px 2px; font-size: 10px; line-height: 1.7; white-space: normal; word-break: break-word; overflow-wrap: anywhere;' }, rTip)]
                      }) : null
                    ]
                  })()
                )
              ]),
              h$2('div', { class: 'd-flex flex-wrap align-center justify-space-between text-caption mt-1 ga-2' }, [
                h$2(
                  'div',
                  {
                    class: 'd-flex flex-wrap align-center ga-1',
                    style: 'opacity: 0.9; font-weight: 500; min-width: 0; flex: 1; overflow: hidden;'
                  },
                  [
                    h$2('span', { style: `color: ${srcCatFg}; white-space: nowrap;` }, dispSourceCat(srcParts.cat)),
                    srcParts.sub ? h$2('span', { style: `color: ${srcSubFg}; font-weight: ${String(srcParts.sub || '').includes('Re0') ? '600' : '400'}; white-space: nowrap;` }, `/${srcParts.sub}`) : null,
                    tailSpans.length ? h$2('span', { style: 'color: var(--mpt-text-4); white-space: nowrap;' }, '·') : null,
                    // 2.4.22：悬浮窗只在滑到画质/体积/积分文字本身时触发——
                    // tailSpans 与 v-tooltip 包在同一个 span 里，activator="parent"
                    // 挂在这个 span 上，不挂整个 div；滑到来源文字上不触发。
                    // 2.4.21：画质/体积/积分悬浮详情（与 GapfillCard 悬浮窗同一做法；
                    // 原生 title 气泡调不了字号颜色，不用）。
                    tailSpans.length ? h$2('span', { style: 'display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;' }, [
                      ...tailSpans,
                      h$2(resolveComponent$1('v-tooltip'), { activator: 'parent', location: 'top', maxWidth: 480 }, {
                        default: () => [h$2('div', { style: 'padding: 4px 2px; min-width: 240px; white-space: normal; word-break: break-word; overflow-wrap: anywhere;' }, recQualTip(r).map((row) =>
                          h$2('div', { style: 'display: flex; gap: 8px; font-size: 10px; line-height: 1.7;' }, [
                            h$2('span', { style: 'color: var(--mpt-text-3); flex-shrink: 0;' }, row.label),
                            h$2('span', { style: (row.tone === 'gold' ? 'color: var(--mpt-gold); font-weight: 600;' : 'color: var(--mpt-text-1);') + ' min-width: 0; white-space: normal; word-break: break-word; overflow-wrap: anywhere;' }, row.value)
                          ])
                        ))]
                      })
                    ]) : null,
                  ]
                ),
                h$2('span', { class: 'text-no-wrap flex-shrink-0', style: 'color: var(--mpt-text-4);' }, recModeText(r, props2.sortMode))
              ])
            ])
          ])
        ]
      )
    }
  }
});

return (_ctx, _cache) => {
  const _component_v_icon = _resolveComponent$4("v-icon");
  const _component_v_spacer = _resolveComponent$4("v-spacer");
  const _component_v_card_title = _resolveComponent$4("v-card-title");
  const _component_v_chip = _resolveComponent$4("v-chip");
  const _component_v_col = _resolveComponent$4("v-col");
  const _component_v_row = _resolveComponent$4("v-row");
  const _component_v_btn = _resolveComponent$4("v-btn");
  const _component_v_alert = _resolveComponent$4("v-alert");
  const _component_v_text_field = _resolveComponent$4("v-text-field");
  const _component_v_tooltip = _resolveComponent$4("v-tooltip");
  const _component_v_table = _resolveComponent$4("v-table");
  const _component_v_card_text = _resolveComponent$4("v-card-text");
  const _component_v_card = _resolveComponent$4("v-card");

  return (_openBlock$6(), _createBlock$6(_component_v_card, { class: "mb-4 plugin-card" }, {
    default: _withCtx$4(() => [
      _createVNode$4(_component_v_card_title, { class: "d-flex align-center flex-wrap ga-2" }, {
        default: _withCtx$4(() => [
          _createVNode$4(_component_v_icon, {
            size: "18",
            class: "mr-2 card-title-icon"
          }, {
            default: _withCtx$4(() => [...(_cache[13] || (_cache[13] = [
              _createTextVNode$4("mdi-swap-horizontal-bold", -1)
            ]))]),
            _: 1
          }),
          _cache[14] || (_cache[14] = _createElementVNode$4("span", { class: "card-title-text" }, "转存与下载记录", -1)),
          _createVNode$4(_component_v_spacer),
          _createElementVNode$4("div", _hoisted_1$4, [
            _createElementVNode$4("button", {
              type: "button",
              class: _normalizeClass$4({ active: sortMode.value === 'first' }),
              "aria-pressed": sortMode.value === 'first',
              title: "按第一次下载提交 / 网盘转存时间倒序，时间线稳定不乱跳",
              onClick: _cache[0] || (_cache[0] = $event => (sortMode.value = 'first'))
            }, "按首次获取", 10, _hoisted_2$4),
            _createElementVNode$4("button", {
              type: "button",
              class: _normalizeClass$4({ active: sortMode.value === 'final' }),
              "aria-pressed": sortMode.value === 'final',
              title: "按最终入库 / 最新整理完成时间倒序，盯刚入库或刚转完 STRM 的记录",
              onClick: _cache[1] || (_cache[1] = $event => (sortMode.value = 'final'))
            }, "按最终入库", 10, _hoisted_3$4)
          ])
        ]),
        _: 1
      }),
      _createVNode$4(_component_v_card_text, null, {
        default: _withCtx$4(() => [
          _createElementVNode$4("div", _hoisted_4$4, [
            _cache[15] || (_cache[15] = _createElementVNode$4("span", { class: "text-caption text-medium-emphasis" }, "今日动态快筛（点击即筛选明细）：", -1)),
            _createElementVNode$4("div", _hoisted_5$4, [
              (_openBlock$6(true), _createElementBlock$4(_Fragment$4, null, _renderList$4(topChips.value, (c) => {
                return (_openBlock$6(), _createBlock$6(_component_v_chip, {
                  key: c.text,
                  size: "small",
                  variant: "outlined",
                  color: c.color,
                  style: {"cursor":"pointer"},
                  title: `点此筛选：${c.text}`,
                  onClick: $event => (applyChipFilter(c.preset))
                }, {
                  default: _withCtx$4(() => [
                    _createTextVNode$4(_toDisplayString$4(c.text), 1)
                  ]),
                  _: 2
                }, 1032, ["color", "title", "onClick"]))
              }), 128))
            ])
          ]),
          (preview.value.length)
            ? (_openBlock$6(), _createBlock$6(_component_v_row, { key: 0 }, {
                default: _withCtx$4(() => [
                  _createVNode$4(_component_v_col, {
                    cols: "12",
                    md: rightItems.value.length ? 6 : 12
                  }, {
                    default: _withCtx$4(() => [
                      _createElementVNode$4("div", _hoisted_6$4, [
                        _createElementVNode$4("div", _hoisted_7$4, [
                          _createVNode$4(_component_v_icon, {
                            size: "small",
                            style: {"color":"var(--mpt-blue)"}
                          }, {
                            default: _withCtx$4(() => [...(_cache[16] || (_cache[16] = [
                              _createTextVNode$4("mdi-history", -1)
                            ]))]),
                            _: 1
                          }),
                          _cache[17] || (_cache[17] = _createElementVNode$4("span", { style: {"font-size":"14px","font-weight":"700"} }, "最新记录", -1))
                        ]),
                        _createVNode$4(_component_v_chip, {
                          size: "x-small",
                          variant: "tonal"
                        }, {
                          default: _withCtx$4(() => [
                            _createTextVNode$4(_toDisplayString$4(latestAll.value.length >= 20 ? `今日 ${latestAll.value.length} 条` : `今日 ${latestAll.value.length} 条 · 共展 ${preview.value.length} 条`), 1)
                          ]),
                          _: 1
                        })
                      ]),
                      (_openBlock$6(true), _createElementBlock$4(_Fragment$4, null, _renderList$4(leftItems.value, (r) => {
                        return (_openBlock$6(), _createElementBlock$4("div", {
                          key: recKey(r)
                        }, [
                          _createVNode$4(_unref$2(RecItemCard), {
                            rec: r,
                            "movie-sids": movieSids.value,
                            "movie-titles": movieTitles.value,
                            "on-show": __props.onShow,
                            "sort-mode": sortMode.value
                          }, null, 8, ["rec", "movie-sids", "movie-titles", "on-show", "sort-mode"])
                        ]))
                      }), 128))
                    ]),
                    _: 1
                  }, 8, ["md"]),
                  (rightItems.value.length)
                    ? (_openBlock$6(), _createBlock$6(_component_v_col, {
                        key: 0,
                        cols: "12",
                        md: "6"
                      }, {
                        default: _withCtx$4(() => [
                          _createElementVNode$4("div", _hoisted_8$4, [
                            _createElementVNode$4("div", _hoisted_9$4, [
                              _createVNode$4(_component_v_icon, {
                                size: "small",
                                style: {"color":"var(--mpt-purple)"}
                              }, {
                                default: _withCtx$4(() => [...(_cache[18] || (_cache[18] = [
                                  _createTextVNode$4("mdi-history", -1)
                                ]))]),
                                _: 1
                              }),
                              _cache[19] || (_cache[19] = _createElementVNode$4("span", { style: {"font-size":"14px","font-weight":"700"} }, [
                                _createElementVNode$4("span", { class: "mpt-latest-t1" }, "最新记录（续）"),
                                _createElementVNode$4("span", { class: "mpt-latest-t2" }, "最新记录 2/2")
                              ], -1))
                            ]),
                            _createVNode$4(_component_v_chip, {
                              size: "x-small",
                              variant: "tonal"
                            }, {
                              default: _withCtx$4(() => [
                                _createTextVNode$4("最新记录第 " + _toDisplayString$4(splitIdx.value + 1) + "–" + _toDisplayString$4(preview.value.length) + " 条", 1)
                              ]),
                              _: 1
                            })
                          ]),
                          (_openBlock$6(true), _createElementBlock$4(_Fragment$4, null, _renderList$4(rightItems.value, (r) => {
                            return (_openBlock$6(), _createElementBlock$4("div", {
                              key: recKey(r)
                            }, [
                              _createVNode$4(_unref$2(RecItemCard), {
                                rec: r,
                                "movie-sids": movieSids.value,
                                "movie-titles": movieTitles.value,
                                "on-show": __props.onShow,
                                "sort-mode": sortMode.value
                              }, null, 8, ["rec", "movie-sids", "movie-titles", "on-show", "sort-mode"])
                            ]))
                          }), 128))
                        ]),
                        _: 1
                      }))
                    : _createCommentVNode$4("", true)
                ]),
                _: 1
              }))
            : _createCommentVNode$4("", true),
          (latestAll.value.length > 20)
            ? (_openBlock$6(), _createElementBlock$4("div", _hoisted_10$4, [
                _createVNode$4(_component_v_btn, {
                  size: "small",
                  variant: "tonal",
                  color: "primary",
                  onClick: _cache[2] || (_cache[2] = $event => (latestExpanded.value = !latestExpanded.value))
                }, {
                  default: _withCtx$4(() => [
                    _createTextVNode$4(_toDisplayString$4(latestExpanded.value ? '收起当日记录' : `展开当日剩余 ${latestAll.value.length - 20} 条`), 1)
                  ]),
                  _: 1
                })
              ]))
            : _createCommentVNode$4("", true),
          (!preview.value.length)
            ? (_openBlock$6(), _createBlock$6(_component_v_alert, {
                key: 2,
                type: "info",
                variant: "tonal",
                density: "compact"
              }, {
                default: _withCtx$4(() => [...(_cache[20] || (_cache[20] = [
                  _createTextVNode$4("暂无转存或下载记录（快照范围内无最新记录）。", -1)
                ]))]),
                _: 1
              }))
            : _createCommentVNode$4("", true),
          _createElementVNode$4("div", {
            ref_key: "recBoxRef",
            ref: recBoxRef,
            class: "rec-table-box"
          }, [
            _createElementVNode$4("div", {
              class: "rec-table-summary",
              role: "button",
              tabindex: "0",
              style: _normalizeStyle$3(showFullTable.value ? { 'border-bottom': '1px solid var(--mpt-w-007)' } : undefined),
              onClick: _cache[10] || (_cache[10] = $event => (showFullTable.value = !showFullTable.value)),
              onKeydown: onRecSummaryKeydown
            }, [
              _createElementVNode$4("div", _hoisted_11$3, [
                _createElementVNode$4("span", _hoisted_12$3, _toDisplayString$4(showFullTable.value ? '▾ 转存记录' : '▸ 转存记录'), 1),
                _createElementVNode$4("span", _hoisted_13$3, _toDisplayString$4(isFiltered.value ? `（已筛 ${filtered.value.length} 条，显示 ${displayRows.value.length} 条 / 共 ${mergedTotal.value} 条）` : (showAllRows.value ? `（显示 ${displayRows.value.length} / 共 ${mergedTotal.value} 条）` : (recentRows.value.fallback ? `（近 7 日无记录，显示最近 ${displayRows.value.length} 条 / 共 ${filtered.value.length} 条）` : `（显示近 7 日 ${displayRows.value.length} 条 / 共 ${filtered.value.length} 条）`))), 1),
                (!isFiltered.value && !showAllRows.value && merged.value.length > displayRows.value.length)
                  ? (_openBlock$6(), _createBlock$6(_component_v_btn, {
                      key: 0,
                      size: "x-small",
                      variant: "text",
                      color: "primary",
                      style: {"margin-left":"8px","min-height":"32px","padding":"0 10px"},
                      onClick: _cache[3] || (_cache[3] = _withModifiers$2($event => {showAllRows.value = true; allLimit.value = 200;}, ["stop"]))
                    }, {
                      default: _withCtx$4(() => [...(_cache[21] || (_cache[21] = [
                        _createTextVNode$4("查看全部", -1)
                      ]))]),
                      _: 1
                    }))
                  : _createCommentVNode$4("", true),
                (showAllRows.value)
                  ? (_openBlock$6(), _createBlock$6(_component_v_btn, {
                      key: 1,
                      size: "x-small",
                      variant: "text",
                      style: {"margin-left":"8px","min-height":"32px","padding":"0 10px"},
                      onClick: _cache[4] || (_cache[4] = _withModifiers$2($event => {showAllRows.value = false; allLimit.value = 200;}, ["stop"]))
                    }, {
                      default: _withCtx$4(() => [...(_cache[22] || (_cache[22] = [
                        _createTextVNode$4("仅近7日", -1)
                      ]))]),
                      _: 1
                    }))
                  : _createCommentVNode$4("", true),
                (isFiltered.value && !showAllRows.value && displayRows.value.length < filtered.value.length)
                  ? (_openBlock$6(), _createBlock$6(_component_v_btn, {
                      key: 2,
                      size: "x-small",
                      variant: "text",
                      color: "primary",
                      style: {"margin-left":"8px","min-height":"32px","padding":"0 10px"},
                      onClick: _cache[5] || (_cache[5] = _withModifiers$2($event => (filteredLimit.value += 120), ["stop"]))
                    }, {
                      default: _withCtx$4(() => [...(_cache[23] || (_cache[23] = [
                        _createTextVNode$4("加载更多", -1)
                      ]))]),
                      _: 1
                    }))
                  : _createCommentVNode$4("", true),
                (showAllRows.value && displayRows.value.length < filtered.value.length)
                  ? (_openBlock$6(), _createBlock$6(_component_v_btn, {
                      key: 3,
                      size: "x-small",
                      variant: "text",
                      color: "primary",
                      style: {"margin-left":"8px","min-height":"32px","padding":"0 10px"},
                      onClick: _cache[6] || (_cache[6] = _withModifiers$2($event => (allLimit.value += 200), ["stop"]))
                    }, {
                      default: _withCtx$4(() => [...(_cache[24] || (_cache[24] = [
                        _createTextVNode$4("加载更多", -1)
                      ]))]),
                      _: 1
                    }))
                  : _createCommentVNode$4("", true)
              ]),
              _createElementVNode$4("div", {
                class: "d-flex align-center",
                style: {"flex":"0 0 auto","margin-left":"auto","gap":"10px","cursor":"default"},
                onClick: _cache[8] || (_cache[8] = _withModifiers$2(() => {}, ["stop"])),
                onKeydown: _cache[9] || (_cache[9] = _withModifiers$2(() => {}, ["stop"]))
              }, [
                _createVNode$4(_component_v_text_field, {
                  modelValue: keywordInput.value,
                  "onUpdate:modelValue": _cache[7] || (_cache[7] = $event => ((keywordInput).value = $event)),
                  class: "rec-search",
                  placeholder: "搜索剧名/原因(回车)",
                  density: "compact",
                  variant: "outlined",
                  clearable: "",
                  "hide-details": "",
                  "prepend-inner-icon": "mdi-magnify",
                  onKeyup: _withKeys$1(applyKeyword, ["enter"]),
                  onChange: applyKeyword,
                  "onClick:clear": clearKeyword
                }, null, 8, ["modelValue"]),
                _createVNode$4(_component_v_chip, {
                  size: "small",
                  variant: "tonal",
                  style: {"flex":"0 0 auto"}
                }, {
                  default: _withCtx$4(() => [
                    _createTextVNode$4(_toDisplayString$4(hint.value), 1)
                  ]),
                  _: 1
                })
              ], 32)
            ], 36),
            (showFullTable.value)
              ? (_openBlock$6(), _createElementBlock$4(_Fragment$4, { key: 0 }, [
                  (_openBlock$6(), _createElementBlock$4("div", {
                    key: 'fbar-' + filterChannel.value,
                    style: {"width":"100%"}
                  }, [
                    _createElementVNode$4("div", _hoisted_14$3, [
                      _cache[27] || (_cache[27] = _createElementVNode$4("span", { class: "text-caption text-medium-emphasis" }, "状态：", -1)),
                      (_openBlock$6(), _createElementBlock$4(_Fragment$4, null, _renderList$4(statusOptions, (o) => {
                        return _createVNode$4(_component_v_btn, {
                          key: o.value,
                          size: "small",
                          class: _normalizeClass$4('rec-filter-btn' + (o.value === 'all' ? ' rec-filter-all' : '')),
                          variant: filterStatus.value === o.value ? 'elevated' : 'outlined',
                          color: filterStatus.value === o.value ? 'primary' : undefined,
                          style: _normalizeStyle$3(filterStatus.value === o.value ? _unref$2(SEL_ON_STYLE) : undefined),
                          onClick: $event => (filterStatus.value = o.value)
                        }, {
                          default: _withCtx$4(() => [
                            _createTextVNode$4(_toDisplayString$4(o.label), 1)
                          ]),
                          _: 2
                        }, 1032, ["class", "variant", "color", "style", "onClick"])
                      }), 64)),
                      _cache[28] || (_cache[28] = _createElementVNode$4("span", { class: "text-caption text-medium-emphasis ml-2" }, "渠道：", -1)),
                      (_openBlock$6(), _createElementBlock$4(_Fragment$4, null, _renderList$4(channelOptions, (o) => {
                        return _createVNode$4(_component_v_btn, {
                          key: o.value,
                          size: "small",
                          class: _normalizeClass$4('rec-filter-btn' + (o.value === 'all' ? ' rec-filter-all' : '')),
                          variant: filterChannel.value === o.value ? 'elevated' : 'outlined',
                          color: filterChannel.value === o.value ? 'primary' : undefined,
                          style: _normalizeStyle$3(filterChannel.value === o.value ? _unref$2(SEL_ON_STYLE) : undefined),
                          onClick: $event => (setChannel(o.value))
                        }, {
                          default: _withCtx$4(() => [
                            _createTextVNode$4(_toDisplayString$4(o.label), 1)
                          ]),
                          _: 2
                        }, 1032, ["class", "variant", "color", "style", "onClick"])
                      }), 64)),
                      (filterToday.value)
                        ? (_openBlock$6(), _createBlock$6(_component_v_btn, {
                            key: 0,
                            size: "small",
                            class: "rec-filter-btn",
                            variant: "outlined",
                            color: "primary",
                            onClick: _cache[11] || (_cache[11] = $event => (filterToday.value = false))
                          }, {
                            default: _withCtx$4(() => [...(_cache[25] || (_cache[25] = [
                              _createTextVNode$4("今天 ×", -1)
                            ]))]),
                            _: 1
                          }))
                        : _createCommentVNode$4("", true),
                      _createVNode$4(_component_v_btn, {
                        size: "small",
                        class: "rec-filter-btn rec-filter-reset",
                        variant: "outlined",
                        style: {"flex":"0 0 auto","margin-left":"auto"},
                        onClick: resetFilter
                      }, {
                        default: _withCtx$4(() => [...(_cache[26] || (_cache[26] = [
                          _createTextVNode$4("重置", -1)
                        ]))]),
                        _: 1
                      })
                    ]),
                    (filterChannel.value !== 'all' && channelSubOptions.value.length > 1)
                      ? (_openBlock$6(), _createElementBlock$4("div", _hoisted_15$3, [
                          _cache[30] || (_cache[30] = _createElementVNode$4("span", {
                            class: "text-caption text-medium-emphasis",
                            style: {"flex-shrink":"0"}
                          }, "来源：", -1)),
                          _createVNode$4(_component_v_btn, {
                            size: "small",
                            class: "rec-filter-btn rec-filter-all",
                            variant: filterChannelSub.value === 'all' ? 'elevated' : 'outlined',
                            color: filterChannelSub.value === 'all' ? 'primary' : undefined,
                            style: _normalizeStyle$3(filterChannelSub.value === 'all' ? _unref$2(SEL_ON_STYLE) : undefined),
                            onClick: _cache[12] || (_cache[12] = $event => (filterChannelSub.value = 'all'))
                          }, {
                            default: _withCtx$4(() => [...(_cache[29] || (_cache[29] = [
                              _createTextVNode$4("全部", -1)
                            ]))]),
                            _: 1
                          }, 8, ["variant", "color", "style"]),
                          _createElementVNode$4("div", _hoisted_16$3, [
                            (_openBlock$6(true), _createElementBlock$4(_Fragment$4, null, _renderList$4(channelSubOptions.value.slice(1), (o) => {
                              return (_openBlock$6(), _createBlock$6(_component_v_btn, {
                                key: o.value,
                                size: "small",
                                class: "rec-filter-btn",
                                variant: filterChannelSub.value === o.value ? 'elevated' : 'outlined',
                                color: filterChannelSub.value === o.value ? 'primary' : (o.value === 'all' ? undefined : ''),
                                style: _normalizeStyle$3(filterChannelSub.value === o.value ? _unref$2(SEL_ON_STYLE) : (o.value === 'all' ? undefined : { color: 'var(--mpt-text-2b)', fontWeight: '400', outline: 'none', boxShadow: 'none', background: 'transparent' })),
                                onClick: $event => (filterChannelSub.value = o.value)
                              }, {
                                default: _withCtx$4(() => [
                                  _createTextVNode$4(_toDisplayString$4(o.label), 1)
                                ]),
                                _: 2
                              }, 1032, ["variant", "color", "style", "onClick"]))
                            }), 128))
                          ])
                        ]))
                      : _createCommentVNode$4("", true)
                  ])),
                  _createElementVNode$4("div", _hoisted_17$3, [
                    _createElementVNode$4("div", _hoisted_18$3, [
                      (displayRows.value.length)
                        ? (_openBlock$6(), _createBlock$6(_component_v_table, {
                            key: 0,
                            density: "compact",
                            class: "rec-table rec-table-main"
                          }, {
                            default: _withCtx$4(() => [
                              _createElementVNode$4("thead", null, [
                                _createElementVNode$4("tr", _hoisted_19$3, [
                                  _createElementVNode$4("th", _hoisted_20$3, _toDisplayString$4(sortMode.value === 'final' ? '入库时间' : '首次时间'), 1),
                                  _cache[31] || (_cache[31] = _createElementVNode$4("th", {
                                    class: "text-center text-no-wrap",
                                    style: {"width":"15%","padding":"0 8px","font-weight":"600","font-size":"13px"}
                                  }, "剧名", -1)),
                                  _cache[32] || (_cache[32] = _createElementVNode$4("th", {
                                    class: "text-center text-no-wrap",
                                    style: {"width":"13%","padding":"0 8px","font-weight":"600","font-size":"13px"}
                                  }, "渠道 / 来源", -1)),
                                  _cache[33] || (_cache[33] = _createElementVNode$4("th", {
                                    class: "text-center text-no-wrap",
                                    style: {"width":"13%","padding":"0 22px 0 8px","font-weight":"600","font-size":"13px"}
                                  }, "集数", -1)),
                                  _cache[34] || (_cache[34] = _createElementVNode$4("th", {
                                    class: "text-center text-no-wrap",
                                    style: {"width":"18%","padding":"0 22px","font-weight":"600","font-size":"13px"}
                                  }, "画质 / 体积 / 积分", -1)),
                                  _cache[35] || (_cache[35] = _createElementVNode$4("th", {
                                    class: "text-center text-no-wrap",
                                    style: {"width":"12%","padding":"0 6px","font-weight":"600","font-size":"13px"}
                                  }, "状态", -1)),
                                  _cache[36] || (_cache[36] = _createElementVNode$4("th", {
                                    class: "text-center text-no-wrap",
                                    style: {"width":"19%","padding":"0 8px 0 4px","font-weight":"600","font-size":"13px"}
                                  }, "原因", -1))
                                ])
                              ]),
                              _createElementVNode$4("tbody", null, [
                                (_openBlock$6(true), _createElementBlock$4(_Fragment$4, null, _renderList$4(tableRows.value, (r) => {
                                  return (_openBlock$6(), _createElementBlock$4("tr", {
                                    key: recKey(r),
                                    style: {"height":"38px","border-bottom":"1px solid var(--mpt-w-005)"}
                                  }, [
                                    _createElementVNode$4("td", _hoisted_21$3, _toDisplayString$4(_unref$2(recModeText)(r, sortMode.value)), 1),
                                    _createElementVNode$4("td", _hoisted_22$3, [
                                      _createElementVNode$4("span", null, [
                                        _createTextVNode$4(" 《" + _toDisplayString$4(r.title || '—') + "》 ", 1),
                                        (r.error_msg || r.torrent_name || r.size || r.source)
                                          ? (_openBlock$6(), _createBlock$6(_component_v_tooltip, {
                                              key: 0,
                                              activator: "parent",
                                              location: "top",
                                              "open-delay": 120,
                                              "max-width": 480
                                            }, {
                                              default: _withCtx$4(() => [
                                                _createElementVNode$4("div", _hoisted_23$3, _toDisplayString$4(String(r.error_msg || r.torrent_name || r.size || r.source || '')), 1)
                                              ]),
                                              _: 2
                                            }, 1024))
                                          : _createCommentVNode$4("", true)
                                      ])
                                    ]),
                                    _createElementVNode$4("td", _hoisted_24$3, [
                                      _createElementVNode$4("span", null, [
                                        _createElementVNode$4("span", {
                                          style: _normalizeStyle$3({ color: r._catColor })
                                        }, _toDisplayString$4(_unref$2(dispRecordCat)(r) || '—'), 5),
                                        (_unref$2(dispRecordSub)(r))
                                          ? (_openBlock$6(), _createElementBlock$4("span", {
                                              key: 0,
                                              style: _normalizeStyle$3({ color: r._subColor, fontWeight: _unref$2(dispRecordSub)(r).includes('Re0') ? '600' : '400' })
                                            }, _toDisplayString$4(_unref$2(dispRecordSub)(r).startsWith('→') ? ' ' + _unref$2(dispRecordSub)(r) : '/' + _unref$2(dispRecordSub)(r)), 5))
                                          : _createCommentVNode$4("", true),
                                        (_unref$2(originTip)(r))
                                          ? (_openBlock$6(), _createBlock$6(_component_v_tooltip, {
                                              key: 1,
                                              activator: "parent",
                                              location: "top",
                                              "max-width": 480
                                            }, {
                                              default: _withCtx$4(() => [
                                                _createElementVNode$4("div", _hoisted_25$3, _toDisplayString$4(_unref$2(originTip)(r)), 1)
                                              ]),
                                              _: 2
                                            }, 1024))
                                          : _createCommentVNode$4("", true)
                                      ])
                                    ]),
                                    _createElementVNode$4("td", _hoisted_26$3, [
                                      _createElementVNode$4("span", null, [
                                        (r._epsCount > 1)
                                          ? (_openBlock$6(), _createElementBlock$4("span", _hoisted_27$3, "共" + _toDisplayString$4(r._epsCount) + "集", 1))
                                          : (_openBlock$6(), _createElementBlock$4("span", {
                                              key: 1,
                                              style: _normalizeStyle$3({ color: r._epsCount >= 1 ? 'var(--mpt-text-3)' : 'inherit' })
                                            }, _toDisplayString$4(r._epsDetail), 5)),
                                        (r._epsTitle)
                                          ? (_openBlock$6(), _createBlock$6(_component_v_tooltip, {
                                              key: 2,
                                              activator: "parent",
                                              location: "top",
                                              "open-delay": 120,
                                              "max-width": 480
                                            }, {
                                              default: _withCtx$4(() => [
                                                _createElementVNode$4("div", _hoisted_28$3, _toDisplayString$4(r._epsTitle), 1)
                                              ]),
                                              _: 2
                                            }, 1024))
                                          : _createCommentVNode$4("", true)
                                      ])
                                    ]),
                                    _createElementVNode$4("td", _hoisted_29$3, [
                                      _createElementVNode$4("span", null, [
                                        (r._qual.pts !== null)
                                          ? (_openBlock$6(), _createElementBlock$4(_Fragment$4, { key: 0 }, [
                                              (r._qual.q)
                                                ? (_openBlock$6(), _createElementBlock$4("span", _hoisted_30$3, _toDisplayString$4(r._qual.q) + " · ", 1))
                                                : _createCommentVNode$4("", true),
                                              (r._qual.size)
                                                ? (_openBlock$6(), _createElementBlock$4("span", _hoisted_31$3, _toDisplayString$4(r._qual.size) + " · ", 1))
                                                : _createCommentVNode$4("", true),
                                              _createElementVNode$4("span", {
                                                style: _normalizeStyle$3({ color: r._qual.isPaid ? 'var(--mpt-gold)' : 'var(--mpt-text-3)', fontWeight: r._qual.isPaid ? '600' : '400' })
                                              }, _toDisplayString$4(r._qual.pts), 5)
                                            ], 64))
                                          : (_openBlock$6(), _createElementBlock$4(_Fragment$4, { key: 1 }, [
                                              _createTextVNode$4(_toDisplayString$4(r._qual.text), 1)
                                            ], 64)),
                                        _createVNode$4(_component_v_tooltip, {
                                          activator: "parent",
                                          location: "top",
                                          "max-width": 480
                                        }, {
                                          default: _withCtx$4(() => [
                                            _createElementVNode$4("div", _hoisted_32$3, [
                                              (_openBlock$6(true), _createElementBlock$4(_Fragment$4, null, _renderList$4(r._qualTip, (row) => {
                                                return (_openBlock$6(), _createElementBlock$4("div", {
                                                  key: row.label,
                                                  style: {"display":"flex","gap":"8px","font-size":"10px","line-height":"1.7"}
                                                }, [
                                                  _createElementVNode$4("span", _hoisted_33$3, _toDisplayString$4(row.label), 1),
                                                  _createElementVNode$4("span", {
                                                    style: _normalizeStyle$3((row.tone === 'gold' ? 'color: var(--mpt-gold); font-weight: 600;' : 'color: var(--mpt-text-1);') + ' min-width: 0; white-space: normal; word-break: break-word; overflow-wrap: anywhere;')
                                                  }, _toDisplayString$4(row.value), 5)
                                                ]))
                                              }), 128))
                                            ])
                                          ]),
                                          _: 2
                                        }, 1024)
                                      ])
                                    ]),
                                    _createElementVNode$4("td", {
                                      class: _normalizeClass$4(['text-center text-no-wrap', r.status_dim ? 'font-weight-medium' : (r._statusStyle[1] ? 'font-weight-bold' : 'font-weight-medium')]),
                                      style: _normalizeStyle$3({ width: '12%', padding: '0 6px', color: r.status_dim ? 'var(--mpt-text-3)' : r._statusStyle[0] })
                                    }, [
                                      _createElementVNode$4("span", null, [
                                        _createTextVNode$4(_toDisplayString$4(r._statusText) + " ", 1),
                                        _createVNode$4(_component_v_tooltip, {
                                          activator: "parent",
                                          location: "top",
                                          "max-width": 480
                                        }, {
                                          default: _withCtx$4(() => [
                                            _createElementVNode$4("div", _hoisted_34$3, [
                                              (_openBlock$6(true), _createElementBlock$4(_Fragment$4, null, _renderList$4(r._timeTip, (row) => {
                                                return (_openBlock$6(), _createElementBlock$4("div", {
                                                  key: row.label,
                                                  style: {"display":"flex","gap":"8px","font-size":"10px","line-height":"1.7"}
                                                }, [
                                                  _createElementVNode$4("span", _hoisted_35$3, _toDisplayString$4(row.label), 1),
                                                  _createElementVNode$4("span", {
                                                    style: _normalizeStyle$3((row.tone === 'warn' ? 'color: var(--mpt-orange);' : 'color: var(--mpt-text-1);') + ' min-width: 0; white-space: normal; word-break: break-word; overflow-wrap: anywhere;')
                                                  }, _toDisplayString$4(row.value), 5)
                                                ]))
                                              }), 128))
                                            ])
                                          ]),
                                          _: 2
                                        }, 1024)
                                      ])
                                    ], 6),
                                    _createElementVNode$4("td", _hoisted_36$3, [
                                      _createElementVNode$4("span", null, [
                                        (r.warn)
                                          ? (_openBlock$6(), _createElementBlock$4("span", _hoisted_37$3, _toDisplayString$4(r.warn), 1))
                                          : _createCommentVNode$4("", true),
                                        (String(r._statusText || '').startsWith('已入库'))
                                          ? (_openBlock$6(), _createElementBlock$4(_Fragment$4, { key: 1 }, [
                                              (r.pack_note)
                                                ? (_openBlock$6(), _createElementBlock$4("span", _hoisted_38$3, _toDisplayString$4(r.warn ? ' · ' : '') + _toDisplayString$4(r.pack_note), 1))
                                                : _createCommentVNode$4("", true)
                                            ], 64))
                                          : (_openBlock$6(), _createElementBlock$4(_Fragment$4, { key: 2 }, [
                                              (r.warn && r._reasonDisp)
                                                ? (_openBlock$6(), _createElementBlock$4("span", _hoisted_39$3, " · "))
                                                : _createCommentVNode$4("", true),
                                              _createElementVNode$4("span", _hoisted_40$3, _toDisplayString$4(_unref$2(shortReason)(r._reasonDisp)), 1),
                                              _createElementVNode$4("span", _hoisted_41$3, _toDisplayString$4(r._reasonDisp), 1)
                                            ], 64)),
                                        ((String(r._statusText || '').startsWith('已入库') ? String(r.warn || r.pack_note || '') : String(r.warn || r._reasonDisp || '')).trim())
                                          ? (_openBlock$6(), _createBlock$6(_component_v_tooltip, {
                                              key: 3,
                                              activator: "parent",
                                              location: "top",
                                              "open-delay": 120,
                                              "max-width": 480
                                            }, {
                                              default: _withCtx$4(() => [
                                                _createElementVNode$4("div", _hoisted_42$3, _toDisplayString$4(String(r._statusText || '').startsWith('已入库') ? String(r.warn || r.pack_note || '') : String(r.warn || r._reasonDisp || '')), 1)
                                              ]),
                                              _: 2
                                            }, 1024))
                                          : _createCommentVNode$4("", true)
                                      ])
                                    ])
                                  ]))
                                }), 128))
                              ])
                            ]),
                            _: 1
                          }))
                        : (_openBlock$6(), _createBlock$6(_component_v_alert, {
                            key: 1,
                            type: "info",
                            variant: "tonal",
                            density: "compact",
                            class: "ma-2"
                          }, {
                            default: _withCtx$4(() => [
                              _createTextVNode$4(_toDisplayString$4(isFiltered.value ? '没有符合筛选条件的记录。' : '暂无转存或下载记录。'), 1)
                            ]),
                            _: 1
                          }))
                    ])
                  ])
                ], 64))
              : _createCommentVNode$4("", true)
          ], 512)
        ]),
        _: 1
      })
    ]),
    _: 1
  }))
}
}

};

const {toDisplayString:_toDisplayString$3,createTextVNode:_createTextVNode$3,resolveComponent:_resolveComponent$3,withCtx:_withCtx$3,createVNode:_createVNode$3,createElementVNode:_createElementVNode$3,renderList:_renderList$3,Fragment:_Fragment$3,openBlock:_openBlock$5,createElementBlock:_createElementBlock$3,createCommentVNode:_createCommentVNode$3,createBlock:_createBlock$5,normalizeStyle:_normalizeStyle$2,unref:_unref$1,normalizeClass:_normalizeClass$3} = await importShared('vue');


const _hoisted_1$3 = { class: "d-flex flex-wrap align-center justify-space-between ga-2 mb-2" };
const _hoisted_2$3 = { class: "d-flex align-center ga-2" };
const _hoisted_3$3 = { class: "d-flex flex-column ga-1" };
const _hoisted_4$3 = { class: "font-weight-medium" };
const _hoisted_5$3 = {
  key: 0,
  style: {"color":"var(--mpt-blue-2)"}
};
const _hoisted_6$3 = {
  key: 1,
  class: "text-medium-emphasis"
};
const _hoisted_7$3 = { class: "detail-header-bar" };
const _hoisted_8$3 = { class: "d-flex flex-wrap align-center ga-2" };
const _hoisted_9$3 = { class: "card-title-text ml-1" };
const _hoisted_10$3 = { class: "d-flex flex-wrap align-center ga-2" };
const _hoisted_11$2 = { class: "detail-poster" };
const _hoisted_12$2 = ["src"];
const _hoisted_13$2 = {
  key: 1,
  class: "d-flex align-center justify-center text-h3 font-weight-bold text-medium-emphasis",
  style: {"width":"100%","height":"100%"}
};
const _hoisted_14$2 = { class: "poster-badge-tl" };
const _hoisted_15$2 = ["title"];
const _hoisted_16$2 = {
  key: 4,
  class: "poster-badge-bl",
  style: {"color":"rgba(248, 250, 252, 0.92)"},
  title: "媒体库暂无已入库集数"
};
const _hoisted_17$2 = ["title"];
const _hoisted_18$2 = { class: "d-flex flex-wrap align-center ga-2" };
const _hoisted_19$2 = { style: {"font-size":"20px","font-weight":"700","color":"var(--mpt-text-1)"} };
const _hoisted_20$2 = { class: "mt-2" };
const _hoisted_21$2 = { class: "detail-meta-strip" };
const _hoisted_22$2 = { key: 0 };
const _hoisted_23$2 = ["href"];
const _hoisted_24$2 = { key: 1 };
const _hoisted_25$2 = ["href"];
const _hoisted_26$2 = { key: 2 };
const _hoisted_27$2 = { class: "d-flex flex-wrap align-center justify-space-between ga-2 mb-2" };
const _hoisted_28$2 = { class: "d-flex align-center ga-2" };
const _hoisted_29$2 = { class: "d-flex flex-column ga-1" };
const _hoisted_30$2 = { class: "font-weight-medium" };
const _hoisted_31$2 = {
  key: 0,
  style: {"color":"var(--mpt-blue-2)"}
};
const _hoisted_32$2 = {
  key: 1,
  class: "text-medium-emphasis"
};
const _hoisted_33$2 = {
  key: 0,
  class: "mb-3",
  style: {"display":"inline-block","vertical-align":"middle","margin-right":"16px"}
};
const _hoisted_34$2 = { class: "season-tabs" };
const _hoisted_35$2 = {
  key: 0,
  class: "text-caption text-medium-emphasis px-2"
};
const _hoisted_36$2 = {
  key: 1,
  class: "text-caption text-medium-emphasis mb-3"
};
const _hoisted_37$2 = {
  key: 2,
  class: "mb-3",
  style: {"width":"100%"}
};
const _hoisted_38$2 = { class: "ep-bar" };
const _hoisted_39$2 = ["onClick"];
const _hoisted_40$2 = {
  key: 3,
  class: "d-flex flex-wrap align-center ga-4 mb-2 text-caption text-medium-emphasis"
};
const _hoisted_41$2 = { key: 0 };
const _hoisted_42$2 = { key: 1 };
const _hoisted_43$2 = { key: 2 };
const _hoisted_44$2 = { key: 3 };
const _hoisted_45$2 = { key: 4 };
const _hoisted_46$2 = {
  key: 4,
  class: "ep-wall"
};
const _hoisted_47$2 = ["onClick"];
const _hoisted_48$2 = {
  key: 0,
  class: "text-body-2 text-medium-emphasis"
};
const _hoisted_49$2 = {
  key: 6,
  class: "d-flex align-center ga-2 mt-3 px-3 py-2 rounded-lg text-body-2",
  style: {"background":"var(--mpt-w-0024)","border":"1px solid var(--mpt-w-007)","color":"var(--mpt-text-2)"}
};
const _hoisted_50$2 = {
  key: 0,
  style: {"width":"100%","overflow":"auto"}
};
const _hoisted_51$2 = {
  class: "font-weight-medium text-no-wrap",
  style: {"width":"calc(15% + 40px)","padding":"0 10px"}
};
const _hoisted_52$2 = {
  key: 0,
  class: "mpt-ep-total",
  style: {"font-weight":"600","color":"var(--mpt-text-2c)","white-space":"nowrap"}
};
const _hoisted_53$2 = {
  class: "text-center text-no-wrap",
  style: {"width":"11%","padding":"0 8px"}
};
const _hoisted_54$2 = {
  class: "text-center text-no-wrap font-weight-medium",
  style: {"width":"14%","padding":"0 8px"}
};
const _hoisted_55$2 = { style: {"padding":"4px 2px","min-width":"240px","font-size":"10px","line-height":"1.7","white-space":"pre-line","word-break":"break-word","overflow-wrap":"anywhere"} };
const _hoisted_56$2 = {
  class: "text-center text-no-wrap",
  style: {"width":"23%","padding":"0 8px"}
};
const _hoisted_57$2 = { key: 0 };
const _hoisted_58$2 = { key: 1 };
const _hoisted_59$2 = { style: {"padding":"4px 2px","min-width":"240px","white-space":"normal","word-break":"break-word","overflow-wrap":"anywhere"} };
const _hoisted_60$2 = { style: {"color":"var(--mpt-text-3)","flex-shrink":"0"} };
const _hoisted_61$2 = { style: {"padding":"4px 2px","min-width":"240px","white-space":"normal","word-break":"break-word","overflow-wrap":"anywhere"} };
const _hoisted_62$2 = { style: {"color":"var(--mpt-text-3)","flex-shrink":"0"} };
const _hoisted_63$2 = {
  class: "text-center text-medium-emphasis rec-reason-td",
  style: {"width":"calc(26% - 40px)","padding":"0 8px","white-space":"pre-line"}
};
const _hoisted_64$2 = {
  key: 0,
  style: { color: 'var(--mpt-gold)', fontWeight: '600' }
};
const _hoisted_65$2 = { key: 0 };
const _hoisted_66$2 = { class: "rec-reason-short" };
const _hoisted_67$2 = { class: "rec-reason-full" };
const _hoisted_68$2 = { style: {"padding":"4px 2px","min-width":"240px","font-size":"10px","line-height":"1.7","white-space":"normal","word-break":"break-word","overflow-wrap":"anywhere"} };
const _hoisted_69$2 = { class: "d-flex align-center ga-2 mt-3 px-3 py-2 rounded-lg last-status-row" };
const _hoisted_70$2 = { class: "text-caption text-medium-emphasis" };

const {computed: computed$3,onMounted: onMounted$3,ref: ref$5,watch: watch$2} = await importShared('vue');


const _sfc_main$6 = {
  __name: 'ShowDetail',
  props: {
  show: {},
  snapshot: {},
  api: {},
  onBack: { type: Function },
  onNotice: { type: Function },
  onActionStart: { type: Function },
  onRefresh: { type: Function },
  onProtectChange: { type: Function }
},
  setup(__props) {

const props = __props;

const stateMap = posterStateMap;
const sid = computed$3(() => props.show.sid);
const title = computed$3(() => String(props.show.title || sid.value || ''));
const st = computed$3(() => String(props.show.state || ''));
const seasonN = computed$3(() => Number(props.show.season || 1));
const isMovie = computed$3(() => String(props.show.kind || '') === 'movie');
const movieIn = computed$3(() => !!props.show.movie_obtained);
const poster = computed$3(() => String(props.show.poster || '').trim());
const mon = computed$3(() => props.show.monitor || {});
const nextChk = computed$3(() => {
  const n = String(mon.value.next || '—');
  return mon.value.overdue ? `${n}（过期）` : n
});
const lastChk = computed$3(() => String(mon.value.last || '—'));
// 2.4.51（老板 22:30）：后端 status_text 为准；旧快照无此字段时按 enabled/status/overdue 兜底推导，不再满屏「未知」。
const monStatusText = computed$3(() => {
  const t = String(mon.value.status_text || '').trim();
  if (t) return t
  if (!mon.value || !Object.keys(mon.value).length) return '未关联 TTD 订阅'
  if (mon.value.enabled === false) return '已停用'
  if (mon.value.overdue) return '监控中 · 检查已过期'
  if (mon.value.status === 'success') return '监控中 · 上次有更新'
  if (mon.value.status === 'no_update') return '监控中 · 上次无更新'
  return '监控中'
});
const seasons = ref$5([]);
const embyUrl = ref$5('');
const seasonsLoading = ref$5(false);
const selectedSeason = ref$5(null);
let seasonsSeq = 0;
async function loadSeasons() {
  const seq = ++seasonsSeq;
  const wantSid = sid.value;
  seasonsLoading.value = true;
  try {
    const data = await props.api.post('/show_seasons', { sid: wantSid });
    if (seq !== seasonsSeq || wantSid !== sid.value) return
    // 2.5.16：后端 emby_url 若是内网/回环 host（emby_public_host 默认值脱敏误伤），
    // 前端按浏览器当前 hostname 派生，与 TTD 深链同口径；显式配置的真实 host 不动。
    embyUrl.value = rewriteInnerHost(String(data?.emby_url || ''));
    if (isMovie.value) return
    const list = Array.isArray(data?.seasons) ? data.seasons : [];
    seasons.value = list;
    if (list.length && !list.some((s) => s.season === (selectedSeason.value ?? seasonN.value))) {
      selectedSeason.value = seasonN.value;
    }
  } catch (e) {
    if (seq !== seasonsSeq) return
    seasons.value = [];
    props.onNotice?.(e instanceof Error ? e.message : '季列表加载失败', false);
  } finally {
    if (seq === seasonsSeq) seasonsLoading.value = false;
  }
}
onMounted$3(loadSeasons);
watch$2(sid, () => {
  seasons.value = [];
  embyUrl.value = '';
  selectedSeason.value = null;
  loadSeasons();
});
const displaySeason = computed$3(() => selectedSeason.value ?? seasonN.value);
// 2.4.26（F-M3）：与 PosterWall 同口径的季前缀——多季带 S 前缀（S03，季号补 0 到两位），单季为空。
// seasons_total 是快照 show 对象的 TMDB 季数字段（PosterWall 同款判定）；若快照缺失，
// 以 /show_seasons 拉回的季列表长度兜底（>1 即多季）。“库”角标与 title 同步用它。
const seasonPrefix = computed$3(() => {
  const multi = Number(props.show.seasons_total || 0) > 1 || seasons.value.length > 1;
  return multi ? `S${String(displaySeason.value).padStart(2, '0')}` : ''
});
const seasonView = computed$3(() => {
  const sel = selectedSeason.value ?? seasonN.value;
  const found = seasons.value.find((s) => s.season === sel);
  if (!found) return null
  return {
    have_list: found.have_list,
    emby_missing_list: found.missing_list,
    missing_list: found.missing_list,
    unaired_list: found.unaired_list,
    unaired_eps: found.unaired_list.length,
    emby_aired_total: found.max_aired,
    emby_missing_total: found.missing_list.length,
    emby_have_total: found.have_list.length,
    have_eps: found.have_list.length,
    missing_eps: found.missing_list.length,
    range_eps: found.max_aired,
    total: found.total,
    max_aired: found.max_aired,
    latest_air_date: found.latest_air_date,
    next_ep: found.next_ep,
    next_air_date: found.next_air_date,
    air_dates: found.air_dates || {},
    start: 1
  }
});
const view = computed$3(() => seasonView.value ?? props.show);
const rawHaveSet = computed$3(
  () => new Set((view.value.have_list || []).map((x) => Number(x)).filter((n) => Number.isFinite(n)))
);
const missList = computed$3(() => {
  const src = view.value.emby_missing_list !== null && view.value.emby_missing_list !== undefined ? view.value.emby_missing_list : view.value.missing_list || [];
  return src.map((x) => Number(x)).filter((n) => Number.isFinite(n))
});
const missSet = computed$3(() => new Set(missList.value));
const unairedSet = computed$3(
  () => new Set((view.value.unaired_list || []).map((x) => Number(x)).filter((n) => Number.isFinite(n)))
);
const pendingEmbySet = computed$3(() => new Set([...rawHaveSet.value].filter((e) => missSet.value.has(e))));
const haveSet = computed$3(() => {
  if (view.value.emby_aired_total !== null && view.value.emby_aired_total !== undefined && view.value.emby_missing_list !== null && view.value.emby_missing_list !== undefined && rangeN.value > 0) {
    const s = new Set();
    for (let e = 1; e <= rangeN.value; e++) if (!missSet.value.has(e)) s.add(e);
    for (const e of rawHaveSet.value) if (!missSet.value.has(e)) s.add(e);
    return s
  }
  return new Set([...rawHaveSet.value].filter((e) => !missSet.value.has(e)))
});
const haveN = computed$3(() => {
  if (view.value.emby_aired_total !== null && view.value.emby_aired_total !== undefined && view.value.emby_missing_list !== null && view.value.emby_missing_list !== undefined && rangeN.value > 0) {
    let n = 0;
    for (let e = 1; e <= rangeN.value; e++) if (haveSet.value.has(e)) n++;
    return n
  }
  return view.value.emby_have_total !== null && view.value.emby_have_total !== undefined ? Number(view.value.emby_have_total) : Number(view.value.have_eps || 0)
});
const rangeN = computed$3(
  () => view.value.emby_aired_total !== null && view.value.emby_aired_total !== undefined ? Number(view.value.emby_aired_total) : Number(view.value.range_eps || 0)
);
const missN = computed$3(() => {
  if (view.value.emby_aired_total !== null && view.value.emby_aired_total !== undefined && view.value.emby_missing_list !== null && view.value.emby_missing_list !== undefined && rangeN.value > 0) {
    let n = 0;
    for (let e = 1; e <= rangeN.value; e++) if (missSet.value.has(e)) n++;
    return n
  }
  return view.value.emby_missing_total !== null && view.value.emby_missing_total !== undefined ? Number(view.value.emby_missing_total) : Number(view.value.missing_eps || 0)
});
const unairedN = computed$3(() => Number(view.value.unaired_eps || 0));
const startEp = computed$3(() => Number(view.value.start || 1));
const totalEp = computed$3(() => Number(view.value.total || 0));
const pct = computed$3(
  () => rangeN.value > 0 ? Math.max(0, Math.min(missN.value > 0 ? 99 : 100, Math.floor(haveN.value * 100 / rangeN.value))) : 100
);
const wbPct = computed$3(() => {
  // 2.4.87：季视图 view 无 transferred/confirmed 字段恒 0，
  // 与上方数值同口径用整剧 props.show。
  const tr = Number(props.show.transferred_eps || 0);
  const cf = Number(props.show.confirmed_eps || 0);
  if (tr <= 0) return 0
  return Math.max(0, Math.min(100, Math.floor(cf * 100 / tr)))
});
const latestAir = computed$3(() => latestAirDate(view.value));
const maxAired = computed$3(() => latestAir.value[0]);
const latestAirD = computed$3(() => latestAir.value[1]);
const nextAir = computed$3(() => nextAirDate(view.value));
const nextEp = computed$3(() => nextAir.value[0]);
const nextAirD = computed$3(() => nextAir.value[1]);
const airDates = computed$3(() => view.value.air_dates || {});
const maxHave = computed$3(() => {
  const nums = [...haveSet.value];
  return nums.length ? Math.max(...nums) : 0
});
const planSub = computed$3(() => {
  if (maxAired.value && latestAirD.value) {
    return `最新 E${maxAired.value}（${latestAirD.value}）` + (nextAirD.value ? ` · 下集 ${nextAirD.value}` : ` · 共 ${totalEp.value} 集`)
  }
  if (maxAired.value) return `已播至 E${maxAired.value} · 计划至 E${totalEp.value}`
  return `计划范围 E${startEp.value}-E${totalEp.value}`
});
const catText = computed$3(() => {
  const kind = String(props.show.kind || '');
  return kind === 'movie' ? '电影' : kind === 'tv' ? '剧集' : `S${displaySeason.value}`
});
const topR = computed$3(() => posterTopBadge({ state: effectiveState.value, isMovie: isMovie.value, missN: missN.value, unairedN: unairedN.value, maxAired: maxAired.value }));
const heroHint = computed$3(
  () => isMovie.value ? `电影 · ${movieIn.value ? '已入库' : '未入库'}` : missN.value ? `缺 ${missN.value} 集` : ''
);
const heroHintColor = computed$3(
  () => isMovie.value ? movieIn.value ? 'success' : 'warning' : missN.value ? 'warning' : 'success'
);
const epEnd = computed$3(() => {
  const haveMax = haveSet.value.size ? Math.max(...haveSet.value) : 0;
  const missMax = missSet.value.size ? Math.max(...missSet.value) : 0;
  return Math.max(totalEp.value, rangeN.value, haveMax, missMax)
});
// 2.4.14：分段进度条分母——本季总数与三段之和取大，防止三段之和偶超总数时溢出条外。
const epBarTotal = computed$3(() => Math.max(epEnd.value, haveN.value + missN.value + unairedN.value));
function epStateOf(epNo) {
  if (warnEpSet.value.has(epNo)) {
    return { code: 'warn', bg: 'rgba(245, 158, 11, 0.26)', bd: '1px solid rgba(251, 191, 36, 0.92)', fg: '#fbbf24', lbl: '待 Emby 验真 / 告警' }
  }
  if (inFlightEpSet.value.has(epNo)) {
    return { code: 'inflight', bg: 'rgba(59, 130, 246, 0.22)', bd: '1px solid rgba(96, 165, 250, 0.80)', fg: '#60a5fa', lbl: '在途下载 / 转存中' }
  }
  if (missSet.value.has(epNo)) {
    const lbl = pendingEmbySet.value.has(epNo) ? '已播缺集（待 Emby 入库）' : '已播缺集';
    return { code: 'miss', bg: 'rgba(217, 119, 6, 0.22)', bd: '1px solid rgba(245, 158, 11, 0.78)', fg: 'var(--mpt-gold)', lbl }
  }
  if (haveSet.value.has(epNo)) {
    // 2.4.15：已入库药丸改空心（底透明，只剩绿描边绿字）；缺集仍实色填充以突出。
    return { code: 'have', bg: 'transparent', bd: '1px solid rgba(16, 185, 129, 0.55)', fg: 'var(--mpt-green)', lbl: '已入库' }
  }
  if (unairedSet.value.has(epNo)) {
    return { code: 'unaired', bg: 'rgba(128, 128, 128, 0.06)', bd: '1px dashed rgba(128, 128, 128, 0.35)', fg: 'rgba(156, 163, 175, 0.85)', lbl: '未播' }
  }
  if (view.value.have_list === null && maxAired.value && epNo > maxAired.value) {
    return { code: 'unaired', bg: 'rgba(128, 128, 128, 0.06)', bd: '1px dashed rgba(128, 128, 128, 0.35)', fg: 'rgba(156, 163, 175, 0.85)', lbl: '未播' }
  }
  return { code: 'have', bg: 'transparent', bd: '1px solid rgba(16, 185, 129, 0.4)', fg: 'var(--mpt-green)', lbl: '已入库' }
}
const epTiles = computed$3(() => {
  const end = epEnd.value;
  if (end <= 0) return []
  const runs = [];
  let cur = epStateOf(1);
  let a = 1;
  let b = 1;
  for (let ep = 2; ep <= end; ep++) {
    const s = epStateOf(ep);
    if (s.code === cur.code) b = ep;
    else {
      runs.push({ a, b, st: cur });
      cur = s;
      a = ep;
      b = ep;
    }
  }
  runs.push({ a, b, st: cur });
  return runs.map(({ a: ra, b: rb, st: s }) => {
    const cnt = rb - ra + 1;
    const label = ra === rb ? `E${ra}` : `E${ra}–E${rb} · ${cnt}集`;
    const dA = airDates.value[String(ra)] || '';
    const dZ = airDates.value[String(rb)] || '';
    const dTip = dA && dZ && ra !== rb && dA !== dZ ? ` · ${dA}~${dZ}` : dA || dZ ? ` · ${dA || dZ}` : '';
    const tip = `S${String(displaySeason.value).padStart(2, '0')} ${ra === rb ? `E${ra}` : `E${ra}–E${rb}`}（共 ${cnt} 集）· ${s.lbl}${dTip}`;
    return { a: ra, b: rb, label, tip, bg: s.bg, bd: s.bd, fg: s.fg, code: s.code }
  })
});
// 2.4.26（U-S3）：集墙段提示改点击展开（手机无 hover，title 不可达）——点分段条/集块显示该段说明，再点同一段收起。
const epTip = ref$5('');
function toggleEpTip(t) {
  const tip = String((t && t.tip) || '');
  epTip.value = epTip.value === tip ? '' : tip;
}
const movieSids = computed$3(() => movieSets(props.snapshot.shows).sids);
const movieTitles = computed$3(() => movieSets(props.snapshot.shows).titles);
// 2.4.26（F-S2/F-S9）：记录归一化已抽 helpers.js normalizeRecord（以 RecordsCard 版为准，含 source_cat/sub 预拆）；
// 此处只传本剧的 title/sid/poster 回退（RecordsCard 传 posterByTitle，共用同一入口）。
function normCloudRec(r, fallbackTitle, fallbackSid, fallbackPoster) {
  return normalizeRecord(r, 'cloud', { title: fallbackTitle, sid: fallbackSid, poster: fallbackPoster })
}
function normPtRec(r, fallbackTitle, fallbackSid, fallbackPoster) {
  return normalizeRecord(r, 'pt', { title: fallbackTitle, sid: fallbackSid, poster: fallbackPoster })
}
const recs = computed$3(() => {
  const bTitle = title.value;
  const bPoster = poster.value;
  const bSid = sid.value;
  const matches = (r) => {
    const rSid = r.sid;
    if (bSid !== null && bSid !== undefined && rSid !== null && rSid !== undefined && String(rSid) === String(bSid)) return true
    const rTitle = String(r.title || '').trim();
    return !!bTitle && !!rTitle && rTitle === bTitle
  };
  const cands = [];
  for (const r of props.show.recent_transfers || []) {
    if (!r || typeof r !== 'object') continue
    cands.push(normCloudRec(r, bTitle, bSid, bPoster));
  }
  for (const r of props.snapshot.recent_transfers || []) {
    if (r && typeof r === 'object' && matches(r)) cands.push(normCloudRec(r, bTitle, bSid, bPoster));
  }
  for (const r of props.snapshot.recent_downloads || []) {
    if (r && typeof r === 'object' && matches(r)) cands.push(normPtRec(r, bTitle, bSid, bPoster));
  }
  const seen = new Map();
  const out = [];
  for (const nr of cands) {
    const dk = [
      String(nr.channel || ''),
      String(nr.eps || '').trim(),
      String(nr.at_raw || '').slice(0, 16) || String(nr.at || '').trim(),
      String(nr.status || '').trim(),
      String(nr.source || '').trim()
    ].join('|');
    const prev = seen.get(dk);
    if (prev) {
      if (prev.points === null || prev.points === undefined) prev.points = nr.points;
      for (const fk of ['resolution', 'quality', 'size', 'reason', 'error_msg', 'downloader', 'torrent_name']) {
        if (!prev[fk] && nr[fk]) prev[fk] = nr[fk];
      }
      if (!prev.is_failed && nr.is_failed) prev.is_failed = true;
      continue
    }
    seen.set(dk, nr);
    out.push(nr);
  }
  // 2.6.26 详情页：全部阶段展开，同集子行紧贴主行下方
  const _rank = (r) => r.stage_hidden_default ? (stageLabel(r) === '分享STRM' ? 3 : 2) : 1;
  const _groupTs = new Map();
  for (const r of out) {
    const g = r.stage_group || `${r.title}|${r.eps}|${r.at_raw}`;
    _groupTs.set(g, Math.max(_groupTs.get(g) || 0, recSortTs(r)));
  }
  out.sort((a, b) => {
    const ga = a.stage_group || `${a.title}|${a.eps}|${a.at_raw}`;
    const gb = b.stage_group || `${b.title}|${b.eps}|${b.at_raw}`;
    if (ga === gb) return _rank(a) - _rank(b) || recSortTs(a) - recSortTs(b)
    return (_groupTs.get(gb) || 0) - (_groupTs.get(ga) || 0) || recSortTs(b) - recSortTs(a)
  });
  const rows = out.slice(0, 15);
  // 2.4.26（F-S5）：行级派生字段一次算好（集数/来源色/画质/悬浮窗/状态样式/原因全文），模板不再反复调同一表达式；
  // computed 派生，响应性不变。
  for (const nr of rows) {
    nr._eps = normRecEps(nr, movieSids.value, movieTitles.value);
    nr._epsShort = shortEps(nr._eps);
    nr._epsCount = countEps(nr._eps);
    // 2.6.26 详情页子行缩进标注：↳ 115整理 / ↳ 分享STRM；主行保留最初来源
    nr._srcParts = (nr.organize_method && nr.stage_hidden_default)
      ? { cat: `↳ ${stageLabel(nr)}`, sub: '' }
      : { cat: dispRecordCat(nr), sub: dispRecordSub(nr) };
    nr._srcColors = sourceColors(nr._srcParts.cat, nr._srcParts.sub);
    nr._originTip = originTip(nr);
    nr._qual = showQual(nr);
    nr._qualTip = showQualTip(nr);
    nr._statusText = normStatusText(nr.status, nr);
    nr._statusStyle = statusBadgeStyle(nr._statusText, !!nr.is_failed);
    // 2.6.28（#15/#8）：原因与状态词相同隐藏，不重复两遍主动删除。
    const _rFull0 = String(nr.reason || nr.error_msg || '');
    const _rFull = (_rFull0.trim() === nr._statusText || shortReason(_rFull0) === nr._statusText) ? '' : _rFull0;
    nr._reasonDisp = _rFull;
    nr._reasonFull = nr.warn
      ? (nr.warn + (_rFull ? ' · ' + _rFull : ''))
      : _rFull;
  }
  return rows
});
function recKey(r) {
  return `${r.channel}|${r.title}|${r.eps}|${r.at_raw}|${r.status}|${r.source}`
}
// 2.4.38：画质格/悬浮窗统一走 helpers qualAndTip（与 RecordsCard 同口径）。
function showQual(r) { return qualAndTip(r).qual }
function showQualTip(r) { return qualAndTip(r).tip }
const detailBusy = ref$5({ search: false, confirm: false, protect: false, pause: false, verify: false });
// Phase 2C：详情页一键手动暂停/恢复订阅 + 实时在途认领与验真状态
const pauseStateOverride = ref$5(null);
const manualPauseOverride = ref$5(null);
const pauseRefreshing = ref$5(false);
watch$2(sid, () => { pauseStateOverride.value = null; manualPauseOverride.value = null; pauseRefreshing.value = false; });
const effectiveState = computed$3(() => pauseStateOverride.value !== null ? pauseStateOverride.value : st.value);
const isPausedState = computed$3(() => effectiveState.value === 'S');
const manualPausedMap = computed$3(() => (props.snapshot && props.snapshot.manual_paused_sids) || {});
const manualPauseInfo = computed$3(() => manualPausedMap.value[String(sid.value)] || null);
const effectiveManualPaused = computed$3(() => manualPauseOverride.value !== null ? manualPauseOverride.value : !!manualPauseInfo.value);
const effectiveStateLabel = computed$3(() => {
  if (effectiveState.value === 'S') return effectiveManualPaused.value ? '手动暂停(S)' : '系统暂停(S)'
  return stateMap[effectiveState.value] || effectiveState.value || '—'
});
const pauseReasonText = computed$3(() => {
  if (effectiveManualPaused.value) {
    if (manualPauseInfo.value && manualPauseInfo.value.reason) return `${manualPauseInfo.value.reason}${manualPauseInfo.value.at ? ' · ' + manualPauseInfo.value.at : ''}`
    return '控制台手动暂停'
  }
  if (nextEp.value && nextAirD.value) return `待播暂停 · 预计 ${nextAirD.value} 恢复`
  return ''
});
// 2.6.57：快照现读覆盖追上乐观状态后，清覆盖层与刷新提示，
// 后续以快照为准（全量重建在后台校准，不阻塞显示）。
watch$2([st, manualPauseInfo], () => {
  if (pauseStateOverride.value !== null && st.value === pauseStateOverride.value
      && !!manualPauseInfo.value === effectiveManualPaused.value) {
    pauseStateOverride.value = null;
    manualPauseOverride.value = null;
    pauseRefreshing.value = false;
  }
});
const activeClaims = computed$3(() => {
  const bySid = props.snapshot?.v2_summary?.by_sid || {};
  const list = bySid[String(sid.value)] || [];
  return Array.isArray(list) ? list : []
});
const verifyWarnClaims = computed$3(() => activeClaims.value.filter((c) => c.state === 'VERIFY_WARN'));
const inFlightEpSet = computed$3(() => {
  const s = new Set();
  for (const cl of activeClaims.value) {
    if (['CLAIMED', 'SUBMITTED'].includes(String(cl.state || '')) && Number(cl.season || displaySeason.value) === Number(displaySeason.value)) {
      const ep = Number(cl.episode || 0);
      if (ep > 0) s.add(ep);
    }
  }
  return s
});
const warnEpSet = computed$3(() => {
  const s = new Set();
  for (const cl of activeClaims.value) {
    if (['ORGANIZED', 'VERIFY_WARN'].includes(String(cl.state || '')) && Number(cl.season || displaySeason.value) === Number(displaySeason.value)) {
      const ep = Number(cl.episode || 0);
      if (ep > 0) s.add(ep);
    }
  }
  return s
});
function claimStateZh(state) {
  return ({
    CLAIMED: '已认领待提交',
    SUBMITTED: '下载/转存中',
    ORGANIZED: '已整理待验真',
    VERIFY_WARN: 'Emby 验真告警',
    VERIFIED_IN_EMBY: '已验真入库'
  })[String(state || '')] || String(state || '')
}
async function onTogglePause() {
  if (detailBusy.value.pause || pauseRefreshing.value) return
  const targetPaused = !isPausedState.value;
  const prevStateOverride = pauseStateOverride.value;
  const prevManualOverride = manualPauseOverride.value;
  // 2.6.57 乐观更新：点击立即翻按钮/状态标签/暂停原因/海报角标，
  // 不等接口与全量快照重建（35-42 秒）；接口失败回滚到点击前。
  pauseStateOverride.value = targetPaused ? 'S' : 'R';
  manualPauseOverride.value = targetPaused;
  detailBusy.value.pause = true;
  try {
    const data = await props.api.post('/subscribe_pause', { sid: sid.value, paused: targetPaused });
    // 接口返回 state 为准（与乐观值不一致时以服务端为准）。
    if (data?.state) pauseStateOverride.value = String(data.state);
    if (typeof data?.manual_paused === 'boolean') manualPauseOverride.value = data.manual_paused;
    pauseRefreshing.value = true;
    props.onNotice?.((data?.message || (targetPaused ? `已手动暂停《${title.value}》(S)` : `已恢复《${title.value}》为在追(R)`)) + '，状态已生效，正在刷新显示', true);
    if (typeof props.onRefresh === 'function') props.onRefresh();
    // 兜底：快照迟迟未追上也别把按钮锁死（状态已落库，覆盖层保留显示）。
    setTimeout(() => { pauseRefreshing.value = false; }, 60000);
  } catch (e) {
    pauseStateOverride.value = prevStateOverride;
    manualPauseOverride.value = prevManualOverride;
    pauseRefreshing.value = false;
    props.onNotice?.(e instanceof Error ? e.message : '切换暂停状态失败', false);
  } finally {
    detailBusy.value.pause = false;
  }
}
async function onVerifyRefresh() {
  detailBusy.value.verify = true;
  try {
    const firstWarn = verifyWarnClaims.value[0] || activeClaims.value[0] || {};
    const data = await props.api.post('/verify_refresh', { claim_id: firstWarn.claim_id || '' });
    props.onNotice?.(data?.message || '已触发 CD2 + Emby 精准刷新验真', true);
  } catch (e) {
    props.onNotice?.(e instanceof Error ? e.message : '触发验真刷新失败', false);
  } finally {
    detailBusy.value.verify = false;
  }
}
// 洗版保护状态：快照 wash_protected（后端现读下发）为准，切换后本地乐观覆盖，
// 切剧重置。匹配口径同后端：tmdb_id+类型主键，无 tmdb 退标题+年份+类型。
const washProtectOverride = ref$5(null);
watch$2(sid, () => { washProtectOverride.value = null; });
const washProtected = computed$3(() => {
  if (washProtectOverride.value !== null) return washProtectOverride.value
  const kind = isMovie.value ? 'movie' : 'tv';
  const list = Array.isArray(props.snapshot?.wash_protected) ? props.snapshot.wash_protected : [];
  return list.some((entry) => {
    if ((entry.kind || 'tv') !== kind) return false
    if (props.show.tmdb_id && entry.tmdb_id) return String(entry.tmdb_id) === String(props.show.tmdb_id)
    return String(entry.title || '').trim().toLowerCase() === title.value.trim().toLowerCase()
      && String(entry.year || '') === String(props.show.year || '')
  })
});
async function onToggleWashProtect() {
  const target = !washProtected.value;
  detailBusy.value.protect = true;
  try {
    const data = await props.api.post('/wash_protect', {
      tmdb_id: props.show.tmdb_id || null, kind: isMovie.value ? 'movie' : 'tv',
      title: title.value, year: props.show.year || null, protected: target
    });
    washProtectOverride.value = target;
    if (Array.isArray(data?.protected_list) && typeof props.onProtectChange === 'function') {
      props.onProtectChange(data.protected_list);
    }
    if (typeof props.onNotice === 'function') {
      props.onNotice(data?.message || (target
        ? `已开启洗版保护：《${title.value}》归入洗版排除类，全部列表显示、默认跳过`
        : `已取消洗版保护：《${title.value}》恢复正常显示与洗版`), true);
    }
  } catch (e) {
    if (typeof props.onNotice === 'function') props.onNotice(e instanceof Error ? e.message : '洗版保护切换失败', false);
  } finally {
    detailBusy.value.protect = false;
  }
}
// v2.2.84：补搜区双选项——点「MP搜索」「TTD搜索」直接跳到该资源搜索到的资源页面。
// 2.4.26（F-S1）：跳转构造已抽 helpers.js（mpSearchUrl/ttdSearchUrl），此处只传参。
function mpSearchUrlDetail() {
  return mpSearchUrl(title.value, isMovie.value, (typeof window !== 'undefined' && window.location && window.location.origin) || '')
}
function ttdSearchUrlDetail() {
  const cfg = (props.snapshot && props.snapshot.quick_config) || {};
  return ttdSearchUrl({ title: title.value, tmdbId: (props.show && props.show.tmdb_id) || '', isMovie: isMovie.value, ttdBase: cfg.ttd_base || '' })
}
function gotoMpSearch() {
  const u = mpSearchUrlDetail();
  if (u) window.open(u, '_blank', 'noopener,noreferrer');
  else props.onNotice('无法生成 MP 搜索链接', false);
}
function gotoTtdSearch() {
  const u = ttdSearchUrlDetail();
  if (u) window.open(u, '_blank', 'noopener,noreferrer');
  else props.onNotice('未配置 TTD 地址，无法跳转', false);
}
// v2.3.20：详情页动作走进行中状态栏（蓝底 + 进度），完成后才变绿/变红；老前端没传 onActionStart 时回退到普通通知。
function startAction(action, message) {
  if (typeof props.onActionStart === 'function') props.onActionStart(action, message);
  else if (typeof props.onNotice === 'function') props.onNotice(message, true);
}
async function onSearchMissing() {
  detailBusy.value.search = true;
  try {
    await props.api.post('/search_missing', { subscribe_id: sid.value, stay_detail: true });
    startAction(isMovie.value ? '一次性搜索' : '补搜缺集', isMovie.value ? `已开始为电影《${title.value}》执行一次性搜索，完成后发通知` : `已开始为《${title.value}》补搜网盘缺集，完成后发通知`);
  } catch (e) {
    props.onNotice(e instanceof Error ? e.message : '补搜失败', false);
  } finally {
    detailBusy.value.search = false;
  }
}
async function onConfirm() {
  detailBusy.value.confirm = true;
  try {
    await props.api.post('/confirm_transferred', { subscribe_id: sid.value, stay_detail: true });
    startAction('确认回写', '已开始确认回写（后台执行），完成后发通知');
  } catch (e) {
    props.onNotice(e instanceof Error ? e.message : '确认回写失败', false);
  } finally {
    detailBusy.value.confirm = false;
  }
}

return (_ctx, _cache) => {
  const _component_v_icon = _resolveComponent$3("v-icon");
  const _component_v_chip = _resolveComponent$3("v-chip");
  const _component_v_btn = _resolveComponent$3("v-btn");
  const _component_v_card_text = _resolveComponent$3("v-card-text");
  const _component_v_card = _resolveComponent$3("v-card");
  const _component_v_col = _resolveComponent$3("v-col");
  const _component_v_row = _resolveComponent$3("v-row");
  const _component_v_spacer = _resolveComponent$3("v-spacer");
  const _component_v_card_title = _resolveComponent$3("v-card-title");
  const _component_v_alert = _resolveComponent$3("v-alert");
  const _component_v_tooltip = _resolveComponent$3("v-tooltip");
  const _component_v_table = _resolveComponent$3("v-table");

  return (_openBlock$5(), _createElementBlock$3("div", null, [
    (activeClaims.value.length || verifyWarnClaims.value.length)
      ? (_openBlock$5(), _createBlock$5(_component_v_card, {
          key: 0,
          class: "mb-4 plugin-card"
        }, {
          default: _withCtx$3(() => [
            _createVNode$3(_component_v_card_text, { class: "py-3" }, {
              default: _withCtx$3(() => [
                _createElementVNode$3("div", _hoisted_1$3, [
                  _createElementVNode$3("div", _hoisted_2$3, [
                    _createVNode$3(_component_v_icon, {
                      size: "18",
                      color: verifyWarnClaims.value.length ? 'warning' : 'info'
                    }, {
                      default: _withCtx$3(() => [
                        _createTextVNode$3(_toDisplayString$3(verifyWarnClaims.value.length ? 'mdi-alert-circle-outline' : 'mdi-progress-clock'), 1)
                      ]),
                      _: 1
                    }, 8, ["color"]),
                    _cache[1] || (_cache[1] = _createElementVNode$3("span", { class: "text-subtitle-2 font-weight-bold" }, "当前在途认领与 Emby 验真", -1)),
                    _createVNode$3(_component_v_chip, {
                      size: "x-small",
                      variant: "tonal",
                      color: verifyWarnClaims.value.length ? 'warning' : 'info'
                    }, {
                      default: _withCtx$3(() => [
                        _createTextVNode$3(_toDisplayString$3(verifyWarnClaims.value.length ? `验真告警 ${verifyWarnClaims.value.length} 项` : `在途 ${activeClaims.value.length} 项`), 1)
                      ]),
                      _: 1
                    }, 8, ["color"])
                  ]),
                  _createVNode$3(_component_v_btn, {
                    size: "x-small",
                    variant: "outlined",
                    rounded: "lg",
                    color: "warning",
                    "prepend-icon": "mdi-refresh",
                    loading: detailBusy.value.verify,
                    disabled: detailBusy.value.verify,
                    onClick: onVerifyRefresh
                  }, {
                    default: _withCtx$3(() => [...(_cache[2] || (_cache[2] = [
                      _createTextVNode$3("再刷 CD2 + Emby 验真", -1)
                    ]))]),
                    _: 1
                  }, 8, ["loading", "disabled"])
                ]),
                _createElementVNode$3("div", _hoisted_3$3, [
                  (_openBlock$5(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(activeClaims.value.slice(0, 6), (cl) => {
                    return (_openBlock$5(), _createElementBlock$3("div", {
                      key: cl.claim_id,
                      class: "d-flex flex-wrap align-center ga-2 text-caption px-2 py-1 rounded",
                      style: {"background":"var(--mpt-w-0024)","border":"1px solid var(--mpt-w-006)"}
                    }, [
                      _createVNode$3(_component_v_chip, {
                        size: "x-small",
                        variant: "flat",
                        color: cl.state === 'VERIFY_WARN' ? 'warning' : (cl.state === 'ORGANIZED' ? 'amber' : 'info')
                      }, {
                        default: _withCtx$3(() => [
                          _createTextVNode$3(_toDisplayString$3(claimStateZh(cl.state)), 1)
                        ]),
                        _: 2
                      }, 1032, ["color"]),
                      _createElementVNode$3("span", _hoisted_4$3, _toDisplayString$3(isMovie.value ? '电影' : `S${String(cl.season || displaySeason.value).padStart(2, '0')}E${String(cl.episode || 0).padStart(2, '0')}`), 1),
                      (cl.origin)
                        ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_5$3, _toDisplayString$3(cl.origin), 1))
                        : _createCommentVNode$3("", true),
                      (cl.decision_reason)
                        ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_6$3, "· " + _toDisplayString$3(cl.decision_reason), 1))
                        : _createCommentVNode$3("", true)
                    ]))
                  }), 128))
                ])
              ]),
              _: 1
            })
          ]),
          _: 1
        }))
      : _createCommentVNode$3("", true),
    _createVNode$3(_component_v_card, { class: "mb-4 plugin-card" }, {
      default: _withCtx$3(() => [
        _createElementVNode$3("div", _hoisted_7$3, [
          _createElementVNode$3("div", _hoisted_8$3, [
            _createElementVNode$3("span", _hoisted_9$3, "《" + _toDisplayString$3(title.value) + "》", 1),
            (heroHint.value)
              ? (_openBlock$5(), _createBlock$5(_component_v_chip, {
                  key: 0,
                  size: "small",
                  variant: "outlined",
                  color: heroHintColor.value
                }, {
                  default: _withCtx$3(() => [
                    _createTextVNode$3(_toDisplayString$3(heroHint.value), 1)
                  ]),
                  _: 1
                }, 8, ["color"]))
              : _createCommentVNode$3("", true)
          ]),
          _createElementVNode$3("div", _hoisted_10$3, [
            _createVNode$3(_component_v_btn, {
              size: "small",
              variant: "outlined",
              rounded: "lg",
              "prepend-icon": "mdi-movie-search-outline",
              onClick: gotoMpSearch
            }, {
              default: _withCtx$3(() => [...(_cache[3] || (_cache[3] = [
                _createTextVNode$3("MP搜索", -1)
              ]))]),
              _: 1
            }),
            _createVNode$3(_component_v_btn, {
              size: "small",
              variant: "outlined",
              rounded: "lg",
              "prepend-icon": "mdi-cloud-search-outline",
              onClick: gotoTtdSearch
            }, {
              default: _withCtx$3(() => [...(_cache[4] || (_cache[4] = [
                _createTextVNode$3("TTD搜索", -1)
              ]))]),
              _: 1
            }),
            _createVNode$3(_component_v_btn, {
              size: "small",
              variant: "outlined",
              rounded: "lg",
              "prepend-icon": "mdi-magnify-plus-outline",
              loading: detailBusy.value.search,
              disabled: detailBusy.value.search,
              onClick: onSearchMissing
            }, {
              default: _withCtx$3(() => [...(_cache[5] || (_cache[5] = [
                _createTextVNode$3("补搜缺集", -1)
              ]))]),
              _: 1
            }, 8, ["loading", "disabled"]),
            _createVNode$3(_component_v_btn, {
              size: "small",
              variant: "outlined",
              rounded: "lg",
              "prepend-icon": "mdi-check-all",
              loading: detailBusy.value.confirm,
              disabled: detailBusy.value.confirm,
              onClick: onConfirm
            }, {
              default: _withCtx$3(() => [...(_cache[6] || (_cache[6] = [
                _createTextVNode$3("确认回写", -1)
              ]))]),
              _: 1
            }, 8, ["loading", "disabled"]),
            _createVNode$3(_component_v_btn, {
              size: "small",
              rounded: "lg",
              variant: washProtected.value ? 'elevated' : 'outlined',
              color: washProtected.value ? 'success' : undefined,
              style: _normalizeStyle$2(washProtected.value ? '' : 'color: var(--mpt-text-3); border-color: var(--mpt-w-016)'),
              "prepend-icon": washProtected.value ? 'mdi-shield-check' : 'mdi-shield-outline',
              loading: detailBusy.value.protect,
              disabled: detailBusy.value.protect,
              title: washProtected.value ? '已归入洗版排除·洗版保护类，点击取消保护' : '点一下归入洗版排除·洗版保护类，全部列表显示、默认跳过',
              onClick: onToggleWashProtect
            }, {
              default: _withCtx$3(() => [
                _createTextVNode$3(_toDisplayString$3(washProtected.value ? '已洗版保护' : '洗版保护'), 1)
              ]),
              _: 1
            }, 8, ["variant", "color", "style", "prepend-icon", "loading", "disabled", "title"]),
            _createVNode$3(_component_v_btn, {
              size: "small",
              rounded: "lg",
              variant: isPausedState.value ? 'elevated' : 'outlined',
              color: isPausedState.value ? 'warning' : undefined,
              "prepend-icon": isPausedState.value ? 'mdi-play-circle-outline' : 'mdi-pause-circle-outline',
              loading: detailBusy.value.pause,
              disabled: detailBusy.value.pause || pauseRefreshing.value,
              title: isPausedState.value ? '当前已暂停(S)，点击恢复为在追(R)' : '手动暂停订阅(S)：暂停后所有插件与自动补搜均停手，直到手动恢复',
              onClick: onTogglePause
            }, {
              default: _withCtx$3(() => [
                _createTextVNode$3(_toDisplayString$3(isPausedState.value ? '恢复订阅' : '暂停订阅'), 1)
              ]),
              _: 1
            }, 8, ["variant", "color", "prepend-icon", "loading", "disabled", "title"]),
            _createVNode$3(_component_v_btn, {
              size: "small",
              variant: "outlined",
              rounded: "lg",
              color: "success",
              "prepend-icon": "mdi-arrow-left",
              onClick: __props.onBack
            }, {
              default: _withCtx$3(() => [...(_cache[7] || (_cache[7] = [
                _createTextVNode$3("返回首页", -1)
              ]))]),
              _: 1
            }, 8, ["onClick"])
          ])
        ]),
        _createVNode$3(_component_v_card_text, null, {
          default: _withCtx$3(() => [
            _createVNode$3(_component_v_row, { align: "center" }, {
              default: _withCtx$3(() => [
                _createVNode$3(_component_v_col, {
                  cols: "12",
                  sm: "4",
                  md: "3",
                  lg: "2"
                }, {
                  default: _withCtx$3(() => [
                    _createElementVNode$3("div", _hoisted_11$2, [
                      (poster.value)
                        ? (_openBlock$5(), _createElementBlock$3("img", {
                            key: 0,
                            src: poster.value,
                            loading: "lazy",
                            decoding: "async",
                            style: {"width":"100%","height":"100%","object-fit":"cover","display":"block"},
                            onError: _cache[0] || (_cache[0] = $event => ($event.target.style.display = 'none'))
                          }, null, 40, _hoisted_12$2))
                        : (_openBlock$5(), _createElementBlock$3("div", _hoisted_13$2, _toDisplayString$3(title.value.slice(0, 1) || '?'), 1)),
                      _createElementVNode$3("div", _hoisted_14$2, _toDisplayString$3(catText.value), 1),
                      (topR.value)
                        ? (_openBlock$5(), _createElementBlock$3("div", {
                            key: 2,
                            class: "poster-badge-tr",
                            style: _normalizeStyle$2({ background: topR.value[1], color: topR.value[2] })
                          }, _toDisplayString$3(topR.value[0]), 5))
                        : _createCommentVNode$3("", true),
                      (maxHave.value > 0)
                        ? (_openBlock$5(), _createElementBlock$3("div", {
                            key: 3,
                            class: "poster-badge-bl",
                            title: `媒体库最新一集：${seasonPrefix.value}E${maxHave.value}`
                          }, "库 " + _toDisplayString$3(seasonPrefix.value) + "E" + _toDisplayString$3(maxHave.value), 9, _hoisted_15$2))
                        : (totalEp.value > 0)
                          ? (_openBlock$5(), _createElementBlock$3("div", _hoisted_16$2, "未入库"))
                          : _createCommentVNode$3("", true),
                      (maxAired.value > maxHave.value)
                        ? (_openBlock$5(), _createElementBlock$3("div", {
                            key: 5,
                            class: "poster-badge-br",
                            style: { color: 'var(--mpt-gold)' },
                            title: `TMDB 最新已播：E${maxAired.value}`
                          }, "新 E" + _toDisplayString$3(maxAired.value), 9, _hoisted_17$2))
                        : _createCommentVNode$3("", true)
                    ])
                  ]),
                  _: 1
                }),
                _createVNode$3(_component_v_col, {
                  cols: "12",
                  sm: "8",
                  md: "9",
                  lg: "10"
                }, {
                  default: _withCtx$3(() => [
                    _createElementVNode$3("div", _hoisted_18$2, [
                      _createElementVNode$3("span", _hoisted_19$2, "《" + _toDisplayString$3(title.value) + "》", 1),
                      _createVNode$3(_component_v_chip, {
                        size: "small",
                        variant: "outlined"
                      }, {
                        default: _withCtx$3(() => [
                          _createTextVNode$3(_toDisplayString$3(isMovie.value ? '电影' : `第 ${displaySeason.value} 季`), 1)
                        ]),
                        _: 1
                      }),
                      _createVNode$3(_component_v_chip, {
                        size: "small",
                        variant: "outlined",
                        color: isPausedState.value ? 'warning' : (effectiveState.value === 'R' ? 'success' : 'info')
                      }, {
                        default: _withCtx$3(() => [
                          _createTextVNode$3(_toDisplayString$3(effectiveStateLabel.value), 1)
                        ]),
                        _: 1
                      }, 8, ["color"]),
                      (isPausedState.value && pauseReasonText.value)
                        ? (_openBlock$5(), _createBlock$5(_component_v_chip, {
                            key: 0,
                            size: "small",
                            variant: "tonal",
                            color: "warning"
                          }, {
                            default: _withCtx$3(() => [
                              _createTextVNode$3(_toDisplayString$3(pauseReasonText.value), 1)
                            ]),
                            _: 1
                          }))
                        : _createCommentVNode$3("", true),
                      (pauseRefreshing.value)
                        ? (_openBlock$5(), _createBlock$5(_component_v_chip, {
                            key: 1,
                            size: "small",
                            variant: "tonal",
                            color: "info"
                          }, {
                            default: _withCtx$3(() => [...(_cache[8] || (_cache[8] = [
                              _createTextVNode$3("状态已生效，正在刷新显示", -1)
                            ]))]),
                            _: 1
                          }))
                        : _createCommentVNode$3("", true),
                      (maxAired.value && latestAirD.value)
                        ? (_openBlock$5(), _createBlock$5(_component_v_chip, {
                            key: 2,
                            size: "small",
                            variant: "outlined",
                            color: "primary"
                          }, {
                            default: _withCtx$3(() => [
                              _createTextVNode$3("最新集 E" + _toDisplayString$3(maxAired.value) + " · " + _toDisplayString$3(latestAirD.value), 1)
                            ]),
                            _: 1
                          }))
                        : (latestAirD.value)
                          ? (_openBlock$5(), _createBlock$5(_component_v_chip, {
                              key: 3,
                              size: "small",
                              variant: "outlined"
                            }, {
                              default: _withCtx$3(() => [
                                _createTextVNode$3("最新播出 " + _toDisplayString$3(latestAirD.value), 1)
                              ]),
                              _: 1
                            }))
                          : (maxAired.value)
                            ? (_openBlock$5(), _createBlock$5(_component_v_chip, {
                                key: 4,
                                size: "small",
                                variant: "outlined"
                              }, {
                                default: _withCtx$3(() => [
                                  _createTextVNode$3("最新已播 E" + _toDisplayString$3(maxAired.value) + "（播出时间未知）", 1)
                                ]),
                                _: 1
                              }))
                            : _createCommentVNode$3("", true),
                      (nextEp.value && nextAirD.value)
                        ? (_openBlock$5(), _createBlock$5(_component_v_chip, {
                            key: 5,
                            size: "small",
                            variant: "outlined"
                          }, {
                            default: _withCtx$3(() => [
                              _createTextVNode$3("下集 E" + _toDisplayString$3(nextEp.value) + " · " + _toDisplayString$3(nextAirD.value), 1)
                            ]),
                            _: 1
                          }))
                        : _createCommentVNode$3("", true)
                    ]),
                    _createElementVNode$3("div", _hoisted_20$2, [
                      _createElementVNode$3("div", _hoisted_21$2, [
                        _createElementVNode$3("span", null, _toDisplayString$3(monStatusText.value), 1),
                        _cache[12] || (_cache[12] = _createElementVNode$3("span", { style: {"opacity":"0.4"} }, "·", -1)),
                        _createElementVNode$3("span", null, "下次检查 " + _toDisplayString$3(nextChk.value), 1),
                        (__props.show.tmdb_id)
                          ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_22$2, [
                              _cache[9] || (_cache[9] = _createElementVNode$3("span", { style: {"opacity":"0.4","margin-right":"6px"} }, "·", -1)),
                              _createElementVNode$3("a", {
                                href: `https://www.themoviedb.org/${isMovie.value ? 'movie' : 'tv'}/${__props.show.tmdb_id}`,
                                target: "_blank",
                                rel: "noopener noreferrer",
                                style: {"color":"var(--mpt-blue-2)","text-decoration":"none"}
                              }, "TMDB " + _toDisplayString$3(__props.show.tmdb_id) + " ↗", 9, _hoisted_23$2)
                            ]))
                          : _createCommentVNode$3("", true),
                        (embyUrl.value)
                          ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_24$2, [
                              _cache[10] || (_cache[10] = _createElementVNode$3("span", { style: {"opacity":"0.4","margin-right":"6px"} }, "·", -1)),
                              _createElementVNode$3("a", {
                                href: embyUrl.value,
                                target: "_blank",
                                rel: "noopener noreferrer",
                                style: {"color":"var(--mpt-blue-2)","text-decoration":"none"}
                              }, "Emby ↗", 8, _hoisted_25$2)
                            ]))
                          : _createCommentVNode$3("", true),
                        (__props.show.ttd_id)
                          ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_26$2, [
                              _cache[11] || (_cache[11] = _createElementVNode$3("span", { style: {"opacity":"0.4","margin-right":"6px"} }, "·", -1)),
                              _createTextVNode$3(" TTD #" + _toDisplayString$3(__props.show.ttd_id), 1)
                            ]))
                          : _createCommentVNode$3("", true)
                      ])
                    ]),
                    _createVNode$3(_component_v_row, { class: "mt-2" }, {
                      default: _withCtx$3(() => [
                        _createVNode$3(_component_v_col, {
                          cols: "6",
                          sm: "6",
                          md: "3"
                        }, {
                          default: _withCtx$3(() => [
                            _createVNode$3(KpiBox, {
                              label: "已播进度",
                              value: isMovie.value ? (movieIn.value ? '已入库' : '未入库') : `${pct.value}%`,
                              sub: isMovie.value ? '电影' : `已入库 ${haveN.value} / ${rangeN.value} 集`,
                              accent: "var(--mpt-gold)",
                              pct: isMovie.value ? (movieIn.value ? 100 : 0) : pct.value
                            }, null, 8, ["value", "sub", "pct"])
                          ]),
                          _: 1
                        }),
                        _createVNode$3(_component_v_col, {
                          cols: "6",
                          sm: "6",
                          md: "3"
                        }, {
                          default: _withCtx$3(() => [
                            _createVNode$3(KpiBox, {
                              label: "已播缺集",
                              value: isMovie.value ? '—' : `${missN.value} 集`,
                              sub: isMovie.value ? '电影无集数' : (missList.value.length ? _unref$1(fmtEpRanges)(missList.value) : '已播剧集已全部追齐'),
                              accent: isMovie.value ? 'var(--mpt-text-3)' : (missN.value ? 'rgb(var(--v-theme-warning))' : 'rgb(var(--v-theme-success))')
                            }, null, 8, ["value", "sub", "accent"])
                          ]),
                          _: 1
                        }),
                        _createVNode$3(_component_v_col, {
                          cols: "6",
                          sm: "6",
                          md: "3"
                        }, {
                          default: _withCtx$3(() => [
                            _createVNode$3(KpiBox, {
                              label: "待播计划",
                              value: isMovie.value ? '—' : `${unairedN.value} 集`,
                              sub: isMovie.value ? '电影无待播' : planSub.value,
                              accent: "rgb(var(--v-theme-info))"
                            }, null, 8, ["value", "sub"])
                          ]),
                          _: 1
                        }),
                        _createVNode$3(_component_v_col, {
                          cols: "6",
                          sm: "6",
                          md: "3"
                        }, {
                          default: _withCtx$3(() => [
                            _createVNode$3(KpiBox, {
                              label: "在途与履约",
                              value: activeClaims.value.length ? `在途 ${activeClaims.value.length}` : `${__props.show.transferred_eps || 0} / ${__props.show.confirmed_eps || 0}`,
                              sub: verifyWarnClaims.value.length ? `验真告警 ${verifyWarnClaims.value.length} · 最近 ${lastChk.value}` : `转存 ${__props.show.transferred_eps || 0} / 回写 ${__props.show.confirmed_eps || 0}`,
                              accent: verifyWarnClaims.value.length ? 'rgb(var(--v-theme-warning))' : (activeClaims.value.length ? 'rgb(var(--v-theme-info))' : 'rgb(var(--v-theme-success))'),
                              pct: wbPct.value
                            }, null, 8, ["value", "sub", "accent", "pct"])
                          ]),
                          _: 1
                        })
                      ]),
                      _: 1
                    })
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        })
      ]),
      _: 1
    }),
    (activeClaims.value.length || verifyWarnClaims.value.length)
      ? (_openBlock$5(), _createBlock$5(_component_v_card, {
          key: 1,
          class: "mb-4 plugin-card"
        }, {
          default: _withCtx$3(() => [
            _createVNode$3(_component_v_card_text, { class: "py-3" }, {
              default: _withCtx$3(() => [
                _createElementVNode$3("div", _hoisted_27$2, [
                  _createElementVNode$3("div", _hoisted_28$2, [
                    _createVNode$3(_component_v_icon, {
                      size: "18",
                      color: verifyWarnClaims.value.length ? 'warning' : 'info'
                    }, {
                      default: _withCtx$3(() => [
                        _createTextVNode$3(_toDisplayString$3(verifyWarnClaims.value.length ? 'mdi-alert-circle-outline' : 'mdi-progress-clock'), 1)
                      ]),
                      _: 1
                    }, 8, ["color"]),
                    _cache[13] || (_cache[13] = _createElementVNode$3("span", { class: "text-subtitle-2 font-weight-bold" }, "当前在途认领与 Emby 验真", -1)),
                    _createVNode$3(_component_v_chip, {
                      size: "x-small",
                      variant: "tonal",
                      color: verifyWarnClaims.value.length ? 'warning' : 'info'
                    }, {
                      default: _withCtx$3(() => [
                        _createTextVNode$3(_toDisplayString$3(verifyWarnClaims.value.length ? `验真告警 ${verifyWarnClaims.value.length} 项` : `在途 ${activeClaims.value.length} 项`), 1)
                      ]),
                      _: 1
                    }, 8, ["color"])
                  ]),
                  _createVNode$3(_component_v_btn, {
                    size: "x-small",
                    variant: "outlined",
                    rounded: "lg",
                    color: "warning",
                    "prepend-icon": "mdi-refresh",
                    loading: detailBusy.value.verify,
                    disabled: detailBusy.value.verify,
                    onClick: onVerifyRefresh
                  }, {
                    default: _withCtx$3(() => [...(_cache[14] || (_cache[14] = [
                      _createTextVNode$3("再刷 CD2 + Emby 验真", -1)
                    ]))]),
                    _: 1
                  }, 8, ["loading", "disabled"])
                ]),
                _createElementVNode$3("div", _hoisted_29$2, [
                  (_openBlock$5(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(activeClaims.value.slice(0, 6), (cl) => {
                    return (_openBlock$5(), _createElementBlock$3("div", {
                      key: cl.claim_id,
                      class: "d-flex flex-wrap align-center ga-2 text-caption px-2 py-1 rounded",
                      style: {"background":"var(--mpt-w-0024)","border":"1px solid var(--mpt-w-006)"}
                    }, [
                      _createVNode$3(_component_v_chip, {
                        size: "x-small",
                        variant: "flat",
                        color: cl.state === 'VERIFY_WARN' ? 'warning' : (cl.state === 'ORGANIZED' ? 'amber' : 'info')
                      }, {
                        default: _withCtx$3(() => [
                          _createTextVNode$3(_toDisplayString$3(claimStateZh(cl.state)), 1)
                        ]),
                        _: 2
                      }, 1032, ["color"]),
                      _createElementVNode$3("span", _hoisted_30$2, _toDisplayString$3(isMovie.value ? '电影' : `S${String(cl.season || displaySeason.value).padStart(2, '0')}E${String(cl.episode || 0).padStart(2, '0')}`), 1),
                      (cl.origin)
                        ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_31$2, _toDisplayString$3(cl.origin), 1))
                        : _createCommentVNode$3("", true),
                      (cl.decision_reason)
                        ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_32$2, "· " + _toDisplayString$3(cl.decision_reason), 1))
                        : _createCommentVNode$3("", true)
                    ]))
                  }), 128))
                ])
              ]),
              _: 1
            })
          ]),
          _: 1
        }))
      : _createCommentVNode$3("", true),
    _createVNode$3(_component_v_card, { class: "mb-4 plugin-card" }, {
      default: _withCtx$3(() => [
        _createVNode$3(_component_v_card_title, { class: "d-flex align-center" }, {
          default: _withCtx$3(() => [
            _createVNode$3(_component_v_icon, {
              size: "18",
              class: "mr-2 card-title-icon"
            }, {
              default: _withCtx$3(() => [...(_cache[15] || (_cache[15] = [
                _createTextVNode$3("mdi-grid", -1)
              ]))]),
              _: 1
            }),
            _cache[16] || (_cache[16] = _createElementVNode$3("span", { class: "card-title-text" }, "分集播出与入库状态墙", -1)),
            _createVNode$3(_component_v_spacer),
            _createVNode$3(_component_v_chip, {
              size: "small",
              variant: "outlined"
            }, {
              default: _withCtx$3(() => [
                _createTextVNode$3(_toDisplayString$3(epEnd.value ? `S${displaySeason.value}E1–E${epEnd.value}` : '电影'), 1)
              ]),
              _: 1
            })
          ]),
          _: 1
        }),
        _createVNode$3(_component_v_card_text, null, {
          default: _withCtx$3(() => [
            (!isMovie.value && seasons.value.length >= 1)
              ? (_openBlock$5(), _createElementBlock$3("div", _hoisted_33$2, [
                  _createElementVNode$3("div", _hoisted_34$2, [
                    (_openBlock$5(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(seasons.value, (s) => {
                      return (_openBlock$5(), _createBlock$5(_component_v_btn, {
                        key: s.season,
                        size: "small",
                        rounded: "lg",
                        variant: displaySeason.value === s.season ? 'elevated' : 'outlined',
                        color: (s.missing_list || []).length > 0 ? 'warning' : ((s.unaired_list || []).length > 0 ? 'info' : (displaySeason.value === s.season ? 'primary' : undefined)),
                        onClick: $event => (selectedSeason.value = s.season)
                      }, {
                        default: _withCtx$3(() => [
                          _createTextVNode$3("S" + _toDisplayString$3(s.season) + _toDisplayString$3(Number(s.total || s.max_aired || 0) > 0 ? ' · ' + (s.total || s.max_aired) + '集' : ''), 1)
                        ]),
                        _: 2
                      }, 1032, ["variant", "color", "onClick"]))
                    }), 128)),
                    (seasonsLoading.value)
                      ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_35$2, "加载季列表…"))
                      : _createCommentVNode$3("", true)
                  ])
                ]))
              : (!isMovie.value && seasonsLoading.value)
                ? (_openBlock$5(), _createElementBlock$3("div", _hoisted_36$2, "正在加载全部季…"))
                : _createCommentVNode$3("", true),
            (!isMovie.value && epEnd.value > 0)
              ? (_openBlock$5(), _createElementBlock$3("div", _hoisted_37$2, [
                  _createElementVNode$3("div", _hoisted_38$2, [
                    (_openBlock$5(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(epTiles.value, (t) => {
                      return (_openBlock$5(), _createElementBlock$3("div", {
                        key: `bar-${t.a}-${t.b}`,
                        class: _normalizeClass$3(['ep-bar-seg', t.code === 'miss' ? 'ep-bar-seg-miss' : t.code === 'unaired' ? 'ep-bar-seg-unaired' : 'ep-bar-seg-have']),
                        style: _normalizeStyle$2({ width: ((t.b - t.a + 1) / epBarTotal.value * 100) + '%', cursor: 'pointer' }),
                        onClick: $event => (toggleEpTip(t))
                      }, _toDisplayString$3((t.b - t.a + 1) / epBarTotal.value >= 0.05 ? (t.b - t.a + 1) : ''), 15, _hoisted_39$2))
                    }), 128))
                  ])
                ]))
              : _createCommentVNode$3("", true),
            (!isMovie.value)
              ? (_openBlock$5(), _createElementBlock$3("div", _hoisted_40$2, [
                  (missN.value > 0)
                    ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_41$2, [...(_cache[17] || (_cache[17] = [
                        _createElementVNode$3("span", { style: {"display":"inline-block","width":"10px","height":"10px","border-radius":"3px","background":"rgba(217, 119, 6, 0.22)","border":"1px solid rgba(245, 158, 11, 0.78)","margin-right":"4px","vertical-align":"middle"} }, null, -1),
                        _createTextVNode$3("已播缺集", -1)
                      ]))]))
                    : _createCommentVNode$3("", true),
                  (inFlightEpSet.value.size > 0)
                    ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_42$2, [...(_cache[18] || (_cache[18] = [
                        _createElementVNode$3("span", { style: {"display":"inline-block","width":"10px","height":"10px","border-radius":"3px","background":"rgba(59, 130, 246, 0.22)","border":"1px solid rgba(96, 165, 250, 0.78)","margin-right":"4px","vertical-align":"middle"} }, null, -1),
                        _createTextVNode$3("在途下载/转存", -1)
                      ]))]))
                    : _createCommentVNode$3("", true),
                  (warnEpSet.value.size > 0)
                    ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_43$2, [...(_cache[19] || (_cache[19] = [
                        _createElementVNode$3("span", { style: {"display":"inline-block","width":"10px","height":"10px","border-radius":"3px","background":"rgba(245, 158, 11, 0.28)","border":"1px solid rgba(251, 191, 36, 0.9)","margin-right":"4px","vertical-align":"middle"} }, null, -1),
                        _createTextVNode$3("待验真/告警", -1)
                      ]))]))
                    : _createCommentVNode$3("", true),
                  (haveN.value > 0)
                    ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_44$2, [...(_cache[20] || (_cache[20] = [
                        _createElementVNode$3("span", { style: {"display":"inline-block","width":"10px","height":"10px","border-radius":"3px","background":"rgba(16, 185, 129, 0.16)","border":"1px solid rgba(16, 185, 129, 0.55)","margin-right":"4px","vertical-align":"middle"} }, null, -1),
                        _createTextVNode$3("已入库", -1)
                      ]))]))
                    : _createCommentVNode$3("", true),
                  (unairedN.value > 0)
                    ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_45$2, [...(_cache[21] || (_cache[21] = [
                        _createElementVNode$3("span", { style: {"display":"inline-block","width":"10px","height":"10px","border-radius":"3px","background":"rgba(128, 128, 128, 0.06)","border":"1px dashed rgba(128, 128, 128, 0.35)","margin-right":"4px","vertical-align":"middle"} }, null, -1),
                        _createTextVNode$3("未播", -1)
                      ]))]))
                    : _createCommentVNode$3("", true)
                ]))
              : _createCommentVNode$3("", true),
            (!isMovie.value)
              ? (_openBlock$5(), _createElementBlock$3("div", _hoisted_46$2, [
                  (_openBlock$5(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(epTiles.value, (t) => {
                    return (_openBlock$5(), _createElementBlock$3("div", {
                      key: `${t.a}-${t.b}`,
                      class: "ep-tile",
                      style: _normalizeStyle$2({ background: t.bg, border: t.bd, color: t.fg, cursor: 'pointer' }),
                      onClick: $event => (toggleEpTip(t))
                    }, _toDisplayString$3(t.label), 13, _hoisted_47$2))
                  }), 128)),
                  (!epTiles.value.length)
                    ? (_openBlock$5(), _createElementBlock$3("div", _hoisted_48$2, "暂无分集范围数据"))
                    : _createCommentVNode$3("", true)
                ]))
              : (_openBlock$5(), _createBlock$5(_component_v_alert, {
                  key: 5,
                  type: movieIn.value ? 'success' : 'warning',
                  variant: "tonal",
                  density: "compact"
                }, {
                  default: _withCtx$3(() => [
                    _createTextVNode$3(_toDisplayString$3(movieIn.value ? '电影已完成入库。' : '电影尚未入库，可点击上方「MP搜索」或「TTD搜索」查找资源。'), 1)
                  ]),
                  _: 1
                }, 8, ["type"])),
            (!isMovie.value && epTip.value)
              ? (_openBlock$5(), _createElementBlock$3("div", _hoisted_49$2, [
                  _createVNode$3(_component_v_icon, {
                    size: "16",
                    style: {"color":"var(--mpt-text-3)"}
                  }, {
                    default: _withCtx$3(() => [...(_cache[22] || (_cache[22] = [
                      _createTextVNode$3("mdi-information-outline", -1)
                    ]))]),
                    _: 1
                  }),
                  _createElementVNode$3("span", null, _toDisplayString$3(epTip.value), 1)
                ]))
              : _createCommentVNode$3("", true),
            (!isMovie.value)
              ? (_openBlock$5(), _createElementBlock$3("div", {
                  key: 7,
                  class: "d-flex align-center ga-2 mt-3 px-3 py-2 rounded-lg text-body-2",
                  style: _normalizeStyle$2(missList.value.length ? 'background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.25); color: var(--mpt-gold-sub);' : 'background: rgba(16, 185, 129, 0.06); border: 1px solid rgba(16, 185, 129, 0.2); color: var(--mpt-text-1);')
                }, [
                  _createVNode$3(_component_v_icon, {
                    size: "16",
                    style: _normalizeStyle$2({ color: missList.value.length ? 'var(--mpt-gold)' : 'var(--mpt-green)' })
                  }, {
                    default: _withCtx$3(() => [
                      _createTextVNode$3(_toDisplayString$3(missList.value.length ? 'mdi-alert-circle-outline' : 'mdi-check-circle-outline'), 1)
                    ]),
                    _: 1
                  }, 8, ["style"]),
                  _createElementVNode$3("span", null, _toDisplayString$3(missList.value.length ? `已播缺集清单：${_unref$1(fmtEpRanges)(missList.value)}` : '当前已播集数已全部入库，无需补搜。'), 1)
                ], 4))
              : _createCommentVNode$3("", true)
          ]),
          _: 1
        })
      ]),
      _: 1
    }),
    _createVNode$3(_component_v_card, {
      class: "mb-4 plugin-card",
      style: {"margin-bottom":"84px"}
    }, {
      default: _withCtx$3(() => [
        _createVNode$3(_component_v_card_title, { class: "d-flex align-center" }, {
          default: _withCtx$3(() => [
            _createVNode$3(_component_v_icon, {
              size: "18",
              class: "mr-2 card-title-icon"
            }, {
              default: _withCtx$3(() => [...(_cache[23] || (_cache[23] = [
                _createTextVNode$3("mdi-history", -1)
              ]))]),
              _: 1
            }),
            _cache[24] || (_cache[24] = _createElementVNode$3("span", { class: "card-title-text" }, "最近转存与监控动态", -1)),
            _createVNode$3(_component_v_spacer),
            _createVNode$3(_component_v_chip, {
              size: "small",
              variant: "outlined"
            }, {
              default: _withCtx$3(() => [
                _createTextVNode$3("最新 " + _toDisplayString$3(recs.value.length) + " 条", 1)
              ]),
              _: 1
            })
          ]),
          _: 1
        }),
        _createVNode$3(_component_v_card_text, null, {
          default: _withCtx$3(() => [
            (recs.value.length)
              ? (_openBlock$5(), _createElementBlock$3("div", _hoisted_50$2, [
                  _createVNode$3(_component_v_table, {
                    density: "compact",
                    class: "rec-table"
                  }, {
                    default: _withCtx$3(() => [
                      _cache[25] || (_cache[25] = _createElementVNode$3("thead", null, [
                        _createElementVNode$3("tr", { style: {"height":"38px","border-bottom":"1px solid rgba(128,128,128,0.22)"} }, [
                          _createElementVNode$3("th", {
                            class: "text-start text-no-wrap",
                            style: {"width":"calc(15% + 40px)","padding":"0 8px","font-weight":"600","font-size":"13px"}
                          }, "集数"),
                          _createElementVNode$3("th", {
                            class: "text-center text-no-wrap",
                            style: {"width":"11%","padding":"0 8px","font-weight":"600","font-size":"13px"}
                          }, "时间"),
                          _createElementVNode$3("th", {
                            class: "text-center text-no-wrap",
                            style: {"width":"14%","padding":"0 8px","font-weight":"600","font-size":"13px"}
                          }, "来源"),
                          _createElementVNode$3("th", {
                            class: "text-center text-no-wrap",
                            style: {"width":"23%","padding":"0 8px","font-weight":"600","font-size":"13px"}
                          }, "画质 / 体积 / 积分"),
                          _createElementVNode$3("th", {
                            class: "text-center text-no-wrap",
                            style: {"width":"11%","padding":"0 8px","font-weight":"600","font-size":"13px"}
                          }, "状态"),
                          _createElementVNode$3("th", {
                            class: "text-center text-no-wrap",
                            style: {"width":"calc(26% - 40px)","padding":"0 8px","font-weight":"600","font-size":"13px"}
                          }, "原因 / 备注")
                        ])
                      ], -1)),
                      _createElementVNode$3("tbody", null, [
                        (_openBlock$5(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(recs.value, (r) => {
                          return (_openBlock$5(), _createElementBlock$3("tr", {
                            key: recKey(r),
                            style: {"height":"38px","border-bottom":"1px solid rgba(128,128,128,0.12)"}
                          }, [
                            _createElementVNode$3("td", _hoisted_51$2, [
                              (r._epsCount > 1)
                                ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_52$2, "共" + _toDisplayString$3(r._epsCount) + "集 · ", 1))
                                : _createCommentVNode$3("", true),
                              _createElementVNode$3("span", {
                                style: _normalizeStyle$2({ color: r._epsCount >= 1 ? 'var(--mpt-text-3)' : 'inherit' })
                              }, _toDisplayString$3(r._epsShort), 5)
                            ]),
                            _createElementVNode$3("td", _hoisted_53$2, _toDisplayString$3(_unref$1(recDisplayText)(r)), 1),
                            _createElementVNode$3("td", _hoisted_54$2, [
                              _createElementVNode$3("span", null, [
                                _createElementVNode$3("span", {
                                  style: _normalizeStyle$2({ color: r._srcColors.catColor })
                                }, _toDisplayString$3(_unref$1(dispSourceCat)(r._srcParts.cat)), 5),
                                (r._srcParts.sub)
                                  ? (_openBlock$5(), _createElementBlock$3("span", {
                                      key: 0,
                                      style: _normalizeStyle$2({ color: r._srcColors.subColor, fontWeight: String(r._srcParts.sub || '').includes('Re0') ? '600' : '400' })
                                    }, _toDisplayString$3(String(r._srcParts.sub).startsWith('→') ? ' ' + r._srcParts.sub : '/' + r._srcParts.sub), 5))
                                  : _createCommentVNode$3("", true),
                                (r._originTip)
                                  ? (_openBlock$5(), _createBlock$5(_component_v_tooltip, {
                                      key: 1,
                                      activator: "parent",
                                      location: "top",
                                      "max-width": 480
                                    }, {
                                      default: _withCtx$3(() => [
                                        _createElementVNode$3("div", _hoisted_55$2, _toDisplayString$3(r._originTip), 1)
                                      ]),
                                      _: 2
                                    }, 1024))
                                  : _createCommentVNode$3("", true)
                              ])
                            ]),
                            _createElementVNode$3("td", _hoisted_56$2, [
                              _createElementVNode$3("span", null, [
                                (r._qual.pts !== null)
                                  ? (_openBlock$5(), _createElementBlock$3(_Fragment$3, { key: 0 }, [
                                      (r._qual.q)
                                        ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_57$2, _toDisplayString$3(r._qual.q) + " · ", 1))
                                        : _createCommentVNode$3("", true),
                                      (r._qual.size)
                                        ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_58$2, _toDisplayString$3(r._qual.size) + " · ", 1))
                                        : _createCommentVNode$3("", true),
                                      _createElementVNode$3("span", {
                                        style: _normalizeStyle$2({ color: r._qual.isPaid ? 'var(--mpt-gold)' : 'var(--mpt-text-3)', fontWeight: r._qual.isPaid ? '600' : '400' })
                                      }, _toDisplayString$3(r._qual.pts), 5)
                                    ], 64))
                                  : (_openBlock$5(), _createElementBlock$3(_Fragment$3, { key: 1 }, [
                                      _createTextVNode$3(_toDisplayString$3(r._qual.text), 1)
                                    ], 64)),
                                _createVNode$3(_component_v_tooltip, {
                                  activator: "parent",
                                  location: "top",
                                  "max-width": 480
                                }, {
                                  default: _withCtx$3(() => [
                                    _createElementVNode$3("div", _hoisted_59$2, [
                                      (_openBlock$5(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(r._qualTip, (row) => {
                                        return (_openBlock$5(), _createElementBlock$3("div", {
                                          key: row.label,
                                          style: {"display":"flex","gap":"8px","font-size":"10px","line-height":"1.7"}
                                        }, [
                                          _createElementVNode$3("span", _hoisted_60$2, _toDisplayString$3(row.label), 1),
                                          _createElementVNode$3("span", {
                                            style: _normalizeStyle$2((row.tone === 'gold' ? 'color: var(--mpt-gold); font-weight: 600;' : 'color: var(--mpt-text-1);') + ' min-width: 0; white-space: normal; word-break: break-word; overflow-wrap: anywhere;')
                                          }, _toDisplayString$3(row.value), 5)
                                        ]))
                                      }), 128))
                                    ])
                                  ]),
                                  _: 2
                                }, 1024)
                              ])
                            ]),
                            _createElementVNode$3("td", {
                              class: _normalizeClass$3(['text-center text-no-wrap', r.status_dim ? 'font-weight-medium' : (r._statusStyle[1] ? 'font-weight-bold' : 'font-weight-medium')]),
                              style: _normalizeStyle$2({ width: '11%', padding: '0 8px', color: r.status_dim ? 'var(--mpt-text-3)' : r._statusStyle[0] })
                            }, [
                              _createElementVNode$3("span", null, [
                                _createTextVNode$3(_toDisplayString$3(r._statusText) + " ", 1),
                                _createVNode$3(_component_v_tooltip, {
                                  activator: "parent",
                                  location: "top",
                                  "max-width": 480
                                }, {
                                  default: _withCtx$3(() => [
                                    _createElementVNode$3("div", _hoisted_61$2, [
                                      (_openBlock$5(true), _createElementBlock$3(_Fragment$3, null, _renderList$3(_unref$1(recTimeTip)(r), (row) => {
                                        return (_openBlock$5(), _createElementBlock$3("div", {
                                          key: row.label,
                                          style: {"display":"flex","gap":"8px","font-size":"10px","line-height":"1.7"}
                                        }, [
                                          _createElementVNode$3("span", _hoisted_62$2, _toDisplayString$3(row.label), 1),
                                          _createElementVNode$3("span", {
                                            style: _normalizeStyle$2((row.tone === 'warn' ? 'color: var(--mpt-orange);' : 'color: var(--mpt-text-1);') + ' min-width: 0; white-space: normal; word-break: break-word; overflow-wrap: anywhere;')
                                          }, _toDisplayString$3(row.value), 5)
                                        ]))
                                      }), 128))
                                    ])
                                  ]),
                                  _: 2
                                }, 1024)
                              ])
                            ], 6),
                            _createElementVNode$3("td", _hoisted_63$2, [
                              _createElementVNode$3("span", null, [
                                (r.warn)
                                  ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_64$2, _toDisplayString$3(r.warn), 1))
                                  : _createCommentVNode$3("", true),
                                (!String(r._statusText || '').startsWith('已入库'))
                                  ? (_openBlock$5(), _createElementBlock$3(_Fragment$3, { key: 1 }, [
                                      (r.warn && r._reasonDisp)
                                        ? (_openBlock$5(), _createElementBlock$3("span", _hoisted_65$2, " · "))
                                        : _createCommentVNode$3("", true),
                                      _createElementVNode$3("span", _hoisted_66$2, _toDisplayString$3(_unref$1(shortReason)(r._reasonDisp || '')), 1),
                                      _createElementVNode$3("span", _hoisted_67$2, _toDisplayString$3(r._reasonDisp || ''), 1)
                                    ], 64))
                                  : _createCommentVNode$3("", true),
                                (!String(r._statusText || '').startsWith('已入库') && r._reasonFull)
                                  ? (_openBlock$5(), _createBlock$5(_component_v_tooltip, {
                                      key: 2,
                                      activator: "parent",
                                      location: "top",
                                      "max-width": 480
                                    }, {
                                      default: _withCtx$3(() => [
                                        _createElementVNode$3("div", _hoisted_68$2, _toDisplayString$3(r._reasonFull), 1)
                                      ]),
                                      _: 2
                                    }, 1024))
                                  : _createCommentVNode$3("", true)
                              ])
                            ])
                          ]))
                        }), 128))
                      ])
                    ]),
                    _: 1
                  })
                ]))
              : (_openBlock$5(), _createBlock$5(_component_v_alert, {
                  key: 1,
                  type: "info",
                  variant: "tonal",
                  density: "compact"
                }, {
                  default: _withCtx$3(() => [...(_cache[26] || (_cache[26] = [
                    _createTextVNode$3("暂无该剧近 90 天转存、整理或 PT 下载记录。", -1)
                  ]))]),
                  _: 1
                })),
            _createElementVNode$3("div", _hoisted_69$2, [
              _createVNode$3(_component_v_icon, {
                size: "small",
                style: {"color":"var(--mpt-text-3)"}
              }, {
                default: _withCtx$3(() => [...(_cache[27] || (_cache[27] = [
                  _createTextVNode$3("mdi-history", -1)
                ]))]),
                _: 1
              }),
              _createElementVNode$3("span", _hoisted_70$2, "最近一次系统回写（全部剧集）：" + _toDisplayString$3(__props.snapshot.last_status || '—'), 1)
            ])
          ]),
          _: 1
        })
      ]),
      _: 1
    })
  ]))
}
}

};

const {defineComponent: defineComponent$1} = await importShared('vue');

// 极小渲染组件：props.nodes → 返回该 VNode 数组。
// 模板语法无法插值 VNode 数组时用它承载（与 AppPage.vue / GapfillCard.vue 原先各自定义的版本相同）。
const _sfc_main$5 = defineComponent$1({
  name: 'VNodes',
  props: { nodes: { type: Array, default: () => [] } },
  setup(props) {
    return () => props.nodes
  }
});

const {toDisplayString:_toDisplayString$2,createTextVNode:_createTextVNode$2,resolveComponent:_resolveComponent$2,withCtx:_withCtx$2,createVNode:_createVNode$2,createElementVNode:_createElementVNode$2,openBlock:_openBlock$4,createElementBlock:_createElementBlock$2,createCommentVNode:_createCommentVNode$2,createBlock:_createBlock$4,withModifiers:_withModifiers$1,normalizeStyle:_normalizeStyle$1,Fragment:_Fragment$2,normalizeClass:_normalizeClass$2,mergeProps:_mergeProps$2,renderList:_renderList$2,unref:_unref} = await importShared('vue');


const _hoisted_1$2 = { style: {"color":"var(--mpt-green)","font-size":"14px"} };
const _hoisted_2$2 = { class: "gapfill-title" };
const _hoisted_3$2 = {
  key: 0,
  style: {"font-size":"13px","color":"var(--mpt-text-3)","font-weight":"400","font-variant-numeric":"tabular-nums"}
};
const _hoisted_4$2 = {
  key: 0,
  style: {"padding":"10px 20px 0"}
};
const _hoisted_5$2 = { style: {"display":"flex","justify-content":"space-between","align-items":"center","font-size":"13px","color":"var(--mpt-text-2)","margin-bottom":"6px"} };
const _hoisted_6$2 = { style: {"color":"var(--mpt-text-3)"} };
const _hoisted_7$2 = {
  key: 1,
  style: {"padding":"10px 20px 0","font-size":"13px","color":"var(--mpt-green)"}
};
const _hoisted_8$2 = {
  key: 0,
  class: "plan-toolbar"
};
const _hoisted_9$2 = {
  key: 2,
  class: "plan-toolbar-divider"
};
const _hoisted_10$2 = { class: "plan-toolbar-label" };
const _hoisted_11$1 = {
  key: 0,
  style: {"font-size":"12px","color":"var(--mpt-text-3)"}
};
const _hoisted_12$1 = {
  key: 1,
  class: "text-caption text-medium-emphasis py-2"
};
const _hoisted_13$1 = {
  key: 2,
  class: "plan-toolbar",
  style: {"margin-top":"-4px"}
};
const _hoisted_14$1 = {
  key: 3,
  class: "plan-toolbar lib-toolbar",
  style: {"margin-top":"-4px"}
};
const _hoisted_15$1 = {
  class: "d-flex flex-wrap align-center",
  style: {"flex":"1 1 auto","min-width":"0","gap":"4px"}
};
const _hoisted_16$1 = {
  key: 4,
  class: "gapfill-table-wrap",
  style: {"max-height":"600px","overflow-y":"auto"}
};
const _hoisted_17$1 = { class: "text-start" };
const _hoisted_18$1 = { key: 0 };
const _hoisted_19$1 = {
  colspan: "4",
  class: "text-center text-medium-emphasis py-4"
};
const _hoisted_20$1 = { style: {"display":"flex","gap":"10px","align-items":"flex-start"} };
const _hoisted_21$1 = ["src", "onClick"];
const _hoisted_22$1 = ["onClick"];
const _hoisted_23$1 = { style: {"min-width":"0","flex":"1"} };
const _hoisted_24$1 = { class: "gapfill-name-row" };
const _hoisted_25$1 = { class: "gapfill-name-text" };
const _hoisted_26$1 = { style: {"padding":"4px 2px","min-width":"260px"} };
const _hoisted_27$1 = {
  class: "text-caption text-medium-emphasis mt-1",
  style: {"word-break":"break-word","line-height":"1.6"}
};
const _hoisted_28$1 = ["onClick"];
const _hoisted_29$1 = {
  key: 0,
  class: "text-caption text-medium-emphasis text-truncate",
  style: {"font-size":"12px"}
};
const _hoisted_30$1 = {
  key: 1,
  style: {"margin-top":"2px"}
};
const _hoisted_31$1 = ["onClick"];
const _hoisted_32$1 = {
  key: 2,
  style: {"margin-top":"4px","padding":"4px 8px","border-radius":"6px","background":"rgba(245,158,11,0.14)","border":"1px solid rgba(245,158,11,0.45)","color":"var(--mpt-warn, #f59e0b)","font-size":"12px","font-weight":"600","line-height":"1.6","word-break":"break-word","display":"flex","flex-wrap":"wrap","align-items":"center","gap":"6px"}
};
const _hoisted_33$1 = {
  key: 3,
  style: {"margin-top":"2px"}
};
const _hoisted_34$1 = { style: {"min-width":"0"} };
const _hoisted_35$1 = {
  key: 4,
  style: {"margin-top":"6px","display":"flex","flex-wrap":"wrap","gap":"6px","align-items":"center"}
};
const _hoisted_36$1 = { class: "text-body-2" };
const _hoisted_37$1 = ["href"];
const _hoisted_38$1 = { style: {"padding":"4px 2px","min-width":"260px"} };
const _hoisted_39$1 = { class: "text-caption text-medium-emphasis" };
const _hoisted_40$1 = ["onClick"];
const _hoisted_41$1 = {
  key: 0,
  style: {"margin-top":"4px"}
};
const _hoisted_42$1 = { style: {"color":"var(--mpt-gold)","font-weight":"700"} };
const _hoisted_43$1 = { style: {"font-weight":"600"} };
const _hoisted_44$1 = ["href"];
const _hoisted_45$1 = {
  key: 1,
  style: {"word-break":"break-all"}
};
const _hoisted_46$1 = { style: {"padding":"4px 2px","min-width":"260px"} };
const _hoisted_47$1 = { style: {"color":"var(--mpt-text-3)"} };
const _hoisted_48$1 = { style: {"color":"var(--mpt-text-3)"} };
const _hoisted_49$1 = { style: {"color":"var(--mpt-text-1)","font-weight":"600"} };
const _hoisted_50$1 = { style: {"color":"var(--mpt-text-1)","font-weight":"600"} };
const _hoisted_51$1 = { key: 1 };
const _hoisted_52$1 = { class: "text-body-2" };
const _hoisted_53$1 = ["href"];
const _hoisted_54$1 = { style: {"padding":"4px 2px","min-width":"260px"} };
const _hoisted_55$1 = { class: "text-caption text-medium-emphasis" };
const _hoisted_56$1 = ["title"];
const _hoisted_57$1 = {
  key: 0,
  style: {"color":"var(--mpt-warn, #f59e0b)","font-weight":"600"}
};
const _hoisted_58$1 = ["onClick"];
const _hoisted_59$1 = {
  key: 0,
  style: {"margin-top":"4px"}
};
const _hoisted_60$1 = { style: {"color":"var(--mpt-gold)","font-weight":"700"} };
const _hoisted_61$1 = { style: {"font-weight":"600"} };
const _hoisted_62$1 = {
  key: 0,
  style: {"word-break":"break-all"}
};
const _hoisted_63$1 = { style: {"padding":"4px 2px","min-width":"260px"} };
const _hoisted_64$1 = { style: {"color":"var(--mpt-text-3)"} };
const _hoisted_65$1 = ["title"];
const _hoisted_66$1 = { key: 0 };
const _hoisted_67$1 = { style: {"color":"var(--mpt-text-3)"} };
const _hoisted_68$1 = { style: {"color":"var(--mpt-text-1)","font-weight":"600"} };
const _hoisted_69$1 = { style: {"color":"var(--mpt-text-1)","font-weight":"600"} };
const _hoisted_70$1 = ["title"];
const _hoisted_71$1 = { key: 1 };
const _hoisted_72$1 = { class: "d-flex justify-center flex-wrap ga-1" };
const _hoisted_73$1 = {
  key: 5,
  style: {"display":"flex","align-items":"center","justify-content":"center","gap":"10px","padding":"10px 0 2px"}
};
const _hoisted_74$1 = { style: {"font-size":"12.5px","color":"var(--mpt-text-3)"} };
const _hoisted_75$1 = {
  key: 6,
  class: "gapfill-summary",
  style: {"display":"grid","grid-template-columns":"28% 25% 23% 24%","border-top":"1px solid var(--mpt-w-008)","padding":"7px 0"}
};
const _hoisted_76$1 = { style: {"font-size":"15px","color":"var(--mpt-text-2)","padding-left":"12px"} };
const _hoisted_77$1 = { style: {"font-size":"15px","color":"var(--mpt-text-2)","padding-left":"12px"} };
const _hoisted_78$1 = { style: {"font-size":"15px","color":"var(--mpt-text-2)","padding-left":"12px"} };
const _hoisted_79$1 = { style: {"font-size":"13.5px","color":"var(--mpt-text-1)"} };
const _hoisted_80$1 = {
  key: 1,
  class: "gapfill-footer"
};
const _hoisted_81$1 = { class: "d-flex flex-wrap align-center ga-2" };
const _hoisted_82$1 = { class: "d-flex flex-wrap align-center ga-2" };

const {computed: computed$2,h: h$1,onMounted: onMounted$2,onUnmounted: onUnmounted$2,ref: ref$4} = await importShared('vue');


const _sfc_main$4 = {
  __name: 'PlanCard',
  props: {
  api: { type: Object, required: true },
  pluginId: { type: String, required: true },
  todaySpent: { type: Number, default: 0 },
  dailyCap: { type: Number, default: 0 },
  washExcludes: { type: Object, default: null },
  snapshot: { type: Object, default: () => ({}) },
  onShow: { type: Function },
  mode: { type: String, default: 'gapfill' }
},
  setup(__props, { expose: __expose }) {

const props = __props;
const api = createApi(props.api, props.pluginId);
const base = props.mode === 'wash' ? '/wash' : '/gapfill';
const plans = ref$4([]);
const choices = ref$4({});
const meta = ref$4({});
const loading = ref$4(false);
const loadedOnce = ref$4(false);
const loadFailed = ref$4(false);
const pendingKey = ref$4('');
const notice = ref$4(null);
const executing = ref$4(false);
const execArmed = ref$4(false);
const jobRunning = ref$4(false);
const execProgress = ref$4({ running: false, current: 0, total: 0, message: '', doneText: '' });
let execPolling = false; // 2.4.90：执行进度轮询单例，切页回来恢复时不重复开
let execPollDead = false;
const clearing = ref$4(false);
const clearArmed = ref$4(false);
const restartArmed = ref$4(false);
const collapsed = ref$4(true);
const visibleCount = ref$4(30);
const protectedList = ref$4([]);
const protectBusyKey = ref$4('');
const washFilter = ref$4('all');
const quickFilter = ref$4('');
const libFilter = ref$4(''); // 2.4.72（老板 04:10）：按媒体库筛选，空=全部库
const searchQuery = ref$4(''); // 2.4.80（老板 07:04）：标题行中间搜索框，按剧名筛选
const washExcludesData = ref$4(null);
const bulkBusy = ref$4(false);
const manualChoices = ref$4(new Set()); // 2.4.81：手动改选 key，排除项默认跳过、手动改选才参与
const bulkMode = ref$4(''); // 2.4.64：批量胶囊选中态，补全/洗版共用（老板 01:25/01:37）
const visiblePlans = computed$2(() => filteredPlans.value.slice(0, visibleCount.value));
const expanded = ref$4(new Set());
let clearArmTimer = null;

const posterByTitle = computed$2(() => {
  const m = new Map();
  for (const sh of props.snapshot?.shows || []) if (sh.title) m.set(String(sh.title), String(sh.poster || ''));
  return m
});
const posterByTmdb = computed$2(() => {
  const m = new Map();
  for (const sh of props.snapshot?.shows || []) if (sh.tmdb_id) m.set(String(sh.tmdb_id), String(sh.poster || ''));
  return m
});
// 2.4.48（老板 20:39）：海报优先用候选自带（订阅/TMDB，洗版全库无订阅也带），
// 再按 TMDB/剧名匹配快照；补全洗版一致。
function posterFor(plan) {
  return String(plan?.poster || '')
    || posterByTmdb.value.get(String(plan?.tmdb_id || '')) || ''
    || posterByTitle.value.get(String(plan?.title || '')) || ''
}
// 2.4.47（老板 19:02）：左侧恢复旧版信息密度。旧版 GapfillCard 左列：
// 剧名（+共N集徽标）/ 集数行（电影为「电影 · 未入库」）/ 状态行
// （状态彩字 · 最新 E{max_aired} · {latest_air_date}，showMetaParts）。
// 数据取快照 shows（按 sid 优先、剧名兜底）；洗版无订阅剧查不到则不显示状态行。
const showBySid = computed$2(() => {
  const m = new Map();
  for (const sh of props.snapshot?.shows || []) if (sh.sid !== null && sh.sid !== undefined) m.set(String(sh.sid), sh);
  return m
});
const showByTitle = computed$2(() => {
  const m = new Map();
  for (const sh of props.snapshot?.shows || []) if (sh.title) m.set(String(sh.title), sh);
  return m
});
function showFor(plan) {
  if (plan?.sid !== null && plan?.sid !== undefined && showBySid.value.has(String(plan.sid))) return showBySid.value.get(String(plan.sid))
  return showByTitle.value.get(String(plan?.title || '')) || null
}
function existingSizeText(plan) {
  // 2.4.73（老板 04:28）：单集含电影，现有画质后加体积。
  const eps = plan.missing_eps || plan.eps || [];
  if (plan.kind !== 'movie' && eps.length !== 1) return ''
  const det = Object.values(plan.existing_detail || {});
  const sz = det.map((d) => Number(d?.size_bytes || 0)).filter(Boolean);
  return sz.length ? ` · ${fmtSize(Math.max(...sz))}` : ''
}
function leftSubLine(plan) {
  const year = plan.year ? ` · ${plan.year}` : '';
  if (plan.kind === 'movie') {
    return props.mode === 'wash'
      ? `电影${year}${plan.current_quality ? ` · 现有 ${stripWebDl(plan.current_quality)}${existingSizeText(plan)}` : ''}`
      : `电影 · 未入库${year}`
  }
  // 2.4.47（老板 19:31）：集数范围并到季数那一行（S01 · S01E394-E431），省一行高度。
  const eps = missingLabel(plan);
  return `S${String(plan.season || 1).padStart(2, '0')}${eps ? ` · ${eps}` : ''}${props.mode === 'wash' && plan.current_quality ? ` · 现有 ${stripWebDl(plan.current_quality)}${existingSizeText(plan)}` : ''}`
}
function leftSeasonLines(plan) {
  if (plan.kind === 'movie') return [leftSubLine(plan)]
  // 多季数据：plan.seasons=[{season,eps,current_quality}] 或 plan.season_eps={5:[...],6:[...]}
  let groups = [];
  if (Array.isArray(plan.seasons) && plan.seasons.length) {
    groups = plan.seasons.map((g) => ({ season: Number(g.season || 1), eps: g.eps || g.missing_eps || [], quality: g.current_quality || '' }));
  } else if (plan.season_eps && typeof plan.season_eps === 'object' && Object.keys(plan.season_eps).length > 1) {
    groups = Object.entries(plan.season_eps).map(([sn, eps]) => ({ season: Number(sn), eps: eps || [], quality: '' }));
  }
  if (groups.length <= 1) return [leftSubLine(plan)]
  return groups.sort((a, b) => a.season - b.season).map((g) => {
    const sn = `S${String(g.season).padStart(2, '0')}`;
    const eps = epRangesLabel(g.eps || [], g.season);
    const q = props.mode === 'wash' && (g.quality || plan.current_quality) ? ` · 现有 ${stripWebDl(g.quality || plan.current_quality)}` : '';
    return `${sn}${` · ${eps}` }${q}`
  })
}
function leftEpsLong(plan) {
  return leftSeasonLines(plan).join('；').length > 180
}
function leftEpsDisplay(plan) {
  const text = leftSeasonLines(plan).join('；');
  if (!leftEpsLong(plan) || expanded.value.has(plan.key + ':eps')) return text
  return text.slice(0, 180) + '…'
}
function metaParts(plan) {
  const sh = showFor(plan);
  if (!sh) return null
  const stMap = { R: '进行中', S: '已暂停', P: '待定', N: '未开始' };
  const st = stMap[String(sh.state || '')] || String(sh.state || '');
  const stColorMap = { R: 'var(--mpt-green)', S: 'var(--mpt-text-1)', P: 'var(--mpt-blue)' };
  const stColor = stColorMap[String(sh.state || '')] || '';
  const parts = [];
  if (plan.kind !== 'movie') {
    const maxAired = Number(sh.max_aired || 0);
    // 2.4.48（老板 20:32）：状态行不带播出日期，补全洗版一致。
    if (maxAired > 0) parts.push(`最新 E${maxAired}`);
    const have = Number(sh.emby_have_total ?? sh.have_eps ?? 0);
    if (maxAired > 0 && have > 0) parts.push(`已播 ${maxAired} · 在库 ${have}`);
  }
  const rest = parts.join(' · ');
  if (!st && !rest) return null
  return { st, stColor, rest }
}
function openDetail(plan) {
  if (plan?.sid === null || plan?.sid === undefined || typeof props.onShow !== 'function') return
  props.onShow(plan.sid);
}
function toggleExpand(k) {
  const s = new Set(expanded.value);
  if (s.has(k)) s.delete(k); else s.add(k);
  expanded.value = s;
}
function organizedRangesText(plan) {
  const rs = plan.organized_not_in_emby_ranges || [];
  if (!rs.length) return ''
  const txt = rs.map(r => (r[0] === r[1] ? `E${r[0]}` : `E${r[0]}-E${r[1]}`)).join('、');
  return `（${txt.length > 60 ? txt.slice(0, 60) + '…' : txt}）`
}
function choiceOf(plan) {
  if (props.mode === 'wash' && planExcluded(plan) && !manualChoices.value.has(String(plan.key))) return 'skip'
  return choices.value[String(plan.key)] || plan.recommended || 'skip'
}
function choiceBtnProps(current, target, width) {
  const on = current === target;
  return { color: on ? 'primary' : 'var(--mpt-text-1b)', variant: on ? 'elevated' : 'outlined', style: on ? { ...SEL_ON_STYLE, width } : { width } }
}
function fmtSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`
  return `${(n / 1024 ** 3).toFixed(1)} GB`
}
function sourceText(source) {
  const s = String(source ?? '').trim(); const lower = s.toLowerCase();
  if (lower.includes('hdhaven') || s.includes('栖影')) return '栖影'
  if (lower === 'hdhive' || lower === 're0') return 'Re0'
  if (lower === 'guanying') return '观影'
  if (lower === 'seedhub') return 'SeedHub'
  return s || '—'
}
function isHavenPoints(ttd) { const s = String(ttd?.source || '').trim().toLowerCase(); return s.includes('hdhaven') || String(ttd?.source || '').includes('栖影') }
function isRe0Points(ttd) { const s = String(ttd?.source || '').trim().toLowerCase(); return s === 're0' || s === 'hdhive' || isHavenPoints(ttd) }
function effectivePoints(ttd) {
  if (!ttd) return 0
  if (ttd.is_unlocked) return 0
  if (ttd.points_known === false) return 0
  return Number(ttd.effective_points ?? ttd.points ?? 0) || 0
}
function pointsText(ttd) {
  const p = effectivePoints(ttd);
  if (ttd?.is_unlocked) return '0 分（已解锁）'
  return p === 0 ? '0 分（免费）' : `${p} 分`
}
function priText(mpPri, priority) {
  const v = mpPri ?? priority;
  return v === null || v === undefined ? '优先级 —' : `优先级 ${v}`
}
function epRangesLabel(eps, season) {
  const nums = [...new Set((eps || []).map(Number))].sort((a, b) => a - b);
  const ss = String(season || 1).padStart(2, '0');
  return mergeRanges(nums).map(([a, b]) => a === b ? `S${ss}E${String(a).padStart(2, '0')}` : `S${ss}E${String(a).padStart(2, '0')}-E${String(b).padStart(2, '0')}`).join('、') || '—'
}
function missingLabel(plan) {
  if (plan.kind === 'movie') return '电影未入库'
  return epRangesLabel(plan.missing_eps || [], plan.season || 1)
}
function coversCount(res) {
  return new Set((res.covers || []).map(Number)).size
}
function packParts(plan, res) {
  const label = packLabel(plan, res);
  if (!label) return null
  const m = label.match(/^(.*)，本次只(补|洗) (.+?)（共 \d+ 集）$/);
  if (!m) return null
  return { head: m[1], verb: m[2], eps: m[3], count: coversCount(res) }
}
function coversLabel(plan, res) {
  if (plan.kind === 'movie') return '整部'
  return epRangesLabel(res.covers || [], plan.season || 1)
}
// 2.4.46：包资源明示整包范围与本次覆盖（大小是整包大小，不是单集）。
function packLabel(plan, res) {
  if (plan.kind === 'movie') return ''
  const covers = (res.covers || []).length;
  const b = Number(res.pack_begin || 0); const e = Number(res.pack_end || 0);
  if (b > 0 && e >= b && (e - b + 1) > covers) {
    return `整包 ${epRangesLabel(Array.from({ length: e - b + 1 }, (_, i) => b + i), plan.season || 1)}（共 ${e - b + 1} 集），本次只${props.mode === 'wash' ? '洗' : '补'} ${coversLabel(plan, res)}（共 ${coversCount(res)} 集）`
  }
  const ec = Number(res.ep_count || 0);
  if (ec > covers && covers > 0) {
    return `整包共 ${ec} 集，本次只${props.mode === 'wash' ? '洗' : '补'} ${coversLabel(plan, res)}（共 ${coversCount(res)} 集）`
  }
  return ''
}
function planHasPack(planSide) {
  return (planSide?.resources || []).some((r) => {
    const covers = (r.covers || []).length;
    const b = Number(r.pack_begin || 0); const e = Number(r.pack_end || 0);
    return (b > 0 && e >= b && (e - b + 1) > covers) || Number(r.ep_count || 0) > covers
  })
}
// 2.4.46（老板 18:43）：资源标识——单集只写 MP/TTD，包资源加括号备注合集与包集数，一眼分清。
function resIsPack(res) {
  const b = Number(res.pack_begin || 0); const e = Number(res.pack_end || 0);
  return Number(res.ep_count || 0) > 1 || (b > 0 && e > b) || (res.covers || []).length > 1
}
function resKindLabel(plan, res, label) {
  if (plan.kind === 'movie' || !resIsPack(res)) return label
  const b = Number(res.pack_begin || 0); const e = Number(res.pack_end || 0);
  const ec = Number(res.ep_count || 0) || (b > 0 && e >= b ? e - b + 1 : (res.covers || []).length);
  const range = b > 0 && e > b ? `${epRangesLabel(Array.from({ length: e - b + 1 }, (_, i) => b + i), plan.season || 1)} ` : '';
  return `${label}（合集·${range}共 ${ec} 集）`
}
function sideKindLabel(plan, side, label) {
  if (plan.kind === 'movie') return label
  const ress = side?.resources || [];
  const packs = ress.filter(resIsPack).length;
  if (!packs) return label
  return packs === ress.length ? `${label}（合集）` : `${label}（合集+单集）`
}
function mpResUrl(plan, res) {
  // 既有口径：MP 资源跳 MP 搜索结果核对。
  return mpSearchUrl(plan.title, plan.kind === 'movie',
    (typeof window !== 'undefined' && window.location && window.location.origin) || '')
}
function mpTorrentUrl(res) {
  // 2.4.68（老板 02:46）：MP 明细标题跳种子页面（page_url），不是 MP 搜索结果页；TTD 明细标题不跳。
  const u = String(res.page_url || '').trim();
  return /^https?:\/\//i.test(u) ? u : ''
}
function ttdSideUrl(plan) {
  // 2.4.69（老板 02:55/02:56）：TTD 列首行对应到该资源 TTD 搜索结果页，
  // 和详情页 TTD 搜索同款构造（ttdSearchUrl：tmdb_id+标题，ttd_base 容器地址换浏览器当前 hostname）。
  // 不是分享链接——存量候选 share_url 全为空（洗版16/16、补全5/5），2.4.68 无链接不跳等于没生效。
  return ttdSearchUrl({ title: plan.title, tmdbId: plan.tmdb_id || '',
    isMovie: plan.kind === 'movie',
    ttdBase: props.snapshot?.quick_config?.ttd_base || '' })
}
// ---- 2.4.46 对照旧版候选表恢复悬浮（老板 18:36）：剧名/方案/资源明细都给悬浮，
// 只挂目标元素本身。内容口径照旧版 mpTipNodes/ttdTipNodes（有啥写啥、空字段跳过）。
// 2.4.47（老板 19:18）：明细按覆盖起始集升序，序号随排序编号；
// 电影按优先级/画质序。只改呈现顺序，不改方案选择与执行。
function sortedResources(plan, side) {
  const ress = [...(side?.resources || [])];
  const pri = (r) => Number(r.pri ?? r.mp_pri ?? r.priority ?? -1);
  if (plan.kind === 'movie') return ress.sort((a, b) => pri(b) - pri(a) || Number(b.rank || 0) - Number(a.rank || 0))
  const start = (r) => Math.min(...(r.covers || [Number.MAX_SAFE_INTEGER]).map(Number));
  const end = (r) => Math.max(...(r.covers || [0]).map(Number));
  return ress.sort((a, b) => start(a) - start(b) || end(a) - end(b) || pri(b) - pri(a))
}
// 2.4.47（老板 19:21）：大小双口径——体积大小（整包实际体积）与优惠后大小
// （按促销下载折扣算下载量：免费=0、50%=一半）。无优惠只显示一个并注明无优惠；
// 有促销但折扣数据取不到（存量候选）标优惠后未知，不臆测。
function dualSizeText(resources) {
  const ress = resources || [];
  const total = ress.reduce((a, r) => a + (Number(r.size_bytes) || 0), 0);
  if (!total) return '—'
  let discounted = 0;
  let hasPromo = false;
  let unknown = false;
  for (const r of ress) {
    const size = Number(r.size_bytes) || 0;
    const f = r.download_factor;
    if (f === null || f === undefined) {
      if (r.promotion) unknown = true;
      discounted += size;
    } else {
      if (Number(f) < 1) hasPromo = true;
      discounted += size * Number(f);
    }
  }
  // 2.4.48（老板 20:30）：括号口径合并简写，不再括号堆叠。
  if (unknown) return `${fmtSize(total)} · 优惠后未知`
  if (!hasPromo || Math.round(discounted) === total) return `${fmtSize(total)} · 无优惠`
  return `${fmtSize(total)} · 优惠后 ${fmtSize(discounted)}`
}
function sizeLineText(side) {
  const base = dualSizeText(side?.resources);
  return planHasPack(side) && base !== '—' ? `${base} · 整包` : base
}
function promoText(res) {
  const parts = [];
  if (res.promotion) parts.push(String(res.promotion));
  if (res.hit_and_run || res.hr) parts.push('HR');
  return parts.join(' · ')
}
function fullTitle(plan) {
  const t = String(plan.title || '').trim();
  const y = plan.year ? String(plan.year) : '';
  return y && !t.includes(y) ? `${t} (${y})` : t
}
function washReasonLines(plan) {
  const byCh = plan.wash_reasons_by_channel || {};
  const lines = [];
  const dedup = (arr) => [...new Set((arr || []).map((x) => String(x).trim()).filter(Boolean))].join('；');
  if ((byCh.mp || []).length) lines.push({ ch: 'MP', color: 'var(--mpt-purple-2)', text: dedup(byCh.mp) });
  if ((byCh.ttd || []).length) lines.push({ ch: 'TTD', color: 'var(--mpt-blue)', text: dedup(byCh.ttd) });
  if (!lines.length && (plan.wash_reasons || []).length) lines.push({ ch: '洗版', color: 'var(--mpt-gold)', text: dedup(plan.wash_reasons) });
  return lines
}
function reasonDisplay(plan, ln) {
  // expanded 是 ref(Set)，脚本里须 .value（模板里自动解包）；写成 expanded.has 会让有洗版理由的行整表渲染崩掉（候选不显示根因）。
  if (expanded.value.has(plan.key + ':reason') || ln.text.length <= 180) return ln.text
  return ln.text.slice(0, 180) + '…'
}
function washReasonText(plan) {
  const byCh = plan.wash_reasons_by_channel || {};
  const parts = [];
  if ((byCh.mp || []).length) parts.push(`MP：${byCh.mp.join('；')}`);
  if ((byCh.ttd || []).length) parts.push(`TTD：${byCh.ttd.join('；')}`);
  if (parts.length) return parts.join('；')
  return (plan.wash_reasons || []).join('；')
}
// 2.4.47（老板 19:08）：现有资源完整信息悬浮——Emby 文件信息读得到的都写。
// 2.4.68（老板 02:40）：未知项整行隐藏，只显示已知信息，不再标未知。
// 存量候选无 existing_detail 时回退 current_quality 一行。
function existingTipLines(plan) {
  const detail = plan.existing_detail || {};
  const eps = Object.keys(detail).sort((a, b) => Number(a) - Number(b));
  if (!eps.length) {
    return plan.current_quality
      ? [{ label: '现有画质', value: plan.current_quality },
         { label: '说明', value: '完整文件信息需重新扫描后显示', tone: 'wrap' }]
      : []
  }
  const lines = [];
  const seen = new Set();
  for (const ep of eps) {
    const d = detail[ep] || {};
    const sig = [d.quality_text, d.size_bytes, d.video_codec, d.width, d.height].join('|');
    if (seen.has(sig) && eps.length > 1) continue
    seen.add(sig);
    const push = (label, value, tone) => { const v = String(value ?? '').trim(); if (v && v !== '未知' && v !== '画质未知') lines.push({ label, value: v, tone: tone || 'value' }); };
    if (plan.kind !== 'movie' && eps.length > 1) push('集数', epRangesLabel([Number(ep)], plan.season || 1));
    push('画质', d.quality_text);
    push('分辨率', d.width && d.height ? `${d.width}×${d.height}` : (d.rank ? `${d.rank}p` : ''));
    push('片源', d.quality);
    push('动态范围', d.dolby_vision ? '杜比视界' : (d.video_range || (Number(d.dyn_tier || 0) >= 2 ? 'HDR' : '')));
    push('编码', d.video_codec);
    if (d.high_bitrate) push('高码', 'HQ');
    push('大小', d.size_bytes ? fmtSize(d.size_bytes) : '');
    if (plan.kind !== 'movie' && d.size_bytes) push('单集平均', fmtSize(d.size_bytes) + '/集');
    if (d.video_bitrate) push('视频码率', `${(Number(d.video_bitrate) / 1e6).toFixed(1)} Mbps`);
    push('音频', (d.audio || []).join(' / '));
    push('容器', d.container);
    if (d.file_name) push('文件名', d.file_name, 'wrap');
  }
  return lines
}
// 2.4.47（老板 19:35）：左侧只留一个悬浮窗，滑到名称处显示，分行详细——
// 完整名称/集数/现有完整信息/洗版理由按渠道/媒体库/状态已播在库，补全洗版同口径。
function leftTipNodes(plan) {
  const lines = [{ label: '', value: `《${fullTitle(plan)}》`, tone: 'title' }];
  const push = (label, value, tone) => { const v = String(value ?? '').trim(); if (v) lines.push({ label, value: v, tone: tone || 'value' }); };
  if (plan.kind === 'movie') push('类型', props.mode === 'wash' ? '电影' : '电影 · 未入库');
  else leftSeasonLines(plan).forEach((line) => push('集数', line));
  push('共', `${plan.missing_count} 集`);
  const meta = metaParts(plan);
  if (meta) push('状态', [meta.st, meta.rest].filter(Boolean).join(' · '));
  if (props.mode === 'wash') {
    existingTipLines(plan).forEach((l) => lines.push(l));
    const byCh = plan.wash_reasons_by_channel || {};
    // 2.4.72（老板 04:08）：悬浮洗版理由亮色突出，MP 紫/TTD 蓝与渠道色一致。
    if ((byCh.mp || []).length) push('洗版理由 MP', byCh.mp.join('；'), 'reason-mp');
    if ((byCh.ttd || []).length) push('洗版理由 TTD', byCh.ttd.join('；'), 'reason-ttd');
    if (!(byCh.mp || []).length && !(byCh.ttd || []).length && washReasonText(plan)) push('洗版理由', washReasonText(plan), 'reason');
  }
  push('媒体库', (plan.libraries || []).join('、') || plan.library || '');
  if ((plan.notes || []).length) push('备注', plan.notes.join('；'), 'wrap');
  return tipNodes(lines)
}
function planSideTipNodes(plan, side, label) {
  // 2.4.71（老板 03:54）：覆盖悬浮层级优化——标题/覆盖清单白色集数+共多少集/
  // 未覆盖橙黄/积分金色，与明细本次只补白色共多少集同口径。
  const rows = [];
  const row = (lab, value, color, count) => rows.push(h$1('div', { style: 'font-size: 10px; line-height: 1.7; white-space: normal; word-break: break-word' }, [
    h$1('span', { style: 'color: rgba(255,255,255,0.55)' }, lab + '：'),
    h$1('span', { style: `color: ${color}; font-weight: 600` }, value),
    count ? h$1('span', { style: 'color: rgba(255,255,255,0.55)' }, `（共 ${count} 集）`) : null
  ]));
  rows.push(h$1('div', { style: 'font-size: 10px; font-weight: 700; color: rgba(255,255,255,0.95); margin-bottom: 4px' },
    `${label} 覆盖情况`));
  const covered = [...new Set((side.covered_eps || []).map(Number))];
  const uncovered = [...new Set((side.uncovered_eps || []).map(Number))];
  if (covered.length && plan.kind !== 'movie') {
    row('覆盖清单', epRangesLabel(covered, plan.season || 1), 'rgba(255,255,255,0.95)', covered.length);
  }
  if (uncovered.length) {
    row('未覆盖', epRangesLabel(uncovered, plan.season || 1), '#fb923c', uncovered.length);
  }
  if (label === 'TTD') {
    row('积分', `${side.total_points} 分${planPointsUnknown(plan) ? '（积分未知，按 0 分预估）' : ''}`,
      Number(side.total_points) > 0 ? '#fbbf24' : 'rgba(255,255,255,0.95)');
  }
  if (rows.length === 1) {
    rows.push(h$1('div', { style: 'font-size: 10px; line-height: 1.7; color: #34d399; font-weight: 600' },
      plan.kind === 'movie' ? '整部覆盖' : '全部覆盖，无未覆盖集'));
  }
  return rows
}
function planPointsUnknown(plan) {
  return (plan.ttd_plan?.resources || []).some((r) => isRe0Points(r) && r.points_known === false)
}
function avgPerEpText(res) {
  const per = Number(res.size_per_episode_bytes || 0);
  if (per > 0) return fmtSize(per)
  const bytes = Number(res.size_bytes || 0); const ec = Number(res.ep_count || 0);
  return bytes > 0 && ec > 1 ? fmtSize(bytes / ec) : ''
}
function ttdChoiceTip(plan) {
  const ress = plan.ttd_plan?.resources || [];
  if (!ress.length) return '无 TTD 候选，无法选择'
  const skip = ress.filter((r) => r.decision === 'skip');
  if (!skip.length) return ''
  return `系统建议不选 TTD（${skip.length}/${ress.length} 个资源判定为不值得转存）\n仍可手动选择，后端会按你的选择执行。`
}
function tipNodes(lines) {
  return lines.map((it) => {
    if (it.tone === 'title') return h$1('div', { style: 'font-size: 10px; font-weight: 600; color: rgba(255,255,255,0.95); margin-bottom: 5px; line-height: 1.5; white-space: normal; word-break: break-word' }, it.value)
    if (it.tone === 'badges') return h$1('div', { style: 'font-size: 10px; color: rgba(255,255,255,0.85); margin-bottom: 6px; line-height: 1.5' }, it.value)
    const wrap = it.tone === 'wrap' || String(it.tone || '').startsWith('reason');
    const reasonColor = it.tone === 'reason-mp' ? '#c084fc' : it.tone === 'reason-ttd' ? '#60a5fa' : it.tone === 'reason' ? '#fbbf24' : '';
    return h$1('div', { style: `font-size: 10px; line-height: 1.7; ${wrap ? 'white-space: normal; word-break: break-word' : 'white-space: nowrap'}` }, [
      h$1('span', { style: reasonColor ? `color: ${reasonColor}; font-weight: 700` : 'color: rgba(255,255,255,0.55)' }, it.label + '：'),
      h$1('span', { style: 'color: rgba(255,255,255,0.95); font-weight: 600' }, it.value) // 2.4.73 老板04:26：只小标题着色，理由保持原色
    ])
  })
}
function mpTipNodes(plan, res) {
  const lines = [];
  const push = (label, value, tone) => { const s = String(value ?? '').trim(); if (s) lines.push({ label, value: s, tone: tone || 'value' }); };
  push('', res.title, 'title');
  push('站点', res.site_name);
  push('画质', qualityWithTags(res));
  push('音频编码', res.audio_encode);  // 2.5.13：原始数据有值就显示，空值 push 自动跳过
  push('大小', (res.size_str || fmtSize(res.size_bytes)) + (packLabel(plan, res) ? '（整包大小）' : ''));
  if (avgPerEpText(res)) push('单集平均', avgPerEpText(res) + '/集');
  if (res.seeders !== undefined && res.seeders !== null) push('做种', String(res.seeders) + ' 人');
  push('优先级', priText(res.pri, res.priority));
  push('促销', res.promotion);
  const grp = String(res.title || '').match(/-([A-Za-z0-9][A-Za-z0-9\-_]{1,20})\s*$/);
  if (grp && !/^(2160p|1080p|720p|4K|WEB|DL|HDR|DV|HEVC|AAC|DDP)$/i.test(grp[1])) push('发布组', grp[1]);
  push('覆盖', coversLabel(plan, res));
  if (packLabel(plan, res)) push('整包', packLabel(plan, res), 'wrap');
  push('详情页', res.page_url, 'wrap');
  return tipNodes(lines)
}
function ttdTipNodes(res) {
  const st = String(res.validate_status || '').toLowerCase();
  if (st === 'invalid' || st === 'fail' || st === 'failed') return []
  if (String(res.validation_label || '').includes('无效')) return []
  const lines = [];
  const push = (label, value, tone) => { const s = String(value ?? '').trim(); if (s) lines.push({ label, value: s, tone: tone || 'value' }); };
  const joinList = (v) => Array.isArray(v) ? v.filter(Boolean).join(' / ') : String(v || '');
  push('', res.source_title, 'title');
  push('发布者', res.sharer);
  const pts = isRe0Points(res) ? (res.is_unlocked ? '已解锁' : (effectivePoints(res) > 0 ? effectivePoints(res) + ' 积分' : '0 分')) : '';
  const badges = [sourceText(res.source), res.provider, pts, res.size || fmtSize(res.size_bytes)].filter(Boolean);
  if (badges.length) push('', badges.join(' · '), 'badges');
  if (res.unlocked_users_count !== undefined && res.unlocked_users_count !== null) push('已解锁', res.unlocked_users_count + ' 人');
  const specTags = Array.isArray(res.resource_spec_tags) ? res.resource_spec_tags.filter(Boolean) : [];
  push('规格', specTags.length ? specTags.join(' · ') : res.resource_specification);
  push('音频编码', res.audio_encode);  // 2.5.13：同上
  if (res.dolby_vision) push('杜比视界', '是');
  push('字幕语言', joinList(res.subtitle_languages));
  push('字幕类型', joinList(res.subtitle_types));
  push('校验', res.validation_label);
  if (res.is_official) push('是否官方', '是');
  push('分享链接', res.share_url, 'wrap');
  push('备注', res.source_msg, 'wrap');
  push('发布时间', res.published_at);
  push('频道标题', res.channel_title);
  return tipNodes(lines)
}
const autoActive = computed$2(() => {
  const aw = meta.value?.auto;
  return props.mode === 'wash' && !!aw && aw.enabled !== false
    && (aw.status === 'running' || aw.status === 'paused')
});
const metaText = computed$2(() => {
  if (props.mode !== 'wash') return ''
  const aw = meta.value?.auto;
  let autoLine = '';
  if (aw) {
    if (aw.enabled === false) autoLine = '自动扫库：已关闭（快捷配置可打开）';
    else if (aw.status === 'running' || aw.status === 'paused') {
      autoLine = `自动扫库${aw.status === 'paused' ? '让路暂停' : '进行中'}：已扫 ${aw.scanned ?? 0}/${aw.total ?? 0} 部（${aw.pct ?? 0}%）`;
      if (aw.current_title) autoLine += ` · 当前《${aw.current_title}》`;
      if (aw.batches) autoLine += ` · 第 ${aw.batch_no ?? 0}/${aw.batches} 批（每批 ${aw.batch_size ?? 10} 部，批间休息 ${aw.rest_seconds ?? 15} 秒）`;
      if (aw.status === 'paused' && aw.pause_reason) autoLine += ` · ${aw.pause_reason}，静默后自动续扫`;
      if (aw.failed_pending) autoLine += ` · 失败待重扫 ${aw.failed_pending} 部`;
      if (aw.new_pending) autoLine += ` · 新入库待小扫 ${aw.new_pending} 部`;
    } else if (aw.status === 'waiting' && aw.next_due_at) {
      const d = new Date(Number(aw.next_due_at) * 1000);
      autoLine = `自动扫库：本轮已完成（扫 ${aw.scanned ?? 0}/${aw.total ?? 0} 部，候选 ${aw.candidates ?? 0} 部），下一轮 ${d.getMonth() + 1}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
  }
  if (!meta.value?.libraries) return autoLine
  let t = `纳入媒体库：${(meta.value.libraries || []).join('、') || '无'}；全库共 ${meta.value.found ?? 0} 部，已扫 ${meta.value.scanned ?? 0} 部`;
  if (meta.value.batches) t += `（分 ${meta.value.batches} 批、每批 ${meta.value.batch_size ?? 10} 部、批间休息 ${meta.value.rest_seconds ?? 15} 秒）`;
  if (meta.value.partial) t += '；扫描进行中，候选分批累积呈现';
  if ((meta.value.excluded || []).length) t += `；未纳入：${meta.value.excluded.join('、')}`;
  return autoLine ? `${autoLine}；${t}` : t
});
// 2.4.58（老板 00:38）：每日积分上限以快捷配置当前值（乐观层）为准，快照是旧值会显示 100 不变。
const dailyCap = computed$2(() => Number(props.dailyCap) || Number(props.snapshot?.quick_config?.daily_points_cap) || 100);
const remain = computed$2(() => Math.max(0, dailyCap.value - (props.todaySpent || 0)));
// 洗版排除（2.4.81 老板 07:40）：全部列表含排除项，默认跳过、手动改选才参与。
const washExcludes = computed$2(() => {
  const src = props.washExcludes || washExcludesData.value || {};
  return { iso: src.iso !== false, bdmv: src.bdmv !== false, strm_no_info: !!src.strm_no_info, wash_protect: src.wash_protect !== false, sensitive: src.sensitive !== false }
});
function planExcluded(plan) {
  if (props.mode !== 'wash') return false
  return (plan.exclude_tags || []).some((t) => washExcludes.value[t])
}
const washableCount = computed$2(() => plans.value.filter((p) => !planExcluded(p)).length);
const baseFilteredPlans = computed$2(() => {
  if (props.mode !== 'wash' || washFilter.value === 'all') return plans.value
  // 2.4.89（老板 13:52）：全部候选胶囊再点切换全部可洗版，隐藏排除项。
  if (washFilter.value === 'washable') return plans.value.filter((p) => !planExcluded(p))
  return plans.value.filter((p) => (p.exclude_tags || []).includes(washFilter.value))
});
function planLibraries(plan) {
  const libs = [];
  for (const x of plan.libraries || []) if (String(x || '').trim()) libs.push(String(x).trim());
  if (plan.library && String(plan.library).trim()) libs.push(String(plan.library).trim());
  for (const nt of plan.notes || []) {
    const m = String(nt).match(/^媒体库：\s*(.+)$/);
    if (m) m[1].split(/[、,，]/).forEach((x) => { if (x.trim()) libs.push(x.trim()); });
  }
  return [...new Set(libs)]
}
const libraryOptions = computed$2(() => {
  const counts = new Map();
  for (const p of baseFilteredPlans.value) for (const lib of planLibraries(p)) counts.set(lib, (counts.get(lib) || 0) + 1);
  // 2.4.73（老板 04:22）：按 Emby 库排序（meta.libraries 为 Emby 媒体库顺序），不是部数。
  const order = new Map((meta.value.libraries || []).map((n, i) => [String(n), i]));
  return [...counts.entries()].map(([name, count]) => ({ name, count }))
    .sort((a, b) => (order.get(a.name) ?? 999) - (order.get(b.name) ?? 999) || a.name.localeCompare(b.name, 'zh'))
});
function setQuickFilter(v) {
  quickFilter.value = quickFilter.value === v ? '' : v;
  visibleCount.value = 30;
}
function planHasFreeOption(p) {
  const mpCov = Number(p?.mp_plan?.covered_count || 0) > 0;
  const ttdCov = Number(p?.ttd_plan?.covered_count || 0) > 0 && Number(p?.ttd_plan?.total_points || 0) === 0;
  return mpCov || ttdCov
}
function planNeedsPaidOnly(p) {
  return !planHasFreeOption(p) && Number(p?.ttd_plan?.covered_count || 0) > 0 && Number(p?.ttd_plan?.total_points || 0) > 0
}
function planHasNoMatch(p) {
  return Number(p?.mp_plan?.covered_count || 0) <= 0 && Number(p?.ttd_plan?.covered_count || 0) <= 0
}
function planIsRunningSub(p) {
  const sh = showFor(p);
  return !!sh && String(sh.state || '').toUpperCase() === 'R'
}
function planReasonAllText(p) {
  const byCh = p?.wash_reasons_by_channel || {};
  return [...(byCh.mp || []), ...(byCh.ttd || []), ...(p?.notes || [])].join(' ')
}
const gapfillFreeCount = computed$2(() => plans.value.filter(planHasFreeOption).length);
const gapfillPaidCount = computed$2(() => plans.value.filter(planNeedsPaidOnly).length);
const gapfillNoneCount = computed$2(() => plans.value.filter(planHasNoMatch).length);
const runningSubCount = computed$2(() => plans.value.filter(planIsRunningSub).length);
const washMagCounts = computed$2(() => {
  let res = 0; let dv = 0; let sub = 0;
  for (const p of plans.value) {
    const txt = planReasonAllText(p);
    if (/分辨率|1080p→2160p|720p→|→4K|→2160p/i.test(txt)) res++;
    if (/动态范围|杜比视界|\bDV\b|HDR/i.test(txt)) dv++;
    if (/中字|字幕|特效|国语|国配/.test(txt)) sub++;
  }
  return { res, dv, sub }
});
async function onPlanVerifyRefresh(plan) {
  try {
    const data = await api.post('/verify_refresh', { tmdb_id: plan?.tmdb_id || '' });
    notice.value = { type: 'info', text: data?.message || `已为《${plan?.title || ''}》触发 CD2 + Emby 精准刷新验真` };
  } catch (e) {
    notice.value = { type: 'error', text: e instanceof Error ? e.message : '触发验真刷新失败' };
  }
}
const filteredPlans = computed$2(() => {
  let list = baseFilteredPlans.value;
  if (quickFilter.value) {
    if (quickFilter.value === 'free') list = list.filter(planHasFreeOption);
    else if (quickFilter.value === 'paid') list = list.filter(planNeedsPaidOnly);
    else if (quickFilter.value === 'none') list = list.filter(planHasNoMatch);
    else if (quickFilter.value === 'running') list = list.filter(planIsRunningSub);
    else if (quickFilter.value === 'up_res') list = list.filter((p) => /分辨率|1080p→2160p|720p→|→4K|→2160p/i.test(planReasonAllText(p)));
    else if (quickFilter.value === 'up_dv') list = list.filter((p) => /动态范围|杜比视界|\bDV\b|HDR/i.test(planReasonAllText(p)));
    else if (quickFilter.value === 'up_sub') list = list.filter((p) => /中字|字幕|特效|国语|国配/.test(planReasonAllText(p)));
  }
  if (libFilter.value) list = list.filter((p) => planLibraries(p).includes(libFilter.value));
  const q = String(searchQuery.value || '').trim().toLowerCase();
  if (q) list = list.filter((p) => String(p.title || '').toLowerCase().includes(q));
  return list
});
const filterActive = computed$2(() =>
  (props.mode === 'wash' && washFilter.value !== 'all')
  || !!quickFilter.value
  || !!libFilter.value
  || !!String(searchQuery.value || '').trim());
const emptyText = computed$2(() => {
  const q = String(searchQuery.value || '').trim();
  if (q) return `没有匹配「${q}」的候选，换个关键词或清空搜索`
  if (props.mode === 'wash' && washFilter.value === 'washable') return '全部可洗版下暂无候选（排除项已隐藏，再点全部可洗版切回全部候选）'
  if (props.mode === 'wash' && washFilter.value !== 'all') return '该排除标签下暂无候选'
  if (libFilter.value) return `「${libFilter.value}」库下暂无候选`
  return '暂无候选'
});
function tagCount(tag) {
  return plans.value.filter((p) => (p.exclude_tags || []).includes(tag)).length
}
const totalEps = computed$2(() => filteredPlans.value.filter((p) => choiceOf(p) !== 'skip' || !planExcluded(p)).reduce((a, p) => a + (Number(p.missing_count) || 0), 0));
const selMp = computed$2(() => filteredPlans.value.filter((p) => choiceOf(p) === 'mp').length);
const selTtd = computed$2(() => filteredPlans.value.filter((p) => choiceOf(p) === 'ttd').length);
const selSkip = computed$2(() => filteredPlans.value.filter((p) => choiceOf(p) === 'skip').length);
const selMpEps = computed$2(() => filteredPlans.value.filter((p) => choiceOf(p) === 'mp').reduce((a, p) => a + (p.mp_plan?.covered_count || 0), 0) + filteredPlans.value.filter((p) => choiceOf(p) === 'mixed').reduce((a, p) => a + (p.mixed_plan?.resources || []).filter((r) => r.channel === 'mp').reduce((x, r) => x + (r.covers?.length || 0), 0), 0));
const selTtdEps = computed$2(() => filteredPlans.value.filter((p) => choiceOf(p) === 'ttd').reduce((a, p) => a + (p.ttd_plan?.covered_count || 0), 0) + filteredPlans.value.filter((p) => choiceOf(p) === 'mixed').reduce((a, p) => a + (p.mixed_plan?.resources || []).filter((r) => r.channel === 'ttd').reduce((x, r) => x + (r.covers?.length || 0), 0), 0));
const execEps = computed$2(() => selMpEps.value + selTtdEps.value);
const sumMpRes = computed$2(() => filteredPlans.value.filter((p) => choiceOf(p) === 'mp').reduce((a, p) => a + (p.mp_plan?.resource_count || 0), 0));
const selMpResources = computed$2(() => filteredPlans.value.filter((p) => choiceOf(p) === 'mp').flatMap((p) => p.mp_plan?.resources || []));
const selTtdResources = computed$2(() => filteredPlans.value.filter((p) => choiceOf(p) === 'ttd').flatMap((p) => p.ttd_plan?.resources || []));
const sumMpBytes = computed$2(() => filteredPlans.value.filter((p) => choiceOf(p) === 'mp').reduce((a, p) => a + (p.mp_plan?.total_size_bytes || 0), 0));
const sumTtdRes = computed$2(() => filteredPlans.value.filter((p) => choiceOf(p) === 'ttd').reduce((a, p) => a + (p.ttd_plan?.resource_count || 0), 0));
const sumTtdBytes = computed$2(() => filteredPlans.value.filter((p) => choiceOf(p) === 'ttd').reduce((a, p) => a + (p.ttd_plan?.total_size_bytes || 0), 0));
const needPts = computed$2(() => filteredPlans.value.filter((p) => choiceOf(p) === 'ttd').reduce((a, p) => a + (p.ttd_plan?.total_points || 0), 0) + filteredPlans.value.filter((p) => choiceOf(p) === 'mixed').reduce((a, p) => a + (p.mixed_plan?.total_points || 0), 0));
const overLimit = computed$2(() => needPts.value > remain.value);
const needPtsColor = computed$2(() => (overLimit.value ? 'warning' : undefined));

// 2.4.87：双定时器合并单定时器 + load in-flight 合并，
// 自动扫库刷新与作业轮询不再各开一路重复打接口。
let reloadTimer = null;
let loadSeq = 0;
let loadPromise = null;
function scheduleReload() {
  if (reloadTimer) { clearTimeout(reloadTimer); reloadTimer = null; }
  const aw = meta.value?.auto;
  const autoBusy = props.mode === 'wash' && aw
    && (aw.status === 'running' || aw.status === 'paused');
  const jobBusy = jobRunning.value && !collapsed.value;
  if (autoBusy || jobBusy) reloadTimer = setTimeout(() => load(true), 15000);
}
function load(silent = false) {
  if (loadPromise) return loadPromise
  loadPromise = loadInner(silent).finally(() => { loadPromise = null; });
  return loadPromise
}
async function loadInner(silent = false) {
  const seq = ++loadSeq;
  // 2.4.49（老板 22:05）：刷新/轮询保留旧列表原地更新，不闪加载态；
  // 只有首次无数据才显示正在加载（2.4.87：silent 首次也要有加载态，
  // 不再空白装已加载）。补全洗版一致（共用本组件）。
  if (plans.value.length === 0 && !loadedOnce.value) loading.value = true;
  if (plans.value.length === 0 && !loadedOnce.value) loadFailed.value = false;
  try {
    const data = await api.get(base);
    if (seq !== loadSeq) return
    loadedOnce.value = true;
    if (!silent) visibleCount.value = 30;
    loadFailed.value = false;
    plans.value = Array.isArray(data?.plans) ? data.plans : [];
    choices.value = data?.choices && typeof data.choices === 'object' ? data.choices : {};
    meta.value = data?.meta && typeof data.meta === 'object' ? data.meta : {};
    if (props.mode === 'wash') {
      protectedList.value = Array.isArray(data?.protected) ? data.protected : [];
      washExcludesData.value = data?.wash_excludes && typeof data.wash_excludes === 'object' ? data.wash_excludes : null;
      manualChoices.value = new Set((data?.manual_choices || []).map(String));
    }
    // 2.4.50（老板 22:17）：候选表默认收起，老板点展开查看才展开；
    // 刷新/轮询/扫描推进不改变展开状态。补全洗版一致。
  } catch {
    if (seq !== loadSeq) return
    if (!silent && plans.value.length === 0) loadFailed.value = true;
    else if (!silent) notice.value = { type: 'error', text: '候选表刷新失败，已保留当前列表' };
  } finally { if (seq === loadSeq) loading.value = false; }
  void pollJobRunning();
  // 2.4.48：自动扫库进行/暂停时每 15 秒刷新洗版区进度与累积候选。
  scheduleReload();
}
onUnmounted$2(() => { execPollDead = true; if (reloadTimer) clearTimeout(reloadTimer); if (clearArmTimer) clearTimeout(clearArmTimer); });
// 2.4.48（老板 20:58/20:59）：扫描/收集运行时可展开查看已累积候选，
// 每批自动追加不用刷新；已选方案保留（选择即存服务端），作业未完不执行，
// 收起只折叠不影响作业与已选。补全洗版一致。
async function pollJobRunning() {
  try {
    const p = await api.get('/progress');
    const actionName = props.mode === 'wash' ? '一键洗版' : '一键补全';
    const list = Array.isArray(p?.action_progresses) && p.action_progresses.length
      ? p.action_progresses : [p?.action_progress];
    const running = list.some((ap) => ap && ap.status === 'running'
      && String(ap.action || '').includes(actionName));
    const was = jobRunning.value;
    jobRunning.value = running;
    // 2.4.90（老板 14:40）：切其他页面再回来，执行进度条恢复显示。
    // execProgress 是组件本地状态、重挂载即丢；这里凭后端 phase=execute
    // （旧后端按执行文案兜底）把正在执行的进度恢复并续上轮询。
    const execName = props.mode === 'wash' ? '一键洗版' : '一键补全缺集';
    const ap = list.find((x) => x && String(x.action || '') === execName);
    const isExec = ap && (ap.phase === 'execute'
      || /^(正在准备执行|正在洗版《|正在执行《|洗版执行完成|补全执行完成)/.test(String(ap.message || '')));
    if (isExec && ap.status === 'running' && !execProgress.value.running) {
      execProgress.value = { running: true, current: Number(ap.current || 0), total: Number(ap.total || 0), message: String(ap.message || '正在执行…'), doneText: '' };
      void pollExecProgress();
    } else if (isExec && ap.status === 'done' && !execProgress.value.running && !execProgress.value.doneText) {
      execProgress.value = { running: false, current: Number(ap.current || 0), total: Number(ap.total || 0), message: '', doneText: String(ap.message || '执行完成') };
    }
    if (running && !collapsed.value) {
      scheduleReload();
    } else if (was && !running) {
      // 等当前 load 收尾再刷一次终态（in-flight 合并会吞掉紧贴的调用）
      setTimeout(() => load(true), 60);
    }
  } catch { /* 进度查不到不打扰 */ }
}
function setCollapsed(v) {
  collapsed.value = !!v;
  if (!collapsed.value) void load(true);
  return collapsed.value
}
async function setChoice(plan, choice) {
  bulkMode.value = '';
  const key = String(plan.key);
  const prev = choices.value[key];
  const prevManual = new Set(manualChoices.value);
  choices.value = { ...choices.value, [key]: choice };
  const nextManual = new Set(manualChoices.value);
  if (choice === 'skip') nextManual.delete(key);
  else nextManual.add(key);
  manualChoices.value = nextManual;
  pendingKey.value = key;
  try {
    await api.post(base + '_set_choice', { key, choice });
  } catch (e) {
    const next = { ...choices.value };
    if (prev === undefined) delete next[key];
    else next[key] = prev;
    choices.value = next;
    manualChoices.value = prevManual;
    notice.value = { type: 'error', text: e instanceof Error ? e.message : '保存选择失败' };
  } finally { if (pendingKey.value === key) pendingKey.value = ''; }
}
function sameProtectedTarget(plan, entry) {
  if (plan.tmdb_id && entry.tmdb_id) return String(plan.tmdb_id) === String(entry.tmdb_id) && (plan.kind || 'tv') === (entry.kind || 'tv')
  return String(plan.title || '').trim().toLowerCase() === String(entry.title || '').trim().toLowerCase()
    && String(plan.year || '') === String(entry.year || '') && (plan.kind || 'tv') === (entry.kind || 'tv')
}
function isLibraryNote(nt) { return String(nt || '').startsWith('媒体库') }
function hasLibraryNote(plan) { return (plan.notes || []).some((nt) => isLibraryNote(nt)) }
function isProtectedPlan(plan) {
  return (plan.exclude_tags || []).includes('wash_protect')
    || protectedList.value.some((entry) => sameProtectedTarget(plan, entry))
}
async function toggleProtectPlan(plan) {
  if (protectBusyKey.value) return
  const target = !isProtectedPlan(plan);
  protectBusyKey.value = plan.key;
  try {
    const data = await api.post('/wash_protect', { tmdb_id: plan.tmdb_id || null, kind: plan.kind || 'tv', title: plan.title || '', year: plan.year || null, protected: target });
    protectedList.value = Array.isArray(data?.protected_list) ? data.protected_list : protectedList.value;
    // 同剧多季一并归类：本地同步全部匹配行的标签，不等轮询刷新。
    const entry = { tmdb_id: plan.tmdb_id, kind: plan.kind, title: plan.title, year: plan.year };
    plans.value = plans.value.map((pl) => {
      if (!sameProtectedTarget(pl, entry)) return pl
      const tags = new Set(pl.exclude_tags || []);
      if (target) tags.add('wash_protect'); else tags.delete('wash_protect');
      return { ...pl, exclude_tags: [...tags] }
    });
    notice.value = { type: 'success', text: data?.message || (target ? `已开启洗版保护：《${plan.title}》归入洗版排除类` : `已取消洗版保护：《${plan.title}》`) };
  } catch (e) {
    notice.value = { type: 'error', text: e instanceof Error ? e.message : '洗版保护切换失败' };
  } finally { protectBusyKey.value = ''; }
}
function setWashFilter(v) {
  washFilter.value = v;
  bulkMode.value = '';
  visibleCount.value = 30;
}
function toggleAllWashFilter() {
  setWashFilter(washFilter.value === 'all' ? 'washable' : 'all');
}
function setLibFilter(v) {
  libFilter.value = v;
  bulkMode.value = '';
  visibleCount.value = 30;
}
function bulkBtnProps(mode) {
  const on = bulkMode.value === mode;
  return on
    ? { variant: 'elevated', color: 'primary', prependIcon: 'mdi-check' }
    : { variant: 'outlined' }
}
function bulkTarget(plan, mode, fitState) {
  if (props.mode === 'wash' && (washFilter.value === 'all' || washFilter.value === 'washable') && planExcluded(plan)) return 'skip'
  const hasMp = !!(plan.mp_plan && plan.mp_plan.covered_count > 0);
  const hasTtd = !!(plan.ttd_plan && plan.ttd_plan.covered_count > 0);
  if (mode === 'mp') return hasMp ? 'mp' : 'skip'
  if (mode === 'ttd') return hasTtd ? 'ttd' : 'skip'
  if (mode === 'skip') return 'skip'
  if (mode === 'recommended') return plan.recommended || 'skip'
  if (mode === 'free') {
    if (plan.mixed_plan?.is_mixed && !(plan.mixed_plan.total_points > 0)) return 'mixed'
    if (hasTtd && !(plan.ttd_plan.total_points > 0)) return 'ttd'
    return hasMp ? 'mp' : 'skip'
  }
  if (mode === 'fit') {
    const cur = choiceOf(plan);
    if (cur !== 'ttd') return cur
    const pts = plan.ttd_plan?.total_points || 0;
    if (fitState.used + pts <= remain.value) { fitState.used += pts; return 'ttd' }
    return hasMp ? 'mp' : 'skip'
  }
  return choiceOf(plan)
}
async function bulkChoice(mode) {
  if (bulkBusy.value || !filteredPlans.value.length) return
  const fitState = { used: 0 };
  const next = {};
  for (const plan of filteredPlans.value) next[String(plan.key)] = bulkTarget(plan, mode, fitState);
  const prev = choices.value;
  const prevManual = new Set(manualChoices.value);
  const prevBulkMode = bulkMode.value;
  choices.value = { ...choices.value, ...next };
  const nextManual = new Set(manualChoices.value);
  for (const [k, v] of Object.entries(next)) {
    if (v === 'skip') nextManual.delete(k);
    else nextManual.add(k);
  }
  manualChoices.value = nextManual;
  bulkMode.value = mode;
  bulkBusy.value = true;
  try {
    await api.post(base + '_set_choices', { choices: next });
    notice.value = { type: 'success', text: `批量选择已保存（${filteredPlans.value.length} 部）` };
  } catch (e) {
    choices.value = prev;
    manualChoices.value = prevManual;
    bulkMode.value = prevBulkMode;
    notice.value = { type: 'error', text: e instanceof Error ? e.message : '批量保存选择失败' };
  } finally { bulkBusy.value = false; }
}
async function pollExecProgress() {
  if (execPolling) return
  execPolling = true;
  const actionName = props.mode === 'wash' ? '一键洗版' : '一键补全缺集';
  const deadline = Date.now() + 15 * 60 * 1e3;
  let finished = false;
  let failCount = 0;
  while (Date.now() < deadline && !execPollDead) {
    await new Promise((r) => setTimeout(r, 5e3));
    if (execPollDead) break
    try {
      const p = await api.get('/progress');
      const list = Array.isArray(p?.action_progresses) && p.action_progresses.length
        ? p.action_progresses : [p?.action_progress];
      const ap = list.find((x) => x && String(x.action || '') === actionName);
      if (!ap) continue
      failCount = 0;
      execProgress.value = { running: ap.status === 'running', current: Number(ap.current || 0), total: Number(ap.total || 0), message: String(ap.message || ''), doneText: ap.status === 'done' ? String(ap.message || '执行完成') : '' };
      if (ap.status === 'error') notice.value = { type: 'error', text: String(ap.message || '执行出错') };
      if (ap.status !== 'running') { finished = true; break }
    } catch {
      if (++failCount >= 3) { notice.value = { type: 'error', text: '执行进度查询失败，请刷新页面确认结果' }; finished = true; break }
    }
  }
  execPolling = false;
  if (execPollDead) return
  if (!finished) notice.value = { type: 'error', text: '执行状态未知（等待超时），请刷新页面确认结果' };
  execProgress.value.running = false;
  await load();
}
async function execute() {
  // 2.4.48（老板 20:41）：执行二次确认（照补全口径），确认条汇总集数/积分/双口径大小。
  if (executing.value || execProgress.value.running) return
  execArmed.value = false;
  executing.value = true;
  try {
    // 2.4.75（老板 05:03）：筛选时执行只执行当前筛选的候选，计数同口径。
    const data = await api.post(base + '_execute', filterActive.value ? { keys: filteredPlans.value.map((p) => String(p.key)) } : {});
    notice.value = { type: 'success', text: data?.message || '已开始执行' };
    const initTotal = Number(data?.count) || (selMp.value + selTtd.value) || filteredPlans.value.length;
    execProgress.value = { running: true, current: 0, total: initTotal, message: '正在执行…', doneText: '' };
    void pollExecProgress();
  } catch (e) {
    notice.value = { type: 'error', text: e instanceof Error ? e.message : '执行失败' };
  } finally { executing.value = false; }
}
async function clearAll(restart) {
  // 2.4.62（老板 01:11）：洗版清空二选一，restart=true 断点归零从头扫，
  // restart=false 仅清空保留断点；补全仍单确认清空。
  if (restart === undefined && !clearArmed.value) {
    clearArmed.value = true;
    if (clearArmTimer) clearTimeout(clearArmTimer);
    clearArmTimer = setTimeout(() => { clearArmed.value = false; }, props.mode === 'wash' ? 15e3 : 5e3);
    return
  }
  clearArmed.value = false; restartArmed.value = false; clearing.value = true;
  try {
    const data = await api.post(base + '_clear', restart ? { restart: true } : {});
    if (data?.message) notice.value = { type: 'success', text: data.message };
    await load();
  } catch (e) { notice.value = { type: 'error', text: e instanceof Error ? e.message : '清空失败' }; }
  finally { clearing.value = false; }
}
onMounted$2(load);
__expose({ reload: load, setCollapsed, isCollapsed: () => collapsed.value });

return (_ctx, _cache) => {
  const _component_v_icon = _resolveComponent$2("v-icon");
  const _component_v_chip = _resolveComponent$2("v-chip");
  const _component_v_spacer = _resolveComponent$2("v-spacer");
  const _component_v_text_field = _resolveComponent$2("v-text-field");
  const _component_v_card_title = _resolveComponent$2("v-card-title");
  const _component_v_progress_linear = _resolveComponent$2("v-progress-linear");
  const _component_v_alert = _resolveComponent$2("v-alert");
  const _component_v_btn = _resolveComponent$2("v-btn");
  const _component_v_tooltip = _resolveComponent$2("v-tooltip");
  const _component_v_table = _resolveComponent$2("v-table");
  const _component_v_card_text = _resolveComponent$2("v-card-text");
  const _component_v_card = _resolveComponent$2("v-card");

  return (loading.value || loadFailed.value || plans.value.length > 0 || notice.value || autoActive.value || (__props.mode === 'wash' && protectedList.value.length > 0))
    ? (_openBlock$4(), _createBlock$4(_component_v_card, {
        key: 0,
        class: _normalizeClass$2(["mb-4 gapfill-card", `plan-card-${__props.mode}`])
      }, {
        default: _withCtx$2(() => [
          _createVNode$2(_component_v_card_title, {
            class: "d-flex align-center ga-2 gapfill-header",
            style: _normalizeStyle$1({ 'border-bottom': !collapsed.value ? '1px solid var(--mpt-w-006)' : undefined }),
            title: collapsed.value ? '点击展开候选表' : '点击合上候选表',
            onClick: _cache[4] || (_cache[4] = $event => (collapsed.value = !collapsed.value))
          }, {
            default: _withCtx$2(() => [
              _createVNode$2(_component_v_icon, {
                size: "18",
                color: "var(--mpt-green)"
              }, {
                default: _withCtx$2(() => [
                  _createTextVNode$2(_toDisplayString$2(__props.mode === 'wash' ? 'mdi-auto-fix' : 'mdi-playlist-check'), 1)
                ]),
                _: 1
              }),
              _createElementVNode$2("span", _hoisted_1$2, _toDisplayString$2(collapsed.value ? '▸' : '▾'), 1),
              _createElementVNode$2("span", _hoisted_2$2, _toDisplayString$2(__props.mode === 'wash' ? '一键洗版候选表' : '一键补全缺集候选表'), 1),
              (plans.value.length > 0)
                ? (_openBlock$4(), _createElementBlock$2("span", _hoisted_3$2, "（共 " + _toDisplayString$2(plans.value.length) + " 部）", 1))
                : _createCommentVNode$2("", true),
              (__props.mode === 'gapfill' && plans.value.length > 0)
                ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                    key: 1,
                    size: "x-small",
                    variant: "tonal",
                    color: "success",
                    class: "ml-1"
                  }, {
                    default: _withCtx$2(() => [
                      _createTextVNode$2("免费可补 " + _toDisplayString$2(gapfillFreeCount.value) + " 部", 1)
                    ]),
                    _: 1
                  }))
                : _createCommentVNode$2("", true),
              (__props.mode === 'gapfill' && gapfillPaidCount.value > 0)
                ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                    key: 2,
                    size: "x-small",
                    variant: "tonal",
                    color: "warning"
                  }, {
                    default: _withCtx$2(() => [
                      _createTextVNode$2("需付费 " + _toDisplayString$2(gapfillPaidCount.value) + " 部", 1)
                    ]),
                    _: 1
                  }))
                : _createCommentVNode$2("", true),
              (__props.mode === 'wash' && plans.value.length > 0)
                ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                    key: 3,
                    size: "x-small",
                    variant: "tonal",
                    color: "primary",
                    class: "ml-1"
                  }, {
                    default: _withCtx$2(() => [
                      _createTextVNode$2("可洗版 " + _toDisplayString$2(washableCount.value) + " 部", 1)
                    ]),
                    _: 1
                  }))
                : _createCommentVNode$2("", true),
              _createVNode$2(_component_v_spacer),
              (__props.mode === 'wash' && protectedList.value.length)
                ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                    key: 4,
                    size: "small",
                    variant: "tonal",
                    color: "success",
                    "prepend-icon": "mdi-shield-check",
                    title: "已开启洗版保护的资源数，展开候选表可查看/取消"
                  }, {
                    default: _withCtx$2(() => [
                      _createTextVNode$2("洗版保护 " + _toDisplayString$2(protectedList.value.length) + " 部", 1)
                    ]),
                    _: 1
                  }))
                : _createCommentVNode$2("", true),
              (plans.value.length > 0)
                ? (_openBlock$4(), _createBlock$4(_component_v_text_field, {
                    key: 5,
                    modelValue: searchQuery.value,
                    "onUpdate:modelValue": [
                      _cache[0] || (_cache[0] = $event => ((searchQuery).value = $event)),
                      _cache[3] || (_cache[3] = $event => (visibleCount.value = 30))
                    ],
                    class: "plan-search",
                    density: "compact",
                    variant: "outlined",
                    "hide-details": "",
                    clearable: "",
                    "prepend-inner-icon": "mdi-magnify",
                    placeholder: "搜索剧名",
                    onClick: _cache[1] || (_cache[1] = _withModifiers$1(() => {}, ["stop"])),
                    onKeydown: _cache[2] || (_cache[2] = _withModifiers$1(() => {}, ["stop"]))
                  }, null, 8, ["modelValue"]))
                : _createCommentVNode$2("", true)
            ]),
            _: 1
          }, 8, ["style", "title"]),
          (execProgress.value.running)
            ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_4$2, [
                _createElementVNode$2("div", _hoisted_5$2, [
                  _createElementVNode$2("span", null, _toDisplayString$2(execProgress.value.message || '正在执行…'), 1),
                  _createElementVNode$2("span", _hoisted_6$2, _toDisplayString$2(execProgress.value.current) + " / " + _toDisplayString$2(execProgress.value.total) + " 部", 1)
                ]),
                _createVNode$2(_component_v_progress_linear, {
                  "model-value": execProgress.value.total > 0 ? Math.round(execProgress.value.current * 100 / execProgress.value.total) : 0,
                  color: "var(--mpt-green)",
                  height: 6,
                  rounded: ""
                }, null, 8, ["model-value"])
              ]))
            : (execProgress.value.doneText)
              ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_7$2, _toDisplayString$2(execProgress.value.doneText), 1))
              : _createCommentVNode$2("", true),
          (!collapsed.value)
            ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 2 }, [
                _createVNode$2(_component_v_card_text, { style: {"padding":"16px 20px 0"} }, {
                  default: _withCtx$2(() => [
                    (notice.value)
                      ? (_openBlock$4(), _createBlock$4(_component_v_alert, {
                          key: 0,
                          type: notice.value.type,
                          variant: "tonal",
                          density: "compact",
                          closable: "",
                          class: "mb-3",
                          "onClick:close": _cache[5] || (_cache[5] = $event => (notice.value = null))
                        }, {
                          default: _withCtx$2(() => [
                            _createTextVNode$2(_toDisplayString$2(notice.value.text), 1)
                          ]),
                          _: 1
                        }, 8, ["type"]))
                      : _createCommentVNode$2("", true),
                    (__props.mode === 'wash' && metaText.value)
                      ? (_openBlock$4(), _createBlock$4(_component_v_alert, {
                          key: 1,
                          type: "info",
                          variant: "tonal",
                          density: "compact",
                          class: "mb-3"
                        }, {
                          default: _withCtx$2(() => [
                            _createTextVNode$2(_toDisplayString$2(metaText.value), 1)
                          ]),
                          _: 1
                        }))
                      : _createCommentVNode$2("", true),
                    (loading.value && plans.value.length === 0 && !loadedOnce.value)
                      ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 2 }, [
                          _createVNode$2(_component_v_progress_linear, {
                            indeterminate: "",
                            color: "primary",
                            class: "mb-3"
                          }),
                          _cache[43] || (_cache[43] = _createElementVNode$2("div", { class: "text-caption text-medium-emphasis" }, "正在加载候选表…", -1))
                        ], 64))
                      : (loadFailed.value)
                        ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 3 }, [
                            _createVNode$2(_component_v_alert, {
                              type: "warning",
                              variant: "tonal",
                              density: "compact",
                              class: "mb-3"
                            }, {
                              default: _withCtx$2(() => [...(_cache[44] || (_cache[44] = [
                                _createTextVNode$2("候选表加载失败，请点“重新加载”重试。", -1)
                              ]))]),
                              _: 1
                            }),
                            _createVNode$2(_component_v_btn, {
                              color: "primary",
                              variant: "outlined",
                              size: "small",
                              onClick: load
                            }, {
                              default: _withCtx$2(() => [...(_cache[45] || (_cache[45] = [
                                _createTextVNode$2("重新加载", -1)
                              ]))]),
                              _: 1
                            })
                          ], 64))
                        : (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 4 }, [
                            (__props.mode === 'wash' || plans.value.length > 0)
                              ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_8$2, [
                                  (__props.mode === 'wash')
                                    ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 0 }, [
                                        _cache[46] || (_cache[46] = _createElementVNode$2("span", {
                                          class: "plan-toolbar-label",
                                          style: {"flex-shrink":"0","width":"52px"}
                                        }, "筛选：", -1)),
                                        _createVNode$2(_component_v_btn, {
                                          size: "x-small",
                                          rounded: "lg",
                                          variant: (washFilter.value === 'all' || washFilter.value === 'washable') ? 'elevated' : 'outlined',
                                          color: washFilter.value === 'washable' ? 'success' : (washFilter.value === 'all' ? 'primary' : undefined),
                                          style: _normalizeStyle$1(washFilter.value === 'washable' ? 'background: #16a34a; color: #fff' : ''),
                                          onClick: _withModifiers$1(toggleAllWashFilter, ["stop"]),
                                          title: washFilter.value === 'washable' ? '全部可洗版：已隐藏洗版排除项；再点切回全部候选' : '全部候选含已开启洗版排除的 ISO/原盘/情色/洗版保护/无信息STRM，排除项默认选择跳过、不直接参与洗版，手动改选 MP/TTD 后才参与；再点切换为全部可洗版（隐藏排除项）'
                                        }, {
                                          default: _withCtx$2(() => [
                                            _createTextVNode$2(_toDisplayString$2(washFilter.value === 'washable' ? `全部可洗版（${washableCount.value} 部）` : `全部候选（${plans.value.length} 部）`), 1)
                                          ]),
                                          _: 1
                                        }, 8, ["variant", "color", "style", "title"]),
                                        _createVNode$2(_component_v_btn, {
                                          size: "x-small",
                                          rounded: "lg",
                                          class: _normalizeClass$2(['filter-pill', washFilter.value === 'iso' ? '' : (washExcludes.value.iso ? 'wash-filter-pill--on' : 'wash-filter-pill--off')]),
                                          variant: washFilter.value === 'iso' ? 'elevated' : 'outlined',
                                          color: washFilter.value === 'iso' ? 'primary' : undefined,
                                          title: "现有文件为 ISO 的资源",
                                          onClick: _cache[6] || (_cache[6] = _withModifiers$1($event => (setWashFilter('iso')), ["stop"]))
                                        }, {
                                          default: _withCtx$2(() => [
                                            _createTextVNode$2("ISO（" + _toDisplayString$2(tagCount('iso')) + " 部）", 1)
                                          ]),
                                          _: 1
                                        }, 8, ["class", "variant", "color"]),
                                        _createVNode$2(_component_v_btn, {
                                          size: "x-small",
                                          rounded: "lg",
                                          class: _normalizeClass$2(['filter-pill', washFilter.value === 'bdmv' ? '' : (washExcludes.value.bdmv ? 'wash-filter-pill--on' : 'wash-filter-pill--off')]),
                                          variant: washFilter.value === 'bdmv' ? 'elevated' : 'outlined',
                                          color: washFilter.value === 'bdmv' ? 'primary' : undefined,
                                          title: "原盘 BDMV 资源",
                                          onClick: _cache[7] || (_cache[7] = _withModifiers$1($event => (setWashFilter('bdmv')), ["stop"]))
                                        }, {
                                          default: _withCtx$2(() => [
                                            _createTextVNode$2("原盘（" + _toDisplayString$2(tagCount('bdmv')) + " 部）", 1)
                                          ]),
                                          _: 1
                                        }, 8, ["class", "variant", "color"]),
                                        _createVNode$2(_component_v_btn, {
                                          size: "x-small",
                                          rounded: "lg",
                                          class: _normalizeClass$2(['filter-pill', washFilter.value === 'sensitive' ? '' : (washExcludes.value.sensitive ? 'wash-filter-pill--on' : 'wash-filter-pill--off')]),
                                          variant: washFilter.value === 'sensitive' ? 'elevated' : 'outlined',
                                          color: washFilter.value === 'sensitive' ? 'primary' : undefined,
                                          title: "情色资源（按 tmdb_id 查 TMDB 类型判定：adult/softcore/关键词/成人分级，不按库名）（纳入扫描产候选，全部列表显示、默认跳过）",
                                          onClick: _cache[8] || (_cache[8] = _withModifiers$1($event => (setWashFilter('sensitive')), ["stop"]))
                                        }, {
                                          default: _withCtx$2(() => [
                                            _createTextVNode$2("情色（" + _toDisplayString$2(tagCount('sensitive')) + " 部）", 1)
                                          ]),
                                          _: 1
                                        }, 8, ["class", "variant", "color"]),
                                        _createVNode$2(_component_v_btn, {
                                          size: "x-small",
                                          rounded: "lg",
                                          class: _normalizeClass$2(['filter-pill', washFilter.value === 'wash_protect' ? '' : (washExcludes.value.wash_protect ? 'wash-filter-pill--on' : 'wash-filter-pill--off')]),
                                          variant: washFilter.value === 'wash_protect' ? 'elevated' : 'outlined',
                                          color: washFilter.value === 'wash_protect' ? 'primary' : undefined,
                                          "prepend-icon": "mdi-shield-outline",
                                          title: "点了洗版保护的资源，可在此查看/取消",
                                          onClick: _cache[9] || (_cache[9] = _withModifiers$1($event => (setWashFilter('wash_protect')), ["stop"]))
                                        }, {
                                          default: _withCtx$2(() => [
                                            _createTextVNode$2("洗版保护（" + _toDisplayString$2(tagCount('wash_protect')) + " 部）", 1)
                                          ]),
                                          _: 1
                                        }, 8, ["class", "variant", "color"]),
                                        _createVNode$2(_component_v_btn, {
                                          size: "x-small",
                                          rounded: "lg",
                                          class: _normalizeClass$2(['filter-pill', washFilter.value === 'strm_no_info' ? '' : (washExcludes.value.strm_no_info ? 'wash-filter-pill--on' : 'wash-filter-pill--off')]),
                                          variant: washFilter.value === 'strm_no_info' ? 'elevated' : 'outlined',
                                          color: washFilter.value === 'strm_no_info' ? 'primary' : undefined,
                                          title: "信息缺失的 STRM 资源",
                                          onClick: _cache[10] || (_cache[10] = _withModifiers$1($event => (setWashFilter('strm_no_info')), ["stop"]))
                                        }, {
                                          default: _withCtx$2(() => [
                                            _createTextVNode$2("无信息STRM（" + _toDisplayString$2(tagCount('strm_no_info')) + " 部）", 1)
                                          ]),
                                          _: 1
                                        }, 8, ["class", "variant", "color"])
                                      ], 64))
                                    : (plans.value.length > 0)
                                      ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 1 }, [
                                          _cache[47] || (_cache[47] = _createElementVNode$2("span", {
                                            class: "plan-toolbar-label",
                                            style: {"flex-shrink":"0","width":"52px"}
                                          }, "快筛：", -1)),
                                          _createVNode$2(_component_v_btn, {
                                            size: "x-small",
                                            rounded: "lg",
                                            class: "filter-pill",
                                            variant: quickFilter.value === '' ? 'elevated' : 'outlined',
                                            color: quickFilter.value === '' ? 'primary' : undefined,
                                            onClick: _cache[11] || (_cache[11] = _withModifiers$1($event => (setQuickFilter('')), ["stop"]))
                                          }, {
                                            default: _withCtx$2(() => [
                                              _createTextVNode$2("全部（" + _toDisplayString$2(plans.value.length) + "）", 1)
                                            ]),
                                            _: 1
                                          }, 8, ["variant", "color"]),
                                          _createVNode$2(_component_v_btn, {
                                            size: "x-small",
                                            rounded: "lg",
                                            class: "filter-pill",
                                            variant: quickFilter.value === 'free' ? 'elevated' : 'outlined',
                                            color: quickFilter.value === 'free' ? 'success' : undefined,
                                            onClick: _cache[12] || (_cache[12] = _withModifiers$1($event => (setQuickFilter('free')), ["stop"]))
                                          }, {
                                            default: _withCtx$2(() => [
                                              _createTextVNode$2("免费可补（" + _toDisplayString$2(gapfillFreeCount.value) + "）", 1)
                                            ]),
                                            _: 1
                                          }, 8, ["variant", "color"]),
                                          _createVNode$2(_component_v_btn, {
                                            size: "x-small",
                                            rounded: "lg",
                                            class: "filter-pill",
                                            variant: quickFilter.value === 'paid' ? 'elevated' : 'outlined',
                                            color: quickFilter.value === 'paid' ? 'warning' : undefined,
                                            onClick: _cache[13] || (_cache[13] = _withModifiers$1($event => (setQuickFilter('paid')), ["stop"]))
                                          }, {
                                            default: _withCtx$2(() => [
                                              _createTextVNode$2("需付费补缺（" + _toDisplayString$2(gapfillPaidCount.value) + "）", 1)
                                            ]),
                                            _: 1
                                          }, 8, ["variant", "color"]),
                                          _createVNode$2(_component_v_btn, {
                                            size: "x-small",
                                            rounded: "lg",
                                            class: "filter-pill",
                                            variant: quickFilter.value === 'none' ? 'elevated' : 'outlined',
                                            color: quickFilter.value === 'none' ? 'secondary' : undefined,
                                            onClick: _cache[14] || (_cache[14] = _withModifiers$1($event => (setQuickFilter('none')), ["stop"]))
                                          }, {
                                            default: _withCtx$2(() => [
                                              _createTextVNode$2("暂无匹配（" + _toDisplayString$2(gapfillNoneCount.value) + "）", 1)
                                            ]),
                                            _: 1
                                          }, 8, ["variant", "color"]),
                                          _createVNode$2(_component_v_btn, {
                                            size: "x-small",
                                            rounded: "lg",
                                            class: "filter-pill",
                                            variant: quickFilter.value === 'running' ? 'elevated' : 'outlined',
                                            color: quickFilter.value === 'running' ? 'info' : undefined,
                                            onClick: _cache[15] || (_cache[15] = _withModifiers$1($event => (setQuickFilter('running')), ["stop"]))
                                          }, {
                                            default: _withCtx$2(() => [
                                              _createTextVNode$2("仅在追(R)（" + _toDisplayString$2(runningSubCount.value) + "）", 1)
                                            ]),
                                            _: 1
                                          }, 8, ["variant", "color"])
                                        ], 64))
                                      : _createCommentVNode$2("", true),
                                  (plans.value.length > 0)
                                    ? (_openBlock$4(), _createElementBlock$2("span", _hoisted_9$2))
                                    : _createCommentVNode$2("", true),
                                  (plans.value.length > 0)
                                    ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 3 }, [
                                        _createElementVNode$2("span", _hoisted_10$2, "批量选择（" + _toDisplayString$2(filterActive.value ? '当前筛选' : '全部') + " " + _toDisplayString$2(filteredPlans.value.length) + " 部）：", 1),
                                        _createVNode$2(_component_v_btn, _mergeProps$2({
                                          size: "x-small",
                                          rounded: "lg",
                                          class: "filter-pill"
                                        }, bulkBtnProps('mp'), {
                                          disabled: bulkBusy.value,
                                          onClick: _cache[16] || (_cache[16] = _withModifiers$1($event => (bulkChoice('mp')), ["stop"]))
                                        }), {
                                          default: _withCtx$2(() => [...(_cache[48] || (_cache[48] = [
                                            _createTextVNode$2("全选 MP", -1)
                                          ]))]),
                                          _: 1
                                        }, 16, ["disabled"]),
                                        _createVNode$2(_component_v_btn, _mergeProps$2({
                                          size: "x-small",
                                          rounded: "lg",
                                          class: "filter-pill"
                                        }, bulkBtnProps('ttd'), {
                                          disabled: bulkBusy.value,
                                          onClick: _cache[17] || (_cache[17] = _withModifiers$1($event => (bulkChoice('ttd')), ["stop"]))
                                        }), {
                                          default: _withCtx$2(() => [...(_cache[49] || (_cache[49] = [
                                            _createTextVNode$2("全选 TTD", -1)
                                          ]))]),
                                          _: 1
                                        }, 16, ["disabled"]),
                                        _createVNode$2(_component_v_btn, _mergeProps$2({
                                          size: "x-small",
                                          rounded: "lg",
                                          class: "filter-pill"
                                        }, bulkBtnProps('free'), {
                                          disabled: bulkBusy.value,
                                          onClick: _cache[18] || (_cache[18] = _withModifiers$1($event => (bulkChoice('free')), ["stop"])),
                                          title: "TTD 免费的选 TTD，其余有 MP 选 MP、没有跳过"
                                        }), {
                                          default: _withCtx$2(() => [...(_cache[50] || (_cache[50] = [
                                            _createTextVNode$2("只选免费", -1)
                                          ]))]),
                                          _: 1
                                        }, 16, ["disabled"]),
                                        _createVNode$2(_component_v_btn, _mergeProps$2({
                                          size: "x-small",
                                          rounded: "lg",
                                          class: "filter-pill"
                                        }, bulkBtnProps('fit'), {
                                          disabled: bulkBusy.value,
                                          onClick: _cache[19] || (_cache[19] = _withModifiers$1($event => (bulkChoice('fit')), ["stop"])),
                                          title: "所选 TTD 积分控制在剩余每日额度内，超出的改选 MP、没有 MP 跳过"
                                        }), {
                                          default: _withCtx$2(() => [...(_cache[51] || (_cache[51] = [
                                            _createTextVNode$2("超额度改 MP", -1)
                                          ]))]),
                                          _: 1
                                        }, 16, ["disabled"]),
                                        _createVNode$2(_component_v_btn, _mergeProps$2({
                                          size: "x-small",
                                          rounded: "lg",
                                          class: "filter-pill"
                                        }, bulkBtnProps('skip'), {
                                          disabled: bulkBusy.value,
                                          onClick: _cache[20] || (_cache[20] = _withModifiers$1($event => (bulkChoice('skip')), ["stop"]))
                                        }), {
                                          default: _withCtx$2(() => [...(_cache[52] || (_cache[52] = [
                                            _createTextVNode$2("全跳过", -1)
                                          ]))]),
                                          _: 1
                                        }, 16, ["disabled"]),
                                        _createVNode$2(_component_v_btn, _mergeProps$2({
                                          size: "x-small",
                                          rounded: "lg",
                                          class: "filter-pill"
                                        }, bulkBtnProps('recommended'), {
                                          disabled: bulkBusy.value,
                                          onClick: _cache[21] || (_cache[21] = _withModifiers$1($event => (bulkChoice('recommended')), ["stop"]))
                                        }), {
                                          default: _withCtx$2(() => [...(_cache[53] || (_cache[53] = [
                                            _createTextVNode$2("恢复推荐", -1)
                                          ]))]),
                                          _: 1
                                        }, 16, ["disabled"]),
                                        (bulkBusy.value)
                                          ? (_openBlock$4(), _createElementBlock$2("span", _hoisted_11$1, "保存中…"))
                                          : _createCommentVNode$2("", true)
                                      ], 64))
                                    : _createCommentVNode$2("", true)
                                ]))
                              : _createCommentVNode$2("", true),
                            (loadedOnce.value && plans.value.length === 0 && !loading.value)
                              ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_12$1, _toDisplayString$2(__props.mode === 'wash' ? '暂无洗版候选（自动扫库/手动扫描发现可升级资源后出现在这里）' : '暂无补全候选（收集缺集后出现在这里）'), 1))
                              : _createCommentVNode$2("", true),
                            (__props.mode === 'wash' && plans.value.length > 0)
                              ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_13$1, [
                                  _cache[55] || (_cache[55] = _createElementVNode$2("span", {
                                    class: "plan-toolbar-label",
                                    style: {"flex-shrink":"0","width":"52px"}
                                  }, "幅度：", -1)),
                                  _createVNode$2(_component_v_btn, {
                                    size: "x-small",
                                    rounded: "lg",
                                    class: "filter-pill",
                                    variant: quickFilter.value === '' ? 'elevated' : 'outlined',
                                    color: quickFilter.value === '' ? 'primary' : undefined,
                                    onClick: _cache[22] || (_cache[22] = _withModifiers$1($event => (setQuickFilter('')), ["stop"]))
                                  }, {
                                    default: _withCtx$2(() => [...(_cache[54] || (_cache[54] = [
                                      _createTextVNode$2("不限", -1)
                                    ]))]),
                                    _: 1
                                  }, 8, ["variant", "color"]),
                                  _createVNode$2(_component_v_btn, {
                                    size: "x-small",
                                    rounded: "lg",
                                    class: "filter-pill",
                                    variant: quickFilter.value === 'up_res' ? 'elevated' : 'outlined',
                                    color: quickFilter.value === 'up_res' ? 'success' : undefined,
                                    onClick: _cache[23] || (_cache[23] = _withModifiers$1($event => (setQuickFilter('up_res')), ["stop"]))
                                  }, {
                                    default: _withCtx$2(() => [
                                      _createTextVNode$2("跨分辨率（" + _toDisplayString$2(washMagCounts.value.res) + "）", 1)
                                    ]),
                                    _: 1
                                  }, 8, ["variant", "color"]),
                                  _createVNode$2(_component_v_btn, {
                                    size: "x-small",
                                    rounded: "lg",
                                    class: "filter-pill",
                                    variant: quickFilter.value === 'up_dv' ? 'elevated' : 'outlined',
                                    color: quickFilter.value === 'up_dv' ? 'purple' : undefined,
                                    onClick: _cache[24] || (_cache[24] = _withModifiers$1($event => (setQuickFilter('up_dv')), ["stop"]))
                                  }, {
                                    default: _withCtx$2(() => [
                                      _createTextVNode$2("升杜比视界/HDR（" + _toDisplayString$2(washMagCounts.value.dv) + "）", 1)
                                    ]),
                                    _: 1
                                  }, 8, ["variant", "color"]),
                                  _createVNode$2(_component_v_btn, {
                                    size: "x-small",
                                    rounded: "lg",
                                    class: "filter-pill",
                                    variant: quickFilter.value === 'up_sub' ? 'elevated' : 'outlined',
                                    color: quickFilter.value === 'up_sub' ? 'info' : undefined,
                                    onClick: _cache[25] || (_cache[25] = _withModifiers$1($event => (setQuickFilter('up_sub')), ["stop"]))
                                  }, {
                                    default: _withCtx$2(() => [
                                      _createTextVNode$2("补中字/特效（" + _toDisplayString$2(washMagCounts.value.sub) + "）", 1)
                                    ]),
                                    _: 1
                                  }, 8, ["variant", "color"]),
                                  _createVNode$2(_component_v_btn, {
                                    size: "x-small",
                                    rounded: "lg",
                                    class: "filter-pill",
                                    variant: quickFilter.value === 'running' ? 'elevated' : 'outlined',
                                    color: quickFilter.value === 'running' ? 'warning' : undefined,
                                    onClick: _cache[26] || (_cache[26] = _withModifiers$1($event => (setQuickFilter('running')), ["stop"]))
                                  }, {
                                    default: _withCtx$2(() => [
                                      _createTextVNode$2("仅在追(R)（" + _toDisplayString$2(runningSubCount.value) + "）", 1)
                                    ]),
                                    _: 1
                                  }, 8, ["variant", "color"])
                                ]))
                              : _createCommentVNode$2("", true),
                            (plans.value.length > 0 && libraryOptions.value.length > 0)
                              ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_14$1, [
                                  _cache[56] || (_cache[56] = _createElementVNode$2("span", {
                                    class: "plan-toolbar-label",
                                    style: {"flex-shrink":"0","width":"52px","height":"24px","line-height":"24px"}
                                  }, "媒体库：", -1)),
                                  _createVNode$2(_component_v_btn, {
                                    size: "x-small",
                                    rounded: "lg",
                                    variant: libFilter.value === '' ? 'elevated' : 'outlined',
                                    color: libFilter.value === '' ? 'primary' : undefined,
                                    class: _normalizeClass$2(libFilter.value === '' ? 'lib-pill lib-pill--on' : 'lib-pill'),
                                    onClick: _cache[27] || (_cache[27] = _withModifiers$1($event => (setLibFilter('')), ["stop"]))
                                  }, {
                                    default: _withCtx$2(() => [
                                      _createTextVNode$2("全部库（" + _toDisplayString$2(baseFilteredPlans.value.length) + " 部）", 1)
                                    ]),
                                    _: 1
                                  }, 8, ["variant", "color", "class"]),
                                  _createElementVNode$2("div", _hoisted_15$1, [
                                    (_openBlock$4(true), _createElementBlock$2(_Fragment$2, null, _renderList$2(libraryOptions.value, (lib) => {
                                      return (_openBlock$4(), _createBlock$4(_component_v_btn, {
                                        key: lib.name,
                                        size: "x-small",
                                        rounded: "lg",
                                        variant: libFilter.value === lib.name ? 'elevated' : 'outlined',
                                        color: libFilter.value === lib.name ? 'primary' : undefined,
                                        class: _normalizeClass$2(libFilter.value === lib.name ? 'lib-pill lib-pill--on' : 'lib-pill'),
                                        onClick: _withModifiers$1($event => (setLibFilter(libFilter.value === lib.name ? '' : lib.name)), ["stop"])
                                      }, {
                                        default: _withCtx$2(() => [
                                          _createTextVNode$2(_toDisplayString$2(lib.name) + "（" + _toDisplayString$2(lib.count) + " 部）", 1)
                                        ]),
                                        _: 2
                                      }, 1032, ["variant", "color", "class", "onClick"]))
                                    }), 128))
                                  ])
                                ]))
                              : _createCommentVNode$2("", true),
                            (plans.value.length > 0)
                              ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_16$1, [
                                  _createVNode$2(_component_v_table, {
                                    density: "compact",
                                    class: "gapfill-table"
                                  }, {
                                    default: _withCtx$2(() => [
                                      _cache[80] || (_cache[80] = _createElementVNode$2("colgroup", null, [
                                        _createElementVNode$2("col", { style: {"width":"28%"} }),
                                        _createElementVNode$2("col", { style: {"width":"25%"} }),
                                        _createElementVNode$2("col", { style: {"width":"23%"} }),
                                        _createElementVNode$2("col", { style: {"width":"24%"} })
                                      ], -1)),
                                      _createElementVNode$2("thead", null, [
                                        _createElementVNode$2("tr", null, [
                                          _createElementVNode$2("th", _hoisted_17$1, _toDisplayString$2(__props.mode === 'wash' ? '可洗版的资源' : '缺少的资源'), 1),
                                          _cache[57] || (_cache[57] = _createElementVNode$2("th", { class: "text-start" }, "MP 资源", -1)),
                                          _cache[58] || (_cache[58] = _createElementVNode$2("th", { class: "text-start" }, "TTD 资源", -1)),
                                          _cache[59] || (_cache[59] = _createElementVNode$2("th", { class: "text-center" }, "推荐方式", -1))
                                        ])
                                      ]),
                                      _createElementVNode$2("tbody", null, [
                                        (filteredPlans.value.length === 0)
                                          ? (_openBlock$4(), _createElementBlock$2("tr", _hoisted_18$1, [
                                              _createElementVNode$2("td", _hoisted_19$1, _toDisplayString$2(emptyText.value), 1)
                                            ]))
                                          : _createCommentVNode$2("", true),
                                        (_openBlock$4(true), _createElementBlock$2(_Fragment$2, null, _renderList$2(visiblePlans.value, (plan) => {
                                          return (_openBlock$4(), _createElementBlock$2("tr", {
                                            key: plan.key
                                          }, [
                                            _createElementVNode$2("td", null, [
                                              _createElementVNode$2("div", _hoisted_20$1, [
                                                (posterFor(plan))
                                                  ? (_openBlock$4(), _createElementBlock$2("img", {
                                                      key: 0,
                                                      src: posterFor(plan),
                                                      alt: "",
                                                      loading: "lazy",
                                                      decoding: "async",
                                                      title: "点击海报看详情",
                                                      style: {"width":"42px","height":"63px","object-fit":"cover","border-radius":"6px","flex-shrink":"0","cursor":"pointer"},
                                                      onClick: _withModifiers$1($event => (openDetail(plan)), ["stop"]),
                                                      onError: _cache[28] || (_cache[28] = $event => ($event.target.style.display = 'none'))
                                                    }, null, 40, _hoisted_21$1))
                                                  : (_openBlock$4(), _createElementBlock$2("div", {
                                                      key: 1,
                                                      title: "暂无海报，重新扫描后有；点击看详情",
                                                      style: {"width":"42px","height":"63px","border-radius":"6px","flex-shrink":"0","background":"var(--mpt-w-008)","color":"var(--mpt-text-3)","display":"flex","align-items":"center","justify-content":"center","font-size":"20px","font-weight":"700","cursor":"pointer"},
                                                      onClick: _withModifiers$1($event => (openDetail(plan)), ["stop"])
                                                    }, _toDisplayString$2(String(plan.title || '?').charAt(0)), 9, _hoisted_22$1)),
                                                _createElementVNode$2("div", _hoisted_23$1, [
                                                  _createElementVNode$2("div", _hoisted_24$1, [
                                                    _createElementVNode$2("span", _hoisted_25$1, [
                                                      _createTextVNode$2("《" + _toDisplayString$2(fullTitle(plan)) + "》", 1),
                                                      _createVNode$2(_component_v_tooltip, {
                                                        activator: "parent",
                                                        location: "top",
                                                        "max-width": 480
                                                      }, {
                                                        default: _withCtx$2(() => [
                                                          _createElementVNode$2("div", _hoisted_26$1, [
                                                            _createVNode$2(_sfc_main$5, {
                                                              nodes: leftTipNodes(plan)
                                                            }, null, 8, ["nodes"])
                                                          ])
                                                        ]),
                                                        _: 2
                                                      }, 1024)
                                                    ]),
                                                    (plan.kind !== 'movie')
                                                      ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                                                          key: 0,
                                                          size: "x-small",
                                                          variant: "tonal",
                                                          color: "info",
                                                          class: "gapfill-pack-chip",
                                                          style: {"margin-right":"20px"}
                                                        }, {
                                                          default: _withCtx$2(() => [
                                                            _createTextVNode$2("共 " + _toDisplayString$2(plan.missing_count) + " 集", 1)
                                                          ]),
                                                          _: 2
                                                        }, 1024))
                                                      : (_openBlock$4(), _createBlock$4(_component_v_chip, {
                                                          key: 1,
                                                          size: "x-small",
                                                          variant: "tonal",
                                                          color: "secondary",
                                                          class: "gapfill-pack-chip",
                                                          style: {"margin-right":"20px"}
                                                        }, {
                                                          default: _withCtx$2(() => [...(_cache[60] || (_cache[60] = [
                                                            _createTextVNode$2("电影", -1)
                                                          ]))]),
                                                          _: 1
                                                        }))
                                                  ]),
                                                  _createElementVNode$2("div", _hoisted_27$1, [
                                                    _createElementVNode$2("span", null, _toDisplayString$2(leftEpsDisplay(plan)), 1),
                                                    (leftEpsLong(plan))
                                                      ? (_openBlock$4(), _createElementBlock$2("button", {
                                                          key: 0,
                                                          style: {"background":"transparent","border":"none","color":"var(--mpt-blue-sub)","font-size":"12px","font-weight":"700","text-decoration":"underline","text-underline-offset":"3px","padding":"0","margin-left":"6px","cursor":"pointer"},
                                                          onClick: _withModifiers$1($event => (toggleExpand(plan.key + ':eps')), ["stop"])
                                                        }, _toDisplayString$2(expanded.value.has(plan.key + ':eps') ? '收起' : '展开全部'), 9, _hoisted_28$1))
                                                      : _createCommentVNode$2("", true)
                                                  ]),
                                                  (metaParts(plan))
                                                    ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_29$1, [
                                                        (metaParts(plan).st)
                                                          ? (_openBlock$4(), _createElementBlock$2("span", {
                                                              key: 0,
                                                              style: _normalizeStyle$1({ color: metaParts(plan).stColor || 'inherit', fontWeight: 600 })
                                                            }, _toDisplayString$2(metaParts(plan).st), 5))
                                                          : _createCommentVNode$2("", true),
                                                        _createTextVNode$2(_toDisplayString$2(metaParts(plan).rest ? (metaParts(plan).st ? ' · ' : '') + metaParts(plan).rest : ''), 1)
                                                      ]))
                                                    : _createCommentVNode$2("", true),
                                                  (__props.mode === 'wash' && washReasonLines(plan).length)
                                                    ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_30$1, [
                                                        (_openBlock$4(true), _createElementBlock$2(_Fragment$2, null, _renderList$2(washReasonLines(plan), (ln) => {
                                                          return (_openBlock$4(), _createElementBlock$2("div", {
                                                            key: ln.ch,
                                                            class: "text-caption text-medium-emphasis",
                                                            style: {"font-size":"12px","line-height":"1.7","word-break":"break-word"}
                                                          }, [
                                                            _createElementVNode$2("span", {
                                                              style: _normalizeStyle$1({ color: ln.color, fontWeight: 700 })
                                                            }, _toDisplayString$2(ln.ch) + "：", 5),
                                                            _createTextVNode$2(_toDisplayString$2(reasonDisplay(plan, ln)), 1),
                                                            (ln.text.length > 180)
                                                              ? (_openBlock$4(), _createElementBlock$2("button", {
                                                                  key: 0,
                                                                  style: {"background":"transparent","border":"none","color":"var(--mpt-blue-sub)","font-size":"12px","font-weight":"700","text-decoration":"underline","text-underline-offset":"3px","padding":"0","margin-left":"6px","cursor":"pointer"},
                                                                  onClick: _withModifiers$1($event => (toggleExpand(plan.key + ':reason')), ["stop"])
                                                                }, _toDisplayString$2(expanded.value.has(plan.key + ':reason') ? '收起' : '展开全部'), 9, _hoisted_31$1))
                                                              : _createCommentVNode$2("", true)
                                                          ]))
                                                        }), 128))
                                                      ]))
                                                    : _createCommentVNode$2("", true),
                                                  (plan.organized_not_in_emby_count)
                                                    ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_32$1, [
                                                        _createElementVNode$2("span", null, "已整理未入库 · 疑似 Emby 入库故障：已整理 " + _toDisplayString$2(plan.organized_not_in_emby_count) + " 集" + _toDisplayString$2(organizedRangesText(plan)) + "，Emby 还没登记。已默认跳过。", 1),
                                                        _createVNode$2(_component_v_btn, {
                                                          size: "x-small",
                                                          variant: "outlined",
                                                          color: "warning",
                                                          rounded: "lg",
                                                          "prepend-icon": "mdi-refresh",
                                                          onClick: _withModifiers$1($event => (onPlanVerifyRefresh(plan)), ["stop"])
                                                        }, {
                                                          default: _withCtx$2(() => [...(_cache[61] || (_cache[61] = [
                                                            _createTextVNode$2("再刷 CD2+Emby 验真", -1)
                                                          ]))]),
                                                          _: 1
                                                        }, 8, ["onClick"])
                                                      ]))
                                                    : _createCommentVNode$2("", true),
                                                  ((plan.notes || []).length)
                                                    ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_33$1, [
                                                        (_openBlock$4(true), _createElementBlock$2(_Fragment$2, null, _renderList$2(plan.notes, (nt, ni) => {
                                                          return (_openBlock$4(), _createElementBlock$2("div", {
                                                            key: ni,
                                                            class: "text-caption text-medium-emphasis",
                                                            style: {"font-size":"12px","line-height":"1.7","word-break":"break-word","display":"flex","align-items":"center","gap":"8px"}
                                                          }, [
                                                            _createElementVNode$2("span", _hoisted_34$1, _toDisplayString$2(nt), 1),
                                                            (__props.mode === 'wash' && isLibraryNote(nt))
                                                              ? (_openBlock$4(), _createBlock$4(_component_v_btn, {
                                                                  key: 0,
                                                                  size: "x-small",
                                                                  rounded: "lg",
                                                                  variant: isProtectedPlan(plan) ? 'elevated' : 'outlined',
                                                                  color: isProtectedPlan(plan) ? 'success' : undefined,
                                                                  "prepend-icon": isProtectedPlan(plan) ? 'mdi-shield-check' : 'mdi-shield-outline',
                                                                  loading: protectBusyKey.value === plan.key,
                                                                  style: _normalizeStyle$1(`margin-left: auto; margin-right: 20px; flex-shrink: 0; height: 20px; min-height: 20px; font-size: 11px; padding: 0 8px; ${isProtectedPlan(plan) ? '' : 'color: var(--mpt-text-3); border-color: rgba(var(--v-theme-on-surface), 0.28)'}`),
                                                                  title: isProtectedPlan(plan) ? '已归入洗版排除·洗版保护类，点击取消保护' : '点一下归入洗版排除·洗版保护类（同剧多季一并），全部列表显示、默认跳过',
                                                                  onClick: _withModifiers$1($event => (toggleProtectPlan(plan)), ["stop"])
                                                                }, {
                                                                  default: _withCtx$2(() => [...(_cache[62] || (_cache[62] = [
                                                                    _createTextVNode$2("洗版保护", -1)
                                                                  ]))]),
                                                                  _: 1
                                                                }, 8, ["variant", "color", "prepend-icon", "loading", "style", "title", "onClick"]))
                                                              : _createCommentVNode$2("", true)
                                                          ]))
                                                        }), 128))
                                                      ]))
                                                    : _createCommentVNode$2("", true),
                                                  (__props.mode === 'wash' && ((plan.exclude_tags || []).length || !hasLibraryNote(plan)))
                                                    ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_35$1, [
                                                        ((plan.exclude_tags || []).includes('iso'))
                                                          ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                                                              key: 0,
                                                              size: "x-small",
                                                              variant: "tonal",
                                                              color: "warning",
                                                              title: "现有文件为 ISO，已归入洗版排除·ISO 类"
                                                            }, {
                                                              default: _withCtx$2(() => [...(_cache[63] || (_cache[63] = [
                                                                _createTextVNode$2("ISO", -1)
                                                              ]))]),
                                                              _: 1
                                                            }))
                                                          : _createCommentVNode$2("", true),
                                                        ((plan.exclude_tags || []).includes('bdmv'))
                                                          ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                                                              key: 1,
                                                              size: "x-small",
                                                              variant: "tonal",
                                                              color: "warning",
                                                              title: "原盘 BDMV，已归入洗版排除·原盘类"
                                                            }, {
                                                              default: _withCtx$2(() => [...(_cache[64] || (_cache[64] = [
                                                                _createTextVNode$2("原盘", -1)
                                                              ]))]),
                                                              _: 1
                                                            }))
                                                          : _createCommentVNode$2("", true),
                                                        ((plan.exclude_tags || []).includes('strm_no_info'))
                                                          ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                                                              key: 2,
                                                              size: "x-small",
                                                              variant: "tonal",
                                                              color: "warning",
                                                              title: "信息缺失的 STRM，已归入洗版排除·无信息STRM类"
                                                            }, {
                                                              default: _withCtx$2(() => [...(_cache[65] || (_cache[65] = [
                                                                _createTextVNode$2("无信息STRM", -1)
                                                              ]))]),
                                                              _: 1
                                                            }))
                                                          : _createCommentVNode$2("", true),
                                                        (!hasLibraryNote(plan))
                                                          ? (_openBlock$4(), _createBlock$4(_component_v_btn, {
                                                              key: 3,
                                                              size: "x-small",
                                                              rounded: "lg",
                                                              variant: isProtectedPlan(plan) ? 'elevated' : 'outlined',
                                                              color: isProtectedPlan(plan) ? 'success' : undefined,
                                                              style: _normalizeStyle$1(`height: 20px; min-height: 20px; font-size: 11px; padding: 0 8px; ${isProtectedPlan(plan) ? '' : 'color: var(--mpt-text-3); border-color: rgba(var(--v-theme-on-surface), 0.28)'}`),
                                                              "prepend-icon": isProtectedPlan(plan) ? 'mdi-shield-check' : 'mdi-shield-outline',
                                                              loading: protectBusyKey.value === plan.key,
                                                              title: isProtectedPlan(plan) ? '已归入洗版排除·洗版保护类，点击取消保护' : '点一下归入洗版排除·洗版保护类（同剧多季一并），全部列表显示、默认跳过',
                                                              onClick: _withModifiers$1($event => (toggleProtectPlan(plan)), ["stop"])
                                                            }, {
                                                              default: _withCtx$2(() => [...(_cache[66] || (_cache[66] = [
                                                                _createTextVNode$2("洗版保护", -1)
                                                              ]))]),
                                                              _: 1
                                                            }, 8, ["variant", "color", "style", "prepend-icon", "loading", "title", "onClick"]))
                                                          : _createCommentVNode$2("", true)
                                                      ]))
                                                    : _createCommentVNode$2("", true)
                                                ])
                                              ])
                                            ]),
                                            _createElementVNode$2("td", null, [
                                              (plan.mp_plan && plan.mp_plan.covered_count > 0)
                                                ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 0 }, [
                                                    _createElementVNode$2("div", _hoisted_36$1, [
                                                      _createElementVNode$2("span", null, [
                                                        _createElementVNode$2("a", {
                                                          href: mpResUrl(plan, (plan.mp_plan.resources || [])[0] || {}),
                                                          target: "_blank",
                                                          rel: "noopener noreferrer",
                                                          title: "点击跳 MP 搜索结果",
                                                          style: {"color":"inherit","text-decoration":"none","cursor":"pointer"},
                                                          onClick: _cache[29] || (_cache[29] = _withModifiers$1(() => {}, ["stop"]))
                                                        }, _toDisplayString$2(sideKindLabel(plan, plan.mp_plan, 'MP')) + " · " + _toDisplayString$2(plan.kind === 'movie' ? '整部' : `覆盖 ${plan.mp_plan.covered_count} 集`) + " · " + _toDisplayString$2(plan.mp_plan.resource_count) + " 个资源", 9, _hoisted_37$1),
                                                        _createVNode$2(_component_v_tooltip, {
                                                          activator: "parent",
                                                          location: "top",
                                                          "max-width": 480
                                                        }, {
                                                          default: _withCtx$2(() => [
                                                            _createElementVNode$2("div", _hoisted_38$1, [
                                                              _createVNode$2(_sfc_main$5, {
                                                                nodes: planSideTipNodes(plan, plan.mp_plan, 'MP')
                                                              }, null, 8, ["nodes"])
                                                            ])
                                                          ]),
                                                          _: 2
                                                        }, 1024)
                                                      ])
                                                    ]),
                                                    _createElementVNode$2("div", _hoisted_39$1, _toDisplayString$2(sizeLineText(plan.mp_plan)) + _toDisplayString$2(_unref(stripWebDl)(plan.mp_plan.quality_summary) ? ` · ${_unref(stripWebDl)(plan.mp_plan.quality_summary)}` : ''), 1),
                                                    _createElementVNode$2("button", {
                                                      style: _normalizeStyle$1(expanded.value.has(plan.key + ':mp') ? 'background: transparent; border: none; color: var(--mpt-gold, #fbbf24); font-size: 12px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; padding: 0; margin-top: 2px; cursor: pointer' : 'background: transparent; border: none; color: var(--mpt-blue-sub); font-size: 12px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; padding: 0; margin-top: 2px; cursor: pointer'),
                                                      onClick: _withModifiers$1($event => (toggleExpand(plan.key + ':mp')), ["stop"])
                                                    }, _toDisplayString$2(expanded.value.has(plan.key + ':mp') ? '收起明细' : '展开明细'), 13, _hoisted_40$1),
                                                    (expanded.value.has(plan.key + ':mp'))
                                                      ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_41$1, [
                                                          (_openBlock$4(true), _createElementBlock$2(_Fragment$2, null, _renderList$2(sortedResources(plan, plan.mp_plan), (res, i) => {
                                                            return (_openBlock$4(), _createElementBlock$2("div", {
                                                              key: i,
                                                              class: "text-caption",
                                                              style: {"color":"var(--mpt-text-2)","margin-bottom":"10px","padding-bottom":"8px","border-bottom":"1px dashed var(--mpt-w-008)","line-height":"1.7"}
                                                            }, [
                                                              _createElementVNode$2("span", _hoisted_42$1, _toDisplayString$2(i + 1) + ". ", 1),
                                                              _createElementVNode$2("span", _hoisted_43$1, _toDisplayString$2(resKindLabel(plan, res, 'MP')) + " · ", 1),
                                                              _createElementVNode$2("span", null, [
                                                                (res.title && mpTorrentUrl(res))
                                                                  ? (_openBlock$4(), _createElementBlock$2("a", {
                                                                      key: 0,
                                                                      href: mpTorrentUrl(res),
                                                                      title: "点击跳种子页面",
                                                                      target: "_blank",
                                                                      rel: "noopener noreferrer",
                                                                      style: {"color":"var(--mpt-blue)","text-decoration":"none","word-break":"break-all"},
                                                                      onClick: _cache[30] || (_cache[30] = _withModifiers$1(() => {}, ["stop"]))
                                                                    }, _toDisplayString$2(res.title), 9, _hoisted_44$1))
                                                                  : (res.title)
                                                                    ? (_openBlock$4(), _createElementBlock$2("span", _hoisted_45$1, _toDisplayString$2(res.title), 1))
                                                                    : _createCommentVNode$2("", true),
                                                                _createVNode$2(_component_v_tooltip, {
                                                                  activator: "parent",
                                                                  location: "top",
                                                                  "max-width": 480
                                                                }, {
                                                                  default: _withCtx$2(() => [
                                                                    _createElementVNode$2("div", _hoisted_46$1, [
                                                                      _createVNode$2(_sfc_main$5, {
                                                                        nodes: mpTipNodes(plan, res)
                                                                      }, null, 8, ["nodes"])
                                                                    ])
                                                                  ]),
                                                                  _: 2
                                                                }, 1024)
                                                              ]),
                                                              _createElementVNode$2("div", _hoisted_47$1, [
                                                                _createTextVNode$2(_toDisplayString$2(res.site_name || '未知站点'), 1),
                                                                (promoText(res))
                                                                  ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                                                                      key: 0,
                                                                      size: "x-small",
                                                                      variant: "tonal",
                                                                      color: "success",
                                                                      class: "ml-1"
                                                                    }, {
                                                                      default: _withCtx$2(() => [
                                                                        _createTextVNode$2(_toDisplayString$2(promoText(res)), 1)
                                                                      ]),
                                                                      _: 2
                                                                    }, 1024))
                                                                  : _createCommentVNode$2("", true),
                                                                _createTextVNode$2(" · " + _toDisplayString$2(_unref(stripWebDl)(_unref(qualityWithTags)(res)) || '画质未知') + " · " + _toDisplayString$2(res.size_str || fmtSize(res.size_bytes)) + _toDisplayString$2(packLabel(plan, res) ? '（整包大小）' : '') + _toDisplayString$2(avgPerEpText(res) ? ` · 平均 ${avgPerEpText(res)}/集` : '') + " · 做种 " + _toDisplayString$2(res.seeders ?? '—') + " · " + _toDisplayString$2(priText(res.pri, res.priority)), 1)
                                                              ]),
                                                              _createElementVNode$2("div", _hoisted_48$1, [
                                                                _cache[67] || (_cache[67] = _createTextVNode$2("覆盖 ", -1)),
                                                                _createElementVNode$2("span", _hoisted_49$1, [
                                                                  _createTextVNode$2(_toDisplayString$2(coversLabel(plan, res)), 1),
                                                                  (plan.kind !== 'movie')
                                                                    ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 0 }, [
                                                                        _createTextVNode$2("（共 " + _toDisplayString$2(coversCount(res)) + " 集）", 1)
                                                                      ], 64))
                                                                    : _createCommentVNode$2("", true)
                                                                ]),
                                                                (packParts(plan, res))
                                                                  ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 0 }, [
                                                                      _createTextVNode$2(" · " + _toDisplayString$2(packParts(plan, res).head) + "，本次只" + _toDisplayString$2(packParts(plan, res).verb) + " ", 1),
                                                                      _createElementVNode$2("span", _hoisted_50$1, _toDisplayString$2(packParts(plan, res).eps) + "（共 " + _toDisplayString$2(packParts(plan, res).count) + " 集）", 1)
                                                                    ], 64))
                                                                  : _createCommentVNode$2("", true)
                                                              ]),
                                                              (res.season_status === 'unknown' && plan.kind !== 'movie')
                                                                ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                                                                    key: 0,
                                                                    size: "x-small",
                                                                    variant: "tonal",
                                                                    color: "warning",
                                                                    class: "ml-1",
                                                                    title: "季号未知：标题没写季号，无法确认是不是这一季"
                                                                  }, {
                                                                    default: _withCtx$2(() => [...(_cache[68] || (_cache[68] = [
                                                                      _createTextVNode$2("季数待判断", -1)
                                                                    ]))]),
                                                                    _: 1
                                                                  }))
                                                                : _createCommentVNode$2("", true),
                                                              (res.year_status === 'unknown' && plan.kind === 'movie')
                                                                ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                                                                    key: 1,
                                                                    size: "x-small",
                                                                    variant: "tonal",
                                                                    color: "warning",
                                                                    class: "ml-1",
                                                                    title: "年份待判断：标题未写年份，无法确认是不是这部片"
                                                                  }, {
                                                                    default: _withCtx$2(() => [...(_cache[69] || (_cache[69] = [
                                                                      _createTextVNode$2("年份待判断", -1)
                                                                    ]))]),
                                                                    _: 1
                                                                  }))
                                                                : _createCommentVNode$2("", true)
                                                            ]))
                                                          }), 128))
                                                        ]))
                                                      : _createCommentVNode$2("", true)
                                                  ], 64))
                                                : (_openBlock$4(), _createElementBlock$2("div", _hoisted_51$1, [...(_cache[70] || (_cache[70] = [
                                                    _createElementVNode$2("div", { style: {"color":"var(--mpt-text-3)","font-size":"13px"} }, "暂无 MP 资源", -1),
                                                    _createElementVNode$2("div", { style: {"color":"var(--mpt-text-4)","font-size":"12px","margin-top":"2px"} }, "未找到匹配的 PT 资源", -1)
                                                  ]))]))
                                            ]),
                                            _createElementVNode$2("td", null, [
                                              (plan.ttd_plan && plan.ttd_plan.covered_count > 0)
                                                ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 0 }, [
                                                    _createElementVNode$2("div", _hoisted_52$1, [
                                                      _createElementVNode$2("span", null, [
                                                        (ttdSideUrl(plan))
                                                          ? (_openBlock$4(), _createElementBlock$2("a", {
                                                              key: 0,
                                                              href: ttdSideUrl(plan),
                                                              target: "_blank",
                                                              rel: "noopener noreferrer",
                                                              title: "点击跳 TTD 搜索结果",
                                                              style: {"color":"inherit","text-decoration":"none","cursor":"pointer"},
                                                              onClick: _cache[31] || (_cache[31] = _withModifiers$1(() => {}, ["stop"]))
                                                            }, _toDisplayString$2(sideKindLabel(plan, plan.ttd_plan, 'TTD')) + " · 覆盖 " + _toDisplayString$2(plan.ttd_plan.covered_count) + " 集 · " + _toDisplayString$2(plan.ttd_plan.resource_count) + " 个资源", 9, _hoisted_53$1))
                                                          : (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 1 }, [
                                                              _createTextVNode$2(_toDisplayString$2(sideKindLabel(plan, plan.ttd_plan, 'TTD')) + " · 覆盖 " + _toDisplayString$2(plan.ttd_plan.covered_count) + " 集 · " + _toDisplayString$2(plan.ttd_plan.resource_count) + " 个资源", 1)
                                                            ], 64)),
                                                        _createVNode$2(_component_v_tooltip, {
                                                          activator: "parent",
                                                          location: "top",
                                                          "max-width": 480
                                                        }, {
                                                          default: _withCtx$2(() => [
                                                            _createElementVNode$2("div", _hoisted_54$1, [
                                                              _createVNode$2(_sfc_main$5, {
                                                                nodes: planSideTipNodes(plan, plan.ttd_plan, 'TTD')
                                                              }, null, 8, ["nodes"])
                                                            ])
                                                          ]),
                                                          _: 2
                                                        }, 1024)
                                                      ])
                                                    ]),
                                                    _createElementVNode$2("div", _hoisted_55$1, [
                                                      _createTextVNode$2(_toDisplayString$2(sizeLineText(plan.ttd_plan)) + _toDisplayString$2(_unref(stripWebDl)(plan.ttd_plan.quality_summary) ? ` · ${_unref(stripWebDl)(plan.ttd_plan.quality_summary)}` : '') + " · ", 1),
                                                      _createElementVNode$2("span", {
                                                        style: _normalizeStyle$1(plan.ttd_plan.total_points > 0 ? 'color: var(--mpt-gold); font-weight: 600;' : ''),
                                                        title: planPointsUnknown(plan) ? 'TTD 未提供积分信息，此处按 0 分预估。实际是否扣分以转存时 TTD 响应为准。' : ''
                                                      }, _toDisplayString$2(plan.ttd_plan.total_points) + " 分", 13, _hoisted_56$1),
                                                      (planPointsUnknown(plan))
                                                        ? (_openBlock$4(), _createElementBlock$2("span", _hoisted_57$1, "（积分未知，按 0 分预估）"))
                                                        : _createCommentVNode$2("", true)
                                                    ]),
                                                    _createElementVNode$2("button", {
                                                      style: _normalizeStyle$1(expanded.value.has(plan.key + ':ttd') ? 'background: transparent; border: none; color: var(--mpt-gold, #fbbf24); font-size: 12px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; padding: 0; margin-top: 2px; cursor: pointer' : 'background: transparent; border: none; color: var(--mpt-blue-sub); font-size: 12px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; padding: 0; margin-top: 2px; cursor: pointer'),
                                                      onClick: _withModifiers$1($event => (toggleExpand(plan.key + ':ttd')), ["stop"])
                                                    }, _toDisplayString$2(expanded.value.has(plan.key + ':ttd') ? '收起明细' : '展开明细'), 13, _hoisted_58$1),
                                                    (expanded.value.has(plan.key + ':ttd'))
                                                      ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_59$1, [
                                                          (_openBlock$4(true), _createElementBlock$2(_Fragment$2, null, _renderList$2(sortedResources(plan, plan.ttd_plan), (res, i) => {
                                                            return (_openBlock$4(), _createElementBlock$2("div", {
                                                              key: i,
                                                              class: "text-caption",
                                                              style: {"color":"var(--mpt-text-2)","margin-bottom":"10px","padding-bottom":"8px","border-bottom":"1px dashed var(--mpt-w-008)","line-height":"1.7"}
                                                            }, [
                                                              _createElementVNode$2("span", _hoisted_60$1, _toDisplayString$2(i + 1) + ". ", 1),
                                                              _createElementVNode$2("span", _hoisted_61$1, _toDisplayString$2(resKindLabel(plan, res, 'TTD')) + " · ", 1),
                                                              _createElementVNode$2("span", null, [
                                                                (res.source_title)
                                                                  ? (_openBlock$4(), _createElementBlock$2("span", _hoisted_62$1, _toDisplayString$2(res.source_title), 1))
                                                                  : _createCommentVNode$2("", true),
                                                                (ttdTipNodes(res).length)
                                                                  ? (_openBlock$4(), _createBlock$4(_component_v_tooltip, {
                                                                      key: 1,
                                                                      activator: "parent",
                                                                      location: "top",
                                                                      "max-width": 480
                                                                    }, {
                                                                      default: _withCtx$2(() => [
                                                                        _createElementVNode$2("div", _hoisted_63$1, [
                                                                          _createVNode$2(_sfc_main$5, {
                                                                            nodes: ttdTipNodes(res)
                                                                          }, null, 8, ["nodes"])
                                                                        ])
                                                                      ]),
                                                                      _: 2
                                                                    }, 1024))
                                                                  : _createCommentVNode$2("", true)
                                                              ]),
                                                              _createElementVNode$2("div", _hoisted_64$1, [
                                                                _createElementVNode$2("span", {
                                                                  style: _normalizeStyle$1(isRe0Points(res) ? 'color: var(--mpt-gold); font-weight: 600;' : '')
                                                                }, _toDisplayString$2(sourceText(res.source)), 5),
                                                                (promoText(res))
                                                                  ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                                                                      key: 0,
                                                                      size: "x-small",
                                                                      variant: "tonal",
                                                                      color: "success",
                                                                      class: "ml-1"
                                                                    }, {
                                                                      default: _withCtx$2(() => [
                                                                        _createTextVNode$2(_toDisplayString$2(promoText(res)), 1)
                                                                      ]),
                                                                      _: 2
                                                                    }, 1024))
                                                                  : _createCommentVNode$2("", true),
                                                                _createTextVNode$2(" · " + _toDisplayString$2(_unref(stripWebDl)(_unref(qualityWithTags)(res)) || '画质未知') + " · " + _toDisplayString$2(res.size || fmtSize(res.size_bytes)) + _toDisplayString$2(packLabel(plan, res) ? '（整包大小）' : '') + _toDisplayString$2(avgPerEpText(res) ? ` · 平均 ${avgPerEpText(res)}/集` : '') + " · " + _toDisplayString$2(priText(res.mp_pri, res.priority)), 1),
                                                                (isRe0Points(res))
                                                                  ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 1 }, [
                                                                      _cache[71] || (_cache[71] = _createTextVNode$2(" · ", -1)),
                                                                      _createElementVNode$2("span", {
                                                                        style: _normalizeStyle$1(res.points_known === false ? 'color: var(--mpt-warn, #f59e0b); font-weight: 600;' : (effectivePoints(res) > 0 ? 'color: var(--mpt-gold); font-weight: 600;' : '')),
                                                                        title: res.points_known === false ? 'TTD 未提供积分信息，此处按 0 分预估。实际是否扣分以转存时 TTD 响应为准。' : ''
                                                                      }, _toDisplayString$2(pointsText(res)), 13, _hoisted_65$1),
                                                                      (res.points_known === false)
                                                                        ? (_openBlock$4(), _createElementBlock$2("span", _hoisted_66$1, "（积分未知，按 0 分预估）"))
                                                                        : _createCommentVNode$2("", true)
                                                                    ], 64))
                                                                  : _createCommentVNode$2("", true)
                                                              ]),
                                                              _createElementVNode$2("div", _hoisted_67$1, [
                                                                _cache[72] || (_cache[72] = _createTextVNode$2("覆盖 ", -1)),
                                                                _createElementVNode$2("span", _hoisted_68$1, [
                                                                  _createTextVNode$2(_toDisplayString$2(coversLabel(plan, res)), 1),
                                                                  (plan.kind !== 'movie')
                                                                    ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 0 }, [
                                                                        _createTextVNode$2("（共 " + _toDisplayString$2(coversCount(res)) + " 集）", 1)
                                                                      ], 64))
                                                                    : _createCommentVNode$2("", true)
                                                                ]),
                                                                (packParts(plan, res))
                                                                  ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 0 }, [
                                                                      _createTextVNode$2(" · " + _toDisplayString$2(packParts(plan, res).head) + "，本次只" + _toDisplayString$2(packParts(plan, res).verb) + " ", 1),
                                                                      _createElementVNode$2("span", _hoisted_69$1, _toDisplayString$2(packParts(plan, res).eps) + "（共 " + _toDisplayString$2(packParts(plan, res).count) + " 集）", 1)
                                                                    ], 64))
                                                                  : _createCommentVNode$2("", true)
                                                              ]),
                                                              (res.year_status === 'unknown')
                                                                ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                                                                    key: 0,
                                                                    size: "x-small",
                                                                    variant: "tonal",
                                                                    color: "warning",
                                                                    class: "ml-1",
                                                                    title: "年份待判断：标题未写年份，无法确认是不是这部片，可能是其他年份的同名资源"
                                                                  }, {
                                                                    default: _withCtx$2(() => [...(_cache[73] || (_cache[73] = [
                                                                      _createTextVNode$2("年份待判断", -1)
                                                                    ]))]),
                                                                    _: 1
                                                                  }))
                                                                : _createCommentVNode$2("", true),
                                                              (res.season_status === 'unknown' && plan.kind !== 'movie')
                                                                ? (_openBlock$4(), _createBlock$4(_component_v_chip, {
                                                                    key: 1,
                                                                    size: "x-small",
                                                                    variant: "tonal",
                                                                    color: "warning",
                                                                    class: "ml-1",
                                                                    title: "季号未知：标题/备注没写季号，无法确认是不是这一季"
                                                                  }, {
                                                                    default: _withCtx$2(() => [...(_cache[74] || (_cache[74] = [
                                                                      _createTextVNode$2("季数待判断", -1)
                                                                    ]))]),
                                                                    _: 1
                                                                  }))
                                                                : _createCommentVNode$2("", true),
                                                              (res.source_msg)
                                                                ? (_openBlock$4(), _createElementBlock$2("div", {
                                                                    key: 2,
                                                                    style: {"color":"var(--mpt-text-3)","max-width":"340px","overflow":"hidden","text-overflow":"ellipsis","white-space":"nowrap"},
                                                                    title: res.source_msg
                                                                  }, _toDisplayString$2(res.source_msg), 9, _hoisted_70$1))
                                                                : _createCommentVNode$2("", true)
                                                            ]))
                                                          }), 128))
                                                        ]))
                                                      : _createCommentVNode$2("", true)
                                                  ], 64))
                                                : (_openBlock$4(), _createElementBlock$2("div", _hoisted_71$1, [...(_cache[75] || (_cache[75] = [
                                                    _createElementVNode$2("div", { style: {"color":"var(--mpt-text-3)","font-size":"13px"} }, "暂无 TTD 资源", -1),
                                                    _createElementVNode$2("div", { style: {"color":"var(--mpt-text-4)","font-size":"12px","margin-top":"2px"} }, "未找到匹配的网盘资源", -1)
                                                  ]))]))
                                            ]),
                                            _createElementVNode$2("td", null, [
                                              _createElementVNode$2("div", _hoisted_72$1, [
                                                _createVNode$2(_component_v_btn, _mergeProps$2({ size: "small" }, { ref_for: true }, choiceBtnProps(choiceOf(plan), 'mp', '68px'), {
                                                  disabled: !(plan.mp_plan && plan.mp_plan.covered_count > 0) || pendingKey.value === plan.key,
                                                  onClick: _withModifiers$1($event => (setChoice(plan, 'mp')), ["stop"])
                                                }), {
                                                  default: _withCtx$2(() => [...(_cache[76] || (_cache[76] = [
                                                    _createTextVNode$2(" MP ", -1)
                                                  ]))]),
                                                  _: 1
                                                }, 16, ["disabled", "onClick"]),
                                                _createVNode$2(_component_v_btn, _mergeProps$2({ size: "small" }, { ref_for: true }, choiceBtnProps(choiceOf(plan), 'ttd', '68px'), {
                                                  title: ttdChoiceTip(plan),
                                                  disabled: !(plan.ttd_plan && plan.ttd_plan.covered_count > 0) || pendingKey.value === plan.key,
                                                  onClick: _withModifiers$1($event => (setChoice(plan, 'ttd')), ["stop"])
                                                }), {
                                                  default: _withCtx$2(() => [...(_cache[77] || (_cache[77] = [
                                                    _createTextVNode$2(" TTD ", -1)
                                                  ]))]),
                                                  _: 1
                                                }, 16, ["title", "disabled", "onClick"]),
                                                (__props.mode !== 'wash' && plan.mixed_plan && plan.mixed_plan.is_mixed)
                                                  ? (_openBlock$4(), _createBlock$4(_component_v_btn, _mergeProps$2({
                                                      key: 0,
                                                      size: "small"
                                                    }, { ref_for: true }, choiceBtnProps(choiceOf(plan), 'mixed', '68px'), {
                                                      title: `同池混搭：MP+TTD 按集分配，覆盖 ${plan.mixed_plan.covered_count} 集 · ${plan.mixed_plan.total_points} 分${plan.mixed_plan.low_health ? ' · 含低做种风险' : ''}`,
                                                      disabled: pendingKey.value === plan.key,
                                                      onClick: _withModifiers$1($event => (setChoice(plan, 'mixed')), ["stop"])
                                                    }), {
                                                      default: _withCtx$2(() => [...(_cache[78] || (_cache[78] = [
                                                        _createTextVNode$2(" 混搭 ", -1)
                                                      ]))]),
                                                      _: 1
                                                    }, 16, ["title", "disabled", "onClick"]))
                                                  : _createCommentVNode$2("", true),
                                                _createVNode$2(_component_v_btn, _mergeProps$2({ size: "small" }, { ref_for: true }, choiceBtnProps(choiceOf(plan), 'skip', '60px'), {
                                                  disabled: pendingKey.value === plan.key,
                                                  onClick: _withModifiers$1($event => (setChoice(plan, 'skip')), ["stop"])
                                                }), {
                                                  default: _withCtx$2(() => [...(_cache[79] || (_cache[79] = [
                                                    _createTextVNode$2(" 跳过 ", -1)
                                                  ]))]),
                                                  _: 1
                                                }, 16, ["disabled", "onClick"])
                                              ])
                                            ])
                                          ]))
                                        }), 128))
                                      ])
                                    ]),
                                    _: 1
                                  })
                                ]))
                              : _createCommentVNode$2("", true),
                            (filteredPlans.value.length > visibleCount.value)
                              ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_73$1, [
                                  _createElementVNode$2("span", _hoisted_74$1, "已显示 " + _toDisplayString$2(visiblePlans.value.length) + " / " + _toDisplayString$2(filteredPlans.value.length) + " 部（分页渲染防卡死，批量选择对当前筛选全部生效）", 1),
                                  _createVNode$2(_component_v_btn, {
                                    size: "small",
                                    rounded: "lg",
                                    variant: "outlined",
                                    onClick: _cache[32] || (_cache[32] = _withModifiers$1($event => (visibleCount.value += 30), ["stop"]))
                                  }, {
                                    default: _withCtx$2(() => [...(_cache[81] || (_cache[81] = [
                                      _createTextVNode$2("加载更多 30 部", -1)
                                    ]))]),
                                    _: 1
                                  }),
                                  _createVNode$2(_component_v_btn, {
                                    size: "small",
                                    rounded: "lg",
                                    variant: "outlined",
                                    onClick: _cache[33] || (_cache[33] = _withModifiers$1($event => (visibleCount.value = filteredPlans.value.length), ["stop"]))
                                  }, {
                                    default: _withCtx$2(() => [...(_cache[82] || (_cache[82] = [
                                      _createTextVNode$2("全部显示", -1)
                                    ]))]),
                                    _: 1
                                  })
                                ]))
                              : _createCommentVNode$2("", true),
                            (plans.value.length > 0)
                              ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_75$1, [
                                  _createElementVNode$2("div", _hoisted_76$1, _toDisplayString$2(__props.mode === 'wash' ? 'MP洗' : 'MP补') + " " + _toDisplayString$2(selMpEps.value) + " 集 · " + _toDisplayString$2(__props.mode === 'wash' ? 'TTD洗' : 'TTD补') + " " + _toDisplayString$2(selTtdEps.value) + " 集", 1),
                                  _createElementVNode$2("div", _hoisted_77$1, _toDisplayString$2(sumMpRes.value) + " 个PT资源 · 已选合计 " + _toDisplayString$2(dualSizeText(selMpResources.value)) + _toDisplayString$2(sumMpBytes.value > 0 ? ' · 整包' : ''), 1),
                                  _createElementVNode$2("div", _hoisted_78$1, _toDisplayString$2(sumTtdRes.value) + " 个网盘资源 · 已选合计 " + _toDisplayString$2(dualSizeText(selTtdResources.value)) + _toDisplayString$2(sumTtdBytes.value > 0 ? ' · 整包' : '') + " · " + _toDisplayString$2(needPts.value) + " 分", 1),
                                  _cache[83] || (_cache[83] = _createElementVNode$2("div", null, null, -1))
                                ]))
                              : _createCommentVNode$2("", true),
                            (overLimit.value && plans.value.length > 0)
                              ? (_openBlock$4(), _createBlock$4(_component_v_alert, {
                                  key: 7,
                                  type: "warning",
                                  variant: "tonal",
                                  density: "compact",
                                  class: "mt-3"
                                }, {
                                  default: _withCtx$2(() => [
                                    _createTextVNode$2(" 所选 TTD 方案需 " + _toDisplayString$2(needPts.value) + " 分，超出今日剩余额度 " + _toDisplayString$2(remain.value) + " 分；超出上限的将在执行时自动跳过，可先改选 MP 或跳过。 ", 1)
                                  ]),
                                  _: 1
                                }))
                              : _createCommentVNode$2("", true)
                          ], 64))
                  ]),
                  _: 1
                }),
                (execArmed.value)
                  ? (_openBlock$4(), _createElementBlock$2("div", {
                      key: 0,
                      style: _normalizeStyle$1(`display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 10px 20px; border-top: 1px solid var(--mpt-w-007); border-left: 3px solid ${__props.mode === 'wash' ? '#22c55e' : 'rgb(var(--v-theme-primary))'}; background: ${__props.mode === 'wash' ? 'rgba(22, 163, 74, 0.10)' : 'rgba(var(--v-theme-primary), 0.10)'}`)
                    }, [
                      _createElementVNode$2("span", _hoisted_79$1, "确认" + _toDisplayString$2(__props.mode === 'wash' ? '洗版' : '补全') + "：MP " + _toDisplayString$2(selMp.value) + " 部 " + _toDisplayString$2(selMpEps.value) + " 集 · TTD " + _toDisplayString$2(selTtd.value) + " 部 " + _toDisplayString$2(selTtdEps.value) + " 集 · 共 " + _toDisplayString$2(execEps.value) + " 集 · 需积分 " + _toDisplayString$2(needPts.value) + " 分 · 已选合计 " + _toDisplayString$2(dualSizeText([...selMpResources.value, ...selTtdResources.value])) + _toDisplayString$2((sumMpBytes.value + sumTtdBytes.value) > 0 ? ' · 整包' : ''), 1),
                      _createVNode$2(_component_v_btn, {
                        size: "small",
                        rounded: "lg",
                        variant: "elevated",
                        "prepend-icon": "mdi-check-circle-outline",
                        color: __props.mode === 'wash' ? 'success' : 'primary',
                        style: _normalizeStyle$1(__props.mode === 'wash' ? 'background: #16a34a; color: #fff; font-weight: 700' : ''),
                        loading: executing.value,
                        onClick: execute
                      }, {
                        default: _withCtx$2(() => [
                          _createTextVNode$2("确认" + _toDisplayString$2(__props.mode === 'wash' ? '洗版' : '补全'), 1)
                        ]),
                        _: 1
                      }, 8, ["color", "style", "loading"]),
                      _createVNode$2(_component_v_btn, {
                        size: "small",
                        rounded: "lg",
                        variant: "outlined",
                        onClick: _cache[34] || (_cache[34] = $event => (execArmed.value = false))
                      }, {
                        default: _withCtx$2(() => [...(_cache[84] || (_cache[84] = [
                          _createTextVNode$2("取消", -1)
                        ]))]),
                        _: 1
                      })
                    ], 4))
                  : _createCommentVNode$2("", true),
                (!loadFailed.value && plans.value.length > 0)
                  ? (_openBlock$4(), _createElementBlock$2("div", _hoisted_80$1, [
                      _createElementVNode$2("div", _hoisted_81$1, [
                        _createVNode$2(_component_v_chip, {
                          size: "small",
                          variant: "tonal"
                        }, {
                          default: _withCtx$2(() => [
                            _createTextVNode$2("总" + _toDisplayString$2(__props.mode === 'wash' ? '可洗版' : '缺集') + " " + _toDisplayString$2(totalEps.value) + " 集", 1)
                          ]),
                          _: 1
                        }),
                        _createVNode$2(_component_v_chip, {
                          size: "small",
                          variant: "tonal",
                          color: "primary"
                        }, {
                          default: _withCtx$2(() => [
                            _createTextVNode$2("已选 MP " + _toDisplayString$2(selMp.value) + " 部 · TTD " + _toDisplayString$2(selTtd.value) + " 部 · 跳过 " + _toDisplayString$2(selSkip.value) + " 部", 1)
                          ]),
                          _: 1
                        }),
                        _createVNode$2(_component_v_chip, {
                          size: "small",
                          variant: "tonal",
                          color: needPtsColor.value
                        }, {
                          default: _withCtx$2(() => [
                            _createTextVNode$2("需积分 " + _toDisplayString$2(needPts.value) + " 分", 1)
                          ]),
                          _: 1
                        }, 8, ["color"])
                      ]),
                      _createElementVNode$2("div", _hoisted_82$1, [
                        (__props.mode === 'wash' && autoActive.value && !clearArmed.value)
                          ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 0 }, [
                              (restartArmed.value)
                                ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 0 }, [
                                    _cache[87] || (_cache[87] = _createElementVNode$2("span", { style: {"font-size":"13px","color":"var(--mpt-text-1)"} }, "确认重新开始？断点归零、候选清空。", -1)),
                                    _createVNode$2(_component_v_btn, {
                                      size: "small",
                                      rounded: "lg",
                                      variant: "elevated",
                                      color: "warning",
                                      "prepend-icon": "mdi-restart",
                                      loading: clearing.value,
                                      onClick: _cache[35] || (_cache[35] = $event => (clearAll(true)))
                                    }, {
                                      default: _withCtx$2(() => [...(_cache[85] || (_cache[85] = [
                                        _createTextVNode$2("确认重新开始", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["loading"]),
                                    _createVNode$2(_component_v_btn, {
                                      size: "small",
                                      rounded: "lg",
                                      variant: "outlined",
                                      onClick: _cache[36] || (_cache[36] = $event => (restartArmed.value = false))
                                    }, {
                                      default: _withCtx$2(() => [...(_cache[86] || (_cache[86] = [
                                        _createTextVNode$2("取消", -1)
                                      ]))]),
                                      _: 1
                                    })
                                  ], 64))
                                : (_openBlock$4(), _createBlock$4(_component_v_btn, {
                                    key: 1,
                                    size: "small",
                                    rounded: "lg",
                                    variant: "outlined",
                                    "prepend-icon": "mdi-restart",
                                    title: "断点归零、清空候选，从头扫全库；不点则从断点续扫",
                                    onClick: _cache[37] || (_cache[37] = $event => (restartArmed.value = true))
                                  }, {
                                    default: _withCtx$2(() => [...(_cache[88] || (_cache[88] = [
                                      _createTextVNode$2("重新开始扫描", -1)
                                    ]))]),
                                    _: 1
                                  }))
                            ], 64))
                          : _createCommentVNode$2("", true),
                        (__props.mode === 'wash' && clearArmed.value)
                          ? (_openBlock$4(), _createElementBlock$2(_Fragment$2, { key: 1 }, [
                              _createVNode$2(_component_v_btn, {
                                size: "small",
                                rounded: "lg",
                                variant: "elevated",
                                color: "warning",
                                "prepend-icon": "mdi-restart",
                                loading: clearing.value,
                                title: "清空候选、断点归零，从头扫全库",
                                onClick: _cache[38] || (_cache[38] = $event => (clearAll(true)))
                              }, {
                                default: _withCtx$2(() => [...(_cache[89] || (_cache[89] = [
                                  _createTextVNode$2("清空并重新开始扫描", -1)
                                ]))]),
                                _: 1
                              }, 8, ["loading"]),
                              _createVNode$2(_component_v_btn, {
                                size: "small",
                                rounded: "lg",
                                variant: "outlined",
                                "prepend-icon": "mdi-delete-sweep-outline",
                                loading: clearing.value,
                                title: "只清空候选，断点保留续扫剩余",
                                onClick: _cache[39] || (_cache[39] = $event => (clearAll(false)))
                              }, {
                                default: _withCtx$2(() => [...(_cache[90] || (_cache[90] = [
                                  _createTextVNode$2("仅清空保留断点", -1)
                                ]))]),
                                _: 1
                              }, 8, ["loading"]),
                              _createVNode$2(_component_v_btn, {
                                size: "small",
                                rounded: "lg",
                                variant: "outlined",
                                onClick: _cache[40] || (_cache[40] = $event => (clearArmed.value = false))
                              }, {
                                default: _withCtx$2(() => [...(_cache[91] || (_cache[91] = [
                                  _createTextVNode$2("取消", -1)
                                ]))]),
                                _: 1
                              })
                            ], 64))
                          : (_openBlock$4(), _createBlock$4(_component_v_btn, {
                              key: 2,
                              size: "small",
                              rounded: "lg",
                              variant: "outlined",
                              "prepend-icon": "mdi-delete-sweep-outline",
                              color: clearArmed.value ? 'warning' : undefined,
                              loading: clearing.value,
                              onClick: _cache[41] || (_cache[41] = $event => (clearAll()))
                            }, {
                              default: _withCtx$2(() => [
                                _createTextVNode$2(_toDisplayString$2(clearArmed.value ? '确认清空' : '清空候选表'), 1)
                              ]),
                              _: 1
                            }, 8, ["color", "loading"])),
                        _createVNode$2(_component_v_btn, {
                          size: "small",
                          rounded: "lg",
                          color: "primary",
                          variant: "elevated",
                          "prepend-icon": "mdi-play-circle-outline",
                          disabled: execEps.value === 0 || jobRunning.value,
                          title: jobRunning.value ? '扫描/收集未完成，完成后再执行' : '',
                          loading: executing.value,
                          onClick: _cache[42] || (_cache[42] = $event => (execArmed.value = true))
                        }, {
                          default: _withCtx$2(() => [
                            _createTextVNode$2(_toDisplayString$2(jobRunning.value ? (__props.mode === 'wash' ? '扫描中…' : '收集中…') : (__props.mode === 'wash' ? '执行洗版' : '执行补全')) + "（" + _toDisplayString$2(execEps.value) + " 集）", 1)
                          ]),
                          _: 1
                        }, 8, ["disabled", "title", "loading"])
                      ])
                    ]))
                  : _createCommentVNode$2("", true)
              ], 64))
            : _createCommentVNode$2("", true)
        ]),
        _: 1
      }, 8, ["class"]))
    : _createCommentVNode$2("", true)
}
}

};
const PlanCard = /*#__PURE__*/_export_sfc(_sfc_main$4, [['__scopeId',"data-v-18fab73d"]]);

const {mergeProps:_mergeProps$1,openBlock:_openBlock$3,createBlock:_createBlock$3} = await importShared('vue');


const {ref: ref$3} = await importShared('vue');

const _sfc_main$3 = {
  __name: 'GapfillCard',
  props: { api: { type: Object, required: true }, pluginId: { type: String, required: true }, todaySpent: { type: Number, default: 0 }, dailyCap: { type: Number, default: 0 }, washExcludes: { type: Object, default: null }, snapshot: { type: Object, default: () => ({}) }, onShow: { type: Function } },
  setup(__props, { expose: __expose }) {


const inner = ref$3(null);
__expose({ reload: () => inner.value?.reload(), setCollapsed: (v) => inner.value?.setCollapsed(v), isCollapsed: () => inner.value?.isCollapsed() });

return (_ctx, _cache) => {
  return (_openBlock$3(), _createBlock$3(PlanCard, _mergeProps$1({
    ref_key: "inner",
    ref: inner,
    mode: "gapfill"
  }, _ctx.$props), null, 16))
}
}

};

const {mergeProps:_mergeProps,openBlock:_openBlock$2,createBlock:_createBlock$2} = await importShared('vue');


const {ref: ref$2} = await importShared('vue');

const _sfc_main$2 = {
  __name: 'WashCard',
  props: { api: { type: Object, required: true }, pluginId: { type: String, required: true }, todaySpent: { type: Number, default: 0 }, dailyCap: { type: Number, default: 0 }, washExcludes: { type: Object, default: null }, snapshot: { type: Object, default: () => ({}) }, onShow: { type: Function } },
  setup(__props, { expose: __expose }) {


const inner = ref$2(null);
__expose({ reload: () => inner.value?.reload(), setCollapsed: (v) => inner.value?.setCollapsed(v), isCollapsed: () => inner.value?.isCollapsed() });

return (_ctx, _cache) => {
  return (_openBlock$2(), _createBlock$2(PlanCard, _mergeProps({
    ref_key: "inner",
    ref: inner,
    mode: "wash"
  }, _ctx.$props), null, 16))
}
}

};

const {createTextVNode:_createTextVNode$1,resolveComponent:_resolveComponent$1,withCtx:_withCtx$1,createVNode:_createVNode$1,createElementVNode:_createElementVNode$1,toDisplayString:_toDisplayString$1,withKeys:_withKeys,openBlock:_openBlock$1,createBlock:_createBlock$1,createCommentVNode:_createCommentVNode$1,createElementBlock:_createElementBlock$1,renderList:_renderList$1,Fragment:_Fragment$1,normalizeClass:_normalizeClass$1} = await importShared('vue');


const _hoisted_1$1 = { class: "log-filter-bar" };
const _hoisted_2$1 = { class: "log-filter-group" };
const _hoisted_3$1 = { class: "log-filter-actions" };
const _hoisted_4$1 = { class: "log-list" };
const _hoisted_5$1 = {
  key: 0,
  class: "text-body-2 text-medium-emphasis text-center pa-4"
};
const _hoisted_6$1 = ["onClick"];
const _hoisted_7$1 = ["title"];
const _hoisted_8$1 = { class: "log-msg" };
const _hoisted_9$1 = {
  key: 0,
  style: {"opacity":"0.6"}
};
const _hoisted_10$1 = {
  key: 1,
  class: "text-caption text-medium-emphasis text-center py-2"
};

const {ref: ref$1,computed: computed$1,onMounted: onMounted$1,onUnmounted: onUnmounted$1,watch: watch$1} = await importShared('vue');

const LOG_LIMIT = 1000;
const LOG_RENDER_LIMIT = 200;
// v2.3.19：来源徽标配色（学 TTD 日志中心：按模块名哈希取色，同名同色）。
const LOG_SRC_COLORS = 6;

const _sfc_main$1 = {
  __name: 'LogCard',
  props: {
  api: { type: Object, required: true },
  pluginId: { type: String, required: true }
},
  setup(__props) {

const props = __props;

const mptApi = createApi(props.api, props.pluginId);
const logs = ref$1([]);
const logsTotal = ref$1(0);
// 2.4.26（U-S3）：点日志时间展开完整时间戳（手机无 hover，title 不可达）；按行 key 记录展开态，load 换代后 key 变、自动收起。
const tsOpen = ref$1({});
// 模板里对 ref 做成员赋值（tsOpen[key] = ...）编译语义不稳妥，走显式方法读写 .value。
function isTsOpen(key) { return !!tsOpen.value[key] }
function toggleTs(key) { tsOpen.value[key] = !tsOpen.value[key]; }
// 2.4.87：稳定 key = 时间+来源+级别+消息哈希（同内容重复行加序号），
// 自动刷新新日志插入时旧行 DOM/展开态不串位；筛选变化内容不同 key 自然不同。
const renderedLogs = computed$1(() => {
  const seen = new Map();
  return logs.value.slice(0, LOG_RENDER_LIMIT).map((lg) => {
    const msg = String(lg.msg || '');
    let h = 0;
    for (let i = 0; i < msg.length; i++) h = (h * 31 + msg.charCodeAt(i)) >>> 0;
    const base = `${lg.ts || ''}|${lg.source || ''}|${lg.level || ''}|${h}`;
    const dup = seen.get(base) || 0;
    seen.set(base, dup + 1);
    return { ...lg, _key: dup ? `${base}#${dup}` : base }
  })
});
const level = ref$1('all');
const source = ref$1('plugin');
const keyword = ref$1('');
const loading = ref$1(false);
const loadFailed = ref$1(false);
const autoRefresh = ref$1(true);
let timer = null;
const levelItems = [
  { title: '全部', value: 'all' },
  { title: '信息', value: 'info' },
  { title: '警告', value: 'warning' },
  { title: '错误', value: 'error' }
];
const sourceItems = [
  { title: '联动插件', value: 'plugin' },
  { title: 'MP 主程序', value: 'core' }
];
// v2.2.75：把方括号里的连续数字合并成区间，如 [533, 534, 535, 573] → [533-535, 573]
// 只处理纯数字列表（逗号/空格分隔），不改动其他内容，避免误伤。
function compactNumLists(text) {
  const s = String(text == null ? '' : text);
  return s.replace(/\[\s*\d+(?:\s*[,，]\s*\d+)+\s*\]/g, (m) => {
    const nums = m.slice(1, -1).split(/[,，]/).map((x) => parseInt(String(x).trim(), 10)).filter((n) => Number.isFinite(n));
    if (nums.length < 3) return m
    const sorted = Array.from(new Set(nums)).sort((a, b) => a - b);
    const parts = mergeRanges(sorted).map(([a, b]) => a === b ? String(a) : (b - a >= 2 ? a + '-' + b : a + ', ' + b));
    return '[' + parts.join(', ') + ']'
  })
}
// 日志消息按第一个中文冒号分层：冒号前（含冒号）是事件标题、颜色不变；冒号后是详情、亮度 0.6（与“标题：内容”冒号后暗一级同一规则）；无冒号整条原样。
function msgTitle(msg) {
  const s = compactNumLists(msg || '');
  const i = s.indexOf('：');
  return i < 0 ? s : s.slice(0, i + 1)
}
function msgDetail(msg) {
  const s = compactNumLists(msg || '');
  const i = s.indexOf('：');
  return i < 0 ? '' : s.slice(i + 1)
}
function logSrcClass(src) {
  const s = String(src || '');
  if (!s) return 'log-src-cx'
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return 'log-src-c' + (h % LOG_SRC_COLORS)
}
// 时间只显示时分秒（学 TTD），点时间展开完整时间戳（2.4.26 U-S3：手机无 hover，title 不可达）。
function logTime(ts) {
  const s = String(ts || '');
  return s.length >= 19 ? s.slice(11, 19) : (s || '—')
}
// 下载日志：把当前已加载的日志拼成文本下载（前端本地生成，不新增后端接口）。
function downloadLogs() {
  const lines = logs.value.map((lg) => `${lg.ts || ''} [${String(lg.level || '').toUpperCase()}] [${lg.source || ''}] ${lg.msg || ''}`);
  const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  a.href = url;
  a.download = `mpttdlink-logs-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
let loadSeq = 0;
async function load() {
  const seq = ++loadSeq;
  loading.value = true;
  loadFailed.value = false;
  try {
    const data = await mptApi.post('/logs', { level: level.value, log: source.value, q: keyword.value, days: 7, limit: LOG_LIMIT });
    if (seq !== loadSeq) return
    const arr = Array.isArray(data?.logs) ? data.logs : [];
    logs.value = arr;
    logsTotal.value = Number(data?.total_in_window || arr.length || 0);
  } catch {
    if (seq !== loadSeq) return
    // 保留上次成功列表，只置失败标记显示警告条，不清空丢上下文。
    loadFailed.value = true;
  } finally {
    if (seq === loadSeq) loading.value = false;
  }
}
function stopTimer() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
function startTimer() {
  stopTimer();
  if (autoRefresh.value) {
    timer = setInterval(() => {
      load();
    }, 30000);
  }
}
function onVisChange() {
  if (document.hidden) stopTimer();
  else {
    load();
    startTimer();
  }
}
onMounted$1(() => {
  load();
  startTimer();
  document.addEventListener('visibilitychange', onVisChange);
});
onUnmounted$1(() => {
  stopTimer();
  document.removeEventListener('visibilitychange', onVisChange);
});
watch$1([level, source], () => {
  load();
});
watch$1(autoRefresh, () => {
  startTimer();
});

return (_ctx, _cache) => {
  const _component_v_icon = _resolveComponent$1("v-icon");
  const _component_v_spacer = _resolveComponent$1("v-spacer");
  const _component_v_chip = _resolveComponent$1("v-chip");
  const _component_v_card_title = _resolveComponent$1("v-card-title");
  const _component_v_select = _resolveComponent$1("v-select");
  const _component_v_text_field = _resolveComponent$1("v-text-field");
  const _component_v_btn = _resolveComponent$1("v-btn");
  const _component_v_alert = _resolveComponent$1("v-alert");
  const _component_v_card_text = _resolveComponent$1("v-card-text");
  const _component_v_card = _resolveComponent$1("v-card");

  return (_openBlock$1(), _createBlock$1(_component_v_card, { class: "mb-4 plugin-card" }, {
    default: _withCtx$1(() => [
      _createVNode$1(_component_v_card_title, { class: "d-flex align-center" }, {
        default: _withCtx$1(() => [
          _createVNode$1(_component_v_icon, {
            size: "18",
            class: "mr-2 card-title-icon"
          }, {
            default: _withCtx$1(() => [...(_cache[4] || (_cache[4] = [
              _createTextVNode$1("mdi-text-box-outline", -1)
            ]))]),
            _: 1
          }),
          _cache[5] || (_cache[5] = _createElementVNode$1("span", { class: "card-title-text" }, "运行日志", -1)),
          _createVNode$1(_component_v_spacer),
          _createVNode$1(_component_v_chip, {
            size: "small",
            variant: "tonal"
          }, {
            default: _withCtx$1(() => [
              _createTextVNode$1(_toDisplayString$1(logsTotal.value > renderedLogs.value.length ? `近 7 日共 ${logsTotal.value} 条 · 显示最新 ${renderedLogs.value.length} 条` : `近 7 日 · 共 ${logsTotal.value} 条`), 1)
            ]),
            _: 1
          })
        ]),
        _: 1
      }),
      _createVNode$1(_component_v_card_text, null, {
        default: _withCtx$1(() => [
          _createElementVNode$1("div", _hoisted_1$1, [
            _createElementVNode$1("div", _hoisted_2$1, [
              _createVNode$1(_component_v_select, {
                modelValue: level.value,
                "onUpdate:modelValue": _cache[0] || (_cache[0] = $event => ((level).value = $event)),
                items: levelItems,
                label: "级别",
                density: "comfortable",
                variant: "outlined",
                "hide-details": "",
                "prepend-inner-icon": "mdi-filter-variant",
                class: "log-filter-item log-filter-select"
              }, null, 8, ["modelValue"]),
              _createVNode$1(_component_v_select, {
                modelValue: source.value,
                "onUpdate:modelValue": _cache[1] || (_cache[1] = $event => ((source).value = $event)),
                items: sourceItems,
                label: "来源",
                density: "comfortable",
                variant: "outlined",
                "hide-details": "",
                "prepend-inner-icon": "mdi-source-branch",
                class: "log-filter-item log-filter-select"
              }, null, 8, ["modelValue"]),
              _createVNode$1(_component_v_text_field, {
                modelValue: keyword.value,
                "onUpdate:modelValue": _cache[2] || (_cache[2] = $event => ((keyword).value = $event)),
                label: "关键词",
                placeholder: "搜索日志内容或来源，回车立即查询",
                density: "comfortable",
                variant: "outlined",
                "hide-details": "",
                clearable: "",
                "prepend-inner-icon": "mdi-magnify",
                class: "log-filter-item log-filter-keyword",
                onKeyup: _withKeys(load, ["enter"])
              }, null, 8, ["modelValue"])
            ]),
            _createElementVNode$1("div", _hoisted_3$1, [
              _createVNode$1(_component_v_btn, {
                variant: "outlined",
                "prepend-icon": autoRefresh.value ? 'mdi-pause' : 'mdi-play',
                class: "log-auto-btn",
                onClick: _cache[3] || (_cache[3] = $event => (autoRefresh.value = !autoRefresh.value))
              }, {
                default: _withCtx$1(() => [
                  _createTextVNode$1(_toDisplayString$1(autoRefresh.value ? '暂停自动刷新' : '继续自动刷新'), 1)
                ]),
                _: 1
              }, 8, ["prepend-icon"]),
              _createVNode$1(_component_v_btn, {
                variant: "outlined",
                "prepend-icon": "mdi-download",
                class: "log-download-btn",
                onClick: downloadLogs
              }, {
                default: _withCtx$1(() => [...(_cache[6] || (_cache[6] = [
                  _createTextVNode$1(" 下载日志 ", -1)
                ]))]),
                _: 1
              }),
              _createVNode$1(_component_v_btn, {
                color: "primary",
                variant: "elevated",
                loading: loading.value,
                "prepend-icon": "mdi-refresh",
                class: "log-refresh-btn",
                onClick: load
              }, {
                default: _withCtx$1(() => [...(_cache[7] || (_cache[7] = [
                  _createTextVNode$1(" 刷新 ", -1)
                ]))]),
                _: 1
              }, 8, ["loading"])
            ])
          ]),
          (loadFailed.value)
            ? (_openBlock$1(), _createBlock$1(_component_v_alert, {
                key: 0,
                type: "error",
                variant: "tonal",
                density: "compact",
                class: "mb-3"
              }, {
                default: _withCtx$1(() => [...(_cache[8] || (_cache[8] = [
                  _createTextVNode$1(" 日志加载失败，请稍后重试。 ", -1)
                ]))]),
                _: 1
              }))
            : _createCommentVNode$1("", true),
          _createElementVNode$1("div", _hoisted_4$1, [
            (logs.value.length === 0)
              ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_5$1, _toDisplayString$1(loading.value ? '正在加载日志…' : '该筛选下暂无日志，换个级别/来源或清空关键词'), 1))
              : _createCommentVNode$1("", true),
            (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1(renderedLogs.value, (lg) => {
              return (_openBlock$1(), _createElementBlock$1("div", {
                key: lg._key,
                class: "log-row"
              }, [
                _createElementVNode$1("span", {
                  class: _normalizeClass$1(['log-ts', isTsOpen(lg._key) ? 'log-ts-open' : '']),
                  style: {"cursor":"pointer"},
                  onClick: $event => (toggleTs(lg._key))
                }, _toDisplayString$1(isTsOpen(lg._key) ? String(lg.ts || '') : logTime(lg.ts)), 11, _hoisted_6$1),
                _createElementVNode$1("span", {
                  class: _normalizeClass$1('log-src ' + logSrcClass(lg.source)),
                  title: String(lg.source || '')
                }, _toDisplayString$1(lg.source || '—'), 11, _hoisted_7$1),
                _createElementVNode$1("span", {
                  class: _normalizeClass$1('log-lv log-lv-' + String(lg.level || 'unknown').toLowerCase())
                }, _toDisplayString$1(String(lg.level || '').toUpperCase()), 3),
                _createElementVNode$1("span", _hoisted_8$1, [
                  _createTextVNode$1(_toDisplayString$1(msgTitle(lg.msg || '')), 1),
                  (msgDetail(lg.msg || ''))
                    ? (_openBlock$1(), _createElementBlock$1("span", _hoisted_9$1, _toDisplayString$1(msgDetail(lg.msg || '')), 1))
                    : _createCommentVNode$1("", true)
                ])
              ]))
            }), 128))
          ]),
          (logs.value.length > LOG_RENDER_LIMIT)
            ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_10$1, " 已加载 " + _toDisplayString$1(logs.value.length) + " 条，页面仅显示最新 " + _toDisplayString$1(LOG_RENDER_LIMIT) + " 条，请用级别 / 来源 / 关键词筛选缩小范围。 ", 1))
            : _createCommentVNode$1("", true)
        ]),
        _: 1
      })
    ]),
    _: 1
  }))
}
}

};

// 2.6.44 联动规则页流程图：由 docs/architecture.md 与
// docs/records-rules.md 口径重新生成（scripts/gen_rules_flows.mjs），
// 既有 mermaid 预渲染 SVG 原图保留（框架冻结），速查表同步渠道
// 定稿/5 红线/mpttd_v2 四表/双排序/90 天分页/包均体积/无做种
// 停滞/防误补/小文件继承/验真 20 分钟展示·60 分钟 VERIFY_WARN。
// 改口径先改 docs/ 再跑生成脚本，勿手改 SVG。
const labelingFlows = [{"title":"图 0｜单条记录后端到前端判断流水线（总览）","desc":"核心顺序：①恢复最初来源 → ②分享/洗版溯源 → ③Emby 绑定（跳过已删/失败）→ ④阶段归组与统一主时间 display_at → ⑤前端查状态机矩阵渲染。顺序颠倒会出现被洗版本标 115 网盘整理、已删除串台借 Emby 时间。","svg":"<svg id=\"lbl0\" width=\"100%\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" class=\"flowchart\" style=\"max-width:1100px; background-color: transparent;\" viewBox=\"4 4 360 2187\" role=\"graphics-document document\" aria-roledescription=\"flowchart-v2\"><style>#lbl0{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;fill:#ccc;}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#lbl0 .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#lbl0 .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#lbl0 .error-icon{fill:#a44141;}#lbl0 .error-text{fill:#ddd;stroke:#ddd;}#lbl0 .edge-thickness-normal{stroke-width:1px;}#lbl0 .edge-thickness-thick{stroke-width:3.5px;}#lbl0 .edge-pattern-solid{stroke-dasharray:0;}#lbl0 .edge-thickness-invisible{stroke-width:0;fill:none;}#lbl0 .edge-pattern-dashed{stroke-dasharray:3;}#lbl0 .edge-pattern-dotted{stroke-dasharray:2;}#lbl0 .marker{fill:#e8e9f7;stroke:#e8e9f7;}#lbl0 .marker.cross{stroke:#e8e9f7;}#lbl0 svg{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;}#lbl0 p{margin:0;}#lbl0 .label{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;color:#e8e9f7;}#lbl0 .cluster-label text{fill:#F9FFFE;}#lbl0 .cluster-label span{color:#F9FFFE;}#lbl0 .cluster-label span p{background-color:transparent;}#lbl0 .label text,#lbl0 span{fill:#e8e9f7;color:#e8e9f7;}#lbl0 .node rect,#lbl0 .node circle,#lbl0 .node ellipse,#lbl0 .node polygon,#lbl0 .node path{fill:#23254a;stroke:#8a8ff5;stroke-width:1px;}#lbl0 .rough-node .label text,#lbl0 .node .label text,#lbl0 .image-shape .label,#lbl0 .icon-shape .label{text-anchor:middle;}#lbl0 .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#lbl0 .rough-node .label,#lbl0 .node .label,#lbl0 .image-shape .label,#lbl0 .icon-shape .label{text-align:center;}#lbl0 .node.clickable{cursor:pointer;}#lbl0 .root .anchor path{fill:#e8e9f7!important;stroke-width:0;stroke:#e8e9f7;}#lbl0 .arrowheadPath{fill:lightgrey;}#lbl0 .edgePaths .path{stroke:#e8e9f7;stroke-width:1px;}#lbl0 .flowchart-link{stroke:#e8e9f7;fill:none;}#lbl0 .edgeLabel{background-color:hsl(0, 0%, 34.4117647059%);text-align:center;}#lbl0 .edgeLabel p{background-color:hsl(0, 0%, 34.4117647059%);}#lbl0 .edgeLabel rect{opacity:0.5;background-color:hsl(0, 0%, 34.4117647059%);fill:hsl(0, 0%, 34.4117647059%);}#lbl0 .labelBkg{background-color:rgba(87.75, 87.75, 87.75, 0.5);}#lbl0 .cluster rect{fill:hsl(236.9230769231, 35.7798165138%, 37.3725490196%);stroke:rgba(255, 255, 255, 0.25);stroke-width:1px;}#lbl0 .cluster text{fill:#F9FFFE;}#lbl0 .cluster span{color:#F9FFFE;}#lbl0 .node .collapsed-indicator{fill:rgba(255, 255, 255, 0.25);stroke:none;opacity:0.6;}#lbl0 .node .collapsed-separator{stroke:rgba(255, 255, 255, 0.25);stroke-width:0.75px;}#lbl0 div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:12px;background:hsl(20, 1.5873015873%, 12.3529411765%);border:1px solid rgba(255, 255, 255, 0.25);border-radius:2px;pointer-events:none;z-index:100;}#lbl0 .flowchartTitleText{text-anchor:middle;font-size:18px;fill:#ccc;}#lbl0 rect.text{fill:none;stroke-width:0;}#lbl0 .icon-shape,#lbl0 .image-shape{background-color:hsl(0, 0%, 34.4117647059%);text-align:center;}#lbl0 .icon-shape p,#lbl0 .image-shape p{background-color:hsl(0, 0%, 34.4117647059%);padding:2px;}#lbl0 .icon-shape .label rect,#lbl0 .image-shape .label rect{opacity:0.5;background-color:hsl(0, 0%, 34.4117647059%);fill:hsl(0, 0%, 34.4117647059%);}#lbl0 .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#lbl0 .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#lbl0 .node .neo-node{stroke:#8a8ff5;}#lbl0 [data-look=\"neo\"].node rect,#lbl0 [data-look=\"neo\"].cluster rect,#lbl0 [data-look=\"neo\"].node polygon{stroke:url(#lbl0-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl0 [data-look=\"neo\"].swimlane.cluster rect{filter:none;}#lbl0 [data-look=\"neo\"].node path{stroke:url(#lbl0-gradient);stroke-width:1px;}#lbl0 [data-look=\"neo\"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl0 [data-look=\"neo\"].node .neo-line path{stroke:#8a8ff5;filter:none;}#lbl0 [data-look=\"neo\"].node circle{stroke:url(#lbl0-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl0 [data-look=\"neo\"].node circle .state-start{fill:#000000;}#lbl0 [data-look=\"neo\"].icon-shape .icon{fill:url(#lbl0-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl0 [data-look=\"neo\"].icon-shape .icon-neo path{stroke:url(#lbl0-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl0 :root{--mermaid-font-family:\"trebuchet ms\",verdana,arial,sans-serif;}#lbl0 .step&gt;*{fill:rgb(30, 58, 138)!important;stroke:rgb(96, 165, 250)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl0 .step span{fill:rgb(30, 58, 138)!important;stroke:rgb(96, 165, 250)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl0 .step tspan{fill:rgb(255, 255, 255)!important;}#lbl0 .dec&gt;*{fill:rgb(180, 83, 9)!important;stroke:rgb(251, 191, 36)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl0 .dec span{fill:rgb(180, 83, 9)!important;stroke:rgb(251, 191, 36)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl0 .dec tspan{fill:rgb(255, 255, 255)!important;}#lbl0 .ok&gt;*{fill:rgb(21, 128, 61)!important;stroke:rgb(74, 222, 128)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl0 .ok span{fill:rgb(21, 128, 61)!important;stroke:rgb(74, 222, 128)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl0 .ok tspan{fill:rgb(255, 255, 255)!important;}#lbl0 .link&gt;*{fill:rgb(109, 40, 217)!important;stroke:rgb(192, 132, 252)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl0 .link span{fill:rgb(109, 40, 217)!important;stroke:rgb(192, 132, 252)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl0 .link tspan{fill:rgb(255, 255, 255)!important;}#lbl0 .warn&gt;*{fill:rgb(190, 18, 60)!important;stroke:rgb(253, 164, 175)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl0 .warn span{fill:rgb(190, 18, 60)!important;stroke:rgb(253, 164, 175)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl0 .warn tspan{fill:rgb(255, 255, 255)!important;}</style><g><marker id=\"lbl0_flowchart-v2-pointEnd\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"5\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"8\" markerHeight=\"8\" orient=\"auto\"><path d=\"M 0 0 L 10 5 L 0 10 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl0_flowchart-v2-pointStart\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"4.5\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"8\" markerHeight=\"8\" orient=\"auto\"><path d=\"M 0 5 L 10 10 L 10 0 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl0_flowchart-v2-pointEnd-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 11.5 14\" refX=\"11.5\" refY=\"7\" markerUnits=\"userSpaceOnUse\" markerWidth=\"10.5\" markerHeight=\"14\" orient=\"auto\"><path d=\"M 0 0 L 11.5 7 L 0 14 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl0_flowchart-v2-pointStart-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 11.5 14\" refX=\"1\" refY=\"7\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11.5\" markerHeight=\"14\" orient=\"auto\"><polygon points=\"0,7 11.5,14 11.5,0\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl0_flowchart-v2-circleEnd\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"11\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl0_flowchart-v2-circleStart\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"-1\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl0_flowchart-v2-circleEnd-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refY=\"5\" refX=\"12.25\" markerUnits=\"userSpaceOnUse\" markerWidth=\"14\" markerHeight=\"14\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl0_flowchart-v2-circleStart-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"-2\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"14\" markerHeight=\"14\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl0_flowchart-v2-crossEnd\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 11 11\" refX=\"12\" refY=\"5.2\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><path d=\"M 1,1 l 9,9 M 10,1 l -9,9\" class=\"arrowMarkerPath\" style=\"stroke-width: 2; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl0_flowchart-v2-crossStart\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 11 11\" refX=\"-1\" refY=\"5.2\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><path d=\"M 1,1 l 9,9 M 10,1 l -9,9\" class=\"arrowMarkerPath\" style=\"stroke-width: 2; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl0_flowchart-v2-crossEnd-margin\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 15 15\" refX=\"17.7\" refY=\"7.5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"12\" markerHeight=\"12\" orient=\"auto\"><path d=\"M 1,1 L 14,14 M 1,14 L 14,1\" class=\"arrowMarkerPath\" style=\"stroke-width: 2.5;\"/></marker><marker id=\"lbl0_flowchart-v2-crossStart-margin\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 15 15\" refX=\"-3.5\" refY=\"7.5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"12\" markerHeight=\"12\" orient=\"auto\"><path d=\"M 1,1 L 14,14 M 1,14 L 14,1\" class=\"arrowMarkerPath\" style=\"stroke-width: 2.5; stroke-dasharray: 1, 0;\"/></marker><g class=\"root\"><g class=\"clusters\"/><g class=\"edges edgePaths\"><path d=\"M184,120L184,156\" id=\"lbl0-L_S0_S1_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 32 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_S0_S1_0\" data-points=\"W3sieCI6MTg0LCJ5IjoxMjB9LHsieCI6MTg0LCJ5IjoxNjB9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl0_flowchart-v2-pointEnd-margin)\"/><path d=\"M184,457L184,493\" id=\"lbl0-L_S1_S2_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 32 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_S1_S2_0\" data-points=\"W3sieCI6MTg0LCJ5Ijo0NTd9LHsieCI6MTg0LCJ5Ijo0OTd9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl0_flowchart-v2-pointEnd-margin)\"/><path d=\"M184,752L184,788\" id=\"lbl0-L_S2_S3_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 32 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_S2_S3_0\" data-points=\"W3sieCI6MTg0LCJ5Ijo3NTJ9LHsieCI6MTg0LCJ5Ijo3OTJ9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl0_flowchart-v2-pointEnd-margin)\"/><path d=\"M148.33333333333331,990.3332633972168L148.33333333333331,1026L148.33333333333331,1038.9289321881345Q148.33333333333331,1046 141.26226552146784,1046L95.07106781186548,1046Q88,1046 88,1053.0710678118655L88,1165\" id=\"lbl0-L_S3_S3_NO_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 225.6717529296875 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_S3_S3_NO_0\" data-points=\"W3sieCI6MTQ4LjMzMzMzMzMzMzMzMzMxLCJ5Ijo5OTAuMzMzMjYzMzk3MjE2OH0seyJ4IjoxNDguMzMzMzMzMzMzMzMzMzEsInkiOjEwMjZ9LHsieCI6MTQ4LjMzMzMzMzMzMzMzMzMxLCJ5IjoxMDQ2fSx7IngiOjg4LCJ5IjoxMDQ2fSx7IngiOjg4LCJ5IjoxMTY5fV0=\" data-look=\"neo\" marker-end=\"url(#lbl0_flowchart-v2-pointEnd-margin)\"/><path d=\"M219.66666666666669,990.3332633972168L219.66666666666669,1026L219.66666666666669,1038.9289321881345Q219.66666666666669,1046 226.73773447853216,1046L272.9289321881345,1046Q280,1046 280,1053.0710678118655L280,1123\" id=\"lbl0-L_S3_S3_OK_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 183.6717529296875 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_S3_S3_OK_0\" data-points=\"W3sieCI6MjE5LjY2NjY2NjY2NjY2NjY5LCJ5Ijo5OTAuMzMzMjYzMzk3MjE2OH0seyJ4IjoyMTkuNjY2NjY2NjY2NjY2NjksInkiOjEwMjZ9LHsieCI6MjE5LjY2NjY2NjY2NjY2NjY5LCJ5IjoxMDQ2fSx7IngiOjI4MCwieSI6MTA0Nn0seyJ4IjoyODAsInkiOjExMjd9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl0_flowchart-v2-pointEnd-margin)\"/><path d=\"M88,1298L88,1352.9289321881345Q88,1360 95.07106781186548,1360L149.38205718813452,1360Q156.453125,1360 156.453125,1367.0710678118655L156.453125,1376\" id=\"lbl0-L_S3_NO_S4_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 137.12484741210938 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_S3_NO_S4_0\" data-points=\"W3sieCI6ODgsInkiOjEyOTh9LHsieCI6ODgsInkiOjEzNjB9LHsieCI6MTU2LjQ1MzEyNSwieSI6MTM2MH0seyJ4IjoxNTYuNDUzMTI1LCJ5IjoxMzgwfV0=\" data-look=\"neo\" marker-end=\"url(#lbl0_flowchart-v2-pointEnd-margin)\"/><path d=\"M280,1340L280,1352.9289321881345Q280,1360 272.9289321881345,1360L218.61794281186548,1360Q211.546875,1360 211.546875,1367.0710678118655L211.546875,1376\" id=\"lbl0-L_S3_OK_S4_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 95.12483978271484 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_S3_OK_S4_0\" data-points=\"W3sieCI6MjgwLCJ5IjoxMzQwfSx7IngiOjI4MCwieSI6MTM2MH0seyJ4IjoyMTEuNTQ2ODc1LCJ5IjoxMzYwfSx7IngiOjIxMS41NDY4NzUsInkiOjEzODB9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl0_flowchart-v2-pointEnd-margin)\"/><path d=\"M184,1593L184,1629\" id=\"lbl0-L_S4_S5_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 32 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_S4_S5_0\" data-points=\"W3sieCI6MTg0LCJ5IjoxNTkzfSx7IngiOjE4NCwieSI6MTYzM31d\" data-look=\"neo\" marker-end=\"url(#lbl0_flowchart-v2-pointEnd-margin)\"/><path d=\"M141.33333333333331,1866.3332557678223L141.33333333333331,1909L141.33333333333331,1921.9289321881345Q141.33333333333331,1929 134.26226552146784,1929L95.07106781186548,1929Q88,1929 88,1936.0710678118655L88,1945\" id=\"lbl0-L_S5_V_TOP_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 122.67190551757812 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_S5_V_TOP_0\" data-points=\"W3sieCI6MTQxLjMzMzMzMzMzMzMzMzMxLCJ5IjoxODY2LjMzMzI1NTc2NzgyMjN9LHsieCI6MTQxLjMzMzMzMzMzMzMzMzMxLCJ5IjoxOTA5fSx7IngiOjE0MS4zMzMzMzMzMzMzMzMzMSwieSI6MTkyOX0seyJ4Ijo4OCwieSI6MTkyOX0seyJ4Ijo4OCwieSI6MTk0OX1d\" data-look=\"neo\" marker-end=\"url(#lbl0_flowchart-v2-pointEnd-margin)\"/><path d=\"M226.66666666666666,1866.3332557678223L226.66666666666666,1909L226.66666666666666,1921.9289321881345Q226.66666666666666,1929 233.73773447853213,1929L272.9289321881345,1929Q280,1929 280,1936.0710678118655L280,1945\" id=\"lbl0-L_S5_V_TBL_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 122.6718978881836 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_S5_V_TBL_0\" data-points=\"W3sieCI6MjI2LjY2NjY2NjY2NjY2NjY2LCJ5IjoxODY2LjMzMzI1NTc2NzgyMjN9LHsieCI6MjI2LjY2NjY2NjY2NjY2NjY2LCJ5IjoxOTA5fSx7IngiOjIyNi42NjY2NjY2NjY2NjY2NiwieSI6MTkyOX0seyJ4IjoyODAsInkiOjE5Mjl9LHsieCI6MjgwLCJ5IjoxOTQ5fV0=\" data-look=\"neo\" marker-end=\"url(#lbl0_flowchart-v2-pointEnd-margin)\"/></g><g class=\"edgeLabels\"><g class=\"edgeLabel\" transform=\"translate(88, 1076.5)\"><g class=\"label\" data-id=\"L_S3_S3_NO_0\" transform=\"translate(-56, -10.5)\"><foreignObject width=\"112\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>是：直接隔离跳过</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(279.9453125, 1076.5)\"><g class=\"label\" data-id=\"L_S3_S3_OK_0\" transform=\"translate(-50.9453125, -10.5)\"><foreignObject width=\"101.890625\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>否：成功/进行中</p></span></div></foreignObject></g></g></g><g class=\"nodes\"><g class=\"node default step\" id=\"lbl0-flowchart-S0-0\" data-look=\"neo\" transform=\"translate(184, 66)\"><rect class=\"basic label-container\" style=\"fill:#1e3a8a !important;stroke:#60a5fa !important;stroke-width:2px !important\" x=\"-76\" y=\"-54\" width=\"152\" height=\"108\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -42)\"><rect/><foreignObject width=\"120\" height=\"84\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟦 原始数据汇入<br />TTD 转存 / 115 整理 / 分享 STRM / MP 下载历史</p></span></div></foreignObject></g></g><g class=\"node default link\" id=\"lbl0-flowchart-S1-1\" data-look=\"neo\" transform=\"translate(184, 308.5)\"><rect class=\"basic label-container\" style=\"fill:#6d28d9 !important;stroke:#c084fc !important;stroke-width:2px !important\" x=\"-77.0859375\" y=\"-148.5\" width=\"154.171875\" height=\"297\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-61.0859375, -136.5)\"><rect/><foreignObject width=\"122.171875\" height=\"273\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟪 第 1 步：恢复最初来源 (_fix_record_labels 先行)<br />按 来源快照(ctx) &gt; 下载历史 note &gt; 重叠证据 还原真实渠道<br />有 downloader=TTD 归「TTD搜索/TTD」；纯存量标「115存量」</p></span></div></foreignObject></g></g><g class=\"node default link\" id=\"lbl0-flowchart-S2-3\" data-look=\"neo\" transform=\"translate(184, 624.5)\"><rect class=\"basic label-container\" style=\"fill:#6d28d9 !important;stroke:#c084fc !important;stroke-width:2px !important\" x=\"-93.828125\" y=\"-127.5\" width=\"187.65625\" height=\"255\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-77.828125, -115.5)\"><rect/><foreignObject width=\"155.65625\" height=\"231\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟪 第 2 步：分享与洗版溯源 (_annotate_share_origin 后行)<br />排除 is_backfill 与整理衍生行，匹配真实最初来源与原提交时间<br />洗版行取上版本的 origin_source 作被洗版本（绝不标 115 网盘整理）</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl0-flowchart-S3-5\" data-look=\"neo\" transform=\"translate(184, 909)\"><polygon points=\"117,0 234,-117 117,-234 0,-117\" class=\"label-container\" transform=\"translate(-116.5, 117)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -42)\"><rect/><foreignObject width=\"120\" height=\"84\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 第 3 步：是否属于非成功终态？<br />（已删除 / 主动删除 / 失败 / 过滤）</p></span></div></foreignObject></g></g><g class=\"node default warn\" id=\"lbl0-flowchart-S3_NO-7\" data-look=\"neo\" transform=\"translate(88, 1233.5)\"><rect class=\"basic label-container\" style=\"fill:#be123c !important;stroke:#fda4af !important;stroke-width:2px !important\" x=\"-76\" y=\"-64.5\" width=\"152\" height=\"129\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -52.5)\"><rect/><foreignObject width=\"120\" height=\"105\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🔴 严禁绑定 Emby 时间与位置<br />严禁算总耗时/已等待，排序锁定本条原时间</p></span></div></foreignObject></g></g><g class=\"node default ok\" id=\"lbl0-flowchart-S3_OK-9\" data-look=\"neo\" transform=\"translate(280, 1233.5)\"><rect class=\"basic label-container\" style=\"fill:#15803d !important;stroke:#4ade80 !important;stroke-width:2px !important\" x=\"-76\" y=\"-106.5\" width=\"152\" height=\"213\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -94.5)\"><rect/><foreignObject width=\"120\" height=\"189\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🌿 匹配 Emby 实文件 DateCreated 与路径<br />解析缺失画质（绝不把 downloader=TTD 当画质）<br />核验双源实文件并存</p></span></div></foreignObject></g></g><g class=\"node default link\" id=\"lbl0-flowchart-S4-11\" data-look=\"neo\" transform=\"translate(184, 1486.5)\"><rect class=\"basic label-container\" style=\"fill:#6d28d9 !important;stroke:#c084fc !important;stroke-width:2px !important\" x=\"-92.640625\" y=\"-106.5\" width=\"185.28125\" height=\"213\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-76.640625, -94.5)\"><rect/><foreignObject width=\"153.28125\" height=\"189\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟪 第 4 步：多阶段归组与主时间归一 (_merge_stage_records)<br />同文件多阶段打 stage_group；不同版本洗版永不合并<br />锁定唯一 display_at 供排序、判今日、卡片显示三处共用</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl0-flowchart-S5-15\" data-look=\"neo\" transform=\"translate(184, 1771)\"><polygon points=\"138,0 276,-138 138,-276 0,-138\" class=\"label-container\" transform=\"translate(-137.5, 138)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -63)\"><rect/><foreignObject width=\"120\" height=\"126\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 第 5 步：前端按视图与状态机渲染<br />（RecordsCard + ShowDetail 同口径）</p></span></div></foreignObject></g></g><g class=\"node default ok\" id=\"lbl0-flowchart-V_TOP-17\" data-look=\"neo\" transform=\"translate(88, 2034.5)\"><rect class=\"basic label-container\" style=\"fill:#15803d !important;stroke:#4ade80 !important;stroke-width:2px !important\" x=\"-76\" y=\"-85.5\" width=\"152\" height=\"171\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -73.5)\"><rect/><foreignObject width=\"120\" height=\"147\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🌿 顶部最新记录 + 今日快筛<br />过滤主动删除/补录；固定 20 条(10+10)可展开<br />快筛数字与点击明细共用同一谓词</p></span></div></foreignObject></g></g><g class=\"node default link\" id=\"lbl0-flowchart-V_TBL-19\" data-look=\"neo\" transform=\"translate(280, 2066)\"><rect class=\"basic label-container\" style=\"fill:#6d28d9 !important;stroke:#c084fc !important;stroke-width:2px !important\" x=\"-76\" y=\"-117\" width=\"152\" height=\"234\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -105)\"><rect/><foreignObject width=\"120\" height=\"210\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟪 转存表 / 筛选 / 查看全部 / 详情页<br />默认隐藏中间行；总表只显纯最初来源、子阶段悬停可见<br />详情页同集缩进「↳ 分享STRM」；悬停防裁字防重复</p></span></div></foreignObject></g></g></g></g></g><defs><filter id=\"lbl0-drop-shadow\" height=\"130%\" width=\"130%\"><feDropShadow dx=\"4\" dy=\"4\" stdDeviation=\"0\" flood-opacity=\"0.06\" flood-color=\"#FFFFFF\"/></filter></defs><defs><filter id=\"lbl0-drop-shadow-small\" height=\"150%\" width=\"150%\"><feDropShadow dx=\"2\" dy=\"2\" stdDeviation=\"0\" flood-opacity=\"0.06\" flood-color=\"#FFFFFF\"/></filter></defs><linearGradient id=\"lbl0-gradient\" gradientUnits=\"objectBoundingBox\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"0%\"><stop offset=\"0%\" stop-color=\"#cccccc\" stop-opacity=\"1\"/><stop offset=\"100%\" stop-color=\"hsl(180, 0%, 18.3529411765%)\" stop-opacity=\"1\"/></linearGradient></svg>"},{"title":"图 1｜「来源列」与「子阶段」标注判定流程","desc":"渠道来源 ≠ 处理阶段。主行与子行总表只显纯最初来源（不拼箭头尾巴，子阶段悬停整理方式可见）；详情页缩进「↳ 分享STRM」；无上游存量标 115存量，downloader=TTD 归TTD搜索/TTD。","svg":"<svg id=\"lbl1\" width=\"100%\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" class=\"flowchart\" style=\"max-width:1100px; background-color: transparent;\" viewBox=\"4 4 1285.5 1212\" role=\"graphics-document document\" aria-roledescription=\"flowchart-v2\"><style>#lbl1{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;fill:#ccc;}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#lbl1 .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#lbl1 .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#lbl1 .error-icon{fill:#a44141;}#lbl1 .error-text{fill:#ddd;stroke:#ddd;}#lbl1 .edge-thickness-normal{stroke-width:1px;}#lbl1 .edge-thickness-thick{stroke-width:3.5px;}#lbl1 .edge-pattern-solid{stroke-dasharray:0;}#lbl1 .edge-thickness-invisible{stroke-width:0;fill:none;}#lbl1 .edge-pattern-dashed{stroke-dasharray:3;}#lbl1 .edge-pattern-dotted{stroke-dasharray:2;}#lbl1 .marker{fill:#e8e9f7;stroke:#e8e9f7;}#lbl1 .marker.cross{stroke:#e8e9f7;}#lbl1 svg{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;}#lbl1 p{margin:0;}#lbl1 .label{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;color:#e8e9f7;}#lbl1 .cluster-label text{fill:#F9FFFE;}#lbl1 .cluster-label span{color:#F9FFFE;}#lbl1 .cluster-label span p{background-color:transparent;}#lbl1 .label text,#lbl1 span{fill:#e8e9f7;color:#e8e9f7;}#lbl1 .node rect,#lbl1 .node circle,#lbl1 .node ellipse,#lbl1 .node polygon,#lbl1 .node path{fill:#23254a;stroke:#8a8ff5;stroke-width:1px;}#lbl1 .rough-node .label text,#lbl1 .node .label text,#lbl1 .image-shape .label,#lbl1 .icon-shape .label{text-anchor:middle;}#lbl1 .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#lbl1 .rough-node .label,#lbl1 .node .label,#lbl1 .image-shape .label,#lbl1 .icon-shape .label{text-align:center;}#lbl1 .node.clickable{cursor:pointer;}#lbl1 .root .anchor path{fill:#e8e9f7!important;stroke-width:0;stroke:#e8e9f7;}#lbl1 .arrowheadPath{fill:lightgrey;}#lbl1 .edgePaths .path{stroke:#e8e9f7;stroke-width:1px;}#lbl1 .flowchart-link{stroke:#e8e9f7;fill:none;}#lbl1 .edgeLabel{background-color:hsl(0, 0%, 34.4117647059%);text-align:center;}#lbl1 .edgeLabel p{background-color:hsl(0, 0%, 34.4117647059%);}#lbl1 .edgeLabel rect{opacity:0.5;background-color:hsl(0, 0%, 34.4117647059%);fill:hsl(0, 0%, 34.4117647059%);}#lbl1 .labelBkg{background-color:rgba(87.75, 87.75, 87.75, 0.5);}#lbl1 .cluster rect{fill:hsl(236.9230769231, 35.7798165138%, 37.3725490196%);stroke:rgba(255, 255, 255, 0.25);stroke-width:1px;}#lbl1 .cluster text{fill:#F9FFFE;}#lbl1 .cluster span{color:#F9FFFE;}#lbl1 .node .collapsed-indicator{fill:rgba(255, 255, 255, 0.25);stroke:none;opacity:0.6;}#lbl1 .node .collapsed-separator{stroke:rgba(255, 255, 255, 0.25);stroke-width:0.75px;}#lbl1 div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:12px;background:hsl(20, 1.5873015873%, 12.3529411765%);border:1px solid rgba(255, 255, 255, 0.25);border-radius:2px;pointer-events:none;z-index:100;}#lbl1 .flowchartTitleText{text-anchor:middle;font-size:18px;fill:#ccc;}#lbl1 rect.text{fill:none;stroke-width:0;}#lbl1 .icon-shape,#lbl1 .image-shape{background-color:hsl(0, 0%, 34.4117647059%);text-align:center;}#lbl1 .icon-shape p,#lbl1 .image-shape p{background-color:hsl(0, 0%, 34.4117647059%);padding:2px;}#lbl1 .icon-shape .label rect,#lbl1 .image-shape .label rect{opacity:0.5;background-color:hsl(0, 0%, 34.4117647059%);fill:hsl(0, 0%, 34.4117647059%);}#lbl1 .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#lbl1 .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#lbl1 .node .neo-node{stroke:#8a8ff5;}#lbl1 [data-look=\"neo\"].node rect,#lbl1 [data-look=\"neo\"].cluster rect,#lbl1 [data-look=\"neo\"].node polygon{stroke:url(#lbl1-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl1 [data-look=\"neo\"].swimlane.cluster rect{filter:none;}#lbl1 [data-look=\"neo\"].node path{stroke:url(#lbl1-gradient);stroke-width:1px;}#lbl1 [data-look=\"neo\"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl1 [data-look=\"neo\"].node .neo-line path{stroke:#8a8ff5;filter:none;}#lbl1 [data-look=\"neo\"].node circle{stroke:url(#lbl1-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl1 [data-look=\"neo\"].node circle .state-start{fill:#000000;}#lbl1 [data-look=\"neo\"].icon-shape .icon{fill:url(#lbl1-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl1 [data-look=\"neo\"].icon-shape .icon-neo path{stroke:url(#lbl1-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl1 :root{--mermaid-font-family:\"trebuchet ms\",verdana,arial,sans-serif;}#lbl1 .inp&gt;*{fill:rgb(30, 58, 138)!important;stroke:rgb(96, 165, 250)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl1 .inp span{fill:rgb(30, 58, 138)!important;stroke:rgb(96, 165, 250)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl1 .inp tspan{fill:rgb(255, 255, 255)!important;}#lbl1 .dec&gt;*{fill:rgb(180, 83, 9)!important;stroke:rgb(251, 191, 36)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl1 .dec span{fill:rgb(180, 83, 9)!important;stroke:rgb(251, 191, 36)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl1 .dec tspan{fill:rgb(255, 255, 255)!important;}#lbl1 .out&gt;*{fill:rgb(109, 40, 217)!important;stroke:rgb(192, 132, 252)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl1 .out span{fill:rgb(109, 40, 217)!important;stroke:rgb(192, 132, 252)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl1 .out tspan{fill:rgb(255, 255, 255)!important;}#lbl1 .sub&gt;*{fill:rgb(15, 118, 110)!important;stroke:rgb(45, 212, 191)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl1 .sub span{fill:rgb(15, 118, 110)!important;stroke:rgb(45, 212, 191)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl1 .sub tspan{fill:rgb(255, 255, 255)!important;}#lbl1 .gray&gt;*{fill:rgb(71, 85, 105)!important;stroke:rgb(148, 163, 184)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl1 .gray span{fill:rgb(71, 85, 105)!important;stroke:rgb(148, 163, 184)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl1 .gray tspan{fill:rgb(255, 255, 255)!important;}</style><g><marker id=\"lbl1_flowchart-v2-pointEnd\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"5\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"8\" markerHeight=\"8\" orient=\"auto\"><path d=\"M 0 0 L 10 5 L 0 10 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl1_flowchart-v2-pointStart\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"4.5\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"8\" markerHeight=\"8\" orient=\"auto\"><path d=\"M 0 5 L 10 10 L 10 0 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl1_flowchart-v2-pointEnd-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 11.5 14\" refX=\"11.5\" refY=\"7\" markerUnits=\"userSpaceOnUse\" markerWidth=\"10.5\" markerHeight=\"14\" orient=\"auto\"><path d=\"M 0 0 L 11.5 7 L 0 14 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl1_flowchart-v2-pointStart-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 11.5 14\" refX=\"1\" refY=\"7\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11.5\" markerHeight=\"14\" orient=\"auto\"><polygon points=\"0,7 11.5,14 11.5,0\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl1_flowchart-v2-circleEnd\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"11\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl1_flowchart-v2-circleStart\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"-1\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl1_flowchart-v2-circleEnd-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refY=\"5\" refX=\"12.25\" markerUnits=\"userSpaceOnUse\" markerWidth=\"14\" markerHeight=\"14\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl1_flowchart-v2-circleStart-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"-2\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"14\" markerHeight=\"14\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl1_flowchart-v2-crossEnd\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 11 11\" refX=\"12\" refY=\"5.2\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><path d=\"M 1,1 l 9,9 M 10,1 l -9,9\" class=\"arrowMarkerPath\" style=\"stroke-width: 2; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl1_flowchart-v2-crossStart\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 11 11\" refX=\"-1\" refY=\"5.2\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><path d=\"M 1,1 l 9,9 M 10,1 l -9,9\" class=\"arrowMarkerPath\" style=\"stroke-width: 2; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl1_flowchart-v2-crossEnd-margin\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 15 15\" refX=\"17.7\" refY=\"7.5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"12\" markerHeight=\"12\" orient=\"auto\"><path d=\"M 1,1 L 14,14 M 1,14 L 14,1\" class=\"arrowMarkerPath\" style=\"stroke-width: 2.5;\"/></marker><marker id=\"lbl1_flowchart-v2-crossStart-margin\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 15 15\" refX=\"-3.5\" refY=\"7.5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"12\" markerHeight=\"12\" orient=\"auto\"><path d=\"M 1,1 L 14,14 M 1,14 L 14,1\" class=\"arrowMarkerPath\" style=\"stroke-width: 2.5; stroke-dasharray: 1, 0;\"/></marker><g class=\"root\"><g class=\"clusters\"/><g class=\"edges edgePaths\"><path d=\"M539.9166666666666,78L539.9166666666666,114\" id=\"lbl1-L_A_B_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 32 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_A_B_0\" data-points=\"W3sieCI6NTM5LjkxNjY2NjY2NjY2NjYsInkiOjc4fSx7IngiOjUzOS45MTY2NjY2NjY2NjY2LCJ5IjoxMTh9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl1_flowchart-v2-pointEnd-margin)\"/><path d=\"M504.25,316.3332633972168L504.25,352L504.25,364.9289321881345Q504.25,372 497.1789321881345,372L154.57106781186548,372Q147.5,372 147.5,379.0710678118655L147.5,491\" id=\"lbl1-L_B_VTYPE_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 522.0884399414062 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_B_VTYPE_0\" data-points=\"W3sieCI6NTA0LjI1LCJ5IjozMTYuMzMzMjYzMzk3MjE2OH0seyJ4Ijo1MDQuMjUsInkiOjM1Mn0seyJ4Ijo1MDQuMjUsInkiOjM3Mn0seyJ4IjoxNDcuNSwieSI6MzcyfSx7IngiOjE0Ny41LCJ5Ijo0OTV9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl1_flowchart-v2-pointEnd-margin)\"/><path d=\"M122.33333333333337,640.8332662582397L122.33333333333337,666L122.33333333333337,680.8333333333333Q122.33333333333337,686 117.16666666666669,686L117.16666666666669,686Q112,686 112,691.1666666666667L112,804\" id=\"lbl1-L_VTYPE_S_DET_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 165.6068572998047 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_VTYPE_S_DET_0\" data-points=\"W3sieCI6MTIyLjMzMzMzMzMzMzMzMzM3LCJ5Ijo2NDAuODMzMjY2MjU4MjM5N30seyJ4IjoxMjIuMzMzMzMzMzMzMzMzMzcsInkiOjY2Nn0seyJ4IjoxMjIuMzMzMzMzMzMzMzMzMzcsInkiOjY4Nn0seyJ4IjoxMTIsInkiOjY4Nn0seyJ4IjoxMTIsInkiOjgwOH1d\" data-look=\"neo\" marker-end=\"url(#lbl1_flowchart-v2-pointEnd-margin)\"/><path d=\"M172.66666666666663,640.8332662582397L172.66666666666663,666L172.66666666666663,678.9289321881345Q172.66666666666663,686 179.7377344785321,686L324.9289321881345,686Q332,686 332,693.0710678118655L332,804\" id=\"lbl1-L_VTYPE_S_TBL_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 313.1717834472656 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_VTYPE_S_TBL_0\" data-points=\"W3sieCI6MTcyLjY2NjY2NjY2NjY2NjYzLCJ5Ijo2NDAuODMzMjY2MjU4MjM5N30seyJ4IjoxNzIuNjY2NjY2NjY2NjY2NjMsInkiOjY2Nn0seyJ4IjoxNzIuNjY2NjY2NjY2NjY2NjMsInkiOjY4Nn0seyJ4IjozMzIsInkiOjY4Nn0seyJ4IjozMzIsInkiOjgwOH1d\" data-look=\"neo\" marker-end=\"url(#lbl1_flowchart-v2-pointEnd-margin)\"/><path d=\"M575.5833333333333,316.3332633972168L575.5833333333333,352L575.5833333333333,364.9289321881345Q575.5833333333333,372 582.6544011451988,372L1006.4289321881345,372Q1013.4999999999999,372 1013.4999999999999,379.0710678118655L1013.4999999999999,491\" id=\"lbl1-L_B_C_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 603.255126953125 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_B_C_0\" data-points=\"W3sieCI6NTc1LjU4MzMzMzMzMzMzMzMsInkiOjMxNi4zMzMyNjMzOTcyMTY4fSx7IngiOjU3NS41ODMzMzMzMzMzMzMzLCJ5IjozNTJ9LHsieCI6NTc1LjU4MzMzMzMzMzMzMzMsInkiOjM3Mn0seyJ4IjoxMDEzLjQ5OTk5OTk5OTk5OTksInkiOjM3Mn0seyJ4IjoxMDEzLjQ5OTk5OTk5OTk5OTksInkiOjQ5NX1d\" data-look=\"neo\" marker-end=\"url(#lbl1_flowchart-v2-pointEnd-margin)\"/><path d=\"M975.7499999999999,628.2499809265137L975.7499999999999,666L975.7499999999999,678.9289321881345Q975.7499999999999,686 968.6789321881345,686L540.5710678118655,686Q533.5,686 533.5,693.0710678118655L533.5,818\" id=\"lbl1-L_C_M1_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 622.6717529296875 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_C_M1_0\" data-points=\"W3sieCI6OTc1Ljc0OTk5OTk5OTk5OTksInkiOjYyOC4yNDk5ODA5MjY1MTM3fSx7IngiOjk3NS43NDk5OTk5OTk5OTk5LCJ5Ijo2NjZ9LHsieCI6OTc1Ljc0OTk5OTk5OTk5OTksInkiOjY4Nn0seyJ4Ijo1MzMuNSwieSI6Njg2fSx7IngiOjUzMy41LCJ5Ijo4MjJ9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl1_flowchart-v2-pointEnd-margin)\"/><path d=\"M508.33333333333337,967.8332662582397L508.33333333333337,993L508.33333333333337,1012.9289321881345Q508.33333333333337,1020 501.2622655214679,1020L444.57106781186536,1020Q437.4999999999999,1020 437.4999999999999,1027.0710678118655L437.4999999999999,1117\" id=\"lbl1-L_M1_M_ONE_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 210.67185974121094 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_M1_M_ONE_0\" data-points=\"W3sieCI6NTA4LjMzMzMzMzMzMzMzMzM3LCJ5Ijo5NjcuODMzMjY2MjU4MjM5N30seyJ4Ijo1MDguMzMzMzMzMzMzMzMzMzcsInkiOjk5M30seyJ4Ijo1MDguMzMzMzMzMzMzMzMzMzcsInkiOjEwMjB9LHsieCI6NDM3LjQ5OTk5OTk5OTk5OTksInkiOjEwMjB9LHsieCI6NDM3LjQ5OTk5OTk5OTk5OTksInkiOjExMjF9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl1_flowchart-v2-pointEnd-margin)\"/><path d=\"M558.6666666666666,967.8332662582397L558.6666666666666,993L558.6666666666666,1012.9289321881345Q558.6666666666666,1020 565.737734478532,1020L622.4289321881345,1020Q629.4999999999999,1020 629.4999999999999,1027.0710678118655L629.4999999999999,1117\" id=\"lbl1-L_M1_M_MUL_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 210.67181396484375 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_M1_M_MUL_0\" data-points=\"W3sieCI6NTU4LjY2NjY2NjY2NjY2NjYsInkiOjk2Ny44MzMyNjYyNTgyMzk3fSx7IngiOjU1OC42NjY2NjY2NjY2NjY2LCJ5Ijo5OTN9LHsieCI6NTU4LjY2NjY2NjY2NjY2NjYsInkiOjEwMjB9LHsieCI6NjI5LjQ5OTk5OTk5OTk5OTksInkiOjEwMjB9LHsieCI6NjI5LjQ5OTk5OTk5OTk5OTksInkiOjExMjF9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl1_flowchart-v2-pointEnd-margin)\"/><path d=\"M1013.4999999999999,666L1013.4999999999999,698.9289321881345Q1013.4999999999999,706 1006.4289321881345,706L949.737734478532,706Q942.6666666666665,706 942.6666666666665,713.0710678118655L942.6666666666665,804\" id=\"lbl1-L_C_T1_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 199.50506591796875 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_C_T1_0\" data-points=\"W3sieCI6MTAxMy40OTk5OTk5OTk5OTk5LCJ5Ijo2NjZ9LHsieCI6MTAxMy40OTk5OTk5OTk5OTk5LCJ5Ijo3MDZ9LHsieCI6OTQyLjY2NjY2NjY2NjY2NjUsInkiOjcwNn0seyJ4Ijo5NDIuNjY2NjY2NjY2NjY2NSwieSI6ODA4fV0=\" data-look=\"neo\" marker-end=\"url(#lbl1_flowchart-v2-pointEnd-margin)\"/><path d=\"M899.6666666666665,956.9999694824219L899.6666666666665,1000L899.6666666666665,1012.9289321881345Q899.6666666666665,1020 892.595598854801,1020L828.5710678118653,1020Q821.4999999999999,1020 821.4999999999999,1027.0710678118655L821.4999999999999,1117\" id=\"lbl1-L_T1_T_ONE_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 228.83843994140625 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_T1_T_ONE_0\" data-points=\"W3sieCI6ODk5LjY2NjY2NjY2NjY2NjUsInkiOjk1Ni45OTk5Njk0ODI0MjE5fSx7IngiOjg5OS42NjY2NjY2NjY2NjY1LCJ5IjoxMDAwfSx7IngiOjg5OS42NjY2NjY2NjY2NjY1LCJ5IjoxMDIwfSx7IngiOjgyMS40OTk5OTk5OTk5OTk5LCJ5IjoxMDIwfSx7IngiOjgyMS40OTk5OTk5OTk5OTk5LCJ5IjoxMTIxfV0=\" data-look=\"neo\" marker-end=\"url(#lbl1_flowchart-v2-pointEnd-margin)\"/><path d=\"M942.6666666666665,1000L942.6666666666665,1032.9289321881345Q942.6666666666665,1040 949.737734478532,1040L1006.4289321881345,1040Q1013.4999999999999,1040 1013.4999999999999,1047.0710678118655L1013.4999999999999,1117\" id=\"lbl1-L_T1_T_MUL_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 178.50503540039062 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_T1_T_MUL_0\" data-points=\"W3sieCI6OTQyLjY2NjY2NjY2NjY2NjUsInkiOjEwMDB9LHsieCI6OTQyLjY2NjY2NjY2NjY2NjUsInkiOjEwNDB9LHsieCI6MTAxMy40OTk5OTk5OTk5OTk5LCJ5IjoxMDQwfSx7IngiOjEwMTMuNDk5OTk5OTk5OTk5OSwieSI6MTEyMX1d\" data-look=\"neo\" marker-end=\"url(#lbl1_flowchart-v2-pointEnd-margin)\"/><path d=\"M985.6666666666665,956.9999694824219L985.6666666666665,1000L985.6666666666665,1012.9289321881345Q985.6666666666665,1020 992.737734478532,1020L1198.4289321881345,1020Q1205.5,1020 1205.5,1027.0710678118655L1205.5,1117\" id=\"lbl1-L_T1_T_UNK_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 370.5050964355469 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_T1_T_UNK_0\" data-points=\"W3sieCI6OTg1LjY2NjY2NjY2NjY2NjUsInkiOjk1Ni45OTk5Njk0ODI0MjE5fSx7IngiOjk4NS42NjY2NjY2NjY2NjY1LCJ5IjoxMDAwfSx7IngiOjk4NS42NjY2NjY2NjY2NjY1LCJ5IjoxMDIwfSx7IngiOjEyMDUuNSwieSI6MTAyMH0seyJ4IjoxMjA1LjUsInkiOjExMjF9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl1_flowchart-v2-pointEnd-margin)\"/><path d=\"M1051.25,628.2499809265137L1051.25,666L1051.25,678.9289321881345Q1051.25,686 1058.3210678118655,686L1147.595598854801,686Q1154.6666666666665,686 1154.6666666666665,693.0710678118655L1154.6666666666665,804\" id=\"lbl1-L_C_C115_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 269.83843994140625 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_C_C115_0\" data-points=\"W3sieCI6MTA1MS4yNSwieSI6NjI4LjI0OTk4MDkyNjUxMzd9LHsieCI6MTA1MS4yNSwieSI6NjY2fSx7IngiOjEwNTEuMjUsInkiOjY4Nn0seyJ4IjoxMTU0LjY2NjY2NjY2NjY2NjUsInkiOjY4Nn0seyJ4IjoxMTU0LjY2NjY2NjY2NjY2NjUsInkiOjgwOH1d\" data-look=\"neo\" marker-end=\"url(#lbl1_flowchart-v2-pointEnd-margin)\"/></g><g class=\"edgeLabels\"><g class=\"edgeLabel\" transform=\"translate(147.4453125, 423.5)\"><g class=\"label\" data-id=\"L_B_VTYPE_0\" transform=\"translate(-78.9453125, -31.5)\"><foreignObject width=\"157.890625\" height=\"63\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>后续加工阶段行<br />（仅 查看全部 / 详情页 /<br />筛选开启阶段明细 出现）</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(112, 747)\"><g class=\"label\" data-id=\"L_VTYPE_S_DET_0\" transform=\"translate(-100, -21)\"><foreignObject width=\"200\" height=\"42\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table; white-space: break-spaces; line-height: 1.5; max-width: 200px; text-align: center; width: 200px;\"><span class=\"edgeLabel\"><p>单剧详情页（同集紧贴主行下方）</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(332, 747)\"><g class=\"label\" data-id=\"L_VTYPE_S_TBL_0\" transform=\"translate(-100, -21)\"><foreignObject width=\"200\" height=\"42\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table; white-space: break-spaces; line-height: 1.5; max-width: 200px; text-align: center; width: 200px;\"><span class=\"edgeLabel\"><p>多剧混排表格（查看全部 / 筛选展开）</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(1013.4999999999999, 423.5)\"><g class=\"label\" data-id=\"L_B_C_0\" transform=\"translate(-28, -10.5)\"><foreignObject width=\"56\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>最初主行</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(533.3203125, 747)\"><g class=\"label\" data-id=\"L_C_M1_0\" transform=\"translate(-40.3203125, -10.5)\"><foreignObject width=\"80.640625\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>MP 种子站点</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(437.4999999999999, 1070.5)\"><g class=\"label\" data-id=\"L_M1_M_ONE_0\" transform=\"translate(-28, -10.5)\"><foreignObject width=\"56\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>单一站点</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(629.4999999999999, 1070.5)\"><g class=\"label\" data-id=\"L_M1_M_MUL_0\" transform=\"translate(-28, -10.5)\"><foreignObject width=\"56\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>多站聚合</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(942.2291666666665, 747)\"><g class=\"label\" data-id=\"L_C_T1_0\" transform=\"translate(-82.0625, -10.5)\"><foreignObject width=\"164.125\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>主动直转 / TTD 订阅 / Re0</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(821.4999999999999, 1070.5)\"><g class=\"label\" data-id=\"L_T1_T_ONE_0\" transform=\"translate(-28, -10.5)\"><foreignObject width=\"56\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>单一来源</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(1013.4999999999999, 1070.5)\"><g class=\"label\" data-id=\"L_T1_T_MUL_0\" transform=\"translate(-28, -10.5)\"><foreignObject width=\"56\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>多源聚合</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(1205.5, 1070.5)\"><g class=\"label\" data-id=\"L_T1_T_UNK_0\" transform=\"translate(-21, -10.5)\"><foreignObject width=\"42\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>无证据</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(1154.2760416666665, 747)\"><g class=\"label\" data-id=\"L_C_C115_0\" transform=\"translate(-69.109375, -10.5)\"><foreignObject width=\"138.21875\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>频道监控直接捕获</p></span></div></foreignObject></g></g></g><g class=\"nodes\"><g class=\"node default inp\" id=\"lbl1-flowchart-A-0\" data-look=\"neo\" transform=\"translate(539.9166666666666, 45)\"><rect class=\"basic label-container\" style=\"fill:#1e3a8a !important;stroke:#60a5fa !important;stroke-width:2px !important\" x=\"-76\" y=\"-33\" width=\"152\" height=\"66\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -21)\"><rect/><foreignObject width=\"120\" height=\"42\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟦 输入一条转存 / 下载记录</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl1-flowchart-B-1\" data-look=\"neo\" transform=\"translate(539.9166666666666, 235)\"><polygon points=\"117,0 234,-117 117,-234 0,-117\" class=\"label-container\" transform=\"translate(-116.5, 117)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -42)\"><rect/><foreignObject width=\"120\" height=\"84\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 该行是「最初主行」<br />还是「后续加工阶段行」？</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl1-flowchart-VTYPE-3\" data-look=\"neo\" transform=\"translate(147.5, 580.5)\"><polygon points=\"85.5,0 171,-85.5 85.5,-171 0,-85.5\" class=\"label-container\" transform=\"translate(-85, 85.5)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -10.5)\"><rect/><foreignObject width=\"120\" height=\"21\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: nowrap; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 所在视图？</p></span></div></foreignObject></g></g><g class=\"node default sub\" id=\"lbl1-flowchart-S_DET-5\" data-look=\"neo\" transform=\"translate(112, 851.5)\"><rect class=\"basic label-container\" style=\"fill:#0f766e !important;stroke:#2dd4bf !important;stroke-width:2px !important\" x=\"-76\" y=\"-43.5\" width=\"152\" height=\"87\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -31.5)\"><rect/><foreignObject width=\"120\" height=\"63\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟩 缩进子行：<br />↳ 115整理 / ↳ 分享STRM</p></span></div></foreignObject></g></g><g class=\"node default sub\" id=\"lbl1-flowchart-S_TBL-7\" data-look=\"neo\" transform=\"translate(332, 893.5)\"><rect class=\"basic label-container\" style=\"fill:#0f766e !important;stroke:#2dd4bf !important;stroke-width:2px !important\" x=\"-76\" y=\"-85.5\" width=\"152\" height=\"171\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -73.5)\"><rect/><foreignObject width=\"120\" height=\"147\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟩 总表只显纯最初来源<br />（不拼箭头尾巴；子阶段在悬停整理方式可见；<br />无上游存量标 115存量）</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl1-flowchart-C-9\" data-look=\"neo\" transform=\"translate(1013.4999999999999, 580.5)\"><polygon points=\"85.5,0 171,-85.5 85.5,-171 0,-85.5\" class=\"label-container\" transform=\"translate(-85, 85.5)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -10.5)\"><rect/><foreignObject width=\"120\" height=\"21\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: nowrap; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 最初获取渠道？</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl1-flowchart-M1-11\" data-look=\"neo\" transform=\"translate(533.5, 907.5)\"><polygon points=\"85.5,0 171,-85.5 85.5,-171 0,-85.5\" class=\"label-container\" transform=\"translate(-85, 85.5)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -10.5)\"><rect/><foreignObject width=\"120\" height=\"21\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: nowrap; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 单站还是多站？</p></span></div></foreignObject></g></g><g class=\"node default out\" id=\"lbl1-flowchart-M_ONE-13\" data-look=\"neo\" transform=\"translate(437.4999999999999, 1143.5)\"><rect class=\"basic label-container\" style=\"fill:#6d28d9 !important;stroke:#c084fc !important;stroke-width:2px !important\" x=\"-76\" y=\"-22.5\" width=\"152\" height=\"45\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -10.5)\"><rect/><foreignObject width=\"120\" height=\"21\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: nowrap; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟪 MP-PT / 站点名</p></span></div></foreignObject></g></g><g class=\"node default out\" id=\"lbl1-flowchart-M_MUL-15\" data-look=\"neo\" transform=\"translate(629.4999999999999, 1154)\"><rect class=\"basic label-container\" style=\"fill:#6d28d9 !important;stroke:#c084fc !important;stroke-width:2px !important\" x=\"-76\" y=\"-33\" width=\"152\" height=\"66\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -21)\"><rect/><foreignObject width=\"120\" height=\"42\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟪 MP-PT / 多站（悬停列构成）</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl1-flowchart-T1-17\" data-look=\"neo\" transform=\"translate(942.6666666666665, 904)\"><polygon points=\"96,0 192,-96 96,-192 0,-96\" class=\"label-container\" transform=\"translate(-95.5, 96)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -21)\"><rect/><foreignObject width=\"120\" height=\"42\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 能否定位具体来源？</p></span></div></foreignObject></g></g><g class=\"node default out\" id=\"lbl1-flowchart-T_ONE-19\" data-look=\"neo\" transform=\"translate(821.4999999999999, 1164.5)\"><rect class=\"basic label-container\" style=\"fill:#6d28d9 !important;stroke:#c084fc !important;stroke-width:2px !important\" x=\"-76\" y=\"-43.5\" width=\"152\" height=\"87\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -31.5)\"><rect/><foreignObject width=\"120\" height=\"63\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟪 TTD搜索 / 具体源（观影 / Re0 / SeedHub）</p></span></div></foreignObject></g></g><g class=\"node default out\" id=\"lbl1-flowchart-T_MUL-21\" data-look=\"neo\" transform=\"translate(1013.4999999999999, 1154)\"><rect class=\"basic label-container\" style=\"fill:#6d28d9 !important;stroke:#c084fc !important;stroke-width:2px !important\" x=\"-76\" y=\"-33\" width=\"152\" height=\"66\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -21)\"><rect/><foreignObject width=\"120\" height=\"42\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟪 TTD搜索 / 多来源（悬停列构成）</p></span></div></foreignObject></g></g><g class=\"node default gray\" id=\"lbl1-flowchart-T_UNK-23\" data-look=\"neo\" transform=\"translate(1205.5, 1154)\"><rect class=\"basic label-container\" style=\"fill:#475569 !important;stroke:#94a3b8 !important;stroke-width:2px !important\" x=\"-76\" y=\"-33\" width=\"152\" height=\"66\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -21)\"><rect/><foreignObject width=\"120\" height=\"42\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>⚪ TTD搜索 / 直转兜底（不编造）</p></span></div></foreignObject></g></g><g class=\"node default sub\" id=\"lbl1-flowchart-C115-25\" data-look=\"neo\" transform=\"translate(1154.6666666666665, 830.5)\"><rect class=\"basic label-container\" style=\"fill:#0f766e !important;stroke:#2dd4bf !important;stroke-width:2px !important\" x=\"-76\" y=\"-22.5\" width=\"152\" height=\"45\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -10.5)\"><rect/><foreignObject width=\"120\" height=\"21\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: nowrap; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟩 频道监控</p></span></div></foreignObject></g></g></g></g></g><defs><filter id=\"lbl1-drop-shadow\" height=\"130%\" width=\"130%\"><feDropShadow dx=\"4\" dy=\"4\" stdDeviation=\"0\" flood-opacity=\"0.06\" flood-color=\"#FFFFFF\"/></filter></defs><defs><filter id=\"lbl1-drop-shadow-small\" height=\"150%\" width=\"150%\"><feDropShadow dx=\"2\" dy=\"2\" stdDeviation=\"0\" flood-opacity=\"0.06\" flood-color=\"#FFFFFF\"/></filter></defs><linearGradient id=\"lbl1-gradient\" gradientUnits=\"objectBoundingBox\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"0%\"><stop offset=\"0%\" stop-color=\"#cccccc\" stop-opacity=\"1\"/><stop offset=\"100%\" stop-color=\"hsl(180, 0%, 18.3529411765%)\" stop-opacity=\"1\"/></linearGradient></svg>"},{"title":"图 2｜「状态词 + 颜色 + 悬停隔离」全状态机流程","desc":"4 大类 10 状态查表执行：成功绿/紫、进行中金、失败红、主动删除/已删除灰；非成功终态严禁绑定 Emby 替代版、禁待整理/待入库/总耗时/已等待。","svg":"<svg id=\"lbl2\" width=\"100%\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" class=\"flowchart\" style=\"max-width:1100px; background-color: transparent;\" viewBox=\"4 4 703.75 2054\" role=\"graphics-document document\" aria-roledescription=\"flowchart-v2\"><style>#lbl2{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;fill:#ccc;}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#lbl2 .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#lbl2 .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#lbl2 .error-icon{fill:#a44141;}#lbl2 .error-text{fill:#ddd;stroke:#ddd;}#lbl2 .edge-thickness-normal{stroke-width:1px;}#lbl2 .edge-thickness-thick{stroke-width:3.5px;}#lbl2 .edge-pattern-solid{stroke-dasharray:0;}#lbl2 .edge-thickness-invisible{stroke-width:0;fill:none;}#lbl2 .edge-pattern-dashed{stroke-dasharray:3;}#lbl2 .edge-pattern-dotted{stroke-dasharray:2;}#lbl2 .marker{fill:#e8e9f7;stroke:#e8e9f7;}#lbl2 .marker.cross{stroke:#e8e9f7;}#lbl2 svg{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;}#lbl2 p{margin:0;}#lbl2 .label{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;color:#e8e9f7;}#lbl2 .cluster-label text{fill:#F9FFFE;}#lbl2 .cluster-label span{color:#F9FFFE;}#lbl2 .cluster-label span p{background-color:transparent;}#lbl2 .label text,#lbl2 span{fill:#e8e9f7;color:#e8e9f7;}#lbl2 .node rect,#lbl2 .node circle,#lbl2 .node ellipse,#lbl2 .node polygon,#lbl2 .node path{fill:#23254a;stroke:#8a8ff5;stroke-width:1px;}#lbl2 .rough-node .label text,#lbl2 .node .label text,#lbl2 .image-shape .label,#lbl2 .icon-shape .label{text-anchor:middle;}#lbl2 .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#lbl2 .rough-node .label,#lbl2 .node .label,#lbl2 .image-shape .label,#lbl2 .icon-shape .label{text-align:center;}#lbl2 .node.clickable{cursor:pointer;}#lbl2 .root .anchor path{fill:#e8e9f7!important;stroke-width:0;stroke:#e8e9f7;}#lbl2 .arrowheadPath{fill:lightgrey;}#lbl2 .edgePaths .path{stroke:#e8e9f7;stroke-width:1px;}#lbl2 .flowchart-link{stroke:#e8e9f7;fill:none;}#lbl2 .edgeLabel{background-color:hsl(0, 0%, 34.4117647059%);text-align:center;}#lbl2 .edgeLabel p{background-color:hsl(0, 0%, 34.4117647059%);}#lbl2 .edgeLabel rect{opacity:0.5;background-color:hsl(0, 0%, 34.4117647059%);fill:hsl(0, 0%, 34.4117647059%);}#lbl2 .labelBkg{background-color:rgba(87.75, 87.75, 87.75, 0.5);}#lbl2 .cluster rect{fill:hsl(236.9230769231, 35.7798165138%, 37.3725490196%);stroke:rgba(255, 255, 255, 0.25);stroke-width:1px;}#lbl2 .cluster text{fill:#F9FFFE;}#lbl2 .cluster span{color:#F9FFFE;}#lbl2 .node .collapsed-indicator{fill:rgba(255, 255, 255, 0.25);stroke:none;opacity:0.6;}#lbl2 .node .collapsed-separator{stroke:rgba(255, 255, 255, 0.25);stroke-width:0.75px;}#lbl2 div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:12px;background:hsl(20, 1.5873015873%, 12.3529411765%);border:1px solid rgba(255, 255, 255, 0.25);border-radius:2px;pointer-events:none;z-index:100;}#lbl2 .flowchartTitleText{text-anchor:middle;font-size:18px;fill:#ccc;}#lbl2 rect.text{fill:none;stroke-width:0;}#lbl2 .icon-shape,#lbl2 .image-shape{background-color:hsl(0, 0%, 34.4117647059%);text-align:center;}#lbl2 .icon-shape p,#lbl2 .image-shape p{background-color:hsl(0, 0%, 34.4117647059%);padding:2px;}#lbl2 .icon-shape .label rect,#lbl2 .image-shape .label rect{opacity:0.5;background-color:hsl(0, 0%, 34.4117647059%);fill:hsl(0, 0%, 34.4117647059%);}#lbl2 .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#lbl2 .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#lbl2 .node .neo-node{stroke:#8a8ff5;}#lbl2 [data-look=\"neo\"].node rect,#lbl2 [data-look=\"neo\"].cluster rect,#lbl2 [data-look=\"neo\"].node polygon{stroke:url(#lbl2-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl2 [data-look=\"neo\"].swimlane.cluster rect{filter:none;}#lbl2 [data-look=\"neo\"].node path{stroke:url(#lbl2-gradient);stroke-width:1px;}#lbl2 [data-look=\"neo\"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl2 [data-look=\"neo\"].node .neo-line path{stroke:#8a8ff5;filter:none;}#lbl2 [data-look=\"neo\"].node circle{stroke:url(#lbl2-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl2 [data-look=\"neo\"].node circle .state-start{fill:#000000;}#lbl2 [data-look=\"neo\"].icon-shape .icon{fill:url(#lbl2-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl2 [data-look=\"neo\"].icon-shape .icon-neo path{stroke:url(#lbl2-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl2 :root{--mermaid-font-family:\"trebuchet ms\",verdana,arial,sans-serif;}#lbl2 .inp&gt;*{fill:rgb(30, 58, 138)!important;stroke:rgb(96, 165, 250)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .inp span{fill:rgb(30, 58, 138)!important;stroke:rgb(96, 165, 250)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .inp tspan{fill:rgb(255, 255, 255)!important;}#lbl2 .dec&gt;*{fill:rgb(180, 83, 9)!important;stroke:rgb(251, 191, 36)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .dec span{fill:rgb(180, 83, 9)!important;stroke:rgb(251, 191, 36)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .dec tspan{fill:rgb(255, 255, 255)!important;}#lbl2 .green&gt;*{fill:rgb(21, 128, 61)!important;stroke:rgb(74, 222, 128)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .green span{fill:rgb(21, 128, 61)!important;stroke:rgb(74, 222, 128)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .green tspan{fill:rgb(255, 255, 255)!important;}#lbl2 .purple&gt;*{fill:rgb(126, 34, 206)!important;stroke:rgb(216, 180, 254)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .purple span{fill:rgb(126, 34, 206)!important;stroke:rgb(216, 180, 254)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .purple tspan{fill:rgb(255, 255, 255)!important;}#lbl2 .gold&gt;*{fill:rgb(161, 98, 7)!important;stroke:rgb(253, 224, 71)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .gold span{fill:rgb(161, 98, 7)!important;stroke:rgb(253, 224, 71)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .gold tspan{fill:rgb(255, 255, 255)!important;}#lbl2 .red&gt;*{fill:rgb(190, 18, 60)!important;stroke:rgb(253, 164, 175)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .red span{fill:rgb(190, 18, 60)!important;stroke:rgb(253, 164, 175)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .red tspan{fill:rgb(255, 255, 255)!important;}#lbl2 .gray&gt;*{fill:rgb(71, 85, 105)!important;stroke:rgb(148, 163, 184)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .gray span{fill:rgb(71, 85, 105)!important;stroke:rgb(148, 163, 184)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl2 .gray tspan{fill:rgb(255, 255, 255)!important;}</style><g><marker id=\"lbl2_flowchart-v2-pointEnd\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"5\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"8\" markerHeight=\"8\" orient=\"auto\"><path d=\"M 0 0 L 10 5 L 0 10 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl2_flowchart-v2-pointStart\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"4.5\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"8\" markerHeight=\"8\" orient=\"auto\"><path d=\"M 0 5 L 10 10 L 10 0 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl2_flowchart-v2-pointEnd-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 11.5 14\" refX=\"11.5\" refY=\"7\" markerUnits=\"userSpaceOnUse\" markerWidth=\"10.5\" markerHeight=\"14\" orient=\"auto\"><path d=\"M 0 0 L 11.5 7 L 0 14 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl2_flowchart-v2-pointStart-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 11.5 14\" refX=\"1\" refY=\"7\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11.5\" markerHeight=\"14\" orient=\"auto\"><polygon points=\"0,7 11.5,14 11.5,0\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl2_flowchart-v2-circleEnd\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"11\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl2_flowchart-v2-circleStart\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"-1\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl2_flowchart-v2-circleEnd-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refY=\"5\" refX=\"12.25\" markerUnits=\"userSpaceOnUse\" markerWidth=\"14\" markerHeight=\"14\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl2_flowchart-v2-circleStart-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"-2\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"14\" markerHeight=\"14\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl2_flowchart-v2-crossEnd\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 11 11\" refX=\"12\" refY=\"5.2\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><path d=\"M 1,1 l 9,9 M 10,1 l -9,9\" class=\"arrowMarkerPath\" style=\"stroke-width: 2; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl2_flowchart-v2-crossStart\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 11 11\" refX=\"-1\" refY=\"5.2\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><path d=\"M 1,1 l 9,9 M 10,1 l -9,9\" class=\"arrowMarkerPath\" style=\"stroke-width: 2; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl2_flowchart-v2-crossEnd-margin\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 15 15\" refX=\"17.7\" refY=\"7.5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"12\" markerHeight=\"12\" orient=\"auto\"><path d=\"M 1,1 L 14,14 M 1,14 L 14,1\" class=\"arrowMarkerPath\" style=\"stroke-width: 2.5;\"/></marker><marker id=\"lbl2_flowchart-v2-crossStart-margin\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 15 15\" refX=\"-3.5\" refY=\"7.5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"12\" markerHeight=\"12\" orient=\"auto\"><path d=\"M 1,1 L 14,14 M 1,14 L 14,1\" class=\"arrowMarkerPath\" style=\"stroke-width: 2.5; stroke-dasharray: 1, 0;\"/></marker><g class=\"root\"><g class=\"clusters\"/><g class=\"edges edgePaths\"><path d=\"M199.24999999999997,78L199.24999999999997,114\" id=\"lbl2-L_A_B_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 32 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_A_B_0\" data-points=\"W3sieCI6MTk5LjI0OTk5OTk5OTk5OTk3LCJ5Ijo3OH0seyJ4IjoxOTkuMjQ5OTk5OTk5OTk5OTcsInkiOjExOH1d\" data-look=\"neo\" marker-end=\"url(#lbl2_flowchart-v2-pointEnd-margin)\"/><path d=\"M163.58333333333331,316.3332633972168L163.58333333333331,352L163.58333333333331,364.9289321881345Q163.58333333333331,372 156.51226552146784,372L95.07106781186548,372Q88,372 88,379.0710678118655L88,449\" id=\"lbl2-L_B_ST_GRAY_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 198.9217987060547 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_B_ST_GRAY_0\" data-points=\"W3sieCI6MTYzLjU4MzMzMzMzMzMzMzMxLCJ5IjozMTYuMzMzMjYzMzk3MjE2OH0seyJ4IjoxNjMuNTgzMzMzMzMzMzMzMzEsInkiOjM1Mn0seyJ4IjoxNjMuNTgzMzMzMzMzMzMzMzEsInkiOjM3Mn0seyJ4Ijo4OCwieSI6MzcyfSx7IngiOjg4LCJ5Ijo0NTN9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl2_flowchart-v2-pointEnd-margin)\"/><path d=\"M234.91666666666666,316.3332633972168L234.91666666666666,352L234.91666666666666,364.9289321881345Q234.91666666666666,372 241.98773447853213,372L303.4289321881345,372Q310.5,372 310.5,379.0710678118655L310.5,449\" id=\"lbl2-L_B_C_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 198.92178344726562 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_B_C_0\" data-points=\"W3sieCI6MjM0LjkxNjY2NjY2NjY2NjY2LCJ5IjozMTYuMzMzMjYzMzk3MjE2OH0seyJ4IjoyMzQuOTE2NjY2NjY2NjY2NjYsInkiOjM1Mn0seyJ4IjoyMzQuOTE2NjY2NjY2NjY2NjYsInkiOjM3Mn0seyJ4IjozMTAuNSwieSI6MzcyfSx7IngiOjMxMC41LCJ5Ijo0NTN9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl2_flowchart-v2-pointEnd-margin)\"/><path d=\"M278.3333333333333,633.8332371711731L278.3333333333333,666L278.3333333333333,678.9289321881345Q278.3333333333333,686 271.26226552146784,686L206.32106781186548,686Q199.25,686 199.25,693.0710678118655L199.25,763\" id=\"lbl2-L_C_ST_FAIL_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 198.92181396484375 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_C_ST_FAIL_0\" data-points=\"W3sieCI6Mjc4LjMzMzMzMzMzMzMzMzMsInkiOjYzMy44MzMyMzcxNzExNzMxfSx7IngiOjI3OC4zMzMzMzMzMzMzMzMzLCJ5Ijo2NjZ9LHsieCI6Mjc4LjMzMzMzMzMzMzMzMzMsInkiOjY4Nn0seyJ4IjoxOTkuMjUsInkiOjY4Nn0seyJ4IjoxOTkuMjUsInkiOjc2N31d\" data-look=\"neo\" marker-end=\"url(#lbl2_flowchart-v2-pointEnd-margin)\"/><path d=\"M342.6666666666667,633.8332371711731L342.6666666666667,666L342.6666666666667,678.9289321881345Q342.6666666666667,686 349.73773447853216,686L414.6789321881345,686Q421.75,686 421.75,693.0710678118655L421.75,763\" id=\"lbl2-L_C_D_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 198.92178344726562 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_C_D_0\" data-points=\"W3sieCI6MzQyLjY2NjY2NjY2NjY2NjcsInkiOjYzMy44MzMyMzcxNzExNzMxfSx7IngiOjM0Mi42NjY2NjY2NjY2NjY3LCJ5Ijo2NjZ9LHsieCI6MzQyLjY2NjY2NjY2NjY2NjcsInkiOjY4Nn0seyJ4Ijo0MjEuNzUsInkiOjY4Nn0seyJ4Ijo0MjEuNzUsInkiOjc2N31d\" data-look=\"neo\" marker-end=\"url(#lbl2_flowchart-v2-pointEnd-margin)\"/><path d=\"M389.5833333333333,947.8332371711731L389.5833333333333,980L389.5833333333333,992.9289321881345Q389.5833333333333,1000 382.51226552146784,1000L322.8210678118655,1000Q315.75,1000 315.75,1007.0710678118655L315.75,1077\" id=\"lbl2-L_D_ST_WAIT_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 193.6718292236328 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_D_ST_WAIT_0\" data-points=\"W3sieCI6Mzg5LjU4MzMzMzMzMzMzMzMsInkiOjk0Ny44MzMyMzcxNzExNzMxfSx7IngiOjM4OS41ODMzMzMzMzMzMzMzLCJ5Ijo5ODB9LHsieCI6Mzg5LjU4MzMzMzMzMzMzMzMsInkiOjEwMDB9LHsieCI6MzE1Ljc1LCJ5IjoxMDAwfSx7IngiOjMxNS43NSwieSI6MTA4MX1d\" data-look=\"neo\" marker-end=\"url(#lbl2_flowchart-v2-pointEnd-margin)\"/><path d=\"M453.91666666666663,947.8332371711731L453.91666666666663,980L453.91666666666663,992.9289321881345Q453.91666666666663,1000 460.9877344785321,1000L520.6789321881345,1000Q527.75,1000 527.75,1007.0710678118655L527.75,1077\" id=\"lbl2-L_D_E_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 193.67181396484375 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_D_E_0\" data-points=\"W3sieCI6NDUzLjkxNjY2NjY2NjY2NjYzLCJ5Ijo5NDcuODMzMjM3MTcxMTczMX0seyJ4Ijo0NTMuOTE2NjY2NjY2NjY2NjMsInkiOjk4MH0seyJ4Ijo0NTMuOTE2NjY2NjY2NjY2NjMsInkiOjEwMDB9LHsieCI6NTI3Ljc1LCJ5IjoxMDAwfSx7IngiOjUyNy43NSwieSI6MTA4MX1d\" data-look=\"neo\" marker-end=\"url(#lbl2_flowchart-v2-pointEnd-margin)\"/><path d=\"M499.08333333333337,1244.3332824707031L499.08333333333337,1273L499.08333333333337,1285.9289321881345Q499.08333333333337,1293 492.0122655214679,1293L438.8210678118655,1293Q431.75,1293 431.75,1300.0710678118655L431.75,1401.5\" id=\"lbl2-L_E_ST_WASH_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 215.17181396484375 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_E_ST_WASH_0\" data-points=\"W3sieCI6NDk5LjA4MzMzMzMzMzMzMzM3LCJ5IjoxMjQ0LjMzMzI4MjQ3MDcwMzF9LHsieCI6NDk5LjA4MzMzMzMzMzMzMzM3LCJ5IjoxMjczfSx7IngiOjQ5OS4wODMzMzMzMzMzMzMzNywieSI6MTI5M30seyJ4Ijo0MzEuNzUsInkiOjEyOTN9LHsieCI6NDMxLjc1LCJ5IjoxNDA1LjV9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl2_flowchart-v2-pointEnd-margin)\"/><path d=\"M556.4166666666667,1244.3332824707031L556.4166666666667,1273L556.4166666666667,1285.9289321881345Q556.4166666666667,1293 563.4877344785323,1293L616.6789321881345,1293Q623.75,1293 623.75,1300.0710678118655L623.75,1370\" id=\"lbl2-L_E_ST_IN_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 183.67178344726562 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_E_ST_IN_0\" data-points=\"W3sieCI6NTU2LjQxNjY2NjY2NjY2NjcsInkiOjEyNDQuMzMzMjgyNDcwNzAzMX0seyJ4Ijo1NTYuNDE2NjY2NjY2NjY2NywieSI6MTI3M30seyJ4Ijo1NTYuNDE2NjY2NjY2NjY2NywieSI6MTI5M30seyJ4Ijo2MjMuNzUsInkiOjEyOTN9LHsieCI6NjIzLjc1LCJ5IjoxMzc0fV0=\" data-look=\"neo\" marker-end=\"url(#lbl2_flowchart-v2-pointEnd-margin)\"/><path d=\"M431.75,1513.5L431.75,1557.9289321881345Q431.75,1565 438.8210678118655,1565L498.6789321881345,1565Q505.75,1565 505.75,1572.0710678118655L505.75,1581\" id=\"lbl2-L_ST_WASH_TIP_OK_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 132.1717529296875 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_ST_WASH_TIP_OK_0\" data-points=\"W3sieCI6NDMxLjc1LCJ5IjoxNTEzLjV9LHsieCI6NDMxLjc1LCJ5IjoxNTY1fSx7IngiOjUwNS43NSwieSI6MTU2NX0seyJ4Ijo1MDUuNzUsInkiOjE1ODV9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl2_flowchart-v2-pointEnd-margin)\"/><path d=\"M623.75,1545L623.75,1557.9289321881345Q623.75,1565 616.6789321881345,1565L556.8210678118655,1565Q549.75,1565 549.75,1572.0710678118655L549.75,1581\" id=\"lbl2-L_ST_IN_TIP_OK_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 100.6717529296875 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_ST_IN_TIP_OK_0\" data-points=\"W3sieCI6NjIzLjc1LCJ5IjoxNTQ1fSx7IngiOjYyMy43NSwieSI6MTU2NX0seyJ4Ijo1NDkuNzUsInkiOjE1NjV9LHsieCI6NTQ5Ljc1LCJ5IjoxNTg1fV0=\" data-look=\"neo\" marker-end=\"url(#lbl2_flowchart-v2-pointEnd-margin)\"/></g><g class=\"edgeLabels\"><g class=\"edgeLabel\" transform=\"translate(87.9453125, 402.5)\"><g class=\"label\" data-id=\"L_B_ST_GRAY_0\" transform=\"translate(-64.9453125, -10.5)\"><foreignObject width=\"129.890625\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>是（中止/中性终态）</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(310.5, 402.5)\"><g class=\"label\" data-id=\"L_B_C_0\" transform=\"translate(-7, -10.5)\"><foreignObject width=\"14\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>否</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(199.25, 716.5)\"><g class=\"label\" data-id=\"L_C_ST_FAIL_0\" transform=\"translate(-49, -10.5)\"><foreignObject width=\"98\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>是（失败终态）</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(421.75, 716.5)\"><g class=\"label\" data-id=\"L_C_D_0\" transform=\"translate(-7, -10.5)\"><foreignObject width=\"14\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>否</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(315.75, 1030.5)\"><g class=\"label\" data-id=\"L_D_ST_WAIT_0\" transform=\"translate(-42, -10.5)\"><foreignObject width=\"84\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>否（进行中）</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(527.75, 1030.5)\"><g class=\"label\" data-id=\"L_D_E_0\" transform=\"translate(-49, -10.5)\"><foreignObject width=\"98\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>是（成功终态）</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(431.75, 1323.5)\"><g class=\"label\" data-id=\"L_E_ST_WASH_0\" transform=\"translate(-7, -10.5)\"><foreignObject width=\"14\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>是</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(623.75, 1323.5)\"><g class=\"label\" data-id=\"L_E_ST_IN_0\" transform=\"translate(-7, -10.5)\"><foreignObject width=\"14\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>否</p></span></div></foreignObject></g></g></g><g class=\"nodes\"><g class=\"node default inp\" id=\"lbl2-flowchart-A-0\" data-look=\"neo\" transform=\"translate(199.24999999999997, 45)\"><rect class=\"basic label-container\" style=\"fill:#1e3a8a !important;stroke:#60a5fa !important;stroke-width:2px !important\" x=\"-76\" y=\"-33\" width=\"152\" height=\"66\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -21)\"><rect/><foreignObject width=\"120\" height=\"42\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟦 读取记录状态与生命周期证据</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl2-flowchart-B-1\" data-look=\"neo\" transform=\"translate(199.24999999999997, 235)\"><polygon points=\"117,0 234,-117 117,-234 0,-117\" class=\"label-container\" transform=\"translate(-116.5, 117)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -42)\"><rect/><foreignObject width=\"120\" height=\"84\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 是否主动删除 / 已删除 /<br />未识别 / 历史已转存？</p></span></div></foreignObject></g></g><g class=\"node default gray\" id=\"lbl2-flowchart-ST_GRAY-3\" data-look=\"neo\" transform=\"translate(88, 559.5)\"><rect class=\"basic label-container\" style=\"fill:#475569 !important;stroke:#94a3b8 !important;stroke-width:2px !important\" x=\"-76\" y=\"-106.5\" width=\"152\" height=\"213\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -94.5)\"><rect/><foreignObject width=\"120\" height=\"189\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>⚪ 灰色终态<br />主动删除 / 已删除 / 未识别 / 已转存<br />• 副行与状态词相同时隐藏<br />• 严禁绑定 Emby 替代版时间与位置<br />• 禁显待整理/待入库/总耗时/已等待</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl2-flowchart-C-5\" data-look=\"neo\" transform=\"translate(310.5, 559.5)\"><polygon points=\"106.5,0 213,-106.5 106.5,-213 0,-106.5\" class=\"label-container\" transform=\"translate(-106, 106.5)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -31.5)\"><rect/><foreignObject width=\"120\" height=\"63\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 是否明确失败？<br />（非主动删除的下载/整理/分享失败）</p></span></div></foreignObject></g></g><g class=\"node default red\" id=\"lbl2-flowchart-ST_FAIL-7\" data-look=\"neo\" transform=\"translate(199.25, 852.5)\"><rect class=\"basic label-container\" style=\"fill:#be123c !important;stroke:#fda4af !important;stroke-width:2px !important\" x=\"-76\" y=\"-85.5\" width=\"152\" height=\"171\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -73.5)\"><rect/><foreignObject width=\"120\" height=\"147\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🔴 红色终态<br />下载失败 / 整理失败 / 分享失败<br />• 严禁绑定 Emby 替代版时间与位置<br />• 禁显待整理/待入库/总耗时/已等待</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl2-flowchart-D-9\" data-look=\"neo\" transform=\"translate(421.75, 873.5)\"><polygon points=\"106.5,0 213,-106.5 106.5,-213 0,-106.5\" class=\"label-container\" transform=\"translate(-106, 106.5)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -31.5)\"><rect/><foreignObject width=\"120\" height=\"63\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 Emby 验真或实文件<br />是否已确认入库？</p></span></div></foreignObject></g></g><g class=\"node default gold\" id=\"lbl2-flowchart-ST_WAIT-11\" data-look=\"neo\" transform=\"translate(315.75, 1166.5)\"><rect class=\"basic label-container\" style=\"fill:#a16207 !important;stroke:#fde047 !important;stroke-width:2px !important\" x=\"-76\" y=\"-85.5\" width=\"152\" height=\"171\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -73.5)\"><rect/><foreignObject width=\"120\" height=\"147\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟡 金色进行中<br />下载中 / 转存待整理 / 待 Emby 验真 / 整理超时<br />• 悬停展示当前阶段与「已等待」时长</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl2-flowchart-E-13\" data-look=\"neo\" transform=\"translate(527.75, 1177)\"><polygon points=\"96,0 192,-96 96,-192 0,-96\" class=\"label-container\" transform=\"translate(-95.5, 96)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -21)\"><rect/><foreignObject width=\"120\" height=\"42\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 是否为洗版升级？</p></span></div></foreignObject></g></g><g class=\"node default purple\" id=\"lbl2-flowchart-ST_WASH-15\" data-look=\"neo\" transform=\"translate(431.75, 1459.5)\"><rect class=\"basic label-container\" style=\"fill:#7e22ce !important;stroke:#d8b4fe !important;stroke-width:2px !important\" x=\"-76\" y=\"-54\" width=\"152\" height=\"108\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -42)\"><rect/><foreignObject width=\"120\" height=\"84\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟣 紫色成功终态<br />已洗版·115 / ·STRM / ·本地 / ·双源</p></span></div></foreignObject></g></g><g class=\"node default green\" id=\"lbl2-flowchart-ST_IN-17\" data-look=\"neo\" transform=\"translate(623.75, 1459.5)\"><rect class=\"basic label-container\" style=\"fill:#15803d !important;stroke:#4ade80 !important;stroke-width:2px !important\" x=\"-76\" y=\"-85.5\" width=\"152\" height=\"171\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -73.5)\"><rect/><foreignObject width=\"120\" height=\"147\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🌿 绿色成功终态（含原最新入库）<br />已入库·115 / ·STRM / ·本地 / ·双源<br />（不显示「无冲突」）</p></span></div></foreignObject></g></g><g class=\"node default green\" id=\"lbl2-flowchart-TIP_OK-19\" data-look=\"neo\" transform=\"translate(527.75, 1817.5)\"><rect class=\"basic label-container\" style=\"fill:#15803d !important;stroke:#4ade80 !important;stroke-width:2px !important\" x=\"-76\" y=\"-232.5\" width=\"152\" height=\"465\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -220.5)\"><rect/><foreignObject width=\"120\" height=\"441\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>✅ 成功终态悬停硬规则（自动换行防裁字）：<br />1. 最初来源只写渠道名，不拼时间<br />2. 初始时间（下载提交/网盘转存）、整理完成、Emby入库严格各取真实源，严禁互相冒充<br />3. 洗版 emby_at &lt; organize_at 标「已刷新（原建档）」，总耗时取 max(org,emby)−初始<br />4. 洗版覆盖只列集数不重复拼原因；缺失阶段标「时间未记录」，禁显待整理/已等待</p></span></div></foreignObject></g></g></g></g></g><defs><filter id=\"lbl2-drop-shadow\" height=\"130%\" width=\"130%\"><feDropShadow dx=\"4\" dy=\"4\" stdDeviation=\"0\" flood-opacity=\"0.06\" flood-color=\"#FFFFFF\"/></filter></defs><defs><filter id=\"lbl2-drop-shadow-small\" height=\"150%\" width=\"150%\"><feDropShadow dx=\"2\" dy=\"2\" stdDeviation=\"0\" flood-opacity=\"0.06\" flood-color=\"#FFFFFF\"/></filter></defs><linearGradient id=\"lbl2-gradient\" gradientUnits=\"objectBoundingBox\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"0%\"><stop offset=\"0%\" stop-color=\"#cccccc\" stop-opacity=\"1\"/><stop offset=\"100%\" stop-color=\"hsl(180, 0%, 18.3529411765%)\" stop-opacity=\"1\"/></linearGradient></svg>"},{"title":"图 3｜「时间一致 + 集数压缩 + 今日快筛同源」判定流程","desc":"排序、判今日、卡片显示共用唯一主时间 display_at；集数区间压缩、同批洗版扣重叠；今日快筛 5 芯片与点击明细同一谓词，失败标近7日口径。","svg":"<svg id=\"lbl3\" width=\"100%\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" class=\"flowchart\" style=\"max-width:1100px; background-color: transparent;\" viewBox=\"2 4 916.453125 688\" role=\"graphics-document document\" aria-roledescription=\"flowchart-v2\"><style>#lbl3{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;fill:#ccc;}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#lbl3 .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#lbl3 .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#lbl3 .error-icon{fill:#a44141;}#lbl3 .error-text{fill:#ddd;stroke:#ddd;}#lbl3 .edge-thickness-normal{stroke-width:1px;}#lbl3 .edge-thickness-thick{stroke-width:3.5px;}#lbl3 .edge-pattern-solid{stroke-dasharray:0;}#lbl3 .edge-thickness-invisible{stroke-width:0;fill:none;}#lbl3 .edge-pattern-dashed{stroke-dasharray:3;}#lbl3 .edge-pattern-dotted{stroke-dasharray:2;}#lbl3 .marker{fill:#e8e9f7;stroke:#e8e9f7;}#lbl3 .marker.cross{stroke:#e8e9f7;}#lbl3 svg{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;}#lbl3 p{margin:0;}#lbl3 .label{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;color:#e8e9f7;}#lbl3 .cluster-label text{fill:#F9FFFE;}#lbl3 .cluster-label span{color:#F9FFFE;}#lbl3 .cluster-label span p{background-color:transparent;}#lbl3 .label text,#lbl3 span{fill:#e8e9f7;color:#e8e9f7;}#lbl3 .node rect,#lbl3 .node circle,#lbl3 .node ellipse,#lbl3 .node polygon,#lbl3 .node path{fill:#23254a;stroke:#8a8ff5;stroke-width:1px;}#lbl3 .rough-node .label text,#lbl3 .node .label text,#lbl3 .image-shape .label,#lbl3 .icon-shape .label{text-anchor:middle;}#lbl3 .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#lbl3 .rough-node .label,#lbl3 .node .label,#lbl3 .image-shape .label,#lbl3 .icon-shape .label{text-align:center;}#lbl3 .node.clickable{cursor:pointer;}#lbl3 .root .anchor path{fill:#e8e9f7!important;stroke-width:0;stroke:#e8e9f7;}#lbl3 .arrowheadPath{fill:lightgrey;}#lbl3 .edgePaths .path{stroke:#e8e9f7;stroke-width:1px;}#lbl3 .flowchart-link{stroke:#e8e9f7;fill:none;}#lbl3 .edgeLabel{background-color:hsl(0, 0%, 34.4117647059%);text-align:center;}#lbl3 .edgeLabel p{background-color:hsl(0, 0%, 34.4117647059%);}#lbl3 .edgeLabel rect{opacity:0.5;background-color:hsl(0, 0%, 34.4117647059%);fill:hsl(0, 0%, 34.4117647059%);}#lbl3 .labelBkg{background-color:rgba(87.75, 87.75, 87.75, 0.5);}#lbl3 .cluster rect{fill:hsl(236.9230769231, 35.7798165138%, 37.3725490196%);stroke:rgba(255, 255, 255, 0.25);stroke-width:1px;}#lbl3 .cluster text{fill:#F9FFFE;}#lbl3 .cluster span{color:#F9FFFE;}#lbl3 .node .collapsed-indicator{fill:rgba(255, 255, 255, 0.25);stroke:none;opacity:0.6;}#lbl3 .node .collapsed-separator{stroke:rgba(255, 255, 255, 0.25);stroke-width:0.75px;}#lbl3 div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:12px;background:hsl(20, 1.5873015873%, 12.3529411765%);border:1px solid rgba(255, 255, 255, 0.25);border-radius:2px;pointer-events:none;z-index:100;}#lbl3 .flowchartTitleText{text-anchor:middle;font-size:18px;fill:#ccc;}#lbl3 rect.text{fill:none;stroke-width:0;}#lbl3 .icon-shape,#lbl3 .image-shape{background-color:hsl(0, 0%, 34.4117647059%);text-align:center;}#lbl3 .icon-shape p,#lbl3 .image-shape p{background-color:hsl(0, 0%, 34.4117647059%);padding:2px;}#lbl3 .icon-shape .label rect,#lbl3 .image-shape .label rect{opacity:0.5;background-color:hsl(0, 0%, 34.4117647059%);fill:hsl(0, 0%, 34.4117647059%);}#lbl3 .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#lbl3 .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#lbl3 .node .neo-node{stroke:#8a8ff5;}#lbl3 [data-look=\"neo\"].node rect,#lbl3 [data-look=\"neo\"].cluster rect,#lbl3 [data-look=\"neo\"].node polygon{stroke:url(#lbl3-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl3 [data-look=\"neo\"].swimlane.cluster rect{filter:none;}#lbl3 [data-look=\"neo\"].node path{stroke:url(#lbl3-gradient);stroke-width:1px;}#lbl3 [data-look=\"neo\"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl3 [data-look=\"neo\"].node .neo-line path{stroke:#8a8ff5;filter:none;}#lbl3 [data-look=\"neo\"].node circle{stroke:url(#lbl3-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl3 [data-look=\"neo\"].node circle .state-start{fill:#000000;}#lbl3 [data-look=\"neo\"].icon-shape .icon{fill:url(#lbl3-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl3 [data-look=\"neo\"].icon-shape .icon-neo path{stroke:url(#lbl3-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl3 :root{--mermaid-font-family:\"trebuchet ms\",verdana,arial,sans-serif;}#lbl3 .inp&gt;*{fill:rgb(30, 58, 138)!important;stroke:rgb(96, 165, 250)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl3 .inp span{fill:rgb(30, 58, 138)!important;stroke:rgb(96, 165, 250)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl3 .inp tspan{fill:rgb(255, 255, 255)!important;}#lbl3 .dec&gt;*{fill:rgb(180, 83, 9)!important;stroke:rgb(251, 191, 36)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl3 .dec span{fill:rgb(180, 83, 9)!important;stroke:rgb(251, 191, 36)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl3 .dec tspan{fill:rgb(255, 255, 255)!important;}#lbl3 .ok&gt;*{fill:rgb(21, 128, 61)!important;stroke:rgb(74, 222, 128)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl3 .ok span{fill:rgb(21, 128, 61)!important;stroke:rgb(74, 222, 128)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl3 .ok tspan{fill:rgb(255, 255, 255)!important;}#lbl3 .link&gt;*{fill:rgb(109, 40, 217)!important;stroke:rgb(192, 132, 252)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl3 .link span{fill:rgb(109, 40, 217)!important;stroke:rgb(192, 132, 252)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl3 .link tspan{fill:rgb(255, 255, 255)!important;}</style><g><marker id=\"lbl3_flowchart-v2-pointEnd\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"5\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"8\" markerHeight=\"8\" orient=\"auto\"><path d=\"M 0 0 L 10 5 L 0 10 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl3_flowchart-v2-pointStart\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"4.5\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"8\" markerHeight=\"8\" orient=\"auto\"><path d=\"M 0 5 L 10 10 L 10 0 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl3_flowchart-v2-pointEnd-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 11.5 14\" refX=\"11.5\" refY=\"7\" markerUnits=\"userSpaceOnUse\" markerWidth=\"10.5\" markerHeight=\"14\" orient=\"auto\"><path d=\"M 0 0 L 11.5 7 L 0 14 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl3_flowchart-v2-pointStart-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 11.5 14\" refX=\"1\" refY=\"7\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11.5\" markerHeight=\"14\" orient=\"auto\"><polygon points=\"0,7 11.5,14 11.5,0\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl3_flowchart-v2-circleEnd\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"11\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl3_flowchart-v2-circleStart\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"-1\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl3_flowchart-v2-circleEnd-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refY=\"5\" refX=\"12.25\" markerUnits=\"userSpaceOnUse\" markerWidth=\"14\" markerHeight=\"14\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl3_flowchart-v2-circleStart-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"-2\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"14\" markerHeight=\"14\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl3_flowchart-v2-crossEnd\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 11 11\" refX=\"12\" refY=\"5.2\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><path d=\"M 1,1 l 9,9 M 10,1 l -9,9\" class=\"arrowMarkerPath\" style=\"stroke-width: 2; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl3_flowchart-v2-crossStart\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 11 11\" refX=\"-1\" refY=\"5.2\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><path d=\"M 1,1 l 9,9 M 10,1 l -9,9\" class=\"arrowMarkerPath\" style=\"stroke-width: 2; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl3_flowchart-v2-crossEnd-margin\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 15 15\" refX=\"17.7\" refY=\"7.5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"12\" markerHeight=\"12\" orient=\"auto\"><path d=\"M 1,1 L 14,14 M 1,14 L 14,1\" class=\"arrowMarkerPath\" style=\"stroke-width: 2.5;\"/></marker><marker id=\"lbl3_flowchart-v2-crossStart-margin\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 15 15\" refX=\"-3.5\" refY=\"7.5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"12\" markerHeight=\"12\" orient=\"auto\"><path d=\"M 1,1 L 14,14 M 1,14 L 14,1\" class=\"arrowMarkerPath\" style=\"stroke-width: 2.5; stroke-dasharray: 1, 0;\"/></marker><g class=\"root\"><g class=\"clusters\"><g class=\"cluster\" id=\"lbl3-KPI\" data-look=\"neo\"><rect style=\"\" x=\"10\" y=\"129\" width=\"204\" height=\"438\"/><g class=\"cluster-label\" transform=\"translate(14, 129)\"><foreignObject width=\"196\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5;\"><span class=\"nodeLabel\"><p>规则 C：今日动态快筛同源对账</p></span></div></foreignObject></g></g><g class=\"cluster\" id=\"lbl3-EPS\" data-look=\"neo\"><rect style=\"\" x=\"252\" y=\"150\" width=\"200\" height=\"396\"/><g class=\"cluster-label\" transform=\"translate(261.3828125, 150)\"><foreignObject width=\"181.234375\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5;\"><span class=\"nodeLabel\"><p>规则 B：集数压缩与洗版去重</p></span></div></foreignObject></g></g><g class=\"cluster\" id=\"lbl3-TIME\" data-look=\"neo\"><rect style=\"\" x=\"492\" y=\"12\" width=\"418.453125\" height=\"672\"/><g class=\"cluster-label\" transform=\"translate(561.609375, 12)\"><foreignObject width=\"279.234375\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5;\"><span class=\"nodeLabel\"><p>规则 A：单一口径时间（彻底防乱序防洗屏）</p></span></div></foreignObject></g></g></g><g class=\"edges edgePaths\"><path d=\"M697.11328125,126L697.11328125,146\" id=\"lbl3-L_T0_T1_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 16 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_T0_T1_0\" data-points=\"W3sieCI6Njk3LjExMzI4MTI1LCJ5IjoxMjZ9LHsieCI6Njk3LjExMzI4MTI1LCJ5IjoxNTB9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl3_flowchart-v2-pointEnd-margin)\"/><path d=\"M672.21328125,296.09998083114624L672.21328125,321L672.21328125,343.9289321881345Q672.21328125,351 665.1422134381346,351L599.0710678118655,351Q592,351 592,358.0710678118655L592,422\" id=\"lbl3-L_T1_T_OLD_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 196.7849884033203 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_T1_T_OLD_0\" data-points=\"W3sieCI6NjcyLjIxMzI4MTI1LCJ5IjoyOTYuMDk5OTgwODMxMTQ2MjR9LHsieCI6NjcyLjIxMzI4MTI1LCJ5IjozMjF9LHsieCI6NjcyLjIxMzI4MTI1LCJ5IjozNTF9LHsieCI6NTkyLCJ5IjozNTF9LHsieCI6NTkyLCJ5Ijo0MjZ9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl3_flowchart-v2-pointEnd-margin)\"/><path d=\"M722.01328125,296.09998083114624L722.01328125,321L722.01328125,343.9289321881345Q722.01328125,351 729.0843490618654,351L795.1554946881345,351Q802.2265625,351 802.2265625,358.0710678118655L802.2265625,422\" id=\"lbl3-L_T1_T_REAL_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 196.7849884033203 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_T1_T_REAL_0\" data-points=\"W3sieCI6NzIyLjAxMzI4MTI1LCJ5IjoyOTYuMDk5OTgwODMxMTQ2MjR9LHsieCI6NzIyLjAxMzI4MTI1LCJ5IjozMjF9LHsieCI6NzIyLjAxMzI4MTI1LCJ5IjozNTF9LHsieCI6ODAyLjIyNjU2MjUsInkiOjM1MX0seyJ4Ijo4MDIuMjI2NTYyNSwieSI6NDI2fV0=\" data-look=\"neo\" marker-end=\"url(#lbl3_flowchart-v2-pointEnd-margin)\"/><path d=\"M352,243L352,263\" id=\"lbl3-L_E0_E1_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 16 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_E0_E1_0\" data-points=\"W3sieCI6MzUyLCJ5IjoyNDN9LHsieCI6MzUyLCJ5IjoyNjd9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl3_flowchart-v2-pointEnd-margin)\"/><path d=\"M111.99999999999999,243L111.99999999999999,263\" id=\"lbl3-L_K0_K1_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 16 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_K0_K1_0\" data-points=\"W3sieCI6MTExLjk5OTk5OTk5OTk5OTk5LCJ5IjoyNDN9LHsieCI6MTExLjk5OTk5OTk5OTk5OTk5LCJ5IjoyNjd9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl3_flowchart-v2-pointEnd-margin)\"/></g><g class=\"edgeLabels\"><g class=\"edgeLabel\" transform=\"translate(592, 391.5)\"><g class=\"label\" data-id=\"L_T1_T_OLD_0\" transform=\"translate(-56, -10.5)\"><foreignObject width=\"112\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>历史补录无原时间</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(802.2265625, 391.5)\"><g class=\"label\" data-id=\"L_T1_T_REAL_0\" transform=\"translate(-28, -10.5)\"><foreignObject width=\"56\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>正常记录</p></span></div></foreignObject></g></g></g><g class=\"nodes\"><g class=\"node default inp\" id=\"lbl3-flowchart-T0-0\" data-look=\"neo\" transform=\"translate(697.11328125, 93)\"><rect class=\"basic label-container\" style=\"fill:#1e3a8a !important;stroke:#60a5fa !important;stroke-width:2px !important\" x=\"-76\" y=\"-33\" width=\"152\" height=\"66\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -21)\"><rect/><foreignObject width=\"120\" height=\"42\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟦 确定记录唯一主时间 display_at</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl3-flowchart-T1-1\" data-look=\"neo\" transform=\"translate(697.11328125, 235.5)\"><polygon points=\"85.5,0 171,-85.5 85.5,-171 0,-85.5\" class=\"label-container\" transform=\"translate(-85, 85.5)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -10.5)\"><rect/><foreignObject width=\"120\" height=\"21\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: nowrap; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 记录类型？</p></span></div></foreignObject></g></g><g class=\"node default link\" id=\"lbl3-flowchart-T_OLD-3\" data-look=\"neo\" transform=\"translate(592, 480)\"><rect class=\"basic label-container\" style=\"fill:#6d28d9 !important;stroke:#c084fc !important;stroke-width:2px !important\" x=\"-76\" y=\"-54\" width=\"152\" height=\"108\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -42)\"><rect/><foreignObject width=\"120\" height=\"84\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟪 is_backfill=true<br />显示「历史补录」，排末尾，不进今日统计</p></span></div></foreignObject></g></g><g class=\"node default ok\" id=\"lbl3-flowchart-T_REAL-5\" data-look=\"neo\" transform=\"translate(802.2265625, 543)\"><rect class=\"basic label-container\" style=\"fill:#15803d !important;stroke:#4ade80 !important;stroke-width:2px !important\" x=\"-84.2265625\" y=\"-117\" width=\"168.453125\" height=\"234\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-68.2265625, -105)\"><rect/><foreignObject width=\"136.453125\" height=\"210\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>✅ display_at = 成功终态取 organize_at||at_raw，其余取原 at_raw<br />排序 recSortTs、判断今日 isTodayRec、卡片右下角展示<br />三者 100% 读同一字段（彻底消除跨日插队）</p></span></div></foreignObject></g></g><g class=\"node default inp\" id=\"lbl3-flowchart-E0-6\" data-look=\"neo\" transform=\"translate(352, 220.5)\"><rect class=\"basic label-container\" style=\"fill:#1e3a8a !important;stroke:#60a5fa !important;stroke-width:2px !important\" x=\"-76\" y=\"-22.5\" width=\"152\" height=\"45\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -10.5)\"><rect/><foreignObject width=\"120\" height=\"21\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: nowrap; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟦 媒体集数格式化</p></span></div></foreignObject></g></g><g class=\"node default ok\" id=\"lbl3-flowchart-E1-7\" data-look=\"neo\" transform=\"translate(352, 394.5)\"><rect class=\"basic label-container\" style=\"fill:#15803d !important;stroke:#4ade80 !important;stroke-width:2px !important\" x=\"-76\" y=\"-127.5\" width=\"152\" height=\"255\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -115.5)\"><rect/><foreignObject width=\"120\" height=\"231\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>✅ 电影固定「电影」；剧集区间压缩「共N集 · S01 E165-E166, E168-E169」<br />同批次拆分为「已洗版」与「已入库」两行时，<br />已入库行扣除已洗版集数，避免集数重叠</p></span></div></foreignObject></g></g><g class=\"node default inp\" id=\"lbl3-flowchart-K0-8\" data-look=\"neo\" transform=\"translate(112, 210)\"><rect class=\"basic label-container\" style=\"fill:#1e3a8a !important;stroke:#60a5fa !important;stroke-width:2px !important\" x=\"-76\" y=\"-33\" width=\"152\" height=\"66\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -21)\"><rect/><foreignObject width=\"120\" height=\"42\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟦 顶部 5 枚快筛芯片</p></span></div></foreignObject></g></g><g class=\"node default ok\" id=\"lbl3-flowchart-K1-9\" data-look=\"neo\" transform=\"translate(112, 405)\"><rect class=\"basic label-container\" style=\"fill:#15803d !important;stroke:#4ade80 !important;stroke-width:2px !important\" x=\"-76\" y=\"-138\" width=\"152\" height=\"276\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -126)\"><rect/><foreignObject width=\"120\" height=\"252\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>✅ 芯片数字与点击明细共用同一过滤函数：<br />• 今日 MP-PT / 今日频道监控 / 今日网盘转存（含电影与TTD搜索入库）/ 今日 115 整理<br />• 失败芯片明确标「今日失败 X 条」或「近7日失败 X 条」，&gt;0 柔和红显</p></span></div></foreignObject></g></g></g></g></g><defs><filter id=\"lbl3-drop-shadow\" height=\"130%\" width=\"130%\"><feDropShadow dx=\"4\" dy=\"4\" stdDeviation=\"0\" flood-opacity=\"0.06\" flood-color=\"#FFFFFF\"/></filter></defs><defs><filter id=\"lbl3-drop-shadow-small\" height=\"150%\" width=\"150%\"><feDropShadow dx=\"2\" dy=\"2\" stdDeviation=\"0\" flood-opacity=\"0.06\" flood-color=\"#FFFFFF\"/></filter></defs><linearGradient id=\"lbl3-gradient\" gradientUnits=\"objectBoundingBox\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"0%\"><stop offset=\"0%\" stop-color=\"#cccccc\" stop-opacity=\"1\"/><stop offset=\"100%\" stop-color=\"hsl(180, 0%, 18.3529411765%)\" stop-opacity=\"1\"/></linearGradient></svg>"},{"title":"图 4｜「多阶段折叠」与「5 大视图」分流流程","desc":"同文件多阶段折叠、不同版本洗版永不合并；最新记录固定 20 条（10+10）今日不足历史补满、超 20 展开剩余；5 大视图分流。","svg":"<svg id=\"lbl4\" width=\"100%\" xmlns=\"http://www.w3.org/2000/svg\" xmlns:xlink=\"http://www.w3.org/1999/xlink\" class=\"flowchart\" style=\"max-width:1100px; background-color: transparent;\" viewBox=\"4 4 1004 1276\" role=\"graphics-document document\" aria-roledescription=\"flowchart-v2\"><style>#lbl4{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;fill:#ccc;}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#lbl4 .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#lbl4 .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#lbl4 .error-icon{fill:#a44141;}#lbl4 .error-text{fill:#ddd;stroke:#ddd;}#lbl4 .edge-thickness-normal{stroke-width:1px;}#lbl4 .edge-thickness-thick{stroke-width:3.5px;}#lbl4 .edge-pattern-solid{stroke-dasharray:0;}#lbl4 .edge-thickness-invisible{stroke-width:0;fill:none;}#lbl4 .edge-pattern-dashed{stroke-dasharray:3;}#lbl4 .edge-pattern-dotted{stroke-dasharray:2;}#lbl4 .marker{fill:#e8e9f7;stroke:#e8e9f7;}#lbl4 .marker.cross{stroke:#e8e9f7;}#lbl4 svg{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;}#lbl4 p{margin:0;}#lbl4 .label{font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;color:#e8e9f7;}#lbl4 .cluster-label text{fill:#F9FFFE;}#lbl4 .cluster-label span{color:#F9FFFE;}#lbl4 .cluster-label span p{background-color:transparent;}#lbl4 .label text,#lbl4 span{fill:#e8e9f7;color:#e8e9f7;}#lbl4 .node rect,#lbl4 .node circle,#lbl4 .node ellipse,#lbl4 .node polygon,#lbl4 .node path{fill:#23254a;stroke:#8a8ff5;stroke-width:1px;}#lbl4 .rough-node .label text,#lbl4 .node .label text,#lbl4 .image-shape .label,#lbl4 .icon-shape .label{text-anchor:middle;}#lbl4 .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#lbl4 .rough-node .label,#lbl4 .node .label,#lbl4 .image-shape .label,#lbl4 .icon-shape .label{text-align:center;}#lbl4 .node.clickable{cursor:pointer;}#lbl4 .root .anchor path{fill:#e8e9f7!important;stroke-width:0;stroke:#e8e9f7;}#lbl4 .arrowheadPath{fill:lightgrey;}#lbl4 .edgePaths .path{stroke:#e8e9f7;stroke-width:1px;}#lbl4 .flowchart-link{stroke:#e8e9f7;fill:none;}#lbl4 .edgeLabel{background-color:hsl(0, 0%, 34.4117647059%);text-align:center;}#lbl4 .edgeLabel p{background-color:hsl(0, 0%, 34.4117647059%);}#lbl4 .edgeLabel rect{opacity:0.5;background-color:hsl(0, 0%, 34.4117647059%);fill:hsl(0, 0%, 34.4117647059%);}#lbl4 .labelBkg{background-color:rgba(87.75, 87.75, 87.75, 0.5);}#lbl4 .cluster rect{fill:hsl(236.9230769231, 35.7798165138%, 37.3725490196%);stroke:rgba(255, 255, 255, 0.25);stroke-width:1px;}#lbl4 .cluster text{fill:#F9FFFE;}#lbl4 .cluster span{color:#F9FFFE;}#lbl4 .node .collapsed-indicator{fill:rgba(255, 255, 255, 0.25);stroke:none;opacity:0.6;}#lbl4 .node .collapsed-separator{stroke:rgba(255, 255, 255, 0.25);stroke-width:0.75px;}#lbl4 div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;font-size:12px;background:hsl(20, 1.5873015873%, 12.3529411765%);border:1px solid rgba(255, 255, 255, 0.25);border-radius:2px;pointer-events:none;z-index:100;}#lbl4 .flowchartTitleText{text-anchor:middle;font-size:18px;fill:#ccc;}#lbl4 rect.text{fill:none;stroke-width:0;}#lbl4 .icon-shape,#lbl4 .image-shape{background-color:hsl(0, 0%, 34.4117647059%);text-align:center;}#lbl4 .icon-shape p,#lbl4 .image-shape p{background-color:hsl(0, 0%, 34.4117647059%);padding:2px;}#lbl4 .icon-shape .label rect,#lbl4 .image-shape .label rect{opacity:0.5;background-color:hsl(0, 0%, 34.4117647059%);fill:hsl(0, 0%, 34.4117647059%);}#lbl4 .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#lbl4 .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#lbl4 .node .neo-node{stroke:#8a8ff5;}#lbl4 [data-look=\"neo\"].node rect,#lbl4 [data-look=\"neo\"].cluster rect,#lbl4 [data-look=\"neo\"].node polygon{stroke:url(#lbl4-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl4 [data-look=\"neo\"].swimlane.cluster rect{filter:none;}#lbl4 [data-look=\"neo\"].node path{stroke:url(#lbl4-gradient);stroke-width:1px;}#lbl4 [data-look=\"neo\"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl4 [data-look=\"neo\"].node .neo-line path{stroke:#8a8ff5;filter:none;}#lbl4 [data-look=\"neo\"].node circle{stroke:url(#lbl4-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl4 [data-look=\"neo\"].node circle .state-start{fill:#000000;}#lbl4 [data-look=\"neo\"].icon-shape .icon{fill:url(#lbl4-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl4 [data-look=\"neo\"].icon-shape .icon-neo path{stroke:url(#lbl4-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#lbl4 :root{--mermaid-font-family:\"trebuchet ms\",verdana,arial,sans-serif;}#lbl4 .inp&gt;*{fill:rgb(30, 58, 138)!important;stroke:rgb(96, 165, 250)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl4 .inp span{fill:rgb(30, 58, 138)!important;stroke:rgb(96, 165, 250)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl4 .inp tspan{fill:rgb(255, 255, 255)!important;}#lbl4 .dec&gt;*{fill:rgb(180, 83, 9)!important;stroke:rgb(251, 191, 36)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl4 .dec span{fill:rgb(180, 83, 9)!important;stroke:rgb(251, 191, 36)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl4 .dec tspan{fill:rgb(255, 255, 255)!important;}#lbl4 .fold&gt;*{fill:rgb(21, 128, 61)!important;stroke:rgb(74, 222, 128)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl4 .fold span{fill:rgb(21, 128, 61)!important;stroke:rgb(74, 222, 128)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl4 .fold tspan{fill:rgb(255, 255, 255)!important;}#lbl4 .exp&gt;*{fill:rgb(109, 40, 217)!important;stroke:rgb(192, 132, 252)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl4 .exp span{fill:rgb(109, 40, 217)!important;stroke:rgb(192, 132, 252)!important;color:rgb(255, 255, 255)!important;stroke-width:2px!important;}#lbl4 .exp tspan{fill:rgb(255, 255, 255)!important;}</style><g><marker id=\"lbl4_flowchart-v2-pointEnd\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"5\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"8\" markerHeight=\"8\" orient=\"auto\"><path d=\"M 0 0 L 10 5 L 0 10 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl4_flowchart-v2-pointStart\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"4.5\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"8\" markerHeight=\"8\" orient=\"auto\"><path d=\"M 0 5 L 10 10 L 10 0 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl4_flowchart-v2-pointEnd-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 11.5 14\" refX=\"11.5\" refY=\"7\" markerUnits=\"userSpaceOnUse\" markerWidth=\"10.5\" markerHeight=\"14\" orient=\"auto\"><path d=\"M 0 0 L 11.5 7 L 0 14 z\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl4_flowchart-v2-pointStart-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 11.5 14\" refX=\"1\" refY=\"7\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11.5\" markerHeight=\"14\" orient=\"auto\"><polygon points=\"0,7 11.5,14 11.5,0\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl4_flowchart-v2-circleEnd\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"11\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl4_flowchart-v2-circleStart\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"-1\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 1; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl4_flowchart-v2-circleEnd-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refY=\"5\" refX=\"12.25\" markerUnits=\"userSpaceOnUse\" markerWidth=\"14\" markerHeight=\"14\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl4_flowchart-v2-circleStart-margin\" class=\"marker flowchart-v2\" viewBox=\"0 0 10 10\" refX=\"-2\" refY=\"5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"14\" markerHeight=\"14\" orient=\"auto\"><circle cx=\"5\" cy=\"5\" r=\"5\" class=\"arrowMarkerPath\" style=\"stroke-width: 0; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl4_flowchart-v2-crossEnd\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 11 11\" refX=\"12\" refY=\"5.2\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><path d=\"M 1,1 l 9,9 M 10,1 l -9,9\" class=\"arrowMarkerPath\" style=\"stroke-width: 2; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl4_flowchart-v2-crossStart\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 11 11\" refX=\"-1\" refY=\"5.2\" markerUnits=\"userSpaceOnUse\" markerWidth=\"11\" markerHeight=\"11\" orient=\"auto\"><path d=\"M 1,1 l 9,9 M 10,1 l -9,9\" class=\"arrowMarkerPath\" style=\"stroke-width: 2; stroke-dasharray: 1, 0;\"/></marker><marker id=\"lbl4_flowchart-v2-crossEnd-margin\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 15 15\" refX=\"17.7\" refY=\"7.5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"12\" markerHeight=\"12\" orient=\"auto\"><path d=\"M 1,1 L 14,14 M 1,14 L 14,1\" class=\"arrowMarkerPath\" style=\"stroke-width: 2.5;\"/></marker><marker id=\"lbl4_flowchart-v2-crossStart-margin\" class=\"marker cross flowchart-v2\" viewBox=\"0 0 15 15\" refX=\"-3.5\" refY=\"7.5\" markerUnits=\"userSpaceOnUse\" markerWidth=\"12\" markerHeight=\"12\" orient=\"auto\"><path d=\"M 1,1 L 14,14 M 1,14 L 14,1\" class=\"arrowMarkerPath\" style=\"stroke-width: 2.5; stroke-dasharray: 1, 0;\"/></marker><g class=\"root\"><g class=\"clusters\"/><g class=\"edges edgePaths\"><path d=\"M412.828125,162L412.828125,198\" id=\"lbl4-L_A_B_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 32 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_A_B_0\" data-points=\"W3sieCI6NDEyLjgyODEyNSwieSI6MTYyfSx7IngiOjQxMi44MjgxMjUsInkiOjIwMn1d\" data-look=\"neo\" marker-end=\"url(#lbl4_flowchart-v2-pointEnd-margin)\"/><path d=\"M384.16145833333337,365.3332824707031L384.16145833333337,394L384.16145833333337,406.9289321881345Q384.16145833333337,414 377.0903905214679,414L319.1491928118655,414Q312.078125,414 312.078125,421.0710678118655L312.078125,491\" id=\"lbl4-L_B_SEP_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 188.42178344726562 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_B_SEP_0\" data-points=\"W3sieCI6Mzg0LjE2MTQ1ODMzMzMzMzM3LCJ5IjozNjUuMzMzMjgyNDcwNzAzMX0seyJ4IjozODQuMTYxNDU4MzMzMzMzMzcsInkiOjM5NH0seyJ4IjozODQuMTYxNDU4MzMzMzMzMzcsInkiOjQxNH0seyJ4IjozMTIuMDc4MTI1LCJ5Ijo0MTR9LHsieCI6MzEyLjA3ODEyNSwieSI6NDk1fV0=\" data-look=\"neo\" marker-end=\"url(#lbl4_flowchart-v2-pointEnd-margin)\"/><path d=\"M441.4947916666667,365.3332824707031L441.4947916666667,394L441.4947916666667,406.9289321881345Q441.4947916666667,414 448.56585947853216,414L506.5070571881345,414Q513.578125,414 513.578125,421.0710678118655L513.578125,491\" id=\"lbl4-L_B_V_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 188.42173767089844 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_B_V_0\" data-points=\"W3sieCI6NDQxLjQ5NDc5MTY2NjY2NjcsInkiOjM2NS4zMzMyODI0NzA3MDMxfSx7IngiOjQ0MS40OTQ3OTE2NjY2NjY3LCJ5IjozOTR9LHsieCI6NDQxLjQ5NDc5MTY2NjY2NjcsInkiOjQxNH0seyJ4Ijo1MTMuNTc4MTI1LCJ5Ijo0MTR9LHsieCI6NTEzLjU3ODEyNSwieSI6NDk1fV0=\" data-look=\"neo\" marker-end=\"url(#lbl4_flowchart-v2-pointEnd-margin)\"/><path d=\"M463.2447916666667,615.6666140556335L463.2447916666667,666L463.2447916666667,678.9289321881345Q463.2447916666667,686 456.1737238548012,686L111.07106781186548,686Q104,686 104,693.0710678118655L104,783\" id=\"lbl4-L_V_V1_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 517.2498779296875 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_V_V1_0\" data-points=\"W3sieCI6NDYzLjI0NDc5MTY2NjY2NjcsInkiOjYxNS42NjY2MTQwNTU2MzM1fSx7IngiOjQ2My4yNDQ3OTE2NjY2NjY3LCJ5Ijo2NjZ9LHsieCI6NDYzLjI0NDc5MTY2NjY2NjcsInkiOjY4Nn0seyJ4IjoxMDQsInkiOjY4Nn0seyJ4IjoxMDQsInkiOjc4N31d\" data-look=\"neo\" marker-end=\"url(#lbl4_flowchart-v2-pointEnd-margin)\"/><path d=\"M488.41145833333337,640.8332662582397L488.41145833333337,666L488.41145833333337,698.9289321881345Q488.41145833333337,706 481.3403905214679,706L308.6491928118655,706Q301.578125,706 301.578125,713.0710678118655L301.578125,783\" id=\"lbl4-L_V_V2_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 319.67181396484375 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_V_V2_0\" data-points=\"W3sieCI6NDg4LjQxMTQ1ODMzMzMzMzM3LCJ5Ijo2NDAuODMzMjY2MjU4MjM5N30seyJ4Ijo0ODguNDExNDU4MzMzMzMzMzcsInkiOjY2Nn0seyJ4Ijo0ODguNDExNDU4MzMzMzMzMzcsInkiOjcwNn0seyJ4IjozMDEuNTc4MTI1LCJ5Ijo3MDZ9LHsieCI6MzAxLjU3ODEyNSwieSI6Nzg3fV0=\" data-look=\"neo\" marker-end=\"url(#lbl4_flowchart-v2-pointEnd-margin)\"/><path d=\"M513.578125,666L513.578125,811\" id=\"lbl4-L_V_V3_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 141 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_V_V3_0\" data-points=\"W3sieCI6NTEzLjU3ODEyNSwieSI6NjY2fSx7IngiOjUxMy41NzgxMjUsInkiOjgxNX1d\" data-look=\"neo\" marker-end=\"url(#lbl4_flowchart-v2-pointEnd-margin)\"/><path d=\"M484.91145833333337,978.3332824707031L484.91145833333337,1007L484.91145833333337,1033.9289321881345Q484.91145833333337,1041 477.8403905214679,1041L424.64919281186553,1041Q417.57812500000006,1041 417.57812500000006,1048.0710678118655L417.57812500000006,1118\" id=\"lbl4-L_V3_V3A_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 197.67178344726562 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_V3_V3A_0\" data-points=\"W3sieCI6NDg0LjkxMTQ1ODMzMzMzMzM3LCJ5Ijo5NzguMzMzMjgyNDcwNzAzMX0seyJ4Ijo0ODQuOTExNDU4MzMzMzMzMzcsInkiOjEwMDd9LHsieCI6NDg0LjkxMTQ1ODMzMzMzMzM3LCJ5IjoxMDQxfSx7IngiOjQxNy41NzgxMjUwMDAwMDAwNiwieSI6MTA0MX0seyJ4Ijo0MTcuNTc4MTI1MDAwMDAwMDYsInkiOjExMjJ9XQ==\" data-look=\"neo\" marker-end=\"url(#lbl4_flowchart-v2-pointEnd-margin)\"/><path d=\"M542.2447916666667,978.3332824707031L542.2447916666667,1007L542.2447916666667,1033.9289321881345Q542.2447916666667,1041 549.3158594785323,1041L602.5070571881345,1041Q609.578125,1041 609.578125,1048.0710678118655L609.578125,1118\" id=\"lbl4-L_V3_V3B_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 197.6717529296875 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_V3_V3B_0\" data-points=\"W3sieCI6NTQyLjI0NDc5MTY2NjY2NjcsInkiOjk3OC4zMzMyODI0NzA3MDMxfSx7IngiOjU0Mi4yNDQ3OTE2NjY2NjY3LCJ5IjoxMDA3fSx7IngiOjU0Mi4yNDQ3OTE2NjY2NjY3LCJ5IjoxMDQxfSx7IngiOjYwOS41NzgxMjUsInkiOjEwNDF9LHsieCI6NjA5LjU3ODEyNSwieSI6MTEyMn1d\" data-look=\"neo\" marker-end=\"url(#lbl4_flowchart-v2-pointEnd-margin)\"/><path d=\"M538.7447916666667,640.8332662582397L538.7447916666667,666L538.7447916666667,698.9289321881345Q538.7447916666667,706 545.8158594785323,706L718.5070571881345,706Q725.578125,706 725.578125,713.0710678118655L725.578125,783\" id=\"lbl4-L_V_V4_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 319.6717834472656 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_V_V4_0\" data-points=\"W3sieCI6NTM4Ljc0NDc5MTY2NjY2NjcsInkiOjY0MC44MzMyNjYyNTgyMzk3fSx7IngiOjUzOC43NDQ3OTE2NjY2NjY3LCJ5Ijo2NjZ9LHsieCI6NTM4Ljc0NDc5MTY2NjY2NjcsInkiOjcwNn0seyJ4Ijo3MjUuNTc4MTI1LCJ5Ijo3MDZ9LHsieCI6NzI1LjU3ODEyNSwieSI6Nzg3fV0=\" data-look=\"neo\" marker-end=\"url(#lbl4_flowchart-v2-pointEnd-margin)\"/><path d=\"M563.9114583333334,615.6666140556335L563.9114583333334,666L563.9114583333334,678.9289321881345Q563.9114583333334,686 570.9825261451988,686L910.5070571881345,686Q917.578125,686 917.578125,693.0710678118655L917.578125,783\" id=\"lbl4-L_V_V5_0\" class=\"edge-thickness-normal edge-pattern-solid edge-thickness-normal edge-pattern-solid flowchart-link\" style=\"stroke-dasharray: 0 0 511.6717529296875 4; stroke-dashoffset: 0;;\" data-edge=\"true\" data-et=\"edge\" data-id=\"L_V_V5_0\" data-points=\"W3sieCI6NTYzLjkxMTQ1ODMzMzMzMzQsInkiOjYxNS42NjY2MTQwNTU2MzM1fSx7IngiOjU2My45MTE0NTgzMzMzMzM0LCJ5Ijo2NjZ9LHsieCI6NTYzLjkxMTQ1ODMzMzMzMzQsInkiOjY4Nn0seyJ4Ijo5MTcuNTc4MTI1LCJ5Ijo2ODZ9LHsieCI6OTE3LjU3ODEyNSwieSI6Nzg3fV0=\" data-look=\"neo\" marker-end=\"url(#lbl4_flowchart-v2-pointEnd-margin)\"/></g><g class=\"edgeLabels\"><g class=\"edgeLabel\" transform=\"translate(312.078125, 444.5)\"><g class=\"label\" data-id=\"L_B_SEP_0\" transform=\"translate(-7, -10.5)\"><foreignObject width=\"14\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>是</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(513.578125, 444.5)\"><g class=\"label\" data-id=\"L_B_V_0\" transform=\"translate(-63, -10.5)\"><foreignObject width=\"126\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>否（同文件多阶段）</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(103.7890625, 736.5)\"><g class=\"label\" data-id=\"L_V_V1_0\" transform=\"translate(-91.7890625, -10.5)\"><foreignObject width=\"183.578125\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>1. 最新记录（首页顶部卡片）</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(301.1484375, 736.5)\"><g class=\"label\" data-id=\"L_V_V2_0\" transform=\"translate(-85.5703125, -10.5)\"><foreignObject width=\"171.140625\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>2. 转存记录（默认近 7 日）</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(513.53125, 736.5)\"><g class=\"label\" data-id=\"L_V_V3_0\" transform=\"translate(-89.453125, -10.5)\"><foreignObject width=\"178.90625\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>3. 筛选（状态 / 渠道 / 搜索）</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(417.57812500000006, 1071.5)\"><g class=\"label\" data-id=\"L_V3_V3A_0\" transform=\"translate(-21, -10.5)\"><foreignObject width=\"42\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>默认关</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(609.578125, 1071.5)\"><g class=\"label\" data-id=\"L_V3_V3B_0\" transform=\"translate(-14, -10.5)\"><foreignObject width=\"28\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>开启</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(725.3671875, 736.5)\"><g class=\"label\" data-id=\"L_V_V4_0\" transform=\"translate(-77.7890625, -10.5)\"><foreignObject width=\"155.578125\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>4. 查看全部（全量历史）</p></span></div></foreignObject></g></g><g class=\"edgeLabel\" transform=\"translate(917.5390625, 736.5)\"><g class=\"label\" data-id=\"L_V_V5_0\" transform=\"translate(-82.4609375, -10.5)\"><foreignObject width=\"164.921875\" height=\"21\"><div xmlns=\"http://www.w3.org/1999/xhtml\" class=\"labelBkg\" style=\"display: table-cell; white-space: nowrap; line-height: 1.5; max-width: 200px; text-align: center;\"><span class=\"edgeLabel\"><p>5. 详情页（单剧近 15 条）</p></span></div></foreignObject></g></g></g><g class=\"nodes\"><g class=\"node default inp\" id=\"lbl4-flowchart-A-0\" data-look=\"neo\" transform=\"translate(412.828125, 87)\"><rect class=\"basic label-container\" style=\"fill:#1e3a8a !important;stroke:#60a5fa !important;stroke-width:2px !important\" x=\"-76\" y=\"-75\" width=\"152\" height=\"150\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -63)\"><rect/><foreignObject width=\"120\" height=\"126\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟦 底层全量事件（转存 + 整理 + STRM + MP下载）<br />按「同剧 + 同季集 + 同版本演进」归组</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl4-flowchart-B-1\" data-look=\"neo\" transform=\"translate(412.828125, 298)\"><polygon points=\"96,0 192,-96 96,-192 0,-96\" class=\"label-container\" transform=\"translate(-95.5, 96)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -21)\"><rect/><foreignObject width=\"120\" height=\"42\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 不同画质版本洗版？</p></span></div></foreignObject></g></g><g class=\"node default exp\" id=\"lbl4-flowchart-SEP-3\" data-look=\"neo\" transform=\"translate(312.078125, 528)\"><rect class=\"basic label-container\" style=\"fill:#6d28d9 !important;stroke:#c084fc !important;stroke-width:2px !important\" x=\"-76\" y=\"-33\" width=\"152\" height=\"66\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -21)\"><rect/><foreignObject width=\"120\" height=\"42\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟪 永不合并：各自独立成主行</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl4-flowchart-V-5\" data-look=\"neo\" transform=\"translate(513.578125, 580.5)\"><polygon points=\"85.5,0 171,-85.5 85.5,-171 0,-85.5\" class=\"label-container\" transform=\"translate(-85, 85.5)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -10.5)\"><rect/><foreignObject width=\"120\" height=\"21\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: nowrap; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 所在视图？</p></span></div></foreignObject></g></g><g class=\"node default fold\" id=\"lbl4-flowchart-V1-7\" data-look=\"neo\" transform=\"translate(104, 904)\"><rect class=\"basic label-container\" style=\"fill:#15803d !important;stroke:#4ade80 !important;stroke-width:2px !important\" x=\"-76\" y=\"-117\" width=\"152\" height=\"234\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -105)\"><rect/><foreignObject width=\"120\" height=\"210\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🌿 过滤历史补录/主动删除/中间行，固定展示前 20 条（左右各 10 条）：<br />今日不足 20 条顺延历史最新补满；今日超 20 条底部加「展开当日剩余 X 条」</p></span></div></foreignObject></g></g><g class=\"node default fold\" id=\"lbl4-flowchart-V2-9\" data-look=\"neo\" transform=\"translate(301.578125, 830.5)\"><rect class=\"basic label-container\" style=\"fill:#15803d !important;stroke:#4ade80 !important;stroke-width:2px !important\" x=\"-76\" y=\"-43.5\" width=\"152\" height=\"87\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -31.5)\"><rect/><foreignObject width=\"120\" height=\"63\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🌿 隐藏中间阶段，1 件 1 行：最初来源 + 最终状态</p></span></div></foreignObject></g></g><g class=\"node default dec\" id=\"lbl4-flowchart-V3-11\" data-look=\"neo\" transform=\"translate(513.578125, 911)\"><polygon points=\"96,0 192,-96 96,-192 0,-96\" class=\"label-container\" transform=\"translate(-95.5, 96)\" style=\"fill:#b45309 !important;stroke:#fbbf24 !important;stroke-width:2px !important\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -21)\"><rect/><foreignObject width=\"120\" height=\"42\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟧 开启「显示各阶段明细」？</p></span></div></foreignObject></g></g><g class=\"node default fold\" id=\"lbl4-flowchart-V3A-13\" data-look=\"neo\" transform=\"translate(417.57812500000006, 1197)\"><rect class=\"basic label-container\" style=\"fill:#15803d !important;stroke:#4ade80 !important;stroke-width:2px !important\" x=\"-76\" y=\"-75\" width=\"152\" height=\"150\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -63)\"><rect/><foreignObject width=\"120\" height=\"126\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🌿 隐藏中间阶段（计数不翻倍）<br />渠道按最初来源匹配；选「115网盘」同时匹配含 115 整理/STRM</p></span></div></foreignObject></g></g><g class=\"node default exp\" id=\"lbl4-flowchart-V3B-15\" data-look=\"neo\" transform=\"translate(609.578125, 1176)\"><rect class=\"basic label-container\" style=\"fill:#6d28d9 !important;stroke:#c084fc !important;stroke-width:2px !important\" x=\"-76\" y=\"-54\" width=\"152\" height=\"108\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -42)\"><rect/><foreignObject width=\"120\" height=\"84\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟪 展开全部阶段：主行与子行均只显纯最初来源，子阶段悬停可见</p></span></div></foreignObject></g></g><g class=\"node default exp\" id=\"lbl4-flowchart-V4-17\" data-look=\"neo\" transform=\"translate(725.578125, 841)\"><rect class=\"basic label-container\" style=\"fill:#6d28d9 !important;stroke:#c084fc !important;stroke-width:2px !important\" x=\"-76\" y=\"-54\" width=\"152\" height=\"108\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -42)\"><rect/><foreignObject width=\"120\" height=\"84\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟪 展开全部阶段：主行与子行均只显纯最初来源，子阶段悬停可见</p></span></div></foreignObject></g></g><g class=\"node default exp\" id=\"lbl4-flowchart-V5-19\" data-look=\"neo\" transform=\"translate(917.578125, 851.5)\"><rect class=\"basic label-container\" style=\"fill:#6d28d9 !important;stroke:#c084fc !important;stroke-width:2px !important\" x=\"-76\" y=\"-64.5\" width=\"152\" height=\"129\"/><g class=\"label\" style=\"color:#ffffff !important\" transform=\"translate(-60, -52.5)\"><rect/><foreignObject width=\"120\" height=\"105\"><div style=\"color: rgb(255, 255, 255) !important; display: table; white-space: break-spaces; line-height: 1.5; max-width: 120px; text-align: center; width: 120px;\" xmlns=\"http://www.w3.org/1999/xhtml\"><span style=\"color:#ffffff !important\" class=\"nodeLabel\"><p>🟪 展开全部阶段：同集紧贴，主行最初来源 + 缩进子行「↳ 115整理/分享STRM」</p></span></div></foreignObject></g></g></g></g></g><defs><filter id=\"lbl4-drop-shadow\" height=\"130%\" width=\"130%\"><feDropShadow dx=\"4\" dy=\"4\" stdDeviation=\"0\" flood-opacity=\"0.06\" flood-color=\"#FFFFFF\"/></filter></defs><defs><filter id=\"lbl4-drop-shadow-small\" height=\"150%\" width=\"150%\"><feDropShadow dx=\"2\" dy=\"2\" stdDeviation=\"0\" flood-opacity=\"0.06\" flood-color=\"#FFFFFF\"/></filter></defs><linearGradient id=\"lbl4-gradient\" gradientUnits=\"objectBoundingBox\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"0%\"><stop offset=\"0%\" stop-color=\"#cccccc\" stop-opacity=\"1\"/><stop offset=\"100%\" stop-color=\"hsl(180, 0%, 18.3529411765%)\" stop-opacity=\"1\"/></linearGradient></svg>"}];
const labelingContract = {"title":"表 5｜全状态机矩阵（4 大类 × 10 状态，查表执行）","rows":[["大类","状态词","颜色","副行","绑 Emby","悬停缺失","耗时","最新记录"],["成功终态","已入库·115/STRM/本地/双源","绿","留空（整包含洗版写含洗版 N 集）","允许","已完成/已入库（时间未记录）","总耗时（首尾真实且>0）","是"],["成功终态","已洗版·115/STRM/本地/双源","紫","精简洗版原因","允许（emby<整理标已刷新原建档）","同上","总耗时=max(整理,Emby)−初始","是"],["进行中","下载中/洗版下载中/离线下载中","金（洗版紫）","精简理由","否","下载中/待整理/待入库","已等待","是"],["进行中","转存待整理","金","精简理由","否","待整理/待入库","已等待","是"],["进行中","待 Emby 验真/入库告警/整理超时","金","超时/告警原因","否（未验真）","整理实时间，Emby 待入库","已等待","是"],["失败终态","下载失败/整理失败/分享失败/整理异常","红","失败原因（与状态词同则隐藏）","严禁","隐藏/已中止","严禁","是"],["中止/中性","主动删除/已删除","灰","禁与状态词重复","严禁（位置写已删除）","隐藏","严禁","否（表格已删除筛选看）"],["中止/中性","未识别/超时切源","灰","简明原因","否","隐藏","否","是"],["中止/中性","已转存（>48h 历史）","灰","简明说明","否","隐藏","否","是（按原时间排后）"],["系统过滤","过滤","灰","过滤原因","否","仅过滤原因","否","否（频道监控快筛可见）"]]};
const labelingAreas = {"title":"表 6｜各区域显示规格（顶部快筛 / 最新卡片 / 明细表 / 详情页 / 悬停窗）","rows":[["区域","显示什么","如何显示"],["今日快筛 5 芯片","今日 MP-PT / 频道监控 / 网盘转存 / 115 整理 / 近7日失败","与点击明细同一谓词（含电影、TTD搜索今日入库计网盘转存、不含补录）；失败>0 柔红；点击展开滚动定位"],["最新记录卡片","固定 20 条左右各 10；海报/片名/状态/集数/副行/来源画质积分/时间","过滤补录/过滤/主动删除/中间行；今日不足历史补满（今日 X·共展 20），超 20 展开剩余；时间与排序同 display_at；副行与状态词同则隐藏、普通入库留空不写无冲突"],["转存明细表 7 列","时间/剧名/渠道来源/集数/画质体积积分/状态/原因","主行大类/子源统一斜杠；总表只显纯最初来源、子阶段悬停可见；画质空显 — 不显 TTD；原因普通入库留空"],["详情页 6 列","集数/时间/来源/画质体积积分/状态/原因（近 15 条全阶段）","与总表同口径；同集子行紧贴缩进「↳ 115整理 / ↳ 分享STRM」"],["状态时间悬停窗","最初来源（只渠道名不拼时间）/当前位置/决策理由/洗版覆盖（只集数）/下载提交或网盘转存→整理完成→Emby 入库/总耗时或已等待","三阶段各取真实时间不互相冒充；emby 空写已入库（时间未记录），洗版倒挂写已刷新（原建档）；自动换行防裁字"],["渠道筛选 [2.6.44]","全部|MP搜索|MP-RSS|TTD搜索|频道监控|手动链接|115网盘","手动链接在频道监控后115前；状态筛选无扣分，TTD搜索来源扣积分恒末位；频道名 message_url 映射、无名频道未知；多站/多来源悬浮按集构成"]]};
const architectureFlows = [{"title":"图 1｜系统全景协作架构图","desc":"","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" id=\"arch0\" class=\"mermaid mermaid-flowchart\" viewBox=\"0 0 1723 895\" width=\"100%\" role=\"img\" aria-roledescription=\"flowchart\" data-mermaid-version=\"13.0.0\" style=\"max-width:1723px;--_ff:var(--mermaid-fontFamily,-apple-system, &quot;PingFang SC&quot;, &quot;Microsoft YaHei&quot;, sans-serif);--_fs:var(--mermaid-fontSize,14px);--_mb:var(--mermaid-mainBkg,#23254a);--_nb:var(--mermaid-nodeBorder,#8a8ff5);--_nt:var(--mermaid-nodeTextColor,#e8e9f7);--_sw:var(--mermaid-strokeWidth,2px);--_l:var(--mermaid-lineColor,#e8e9f7);--_ah:var(--mermaid-arrowheadColor,var(--_l));--_ds:var(--mermaid-dropShadow,drop-shadow(4px 4px 0 rgb(255 255 255 / 0.06)));--_feb:var(--mermaid-flowchartEdgeLabelBackground,var(--_el));--_el:var(--mermaid-edgeLabelBackground,var(--_bg));--_bg:var(--mermaid-background,#13141f);--_fel:var(--mermaid-flowchartEdgeLabelColor,color(from color(from var(--_feb) srgb-linear clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.143665)*1e9,1) clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.175)*1e9,1) 0 / 1) srgb calc(0.909804 + 0.090196*r + -1*g) calc(0.913725 + 0.086275*r + -1*g) calc(0.968627 + 0.031373*r + -1*g)))\" font-family=\"var(--_ff)\" font-size=\"var(--_fs)\"><g class=\"edgePaths\" fill=\"none\" stroke=\"var(--_l)\" stroke-width=\"var(--_sw)\" stroke-linecap=\"round\"><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_MP_LINK_0\" data-ast=\"e:MP&gt;LINK\"><path d=\"M549.12,125.5L549.12,126.63A3.38,3.38 0 0,0 552.5,130L890.28,130A5,5 0 0,1 895.28,135L895.28,215.5\" fill=\"none\"/><path class=\"marker\" d=\"M549.12,116L555.51,126.5L542.73,126.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/><path class=\"marker\" d=\"M895.28,225L888.89,214.5L901.67,214.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_MP_SAP_0\" data-ast=\"e:MP&gt;SAP\"><path d=\"M501.12,125.5L501.12,126.63A3.38,3.38 0 0,1 497.75,130L115.5,130A5,5 0 0,0 110.5,135L110.5,500.5\" fill=\"none\"/><path class=\"marker\" d=\"M501.12,116L507.51,126.5L494.73,126.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/><path class=\"marker\" d=\"M110.5,510L104.11,499.5L116.89,499.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_LINK_SAP_0\" data-ast=\"e:LINK&gt;SAP\"><path d=\"M837.67,378.5L837.67,385A5,5 0 0,1 832.67,390L231.93,390A5,5 0 0,0 226.93,395L226.93,491A5,5 0 0,1 221.93,496L167.75,496A3.38,3.38 0 0,0 164.37,499.38L164.37,500.5\" fill=\"none\"/><path class=\"marker\" d=\"M837.67,369L844.06,379.5L831.28,379.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/><path class=\"marker\" d=\"M164.37,510L157.98,499.5L170.76,499.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_LINK_TTD_0\" data-ast=\"e:LINK&gt;TTD\"><path d=\"M853.67,365L853.67,395A5,5 0 0,1 848.67,400L447.63,400A5,5 0 0,0 442.63,405L442.63,491A5,5 0 0,0 447.63,496L608.9,496A5,5 0 0,1 613.9,501L613.9,532.5\" fill=\"none\"/><path class=\"marker\" d=\"M613.9,542L607.51,531.5L620.29,531.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_TTD_LINK_0\" data-ast=\"e:TTD&gt;LINK\"><path d=\"M629.9,546L629.9,415A5,5 0 0,1 634.9,410L864.67,410A5,5 0 0,0 869.67,405L869.67,378.5\" fill=\"none\"/><path class=\"marker\" d=\"M869.67,369L876.06,379.5L863.28,379.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_LINK_TTD_2\" data-ast=\"e:LINK&gt;TTD#2\"><path d=\"M885.67,365L885.67,415A5,5 0 0,1 880.67,420L837.82,420A5,5 0 0,0 832.82,425L832.82,491A5,5 0 0,1 827.82,496L670.67,496A5,5 0 0,0 665.67,501L665.67,532.5\" fill=\"none\"/><path class=\"marker\" d=\"M665.67,542L659.28,531.5L672.06,531.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_TTD_TB_0\" data-ast=\"e:TTD&gt;TB\"><path d=\"M641.67,647.5L641.67,744A5,5 0 0,0 646.67,749L781.98,749A3.38,3.38 0 0,1 785.36,752.38L785.36,753.5\" fill=\"none\"/><path class=\"marker\" d=\"M641.67,638L648.06,648.5L635.28,648.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/><path class=\"marker\" d=\"M785.36,763L778.97,752.5L791.75,752.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_TB_LINK_0\" data-ast=\"e:TB&gt;LINK\"><path d=\"M833.36,753.5L833.36,752.38A3.38,3.38 0 0,1 836.73,749L942.74,749A5,5 0 0,0 947.74,744L947.74,425A5,5 0 0,0 942.74,420L907.4,420A5,5 0 0,1 902.4,415L902.4,378.5\" fill=\"none\"/><path class=\"marker\" d=\"M833.36,763L826.97,752.5L839.75,752.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/><path class=\"marker\" d=\"M902.4,369L908.79,379.5L896.01,379.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_LINK_CD2_0\" data-ast=\"e:LINK&gt;CD2\"><path d=\"M918.4,365L918.4,405A5,5 0 0,0 923.4,410L1166.63,410A5,5 0 0,1 1171.63,415L1171.63,532.5\" fill=\"none\"/><path class=\"marker\" d=\"M1171.63,542L1165.24,531.5L1178.02,531.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_CD2_EMBY_0\" data-ast=\"e:CD2&gt;EMBY\"><path d=\"M1171.63,634L1171.63,744A5,5 0 0,0 1176.63,749L1365.59,749A3.38,3.38 0 0,1 1368.97,752.38L1368.97,753.5\" fill=\"none\"/><path class=\"marker\" d=\"M1368.97,763L1362.58,752.5L1375.36,752.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_LINK_EMBY_0\" data-ast=\"e:LINK&gt;EMBY\"><path d=\"M934.4,365L934.4,395A5,5 0 0,0 939.4,400L1379.97,400A5,5 0 0,1 1384.97,405L1384.97,753.5\" fill=\"none\"/><path class=\"marker\" d=\"M1384.97,763L1378.58,752.5L1391.36,752.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_EMBY_LINK_0\" data-ast=\"e:EMBY&gt;LINK\"><path d=\"M1420.73,767L1420.73,754A5,5 0 0,1 1425.73,749L1605.67,749A5,5 0 0,0 1610.67,744L1610.67,395A5,5 0 0,0 1605.67,390L955.4,390A5,5 0 0,1 950.4,385L950.4,378.5\" fill=\"none\"/><path class=\"marker\" d=\"M950.4,369L956.79,379.5L944.01,379.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g></g><g class=\"edgeLabels\"><g class=\"edgeLabel\" data-id=\"L_MP_LINK_0\"><rect x=\"790.45\" y=\"148\" width=\"209.67\" height=\"56\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"895.28\" y=\"165\">订阅增删改完结 / 下载与整理事</tspan><tspan x=\"895.28\" y=\"181\">件</tspan><tspan x=\"895.28\" y=\"197\">状态回写 / 补写下载历史</tspan></text></g><g class=\"edgeLabel\" data-id=\"L_MP_SAP_0\"><rect x=\"8\" y=\"277\" width=\"205.01\" height=\"40\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"110.5\" y=\"294\">总集数同步 / 暂停 / 待定 / 完结</tspan><tspan x=\"110.5\" y=\"310\">仲裁</tspan></text></g><g class=\"edgeLabel\" data-id=\"L_LINK_SAP_0\"><rect x=\"120.5\" y=\"438\" width=\"212.85\" height=\"40\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"226.93\" y=\"455\">转存待定 transfer_pending 登记</tspan><tspan x=\"226.93\" y=\"471\">与解除</tspan></text></g><g class=\"edgeLabel\" data-id=\"L_LINK_TTD_0\"><rect x=\"353.36\" y=\"438\" width=\"178.54\" height=\"40\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"442.63\" y=\"455\">按 (类型, TMDB) 单向同步</tspan><tspan x=\"442.63\" y=\"471\">只搜不转订阅 + 白名单</tspan></text></g><g class=\"edgeLabel\" data-id=\"L_TTD_LINK_0\"><rect x=\"551.9\" y=\"446\" width=\"156\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"629.9\" y=\"463\" text-anchor=\"middle\">返回网盘候选资源列表</text></g><g class=\"edgeLabel\" data-id=\"L_LINK_TTD_2\"><rect x=\"727.9\" y=\"438\" width=\"209.84\" height=\"40\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"832.82\" y=\"455\">选优直转 115（0 分优先 + 预算</tspan><tspan x=\"832.82\" y=\"471\">硬顶）</tspan></text></g><g class=\"edgeLabel\" data-id=\"L_TTD_TB_0\"><rect x=\"537.34\" y=\"691\" width=\"208.67\" height=\"40\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"641.67\" y=\"708\">115 整理 / 分享 STRM / Re0 频</tspan><tspan x=\"641.67\" y=\"724\">道</tspan></text></g><g class=\"edgeLabel\" data-id=\"L_TB_LINK_0\"><rect x=\"844.85\" y=\"570\" width=\"205.79\" height=\"40\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"947.74\" y=\"587\">配置同步 / 统一认领 /claim / 失</tspan><tspan x=\"947.74\" y=\"603\">败台账回传</tspan></text></g><g class=\"edgeLabel\" data-id=\"L_LINK_CD2_0\"><rect x=\"1073.53\" y=\"446\" width=\"196.21\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"1171.63\" y=\"463\" text-anchor=\"middle\">115 整理后强制刷新挂载目录</text></g><g class=\"edgeLabel\" data-id=\"L_CD2_EMBY_0\"><rect x=\"1114.63\" y=\"699\" width=\"114\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"1171.63\" y=\"716\" text-anchor=\"middle\">挂载实文件就绪</text></g><g class=\"edgeLabel\" data-id=\"L_LINK_EMBY_0\"><rect x=\"1282.63\" y=\"578\" width=\"204.66\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"1384.97\" y=\"595\" text-anchor=\"middle\">60s 首刷 + 900s 兜底精准刷新</text></g><g class=\"edgeLabel\" data-id=\"L_EMBY_LINK_0\"><rect x=\"1507.3\" y=\"570\" width=\"206.74\" height=\"40\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"1610.67\" y=\"587\">实文件画质验真 + Webhook 真</tspan><tspan x=\"1610.67\" y=\"603\">入库通知</tspan></text></g></g><g class=\"nodes\" fill=\"var(--_nt)\"><g class=\"node default mp\" data-id=\"MP\" data-ast=\"n:MP\" transform=\"translate(525.12,60)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#1d4ed8\" stroke=\"#60a5fa\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">MoviePilot v3</tspan><tspan x=\"0\" y=\"-11\">唯一订阅主源 / PT</tspan><tspan x=\"0\" y=\"5\">兜底下载与整理</tspan><tspan x=\"0\" y=\"21\">下载历史与订阅状</tspan><tspan x=\"0\" y=\"37\">态落库</tspan></text></g><g class=\"node default guard\" data-id=\"SAP\" data-ast=\"n:SAP\" transform=\"translate(127.23,590)\"><rect x=\"-89.14\" y=\"-76\" width=\"178.29\" height=\"152\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-51\">SubscribeAssistantPlus</tspan><tspan x=\"0\" y=\"-35\">(SAP)</tspan><tspan x=\"0\" y=\"-19\">生命周期守卫：</tspan><tspan x=\"0\" y=\"-3\">总集数同步 / 播出</tspan><tspan x=\"0\" y=\"13\">窗口自动暂停(S)</tspan><tspan x=\"0\" y=\"29\">多来源 P 态仲裁 /</tspan><tspan x=\"0\" y=\"45\">完结否决 / 顶档 3</tspan><tspan x=\"0\" y=\"61\">天保护期</tspan></text></g><g class=\"node default link\" data-id=\"LINK\" data-ast=\"n:LINK\" transform=\"translate(895.28,297)\"><rect x=\"-76\" y=\"-68\" width=\"152\" height=\"136\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-43\">MpTtdLink</tspan><tspan x=\"0\" y=\"-27\">统一决策大脑：</tspan><tspan x=\"0\" y=\"-11\">探源锁 / 从严选片 /</tspan><tspan x=\"0\" y=\"5\">双方案候选表</tspan><tspan x=\"0\" y=\"21\">统一认领账本 / 积</tspan><tspan x=\"0\" y=\"37\">分预算 / 双向回写 /</tspan><tspan x=\"0\" y=\"53\">失败回收</tspan></text></g><g class=\"node default cloud\" data-id=\"TTD\" data-ast=\"n:TTD\" transform=\"translate(641.67,590)\"><rect x=\"-76\" y=\"-44\" width=\"152\" height=\"88\" fill=\"#0f766e\" stroke=\"#2dd4bf\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">TgtoDrive (TTD)</tspan><tspan x=\"0\" y=\"-3\">纯搜索发现池</tspan><tspan x=\"0\" y=\"13\">默认只搜不转 + 白</tspan><tspan x=\"0\" y=\"29\">名单过滤</tspan></text></g><g class=\"node default cloud\" data-id=\"TB\" data-ast=\"n:TB\" transform=\"translate(809.36,827)\"><rect x=\"-76\" y=\"-60\" width=\"152\" height=\"120\" fill=\"#0f766e\" stroke=\"#2dd4bf\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-35\">ttd-toolbox</tspan><tspan x=\"0\" y=\"-19\">Re0 门控 / 115 分</tspan><tspan x=\"0\" y=\"-3\">享 STRM 台账</tspan><tspan x=\"0\" y=\"13\">配置单向同步 /</tspan><tspan x=\"0\" y=\"29\">Re0 看门狗 / 深链</tspan><tspan x=\"0\" y=\"45\">自检</tspan></text></g><g class=\"node default cloud\" data-id=\"CD2\" data-ast=\"n:CD2\" transform=\"translate(1171.63,590)\"><rect x=\"-76\" y=\"-44\" width=\"152\" height=\"88\" fill=\"#0f766e\" stroke=\"#2dd4bf\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">CloudDrive2 (CD2)</tspan><tspan x=\"0\" y=\"-3\">115 网盘挂载层</tspan><tspan x=\"0\" y=\"13\">gRPC-Web 强制缓</tspan><tspan x=\"0\" y=\"29\">存刷新</tspan></text></g><g class=\"node default emby\" data-id=\"EMBY\" data-ast=\"n:EMBY\" transform=\"translate(1396.73,819)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">Emby 媒体库</tspan><tspan x=\"0\" y=\"-11\">实文件在库真相源</tspan><tspan x=\"0\" y=\"5\">Webhook 真入库回</tspan><tspan x=\"0\" y=\"21\">调 (library.new /</tspan><tspan x=\"0\" y=\"37\">ItemAdded)</tspan></text></g></g></svg>"},{"title":"图 2｜新增订阅 → 探源防抢跑 → 自动补全与人工双方案候选表","desc":"MP 新增订阅立即挂载 45 秒首轮探源锁，让 TTD/115 先完成首轮选片；无达标资源则无缝交回 MP 走 PT 兜底，剩余缺集同步进入双方案候选表支持人工确认执行。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" id=\"arch1\" class=\"mermaid mermaid-flowchart\" viewBox=\"0 0 482 2715\" width=\"100%\" role=\"img\" aria-roledescription=\"flowchart\" data-mermaid-version=\"13.0.0\" style=\"max-width:482px;--_ff:var(--mermaid-fontFamily,-apple-system, &quot;PingFang SC&quot;, &quot;Microsoft YaHei&quot;, sans-serif);--_fs:var(--mermaid-fontSize,14px);--_mb:var(--mermaid-mainBkg,#23254a);--_nb:var(--mermaid-nodeBorder,#8a8ff5);--_nt:var(--mermaid-nodeTextColor,#e8e9f7);--_sw:var(--mermaid-strokeWidth,2px);--_l:var(--mermaid-lineColor,#e8e9f7);--_ah:var(--mermaid-arrowheadColor,var(--_l));--_ds:var(--mermaid-dropShadow,drop-shadow(4px 4px 0 rgb(255 255 255 / 0.06)));--_feb:var(--mermaid-flowchartEdgeLabelBackground,var(--_el));--_el:var(--mermaid-edgeLabelBackground,var(--_bg));--_bg:var(--mermaid-background,#13141f);--_fel:var(--mermaid-flowchartEdgeLabelColor,color(from color(from var(--_feb) srgb-linear clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.143665)*1e9,1) clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.175)*1e9,1) 0 / 1) srgb calc(0.909804 + 0.090196*r + -1*g) calc(0.913725 + 0.086275*r + -1*g) calc(0.968627 + 0.031373*r + -1*g)))\" font-family=\"var(--_ff)\" font-size=\"var(--_fs)\"><g class=\"edgePaths\" fill=\"none\" stroke=\"var(--_l)\" stroke-width=\"var(--_sw)\" stroke-linecap=\"round\"><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_A_B_0\" data-ast=\"e:A&gt;B\"><path d=\"M185,80L185,116.5\" fill=\"none\"/><path class=\"marker\" d=\"M185,126L178.61,115.5L191.39,115.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_B_C_0\" data-ast=\"e:B&gt;C\"><path d=\"M185,282L185,318.5\" fill=\"none\"/><path class=\"marker\" d=\"M185,328L178.61,317.5L191.39,317.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_C_D_0\" data-ast=\"e:C&gt;D\"><path d=\"M185,484L185,521.91\" fill=\"none\"/><path class=\"marker\" d=\"M185,531.41L178.61,520.91L191.39,520.91Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_D_STOP_0\" data-ast=\"e:D&gt;STOP\"><path d=\"M165.6,712.6L165.6,745A5,5 0 0,1 160.6,750L89,750A5,5 0 0,0 84,755L84,831\" fill=\"none\"/><path class=\"marker\" d=\"M84,840.5L77.61,830L90.39,830Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_D_E_0\" data-ast=\"e:D&gt;E\"><path d=\"M204.4,712.6L204.4,745A5,5 0 0,0 209.4,750L281,750A5,5 0 0,1 286,755L286,807\" fill=\"none\"/><path class=\"marker\" d=\"M286,816.5L279.61,806L292.39,806Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_E_F_0\" data-ast=\"e:E&gt;F\"><path d=\"M286,940.5L286,977\" fill=\"none\"/><path class=\"marker\" d=\"M286,986.5L279.61,976L292.39,976Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_F_G_0\" data-ast=\"e:F&gt;G\"><path d=\"M286,1094.5L286,1132.41\" fill=\"none\"/><path class=\"marker\" d=\"M286,1141.91L279.61,1131.41L292.39,1131.41Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_G_PT_0\" data-ast=\"e:G&gt;PT\"><path d=\"M394.5,1410L394.5,1938.5\" fill=\"none\"/><path class=\"marker\" d=\"M394.5,1948L388.11,1937.5L400.89,1937.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_G_H_0\" data-ast=\"e:G&gt;H\"><path d=\"M177.5,1410L177.5,1580.41\" fill=\"none\"/><path class=\"marker\" d=\"M177.5,1589.91L171.11,1579.41L183.89,1579.41Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_H_PT_0\" data-ast=\"e:H&gt;PT\"><path d=\"M228.92,1819.08L228.92,1929A5,5 0 0,0 233.92,1934L324.12,1934A3.38,3.38 0 0,1 327.5,1937.38L327.5,1938.5\" fill=\"none\"/><path class=\"marker\" d=\"M327.5,1948L321.11,1937.5L333.89,1937.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_H_NEXT_0\" data-ast=\"e:H&gt;NEXT\"><path d=\"M156.08,1849.08L156.08,2589\" fill=\"none\"/><path class=\"marker\" d=\"M156.08,2598.5L149.69,2588L162.47,2588Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-dotted\" data-id=\"L_PT_CAND_0\" data-ast=\"e:PT&gt;CAND\"><path d=\"M351.5,2056L351.5,2132.5\" stroke-dasharray=\"2\" stroke-linecap=\"butt\" fill=\"none\"/><path class=\"marker\" d=\"M351.5,2142L345.11,2131.5L357.89,2131.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_CAND_MAN_0\" data-ast=\"e:CAND&gt;MAN\"><path d=\"M351.5,2266L351.5,2303.91\" fill=\"none\"/><path class=\"marker\" d=\"M351.5,2313.41L345.11,2302.91L357.89,2302.91Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_MAN_NEXT_0\" data-ast=\"e:MAN&gt;NEXT\"><path d=\"M332.1,2494.6L332.1,2527A5,5 0 0,1 327.1,2532L207.08,2532A5,5 0 0,0 202.08,2537L202.08,2589\" fill=\"none\"/><path class=\"marker\" d=\"M202.08,2598.5L195.69,2588L208.47,2588Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_MAN_CAND_RE_0\" data-ast=\"e:MAN&gt;CAND_RE\"><path d=\"M397.5,2468L397.5,2589\" fill=\"none\"/><path class=\"marker\" d=\"M397.5,2598.5L391.11,2588L403.89,2588Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g></g><g class=\"edgeLabels\"><g class=\"edgeLabel\" data-id=\"L_D_STOP_0\"><rect x=\"69\" y=\"768\" width=\"30\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"84\" y=\"785\" text-anchor=\"middle\">是</text></g><g class=\"edgeLabel\" data-id=\"L_D_E_0\"><rect x=\"232.11\" y=\"768\" width=\"107.78\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"286\" y=\"785\" text-anchor=\"middle\">否（R / N 态）</text></g><g class=\"edgeLabel\" data-id=\"L_G_PT_0\"><rect x=\"351.5\" y=\"1719.5\" width=\"86\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"394.5\" y=\"1736.5\" text-anchor=\"middle\">无达标候选</text></g><g class=\"edgeLabel\" data-id=\"L_G_H_0\"><rect x=\"134.5\" y=\"1540\" width=\"86\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"177.5\" y=\"1557\" text-anchor=\"middle\">有达标候选</text></g><g class=\"edgeLabel\" data-id=\"L_H_PT_0\"><rect x=\"166.08\" y=\"1892\" width=\"125.67\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"228.92\" y=\"1909\" text-anchor=\"middle\">超预算 / 拒绝付费</text></g><g class=\"edgeLabel\" data-id=\"L_H_NEXT_0\"><rect x=\"120.08\" y=\"2194\" width=\"72\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"156.08\" y=\"2211\" text-anchor=\"middle\">预算通过</text></g><g class=\"edgeLabel\" data-id=\"L_PT_CAND_0\"><rect x=\"252.5\" y=\"2077.5\" width=\"198\" height=\"40\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"351.5\" y=\"2094.5\">自动补全仍有未补缺集</tspan><tspan x=\"351.5\" y=\"2110.5\">或用户手动点击「扫描缺集」</tspan></text></g><g class=\"edgeLabel\" data-id=\"L_MAN_NEXT_0\"><rect x=\"166.08\" y=\"2550\" width=\"72\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"202.08\" y=\"2567\" text-anchor=\"middle\">执行提交</text></g><g class=\"edgeLabel\" data-id=\"L_MAN_CAND_RE_0\"><rect x=\"361.5\" y=\"2550\" width=\"72\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"397.5\" y=\"2567\" text-anchor=\"middle\">部分失败</text></g></g><g class=\"nodes\" fill=\"var(--_nt)\"><g class=\"node default mp\" data-id=\"A\" data-ast=\"n:A\" transform=\"translate(185,44)\"><rect x=\"-76\" y=\"-36\" width=\"152\" height=\"72\" fill=\"#1d4ed8\" stroke=\"#60a5fa\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-11\">MP 新增订阅</tspan><tspan x=\"0\" y=\"5\">触发</tspan><tspan x=\"0\" y=\"21\">SubscribeAdded</tspan></text></g><g class=\"node default link\" data-id=\"B\" data-ast=\"n:B\" transform=\"translate(185,206)\"><rect x=\"-76\" y=\"-76\" width=\"152\" height=\"152\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-51\">同步挂 45 秒首轮</tspan><tspan x=\"0\" y=\"-35\">探源锁</tspan><tspan x=\"0\" y=\"-19\">（MP 首轮搜站命</tspan><tspan x=\"0\" y=\"-3\">中 PT 时最多等待</tspan><tspan x=\"0\" y=\"13\">25s，</tspan><tspan x=\"0\" y=\"29\">超时暂缓 PT，待补</tspan><tspan x=\"0\" y=\"45\">全结束再交回重</tspan><tspan x=\"0\" y=\"61\">搜）</tspan></text></g><g class=\"node default cloud\" data-id=\"C\" data-ast=\"n:C\" transform=\"translate(185,408)\"><rect x=\"-76\" y=\"-76\" width=\"152\" height=\"152\" fill=\"#0f766e\" stroke=\"#2dd4bf\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-51\">后台按 (媒体类型,</tspan><tspan x=\"0\" y=\"-35\">TMDB) 联动</tspan><tspan x=\"0\" y=\"-19\">建 TTD「只搜不</tspan><tspan x=\"0\" y=\"-3\">转」订阅 + 同步白</tspan><tspan x=\"0\" y=\"13\">名单</tspan><tspan x=\"0\" y=\"29\">在播剧自动设</tspan><tspan x=\"0\" y=\"45\">start_episode = 最</tspan><tspan x=\"0\" y=\"61\">新已播 - 3</tspan></text></g><g class=\"node default guard\" data-id=\"D\" data-ast=\"n:D\" transform=\"translate(185,633)\"><path d=\"M-2.83,-96.17Q0,-99 2.83,-96.17L96.17,-2.83Q99,0 96.17,2.83L2.83,96.17Q0,99 -2.83,96.17L-96.17,2.83Q-99,0 -96.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-11\">订阅状态守卫</tspan><tspan x=\"0\" y=\"5\">是否暂停 (S) 或已</tspan><tspan x=\"0\" y=\"21\">删除？</tspan></text></g><g class=\"node default warn\" data-id=\"STOP\" data-ast=\"n:STOP\" transform=\"translate(84,880.5)\"><rect x=\"-76\" y=\"-36\" width=\"152\" height=\"72\" fill=\"#be123c\" stroke=\"#fda4af\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-11\">立即阻断</tspan><tspan x=\"0\" y=\"5\">不搜索、不转存、</tspan><tspan x=\"0\" y=\"21\">不扣分</tspan></text></g><g class=\"node default emby\" data-id=\"E\" data-ast=\"n:E\" transform=\"translate(286,880.5)\"><rect x=\"-76\" y=\"-60\" width=\"152\" height=\"120\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-35\">建立画质基线</tspan><tspan x=\"0\" y=\"-19\">existing_best</tspan><tspan x=\"0\" y=\"-3\">查询 Emby 实文件</tspan><tspan x=\"0\" y=\"13\">+ 已有转存版</tspan><tspan x=\"0\" y=\"29\">（防止重复提交同</tspan><tspan x=\"0\" y=\"45\">档/低档）</tspan></text></g><g class=\"node default cloud\" data-id=\"F\" data-ast=\"n:F\" transform=\"translate(286,1042.5)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#0f766e\" stroke=\"#2dd4bf\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">拉取 TTD 搜索池候</tspan><tspan x=\"0\" y=\"-11\">选</tspan><tspan x=\"0\" y=\"5\">启动自动补全（最</tspan><tspan x=\"0\" y=\"21\">多 10 轮降级重</tspan><tspan x=\"0\" y=\"37\">试）</tspan></text></g><g class=\"node default guard\" data-id=\"G\" data-ast=\"n:G\" transform=\"translate(286,1331.5)\"><path d=\"M-2.83,-184.17Q0,-187 2.83,-184.17L184.17,-2.83Q187,0 184.17,2.83L2.83,184.17Q0,187 -2.83,184.17L-184.17,2.83Q-187,0 -184.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-99\">从严过滤校验</tspan><tspan x=\"0\" y=\"-83\">1. 年份 &amp; 标题</tspan><tspan x=\"0\" y=\"-67\">/TMDB 别名匹配</tspan><tspan x=\"0\" y=\"-51\">2. 季数匹配（单季</tspan><tspan x=\"0\" y=\"-35\">剧集智能放行）</tspan><tspan x=\"0\" y=\"-19\">3. 不设 1080p 硬门</tspan><tspan x=\"0\" y=\"-3\">槛（480p/720p 老</tspan><tspan x=\"0\" y=\"13\">片可入库）</tspan><tspan x=\"0\" y=\"29\">4. 严格优于 Emby</tspan><tspan x=\"0\" y=\"45\">已有版？</tspan><tspan x=\"0\" y=\"61\">（选片维度：片源</tspan><tspan x=\"0\" y=\"77\">→动态范围→分辨</tspan><tspan x=\"0\" y=\"93\">率→高码→单集大</tspan><tspan x=\"0\" y=\"109\">小）</tspan></text></g><g class=\"node default mp\" data-id=\"PT\" data-ast=\"n:PT\" transform=\"translate(351.5,2004)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#1d4ed8\" stroke=\"#60a5fa\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">释放探源锁 → 若曾</tspan><tspan x=\"0\" y=\"-11\">暂缓则唤醒 MP 重</tspan><tspan x=\"0\" y=\"5\">搜 PT</tspan><tspan x=\"0\" y=\"21\">【转 图 4：PT 并</tspan><tspan x=\"0\" y=\"37\">行下载链路】</tspan></text></g><g class=\"node default guard\" data-id=\"H\" data-ast=\"n:H\" transform=\"translate(177.5,1731.5)\"><path d=\"M-2.83,-136.17Q0,-139 2.83,-136.17L136.17,-2.83Q139,0 136.17,2.83L2.83,136.17Q0,139 -2.83,136.17L-136.17,2.83Q-139,0 -136.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-51\">积分与预算关口</tspan><tspan x=\"0\" y=\"-35\">1. 优先 0 分免费源</tspan><tspan x=\"0\" y=\"-19\">2. 未知积分按 0 分</tspan><tspan x=\"0\" y=\"-3\">+ max_points=0 硬</tspan><tspan x=\"0\" y=\"13\">顶</tspan><tspan x=\"0\" y=\"29\">3. 付费 &lt;= 单条上</tspan><tspan x=\"0\" y=\"45\">限 且 日累计 &lt;= 日</tspan><tspan x=\"0\" y=\"61\">预算？</tspan></text></g><g class=\"node default link\" data-id=\"NEXT\" data-ast=\"n:NEXT\" transform=\"translate(164.08,2654.5)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">进入直转提交（同</tspan><tspan x=\"0\" y=\"-11\">渠道失败 2 次整组</tspan><tspan x=\"0\" y=\"5\">降级）</tspan><tspan x=\"0\" y=\"21\">【转 图 3：统一认</tspan><tspan x=\"0\" y=\"37\">领与 115 直转】</tspan></text></g><g class=\"node default link\" data-id=\"CAND\" data-ast=\"n:CAND\" transform=\"translate(351.5,2206)\"><rect x=\"-76\" y=\"-60\" width=\"152\" height=\"120\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-35\">生成双方案候选表</tspan><tspan x=\"0\" y=\"-19\">(PlanCard)</tspan><tspan x=\"0\" y=\"-3\">对比：免费 0 分方</tspan><tspan x=\"0\" y=\"13\">案 vs 付费高质方案</tspan><tspan x=\"0\" y=\"29\">展示覆盖集数、画</tspan><tspan x=\"0\" y=\"45\">质与预计扣分</tspan></text></g><g class=\"node default guard\" data-id=\"MAN\" data-ast=\"n:MAN\" transform=\"translate(351.5,2415)\"><path d=\"M-2.83,-96.17Q0,-99 2.83,-96.17L96.17,-2.83Q99,0 96.17,2.83L2.83,96.17Q0,99 -2.83,96.17L-96.17,2.83Q-99,0 -96.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-11\">用户人工确认选定</tspan><tspan x=\"0\" y=\"5\">方案</tspan><tspan x=\"0\" y=\"21\">点击「执行补全」</tspan></text></g><g class=\"node default warn\" data-id=\"CAND_RE\" data-ast=\"n:CAND_RE\" transform=\"translate(397.5,2646.5)\"><rect x=\"-76\" y=\"-44\" width=\"152\" height=\"88\" fill=\"#be123c\" stroke=\"#fda4af\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">失败集自动重采降</tspan><tspan x=\"0\" y=\"-3\">级</tspan><tspan x=\"0\" y=\"13\">保留未完成项待确</tspan><tspan x=\"0\" y=\"29\">认</tspan></text></g></g></svg>"},{"title":"图 3｜统一认领直转 → 转存待定（P 态）→ 115 整理 + CD2 刷新 + 分享 STRM 台账","desc":"提交前先经 `/claim` 原子认领防重；整理成功即解除待定(P)恢复在追(R)、不等 Emby 扫到（未扫到 20 分钟内标待 Emby 验真）；115 整理完成后按 `解除待定 → CD2 强制刷新缓存 → Emby 精准刷新（60s/900s）→ 唤醒即时回写` 顺序推进；分享 STRM 真失败自动落入 90 天失败台账。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" id=\"arch2\" class=\"mermaid mermaid-flowchart\" viewBox=\"0 0 701 2180\" width=\"100%\" role=\"img\" aria-roledescription=\"flowchart\" data-mermaid-version=\"13.0.0\" style=\"max-width:701px;--_ff:var(--mermaid-fontFamily,-apple-system, &quot;PingFang SC&quot;, &quot;Microsoft YaHei&quot;, sans-serif);--_fs:var(--mermaid-fontSize,14px);--_mb:var(--mermaid-mainBkg,#23254a);--_nb:var(--mermaid-nodeBorder,#8a8ff5);--_nt:var(--mermaid-nodeTextColor,#e8e9f7);--_sw:var(--mermaid-strokeWidth,2px);--_l:var(--mermaid-lineColor,#e8e9f7);--_ah:var(--mermaid-arrowheadColor,var(--_l));--_ds:var(--mermaid-dropShadow,drop-shadow(4px 4px 0 rgb(255 255 255 / 0.06)));--_feb:var(--mermaid-flowchartEdgeLabelBackground,var(--_el));--_el:var(--mermaid-edgeLabelBackground,var(--_bg));--_bg:var(--mermaid-background,#13141f);--_fel:var(--mermaid-flowchartEdgeLabelColor,color(from color(from var(--_feb) srgb-linear clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.143665)*1e9,1) clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.175)*1e9,1) 0 / 1) srgb calc(0.909804 + 0.090196*r + -1*g) calc(0.913725 + 0.086275*r + -1*g) calc(0.968627 + 0.031373*r + -1*g)))\" font-family=\"var(--_ff)\" font-size=\"var(--_fs)\"><g class=\"edgePaths\" fill=\"none\" stroke=\"var(--_l)\" stroke-width=\"var(--_sw)\" stroke-linecap=\"round\"><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_S_A_0\" data-ast=\"e:S&gt;A\"><path d=\"M192.5,96L192.5,132.5\" fill=\"none\"/><path class=\"marker\" d=\"M192.5,142L186.11,131.5L198.89,131.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_A_B_0\" data-ast=\"e:A&gt;B\"><path d=\"M192.5,250L192.5,287.91\" fill=\"none\"/><path class=\"marker\" d=\"M192.5,297.41L186.11,286.91L198.89,286.91Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_B_B_NO_0\" data-ast=\"e:B&gt;B_NO\"><path d=\"M182.7,456.2L182.7,479A5,5 0 0,1 177.7,484L89,484A5,5 0 0,0 84,489L84,604\" fill=\"none\"/><path class=\"marker\" d=\"M84,613.5L77.61,603L90.39,603Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_B_C_0\" data-ast=\"e:B&gt;C\"><path d=\"M202.3,456.2L202.3,479A5,5 0 0,0 207.3,484L296,484A5,5 0 0,1 301,489L301,542.41\" fill=\"none\"/><path class=\"marker\" d=\"M301,551.91L294.61,541.41L307.39,541.41Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_C_C_FAIL_0\" data-ast=\"e:C&gt;C_FAIL\"><path d=\"M286.4,721.9L286.4,749.5A5,5 0 0,1 281.4,754.5L205,754.5A5,5 0 0,0 200,759.5L200,883.5\" fill=\"none\"/><path class=\"marker\" d=\"M200,893L193.61,882.5L206.39,882.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_C_D_0\" data-ast=\"e:C&gt;D\"><path d=\"M315.6,721.9L315.6,749.5A5,5 0 0,0 320.6,754.5L397,754.5A5,5 0 0,1 402,759.5L402,811.5\" fill=\"none\"/><path class=\"marker\" d=\"M402,821L395.61,810.5L408.39,810.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_D_E_0\" data-ast=\"e:D&gt;E\"><path d=\"M402,1057L402,1094.91\" fill=\"none\"/><path class=\"marker\" d=\"M402,1104.41L395.61,1093.91L408.39,1093.91Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_E_FAIL_OUT_0\" data-ast=\"e:E&gt;FAIL_OUT\"><path d=\"M368.97,1317.4L368.97,1363.43A5,5 0 0,1 363.97,1368.43L306,1368.43A5,5 0 0,0 301,1373.43L301,1425.43\" fill=\"none\"/><path class=\"marker\" d=\"M301,1434.93L294.61,1424.43L307.39,1424.43Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_E_OK1_0\" data-ast=\"e:E&gt;OK1\"><path d=\"M435.03,1317.4L435.03,1363.43A5,5 0 0,0 440.03,1368.43L498,1368.43A5,5 0 0,1 503,1373.43L503,1441.43\" fill=\"none\"/><path class=\"marker\" d=\"M503,1450.93L496.61,1440.43L509.39,1440.43Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_OK1_CD2_0\" data-ast=\"e:OK1&gt;CD2\"><path d=\"M479,1542.93L479,1571.93A5,5 0 0,1 474,1576.93L407,1576.93A5,5 0 0,0 402,1581.93L402,1681.93\" fill=\"none\"/><path class=\"marker\" d=\"M402,1691.43L395.61,1680.93L408.39,1680.93Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_CD2_EMBY_R_0\" data-ast=\"e:CD2&gt;EMBY_R\"><path d=\"M402,1799.43L402,1883.93\" fill=\"none\"/><path class=\"marker\" d=\"M402,1893.43L395.61,1882.93L408.39,1882.93Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_EMBY_R_NEXT_0\" data-ast=\"e:EMBY_R&gt;NEXT\"><path d=\"M402,2001.43L402,2037.93\" fill=\"none\"/><path class=\"marker\" d=\"M402,2047.43L395.61,2036.93L408.39,2036.93Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-dotted\" data-id=\"L_OK1_STRM_0\" data-ast=\"e:OK1&gt;STRM\"><path d=\"M527,1542.93L527,1571.93A5,5 0 0,0 532,1576.93L599,1576.93A5,5 0 0,1 604,1581.93L604,1633.93\" stroke-dasharray=\"2\" stroke-linecap=\"butt\" fill=\"none\"/><path class=\"marker\" d=\"M604,1643.43L597.61,1632.93L610.39,1632.93Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g></g><g class=\"edgeLabels\"><g class=\"edgeLabel\" data-id=\"L_B_B_NO_0\"><rect x=\"20\" y=\"502\" width=\"128\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"84\" y=\"519\" text-anchor=\"middle\">已被其他通道认领</text></g><g class=\"edgeLabel\" data-id=\"L_B_C_0\"><rect x=\"265\" y=\"502\" width=\"72\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"301\" y=\"519\" text-anchor=\"middle\">认领成功</text></g><g class=\"edgeLabel\" data-id=\"L_C_C_FAIL_0\"><rect x=\"122.38\" y=\"772.5\" width=\"155.25\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"200\" y=\"789.5\" text-anchor=\"middle\">提交失败（失效/400）</text></g><g class=\"edgeLabel\" data-id=\"L_C_D_0\"><rect x=\"366\" y=\"772.5\" width=\"72\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"402\" y=\"789.5\" text-anchor=\"middle\">提交成功</text></g><g class=\"edgeLabel\" data-id=\"L_E_FAIL_OUT_0\"><rect x=\"214.43\" y=\"1386.43\" width=\"173.13\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"301\" y=\"1403.43\" text-anchor=\"middle\">整理明确失败 / 2h 无结果</text></g><g class=\"edgeLabel\" data-id=\"L_E_OK1_0\"><rect x=\"453\" y=\"1386.43\" width=\"100\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"503\" y=\"1403.43\" text-anchor=\"middle\">整理成功落盘</text></g><g class=\"edgeLabel\" data-id=\"L_OK1_STRM_0\"><rect x=\"515.23\" y=\"1594.93\" width=\"177.54\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"604\" y=\"1611.93\" text-anchor=\"middle\">若走 115 分享 STRM 路径</text></g></g><g class=\"nodes\" fill=\"var(--_nt)\"><g class=\"node default link\" data-id=\"S\" data-ast=\"n:S\" transform=\"translate(192.5,52)\"><rect x=\"-76\" y=\"-44\" width=\"152\" height=\"88\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">【接 图 2 / 图 6 /</tspan><tspan x=\"0\" y=\"-3\">图 7】</tspan><tspan x=\"0\" y=\"13\">候选通过过滤与预</tspan><tspan x=\"0\" y=\"29\">算，准备直转 115</tspan></text></g><g class=\"node default guard\" data-id=\"A\" data-ast=\"n:A\" transform=\"translate(192.5,198)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">向统一认领账本</tspan><tspan x=\"0\" y=\"-11\">/claim 申请原子锁</tspan><tspan x=\"0\" y=\"5\">阻断 MP-PT / 自动</tspan><tspan x=\"0\" y=\"21\">补全 / Re0 重复下</tspan><tspan x=\"0\" y=\"37\">同集</tspan></text></g><g class=\"node default guard\" data-id=\"B\" data-ast=\"n:B\" transform=\"translate(192.5,383)\"><path d=\"M-2.83,-80.17Q0,-83 2.83,-80.17L80.17,-2.83Q83,0 80.17,2.83L2.83,80.17Q0,83 -2.83,80.17L-80.17,2.83Q-83,0 -80.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" x=\"0\" y=\"5\" text-anchor=\"middle\">认领结果</text></g><g class=\"node default warn\" data-id=\"B_NO\" data-ast=\"n:B_NO\" transform=\"translate(84,645.5)\"><rect x=\"-76\" y=\"-28\" width=\"152\" height=\"56\" fill=\"#be123c\" stroke=\"#fda4af\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">拦截取消，避免双</tspan><tspan x=\"0\" y=\"13\">边重复下载/扣分</tspan></text></g><g class=\"node default cloud\" data-id=\"C\" data-ast=\"n:C\" transform=\"translate(301,645.5)\"><path d=\"M-2.83,-88.17Q0,-91 2.83,-88.17L88.17,-2.83Q91,0 88.17,2.83L2.83,88.17Q0,91 -2.83,88.17L-88.17,2.83Q-91,0 -88.17,-2.83Z\" fill=\"#0f766e\" stroke=\"#2dd4bf\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">调用 TTD 接口</tspan><tspan x=\"0\" y=\"13\">直转至 115 网盘</tspan></text></g><g class=\"node default warn\" data-id=\"C_FAIL\" data-ast=\"n:C_FAIL\" transform=\"translate(200,941)\"><rect x=\"-76\" y=\"-44\" width=\"152\" height=\"88\" fill=\"#be123c\" stroke=\"#fda4af\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">释放认领锁 + 退回</tspan><tspan x=\"0\" y=\"-3\">预留积分</tspan><tspan x=\"0\" y=\"13\">标记失效资源键 →</tspan><tspan x=\"0\" y=\"29\">回选片降级下一档</tspan></text></g><g class=\"node default link\" data-id=\"D\" data-ast=\"n:D\" transform=\"translate(402,941)\"><rect x=\"-76\" y=\"-116\" width=\"152\" height=\"232\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-91\">同步落盘防重与记</tspan><tspan x=\"0\" y=\"-75\">账：</tspan><tspan x=\"0\" y=\"-59\">1. 写 MP note 与优</tspan><tspan x=\"0\" y=\"-43\">先级基线</tspan><tspan x=\"0\" y=\"-27\">2. 登记</tspan><tspan x=\"0\" y=\"-11\">transfer_pending</tspan><tspan x=\"0\" y=\"5\">→ 通知 SAP 置 P</tspan><tspan x=\"0\" y=\"21\">态</tspan><tspan x=\"0\" y=\"37\">3. 实扣积分写入 90</tspan><tspan x=\"0\" y=\"53\">天积分账本</tspan><tspan x=\"0\" y=\"69\">4. 快照真实渠道来</tspan><tspan x=\"0\" y=\"85\">源 + 推送「已提</tspan><tspan x=\"0\" y=\"101\">交」通知</tspan></text></g><g class=\"node default guard\" data-id=\"E\" data-ast=\"n:E\" transform=\"translate(402,1228.71)\"><path d=\"M-2.83,-118.88Q0,-121.71 2.83,-118.88L118.88,-2.83Q121.71,0 118.88,2.83L2.83,118.88Q0,121.71 -2.83,118.88L-118.88,2.83Q-121.71,0 -118.88,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">115 整理监视器</tspan><tspan x=\"0\" y=\"-3\">(_organize_watch_loop)</tspan><tspan x=\"0\" y=\"13\">30s/2min 增量巡检</tspan><tspan x=\"0\" y=\"29\">+ 2 小时超时兜底</tspan></text></g><g class=\"node default warn\" data-id=\"FAIL_OUT\" data-ast=\"n:FAIL_OUT\" transform=\"translate(301,1498.93)\"><rect x=\"-76\" y=\"-60\" width=\"152\" height=\"120\" fill=\"#be123c\" stroke=\"#fda4af\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-35\">【转 图 4：异常自</tspan><tspan x=\"0\" y=\"-19\">愈与失败回收闭</tspan><tspan x=\"0\" y=\"-3\">环】</tspan><tspan x=\"0\" y=\"13\">解除待定 + 释放标</tspan><tspan x=\"0\" y=\"29\">记 + 推送失败/超时</tspan><tspan x=\"0\" y=\"45\">告警</tspan></text></g><g class=\"node default link\" data-id=\"OK1\" data-ast=\"n:OK1\" transform=\"translate(503,1498.93)\"><rect x=\"-76\" y=\"-44\" width=\"152\" height=\"88\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">解除</tspan><tspan x=\"0\" y=\"-3\">transfer_pending</tspan><tspan x=\"0\" y=\"13\">通知 SAP 多来源仲</tspan><tspan x=\"0\" y=\"29\">裁恢复 R 态</tspan></text></g><g class=\"node default cloud\" data-id=\"CD2\" data-ast=\"n:CD2\" transform=\"translate(402,1747.43)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#0f766e\" stroke=\"#2dd4bf\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">调用 CloudDrive2</tspan><tspan x=\"0\" y=\"-11\">(gRPC-Web)</tspan><tspan x=\"0\" y=\"5\">强制刷新目标目录</tspan><tspan x=\"0\" y=\"21\">挂载缓存（失败不</tspan><tspan x=\"0\" y=\"37\">阻塞后续）</tspan></text></g><g class=\"node default emby\" data-id=\"EMBY_R\" data-ast=\"n:EMBY_R\" transform=\"translate(402,1949.43)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">提交 Emby 路径精</tspan><tspan x=\"0\" y=\"-11\">准刷新（HTTP</tspan><tspan x=\"0\" y=\"5\">204）</tspan><tspan x=\"0\" y=\"21\">排程：60 秒首刷 +</tspan><tspan x=\"0\" y=\"37\">900 秒兜底重刷</tspan></text></g><g class=\"node default emby\" data-id=\"NEXT\" data-ast=\"n:NEXT\" transform=\"translate(402,2111.43)\"><rect x=\"-76\" y=\"-60\" width=\"152\" height=\"120\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-35\">异步即时唤醒确认</tspan><tspan x=\"0\" y=\"-19\">回写 + 等待 Emby</tspan><tspan x=\"0\" y=\"-3\">Webhook</tspan><tspan x=\"0\" y=\"13\">【转 图 5：Emby</tspan><tspan x=\"0\" y=\"29\">验真、整合通知与</tspan><tspan x=\"0\" y=\"45\">双线回写】</tspan></text></g><g class=\"node default cloud\" data-id=\"STRM\" data-ast=\"n:STRM\" transform=\"translate(604,1747.43)\"><rect x=\"-76\" y=\"-100\" width=\"152\" height=\"200\" fill=\"#0f766e\" stroke=\"#2dd4bf\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-75\">ttd-toolbox 分享台</tspan><tspan x=\"0\" y=\"-59\">账 (share_ledger)</tspan><tspan x=\"0\" y=\"-43\">触发前快照源目录</tspan><tspan x=\"0\" y=\"-27\">+ 识别违规/失效/未</tspan><tspan x=\"0\" y=\"-11\">识别真失败</tspan><tspan x=\"0\" y=\"5\">（删新留旧不算失</tspan><tspan x=\"0\" y=\"21\">败）90 天留档 + 日</tspan><tspan x=\"0\" y=\"37\">报</tspan><tspan x=\"0\" y=\"53\">回传 MpTtdLink 快</tspan><tspan x=\"0\" y=\"69\">捷配置（违规且库</tspan><tspan x=\"0\" y=\"85\">里缺失标红）</tspan></text></g></g></svg>"},{"title":"图 4｜MP 原生 PT 并行链路、双源真伪判定 & 异常自愈回收闭环","desc":"PT 与 115 两条通道双向互通（PT 入库反向防重阻止 Re0 付费重转）；双源须验两个不同版本实文件同时真实存在；下载中断、整理失败、失败 3 次或 2h 待定超时（SAP 3h 孤儿兜底、48h 整理失败回收）都有自动化回收，绝不永久卡死。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" id=\"arch3\" class=\"mermaid mermaid-flowchart\" viewBox=\"0 0 1262 1528\" width=\"100%\" role=\"img\" aria-roledescription=\"flowchart\" data-mermaid-version=\"13.0.0\" style=\"max-width:1262px;--_ff:var(--mermaid-fontFamily,-apple-system, &quot;PingFang SC&quot;, &quot;Microsoft YaHei&quot;, sans-serif);--_fs:var(--mermaid-fontSize,14px);--_mb:var(--mermaid-mainBkg,#23254a);--_nb:var(--mermaid-nodeBorder,#8a8ff5);--_nt:var(--mermaid-nodeTextColor,#e8e9f7);--_sw:var(--mermaid-strokeWidth,2px);--_l:var(--mermaid-lineColor,#e8e9f7);--_ah:var(--mermaid-arrowheadColor,var(--_l));--_ds:var(--mermaid-dropShadow,drop-shadow(4px 4px 0 rgb(255 255 255 / 0.06)));--_cb:var(--mermaid-clusterBkg,#1e1a2e);--_cs:var(--mermaid-clusterBorder,#bdbccc);--_cw:var(--mermaid-clusterStrokeWidth,1px);--_tc:var(--mermaid-titleColor,#e8e9f7);--_feb:var(--mermaid-flowchartEdgeLabelBackground,var(--_el));--_el:var(--mermaid-edgeLabelBackground,var(--_bg));--_bg:var(--mermaid-background,#13141f);--_fel:var(--mermaid-flowchartEdgeLabelColor,color(from color(from var(--_feb) srgb-linear clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.143665)*1e9,1) clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.175)*1e9,1) 0 / 1) srgb calc(0.909804 + 0.090196*r + -1*g) calc(0.913725 + 0.086275*r + -1*g) calc(0.968627 + 0.031373*r + -1*g)))\" font-family=\"var(--_ff)\" font-size=\"var(--_fs)\"><g class=\"clusters\"><g class=\"cluster\" data-id=\"PT_FLOW\" data-ast=\"s:PT_FLOW\" data-color-id=\"color-0\"><rect x=\"8\" y=\"8\" width=\"521.6\" height=\"1511.68\" fill=\"var(--_cb)\" stroke=\"#e879f9\" stroke-width=\"var(--_cw)\" filter=\"var(--_ds)\"/><text class=\"cluster-label\" fill=\"var(--_tc)\" x=\"268.8\" y=\"29\" text-anchor=\"middle\">分支 A：MP 原生 PT 并行链路与双向防重</text></g><g class=\"cluster\" data-id=\"HEAL\" data-ast=\"s:HEAL\" data-color-id=\"color-1\"><rect x=\"579.6\" y=\"449.59\" width=\"674\" height=\"628.5\" fill=\"var(--_cb)\" stroke=\"#2dd4bf\" stroke-width=\"var(--_cw)\" filter=\"var(--_ds)\"/><text class=\"cluster-label\" fill=\"var(--_tc)\" x=\"916.6\" y=\"470.59\" text-anchor=\"middle\">分支 B：异常回收与防死锁自愈闭环</text></g></g><g class=\"edgePaths\" fill=\"none\" stroke=\"var(--_l)\" stroke-width=\"var(--_sw)\" stroke-linecap=\"round\"><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_P0_P1_0\" data-ast=\"e:P0&gt;P1\"><path d=\"M214,112L214,149.91\" fill=\"none\"/><path class=\"marker\" d=\"M214,159.41L207.61,148.91L220.39,148.91Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_P1_P_NO_0\" data-ast=\"e:P1&gt;P_NO\"><path d=\"M184.35,364.53L184.35,407.18A5,5 0 0,1 179.35,412.18L118,412.18A5,5 0 0,0 113,417.18L113,501.18\" fill=\"none\"/><path class=\"marker\" d=\"M113,510.68L106.61,500.18L119.39,500.18Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_P1_P2_0\" data-ast=\"e:P1&gt;P2\"><path d=\"M243.65,364.53L243.65,407.18A5,5 0 0,0 248.65,412.18L310,412.18A5,5 0 0,1 315,417.18L315,469.18\" fill=\"none\"/><path class=\"marker\" d=\"M315,478.68L308.61,468.18L321.39,468.18Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_P2_P3_0\" data-ast=\"e:P2&gt;P3\"><path d=\"M315,602.68L315,640.59\" fill=\"none\"/><path class=\"marker\" d=\"M315,650.09L308.61,639.59L321.39,639.59Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_P3_P4_0\" data-ast=\"e:P3&gt;P4\"><path d=\"M300.4,820.08L300.4,847.68A5,5 0 0,1 295.4,852.68L219,852.68A5,5 0 0,0 214,857.68L214,925.68\" fill=\"none\"/><path class=\"marker\" d=\"M214,935.18L207.61,924.68L220.39,924.68Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_P4_DUAL_0\" data-ast=\"e:P4&gt;DUAL\"><path d=\"M214,1075.18L214,1113.09\" fill=\"none\"/><path class=\"marker\" d=\"M214,1122.59L207.61,1112.09L220.39,1112.09Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_DUAL_D_NO_0\" data-ast=\"e:DUAL&gt;D_NO\"><path d=\"M185,1326.18L185,1368.18A5,5 0 0,1 180,1373.18L118,1373.18A5,5 0 0,0 113,1378.18L113,1430.18\" fill=\"none\"/><path class=\"marker\" d=\"M113,1439.68L106.61,1429.18L119.39,1429.18Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_DUAL_D_YES_0\" data-ast=\"e:DUAL&gt;D_YES\"><path d=\"M243,1326.18L243,1368.18A5,5 0 0,0 248,1373.18L310,1373.18A5,5 0 0,1 315,1378.18L315,1430.18\" fill=\"none\"/><path class=\"marker\" d=\"M315,1439.68L308.61,1429.18L321.39,1429.18Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_P3_P_FAIL_0\" data-ast=\"e:P3&gt;P_FAIL\"><path d=\"M329.6,820.08L329.6,847.68A5,5 0 0,0 334.6,852.68L411,852.68A5,5 0 0,1 416,857.68L416,949.68\" fill=\"none\"/><path class=\"marker\" d=\"M416,959.18L409.61,948.68L422.39,948.68Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_H1_H1A_0\" data-ast=\"e:H1&gt;H1A\"><path d=\"M675.6,569.59L675.6,661.09\" fill=\"none\"/><path class=\"marker\" d=\"M675.6,670.59L669.21,660.09L681.99,660.09Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_H2_H2A_0\" data-ast=\"e:H2&gt;H2A\"><path d=\"M916.6,569.59L916.6,607.5\" fill=\"none\"/><path class=\"marker\" d=\"M916.6,617L910.21,606.5L922.99,606.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_H2A_H2_SAFE_0\" data-ast=\"e:H2A&gt;H2_SAFE\"><path d=\"M887.6,820.59L887.6,862.59A5,5 0 0,1 882.6,867.59L820.6,867.59A5,5 0 0,0 815.6,872.59L815.6,924.59\" fill=\"none\"/><path class=\"marker\" d=\"M815.6,934.09L809.21,923.59L821.99,923.59Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_H2A_H2_DO_0\" data-ast=\"e:H2A&gt;H2_DO\"><path d=\"M945.6,820.59L945.6,862.59A5,5 0 0,0 950.6,867.59L1012.6,867.59A5,5 0 0,1 1017.6,872.59L1017.6,924.59\" fill=\"none\"/><path class=\"marker\" d=\"M1017.6,934.09L1011.21,923.59L1023.99,923.59Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_H3_H3A_0\" data-ast=\"e:H3&gt;H3A\"><path d=\"M1157.6,569.59L1157.6,677.09\" fill=\"none\"/><path class=\"marker\" d=\"M1157.6,686.59L1151.21,676.09L1163.99,676.09Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g></g><g class=\"edgeLabels\"><g class=\"edgeLabel\" data-id=\"L_P1_P_NO_0\"><rect x=\"63\" y=\"430.18\" width=\"100\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"113\" y=\"447.18\" text-anchor=\"middle\">冲突或已暂停</text></g><g class=\"edgeLabel\" data-id=\"L_P1_P2_0\"><rect x=\"293\" y=\"430.18\" width=\"44\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"315\" y=\"447.18\" text-anchor=\"middle\">放行</text></g><g class=\"edgeLabel\" data-id=\"L_P3_P4_0\"><rect x=\"150.24\" y=\"870.68\" width=\"127.52\" height=\"40\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"214\" y=\"887.68\">整理完成</tspan><tspan x=\"214\" y=\"903.68\">TransferComplete</tspan></text></g><g class=\"edgeLabel\" data-id=\"L_DUAL_D_NO_0\"><rect x=\"28\" y=\"1391.18\" width=\"170\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"113\" y=\"1408.18\" text-anchor=\"middle\">实文件已删或同文件演进</text></g><g class=\"edgeLabel\" data-id=\"L_DUAL_D_YES_0\"><rect x=\"251\" y=\"1391.18\" width=\"128\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"315\" y=\"1408.18\" text-anchor=\"middle\">两实文件确实并存</text></g><g class=\"edgeLabel\" data-id=\"L_P3_P_FAIL_0\"><rect x=\"322.4\" y=\"870.68\" width=\"187.2\" height=\"40\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"416\" y=\"887.68\">TransferFailed /</tspan><tspan x=\"416\" y=\"903.68\">DownloadDeleted / qB 删种</tspan></text></g><g class=\"edgeLabel\" data-id=\"L_H2A_H2_SAFE_0\"><rect x=\"744.6\" y=\"885.59\" width=\"142\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"815.6\" y=\"902.59\" text-anchor=\"middle\">已入库（误报失败）</text></g><g class=\"edgeLabel\" data-id=\"L_H2A_H2_DO_0\"><rect x=\"974.6\" y=\"885.59\" width=\"86\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"1017.6\" y=\"902.59\" text-anchor=\"middle\">确认未入库</text></g></g><g class=\"nodes\" fill=\"var(--_nt)\"><g class=\"node default mp\" data-id=\"P0\" data-ast=\"n:P0\" transform=\"translate(214,76)\"><rect x=\"-76\" y=\"-36\" width=\"152\" height=\"72\" fill=\"#1d4ed8\" stroke=\"#60a5fa\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-11\">【接 图 2】MP 站</tspan><tspan x=\"0\" y=\"5\">点搜索命中 PT 种</tspan><tspan x=\"0\" y=\"21\">子</tspan></text></g><g class=\"node default guard\" data-id=\"P1\" data-ast=\"n:P1\" transform=\"translate(214,278.09)\"><path d=\"M-2.83,-113.26Q0,-116.09 2.83,-113.26L113.26,-2.83Q116.09,0 113.26,2.83L2.83,113.26Q0,116.09 -2.83,113.26L-113.26,2.83Q-116.09,0 -113.26,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">统一网关拦截</tspan><tspan x=\"0\" y=\"-11\">ResourceDownload</tspan><tspan x=\"0\" y=\"5\">(priority=100)</tspan><tspan x=\"0\" y=\"21\">检查探源锁 / 认领</tspan><tspan x=\"0\" y=\"37\">账本 / 暂停态(S)</tspan></text></g><g class=\"node default warn\" data-id=\"P_NO\" data-ast=\"n:P_NO\" transform=\"translate(113,542.68)\"><rect x=\"-76\" y=\"-28\" width=\"152\" height=\"56\" fill=\"#be123c\" stroke=\"#fda4af\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">拦截取消 PT 下载</tspan><tspan x=\"0\" y=\"13\">防止与 115 撞车</tspan></text></g><g class=\"node default mp\" data-id=\"P2\" data-ast=\"n:P2\" transform=\"translate(315,542.68)\"><rect x=\"-76\" y=\"-60\" width=\"152\" height=\"120\" fill=\"#1d4ed8\" stroke=\"#60a5fa\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-35\">DownloadAdded</tspan><tspan x=\"0\" y=\"-19\">事件</tspan><tspan x=\"0\" y=\"-3\">实时刷新快照显示</tspan><tspan x=\"0\" y=\"13\">「下载中」</tspan><tspan x=\"0\" y=\"29\">+ 每 30s 核对 qB</tspan><tspan x=\"0\" y=\"45\">下载中种子</tspan></text></g><g class=\"node default guard\" data-id=\"P3\" data-ast=\"n:P3\" transform=\"translate(315,743.68)\"><path d=\"M-2.83,-88.17Q0,-91 2.83,-88.17L88.17,-2.83Q91,0 88.17,2.83L2.83,88.17Q0,91 -2.83,88.17L-88.17,2.83Q-91,0 -88.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">下载与 MP 本地整</tspan><tspan x=\"0\" y=\"13\">理结果</tspan></text></g><g class=\"node default emby\" data-id=\"P4\" data-ast=\"n:P4\" transform=\"translate(214,1007.18)\"><rect x=\"-76\" y=\"-68\" width=\"152\" height=\"136\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-43\">立即写入账本</tspan><tspan x=\"0\" y=\"-27\">mp_download 事实</tspan><tspan x=\"0\" y=\"-11\">反向防重：后续自</tspan><tspan x=\"0\" y=\"5\">动补全与 Re0 门控</tspan><tspan x=\"0\" y=\"21\">现查 MP 已有画</tspan><tspan x=\"0\" y=\"37\">质，不优于则不付</tspan><tspan x=\"0\" y=\"53\">费解锁</tspan></text></g><g class=\"node default guard\" data-id=\"DUAL\" data-ast=\"n:DUAL\" transform=\"translate(214,1240.18)\"><path d=\"M-2.83,-112.17Q0,-115 2.83,-112.17L112.17,-2.83Q115,0 112.17,2.83L2.83,112.17Q0,115 -2.83,112.17L-112.17,2.83Q-115,0 -112.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">真双源核验</tspan><tspan x=\"0\" y=\"-11\">115 与本地是否同</tspan><tspan x=\"0\" y=\"5\">时存在</tspan><tspan x=\"0\" y=\"21\">两个不同版本的实</tspan><tspan x=\"0\" y=\"37\">文件？</tspan></text></g><g class=\"node default link\" data-id=\"D_NO\" data-ast=\"n:D_NO\" transform=\"translate(113,1471.68)\"><rect x=\"-76\" y=\"-28\" width=\"152\" height=\"56\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">不标双源，按单一</tspan><tspan x=\"0\" y=\"13\">最终版本展示</tspan></text></g><g class=\"node default link\" data-id=\"D_YES\" data-ast=\"n:D_YES\" transform=\"translate(315,1471.68)\"><rect x=\"-76\" y=\"-28\" width=\"152\" height=\"56\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">转存记录中性标注</tspan><tspan x=\"0\" y=\"13\">「·双源」</tspan></text></g><g class=\"node default warn\" data-id=\"P_FAIL\" data-ast=\"n:P_FAIL\" transform=\"translate(416,1007.18)\"><rect x=\"-76\" y=\"-44\" width=\"152\" height=\"88\" fill=\"#be123c\" stroke=\"#fda4af\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">实时刷新快照重算</tspan><tspan x=\"0\" y=\"-3\">状态</tspan><tspan x=\"0\" y=\"13\">标记「下载失败 /</tspan><tspan x=\"0\" y=\"29\">整理失败」</tspan></text></g><g class=\"node default warn\" data-id=\"H1\" data-ast=\"n:H1\" transform=\"translate(675.6,525.59)\"><rect x=\"-76\" y=\"-44\" width=\"152\" height=\"88\" fill=\"#be123c\" stroke=\"#fda4af\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">【接 图 3】转存待</tspan><tspan x=\"0\" y=\"-3\">定超时</tspan><tspan x=\"0\" y=\"13\">2 小时无整理成功</tspan><tspan x=\"0\" y=\"29\">记录</tspan></text></g><g class=\"node default link\" data-id=\"H1A\" data-ast=\"n:H1A\" transform=\"translate(675.6,734.59)\"><rect x=\"-76\" y=\"-60\" width=\"152\" height=\"120\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-35\">解除</tspan><tspan x=\"0\" y=\"-19\">transfer_pending</tspan><tspan x=\"0\" y=\"-3\">释放已写 note 与优</tspan><tspan x=\"0\" y=\"13\">先级基线</tspan><tspan x=\"0\" y=\"29\">回退缺集池重补 +</tspan><tspan x=\"0\" y=\"45\">推超时告警</tspan></text></g><g class=\"node default warn\" data-id=\"H2\" data-ast=\"n:H2\" transform=\"translate(916.6,533.59)\"><rect x=\"-94.99\" y=\"-36\" width=\"189.99\" height=\"72\" fill=\"#be123c\" stroke=\"#fda4af\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-11\">【接 图 3】近 48h</tspan><tspan x=\"0\" y=\"5\">115 整理失败</tspan><tspan x=\"0\" y=\"21\">_reclaim_failed_episodes</tspan></text></g><g class=\"node default guard\" data-id=\"H2A\" data-ast=\"n:H2A\" transform=\"translate(916.6,734.59)\"><path d=\"M-2.83,-112.17Q0,-115 2.83,-112.17L112.17,-2.83Q115,0 112.17,2.83L2.83,112.17Q0,115 -2.83,112.17L-112.17,2.83Q-115,0 -112.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">双重安全核验：</tspan><tspan x=\"0\" y=\"-11\">不在</tspan><tspan x=\"0\" y=\"5\">_ttd_organized</tspan><tspan x=\"0\" y=\"21\">且 Emby 台账</tspan><tspan x=\"0\" y=\"37\">in_emby=False？</tspan></text></g><g class=\"node default emby\" data-id=\"H2_SAFE\" data-ast=\"n:H2_SAFE\" transform=\"translate(815.6,958.09)\"><rect x=\"-76\" y=\"-20\" width=\"152\" height=\"40\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" x=\"0\" y=\"5\" text-anchor=\"middle\">保护不回收，跳过</text></g><g class=\"node default link\" data-id=\"H2_DO\" data-ast=\"n:H2_DO\" transform=\"translate(1017.6,998.09)\"><rect x=\"-76\" y=\"-60\" width=\"152\" height=\"120\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-35\">清零台账</tspan><tspan x=\"0\" y=\"-19\">transferred</tspan><tspan x=\"0\" y=\"-3\">释放 MP note /</tspan><tspan x=\"0\" y=\"13\">episode_priority</tspan><tspan x=\"0\" y=\"29\">幂等去重记录，重</tspan><tspan x=\"0\" y=\"45\">回缺集池补缺</tspan></text></g><g class=\"node default guard\" data-id=\"H3\" data-ast=\"n:H3\" transform=\"translate(1157.6,525.59)\"><rect x=\"-76\" y=\"-44\" width=\"152\" height=\"88\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">SAP 3 小时孤儿待</tspan><tspan x=\"0\" y=\"-3\">定兜底</tspan><tspan x=\"0\" y=\"13\">（防 MpTtdLink 崩</tspan><tspan x=\"0\" y=\"29\">溃丢事件）</tspan></text></g><g class=\"node default emby\" data-id=\"H3A\" data-ast=\"n:H3A\" transform=\"translate(1157.6,734.59)\"><rect x=\"-76\" y=\"-44\" width=\"152\" height=\"88\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">强制清理过期</tspan><tspan x=\"0\" y=\"-3\">transfer_pending</tspan><tspan x=\"0\" y=\"13\">自动恢复订阅状</tspan><tspan x=\"0\" y=\"29\">态，防永久卡 P 态</tspan></text></g></g></svg>"},{"title":"图 5｜Emby Webhook 真入库通知 → 电影/剧集双线回写 → 完结与 SAP 守卫仲裁","desc":"以 Emby 真正扫到并回调 Webhook 作为「真入库整合通知」出口；确认回写覆盖电影/剧集全路径（首次直转、老连载剧新集、洗版电影、频道监控），按实文件画质定档，最后结合 SAP 守卫完成完结或洗版仲裁。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" id=\"arch4\" class=\"mermaid mermaid-flowchart\" viewBox=\"0 0 924 1706\" width=\"100%\" role=\"img\" aria-roledescription=\"flowchart\" data-mermaid-version=\"13.0.0\" style=\"max-width:924px;--_ff:var(--mermaid-fontFamily,-apple-system, &quot;PingFang SC&quot;, &quot;Microsoft YaHei&quot;, sans-serif);--_fs:var(--mermaid-fontSize,14px);--_mb:var(--mermaid-mainBkg,#23254a);--_nb:var(--mermaid-nodeBorder,#8a8ff5);--_nt:var(--mermaid-nodeTextColor,#e8e9f7);--_sw:var(--mermaid-strokeWidth,2px);--_l:var(--mermaid-lineColor,#e8e9f7);--_ah:var(--mermaid-arrowheadColor,var(--_l));--_ds:var(--mermaid-dropShadow,drop-shadow(4px 4px 0 rgb(255 255 255 / 0.06)));--_cb:var(--mermaid-clusterBkg,#1e1a2e);--_cs:var(--mermaid-clusterBorder,#bdbccc);--_cw:var(--mermaid-clusterStrokeWidth,1px);--_tc:var(--mermaid-titleColor,#e8e9f7);--_feb:var(--mermaid-flowchartEdgeLabelBackground,var(--_el));--_el:var(--mermaid-edgeLabelBackground,var(--_bg));--_bg:var(--mermaid-background,#13141f);--_fel:var(--mermaid-flowchartEdgeLabelColor,color(from color(from var(--_feb) srgb-linear clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.143665)*1e9,1) clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.175)*1e9,1) 0 / 1) srgb calc(0.909804 + 0.090196*r + -1*g) calc(0.913725 + 0.086275*r + -1*g) calc(0.968627 + 0.031373*r + -1*g)))\" font-family=\"var(--_ff)\" font-size=\"var(--_fs)\"><g class=\"clusters\"><g class=\"cluster\" data-id=\"WEBHOOK\" data-ast=\"s:WEBHOOK\" data-color-id=\"color-0\"><rect x=\"8\" y=\"596.89\" width=\"232.9\" height=\"512\" fill=\"var(--_cb)\" stroke=\"#e879f9\" stroke-width=\"var(--_cw)\" filter=\"var(--_ds)\"/><text class=\"cluster-label\" fill=\"var(--_tc)\" x=\"124.45\" y=\"617.89\" text-anchor=\"middle\">通道 A：Emby 真入库整合通知</text></g><g class=\"cluster\" data-id=\"WRITEBACK\" data-ast=\"s:WRITEBACK\" data-color-id=\"color-1\"><rect x=\"290.9\" y=\"8\" width=\"624.64\" height=\"1689.79\" fill=\"var(--_cb)\" stroke=\"#2dd4bf\" stroke-width=\"var(--_cw)\" filter=\"var(--_ds)\"/><text class=\"cluster-label\" fill=\"var(--_tc)\" x=\"603.22\" y=\"29\" text-anchor=\"middle\">通道 B：电影 / 剧集双线确认回写与完结仲裁</text></g></g><g class=\"edgePaths\" fill=\"none\" stroke=\"var(--_l)\" stroke-width=\"var(--_sw)\" stroke-linecap=\"round\"><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_W0_W1_0\" data-ast=\"e:W0&gt;W1\"><path d=\"M124.45,732.89L124.45,769.39\" fill=\"none\"/><path class=\"marker\" d=\"M124.45,778.89L118.06,768.39L130.84,768.39Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_W1_W2_0\" data-ast=\"e:W1&gt;W2\"><path d=\"M124.45,918.89L124.45,955.39\" fill=\"none\"/><path class=\"marker\" d=\"M124.45,964.89L118.06,954.39L130.84,954.39Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_S_K_0\" data-ast=\"e:S&gt;K\"><path d=\"M494.47,128L494.47,165.91\" fill=\"none\"/><path class=\"marker\" d=\"M494.47,175.41L488.08,164.91L500.86,164.91Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_K_M1_0\" data-ast=\"e:K&gt;M1\"><path d=\"M484.67,334.2L484.67,357A5,5 0 0,1 479.67,362L398.47,362A5,5 0 0,0 393.47,367L393.47,443\" fill=\"none\"/><path class=\"marker\" d=\"M393.47,452.5L387.08,442L399.86,442Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_M1_M2_0\" data-ast=\"e:M1&gt;M2\"><path d=\"M393.47,560.5L393.47,629\" fill=\"none\"/><path class=\"marker\" d=\"M393.47,638.5L387.08,628L399.86,628Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_K_T1_0\" data-ast=\"e:K&gt;T1\"><path d=\"M504.27,334.2L504.27,357A5,5 0 0,0 509.27,362L590.47,362A5,5 0 0,1 595.47,367L595.47,419\" fill=\"none\"/><path class=\"marker\" d=\"M595.47,428.5L589.08,418L601.86,418Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_T1_T2_0\" data-ast=\"e:T1&gt;T2\"><path d=\"M595.47,584.5L595.47,621\" fill=\"none\"/><path class=\"marker\" d=\"M595.47,630.5L589.08,620L601.86,620Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_M2_C1_0\" data-ast=\"e:M2&gt;C1\"><path d=\"M393.47,762.5L393.47,790.5A5,5 0 0,0 398.47,795.5L465.47,795.5A5,5 0 0,1 470.47,800.5L470.47,807\" fill=\"none\"/><path class=\"marker\" d=\"M470.47,816.5L464.08,806L476.86,806Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_T2_C1_0\" data-ast=\"e:T2&gt;C1\"><path d=\"M595.47,770.5L595.47,790.5A5,5 0 0,1 590.47,795.5L523.47,795.5A5,5 0 0,0 518.47,800.5L518.47,807\" fill=\"none\"/><path class=\"marker\" d=\"M518.47,816.5L512.08,806L524.86,806Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_C1_C2_0\" data-ast=\"e:C1&gt;C2\"><path d=\"M494.47,924.5L494.47,962.41\" fill=\"none\"/><path class=\"marker\" d=\"M494.47,971.91L488.08,961.41L500.86,961.41Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_C2_WASH_0\" data-ast=\"e:C2&gt;WASH\"><path d=\"M475.07,1153.1L475.07,1185.5A5,5 0 0,1 470.07,1190.5L391.9,1190.5A5,5 0 0,0 386.9,1195.5L386.9,1315.64\" fill=\"none\"/><path class=\"marker\" d=\"M386.9,1325.14L380.51,1314.64L393.29,1314.64Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_C2_C3_0\" data-ast=\"e:C2&gt;C3\"><path d=\"M513.87,1153.1L513.87,1185.5A5,5 0 0,0 518.87,1190.5L628.05,1190.5A5,5 0 0,1 633.05,1195.5L633.05,1248.91\" fill=\"none\"/><path class=\"marker\" d=\"M633.05,1258.41L626.66,1247.91L639.44,1247.91Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_C3_VETO_0\" data-ast=\"e:C3&gt;VETO\"><path d=\"M600.96,1469.2L600.96,1514.29A5,5 0 0,1 595.96,1519.29L420.55,1519.29A5,5 0 0,0 415.55,1524.29L415.55,1576.29\" fill=\"none\"/><path class=\"marker\" d=\"M415.55,1585.79L409.16,1575.29L421.94,1575.29Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_C3_DONE1_0\" data-ast=\"e:C3&gt;DONE1\"><path d=\"M617.55,1485.79L617.55,1576.29\" fill=\"none\"/><path class=\"marker\" d=\"M617.55,1585.79L611.16,1575.29L623.94,1575.29Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_C3_DONE2_0\" data-ast=\"e:C3&gt;DONE2\"><path d=\"M665.13,1469.2L665.13,1514.29A5,5 0 0,0 670.13,1519.29L814.55,1519.29A5,5 0 0,1 819.55,1524.29L819.55,1576.29\" fill=\"none\"/><path class=\"marker\" d=\"M819.55,1585.79L813.16,1575.29L825.94,1575.29Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g></g><g class=\"edgeLabels\"><g class=\"edgeLabel\" data-id=\"L_K_M1_0\"><rect x=\"357.48\" y=\"380\" width=\"72\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"393.47\" y=\"397\" text-anchor=\"middle\">电影订阅</text></g><g class=\"edgeLabel\" data-id=\"L_K_T1_0\"><rect x=\"552.48\" y=\"380\" width=\"86\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"595.47\" y=\"397\" text-anchor=\"middle\">电视剧订阅</text></g><g class=\"edgeLabel\" data-id=\"L_C2_WASH_0\"><rect x=\"322.9\" y=\"1208.5\" width=\"128\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"386.9\" y=\"1225.5\" text-anchor=\"middle\">有更好且开启洗版</text></g><g class=\"edgeLabel\" data-id=\"L_C2_C3_0\"><rect x=\"570.21\" y=\"1208.5\" width=\"125.67\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"633.05\" y=\"1225.5\" text-anchor=\"middle\">无更好 / 已达顶档</text></g><g class=\"edgeLabel\" data-id=\"L_C3_VETO_0\"><rect x=\"344.55\" y=\"1537.29\" width=\"142\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"415.55\" y=\"1554.29\" text-anchor=\"middle\">剧集仍在连载未播完</text></g><g class=\"edgeLabel\" data-id=\"L_C3_DONE1_0\"><rect x=\"553.55\" y=\"1537.29\" width=\"128\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"617.55\" y=\"1554.29\" text-anchor=\"middle\">未开洗版且已播完</text></g><g class=\"edgeLabel\" data-id=\"L_C3_DONE2_0\"><rect x=\"748.55\" y=\"1537.29\" width=\"142\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"819.55\" y=\"1554.29\" text-anchor=\"middle\">已开洗版且已达顶档</text></g></g><g class=\"nodes\" fill=\"var(--_nt)\"><g class=\"node default emby\" data-id=\"W0\" data-ast=\"n:W0\" transform=\"translate(124.45,680.89)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">【接 图 3】Emby</tspan><tspan x=\"0\" y=\"-11\">扫到新实文件</tspan><tspan x=\"0\" y=\"5\">回调 Webhook</tspan><tspan x=\"0\" y=\"21\">(library.new /</tspan><tspan x=\"0\" y=\"37\">ItemAdded)</tspan></text></g><g class=\"node default link\" data-id=\"W1\" data-ast=\"n:W1\" transform=\"translate(124.45,850.89)\"><rect x=\"-76\" y=\"-68\" width=\"152\" height=\"136\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-43\">结合 30 天来源快</tspan><tspan x=\"0\" y=\"-27\">照与洗版证据</tspan><tspan x=\"0\" y=\"-11\">识别真实来源（观</tspan><tspan x=\"0\" y=\"5\">影/SeedHub/115频</tspan><tspan x=\"0\" y=\"21\">道/Re0/MP）</tspan><tspan x=\"0\" y=\"37\">区分「新入库」vs</tspan><tspan x=\"0\" y=\"53\">「洗版完成」</tspan></text></g><g class=\"node default emby\" data-id=\"W2\" data-ast=\"n:W2\" transform=\"translate(124.45,1028.89)\"><rect x=\"-76\" y=\"-60\" width=\"152\" height=\"120\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-35\">推送整合通知（</tspan><tspan x=\"0\" y=\"-19\">Telegram /</tspan><tspan x=\"0\" y=\"-3\">AppPush）</tspan><tspan x=\"0\" y=\"13\">含片名、画质、大</tspan><tspan x=\"0\" y=\"29\">小、评分、来源与</tspan><tspan x=\"0\" y=\"45\">剧情</tspan></text></g><g class=\"node default link\" data-id=\"S\" data-ast=\"n:S\" transform=\"translate(494.47,84)\"><rect x=\"-80.58\" y=\"-44\" width=\"161.17\" height=\"88\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">【接 图 3】整理成</tspan><tspan x=\"0\" y=\"-3\">功即时唤醒</tspan><tspan x=\"0\" y=\"13\">或定时确认回写</tspan><tspan x=\"0\" y=\"29\">_confirm_transferred</tspan></text></g><g class=\"node default guard\" data-id=\"K\" data-ast=\"n:K\" transform=\"translate(494.47,261)\"><path d=\"M-2.83,-80.17Q0,-83 2.83,-80.17L80.17,-2.83Q83,0 80.17,2.83L2.83,80.17Q0,83 -2.83,80.17L-80.17,2.83Q-83,0 -80.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" x=\"0\" y=\"5\" text-anchor=\"middle\">区分媒体类型</text></g><g class=\"node default emby\" data-id=\"M1\" data-ast=\"n:M1\" transform=\"translate(393.47,508.5)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">比对 TTD 候选与整</tspan><tspan x=\"0\" y=\"-11\">理/Emby 实文件</tspan><tspan x=\"0\" y=\"5\">无候选走直转兜</tspan><tspan x=\"0\" y=\"21\">底；有旧候选且实</tspan><tspan x=\"0\" y=\"37\">文件更高自动覆盖</tspan></text></g><g class=\"node default mp\" data-id=\"M2\" data-ast=\"n:M2\" transform=\"translate(393.47,702.5)\"><rect x=\"-76\" y=\"-60\" width=\"152\" height=\"120\" fill=\"#1d4ed8\" stroke=\"#60a5fa\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-35\">回写 MP：note=[1]</tspan><tspan x=\"0\" y=\"-19\">+ last_update +</tspan><tspan x=\"0\" y=\"-3\">current_priority</tspan><tspan x=\"0\" y=\"13\">补写 MP 原生下载</tspan><tspan x=\"0\" y=\"29\">历史</tspan><tspan x=\"0\" y=\"45\">(downloader=TTD)</tspan></text></g><g class=\"node default emby\" data-id=\"T1\" data-ast=\"n:T1\" transform=\"translate(595.47,508.5)\"><rect x=\"-76\" y=\"-76\" width=\"152\" height=\"152\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-51\">查询 Emby 在库集</tspan><tspan x=\"0\" y=\"-35\">数（容错初始化防</tspan><tspan x=\"0\" y=\"-19\">离线异常）</tspan><tspan x=\"0\" y=\"-3\">按整理记录/实文件</tspan><tspan x=\"0\" y=\"13\">名画质定档</tspan><tspan x=\"0\" y=\"29\">分档位仅向目标范</tspan><tspan x=\"0\" y=\"45\">围 start..total 执行</tspan><tspan x=\"0\" y=\"61\">backfill</tspan></text></g><g class=\"node default mp\" data-id=\"T2\" data-ast=\"n:T2\" transform=\"translate(595.47,702.5)\"><rect x=\"-76\" y=\"-68\" width=\"152\" height=\"136\" fill=\"#1d4ed8\" stroke=\"#60a5fa\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-43\">逐集求差集合并直</tspan><tspan x=\"0\" y=\"-27\">转入库集与候选表</tspan><tspan x=\"0\" y=\"-11\">写 note、有新集刷</tspan><tspan x=\"0\" y=\"5\">新 last_update</tspan><tspan x=\"0\" y=\"21\">补写 MP 原生下载</tspan><tspan x=\"0\" y=\"37\">历史</tspan><tspan x=\"0\" y=\"53\">(downloader=TTD)</tspan></text></g><g class=\"node default link\" data-id=\"C1\" data-ast=\"n:C1\" transform=\"translate(494.47,872.5)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">重读最新 MP 订阅</tspan><tspan x=\"0\" y=\"-11\">状态</tspan><tspan x=\"0\" y=\"5\">解除待定视作恢复</tspan><tspan x=\"0\" y=\"21\">R，按最新逐集档</tspan><tspan x=\"0\" y=\"37\">位事实判定</tspan></text></g><g class=\"node default guard\" data-id=\"C2\" data-ast=\"n:C2\" transform=\"translate(494.47,1073.5)\"><path d=\"M-2.83,-96.17Q0,-99 2.83,-96.17L96.17,-2.83Q99,0 96.17,2.83L2.83,96.17Q0,99 -2.83,96.17L-96.17,2.83Q-99,0 -96.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-11\">MP 站点比对</tspan><tspan x=\"0\" y=\"5\">有无严格更高画质</tspan><tspan x=\"0\" y=\"21\">且有做种资源？</tspan></text></g><g class=\"node default mp\" data-id=\"WASH\" data-ast=\"n:WASH\" transform=\"translate(386.9,1381.14)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#1d4ed8\" stroke=\"#60a5fa\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">保持 R 态</tspan><tspan x=\"0\" y=\"-11\">触发 MP 重搜或等</tspan><tspan x=\"0\" y=\"5\">待洗版</tspan><tspan x=\"0\" y=\"21\">【转 图 6：智能洗</tspan><tspan x=\"0\" y=\"37\">版流程】</tspan></text></g><g class=\"node default guard\" data-id=\"C3\" data-ast=\"n:C3\" transform=\"translate(633.05,1381.14)\"><path d=\"M-2.83,-117.32Q0,-120.14 2.83,-117.32L117.32,-2.83Q120.14,0 117.32,2.83L2.83,117.32Q0,120.14 -2.83,117.32L-117.32,2.83Q-120.14,0 -117.32,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">SubscribeAssistantPlus</tspan><tspan x=\"0\" y=\"-3\">(SAP)</tspan><tspan x=\"0\" y=\"13\">完结与洗版守卫仲</tspan><tspan x=\"0\" y=\"29\">裁</tspan></text></g><g class=\"node default guard\" data-id=\"VETO\" data-ast=\"n:VETO\" transform=\"translate(415.55,1633.79)\"><rect x=\"-76\" y=\"-44\" width=\"152\" height=\"88\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">SAP 完结否决</tspan><tspan x=\"0\" y=\"-3\">(guard_veto)</tspan><tspan x=\"0\" y=\"13\">阻止提前完结，继</tspan><tspan x=\"0\" y=\"29\">续追更</tspan></text></g><g class=\"node default emby\" data-id=\"DONE1\" data-ast=\"n:DONE1\" transform=\"translate(617.55,1633.79)\"><rect x=\"-76\" y=\"-44\" width=\"152\" height=\"88\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">标记 MP 订阅完成</tspan><tspan x=\"0\" y=\"-3\">→ 移入订阅历史</tspan><tspan x=\"0\" y=\"13\">【转 图 7：完结逆</tspan><tspan x=\"0\" y=\"29\">向清理】</tspan></text></g><g class=\"node default guard\" data-id=\"DONE2\" data-ast=\"n:DONE2\" transform=\"translate(819.55,1633.79)\"><rect x=\"-76\" y=\"-44\" width=\"152\" height=\"88\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">进入 SAP 顶档 3</tspan><tspan x=\"0\" y=\"-3\">天洗版保护期</tspan><tspan x=\"0\" y=\"13\">保护期满自动完结</tspan><tspan x=\"0\" y=\"29\">归档【转 图 7】</tspan></text></g></g></svg>"},{"title":"图 6｜智能洗版专项流程（自动扫库 / 排除规则 / 严格升级 / 顶档保护）","desc":"自动扫库遇大任务自动让路暂停，只产候选、人工确认后才执行；严格校验 5 项洗版排除规则与实文件画质（杜绝平级或降级洗版）；选片维度片源→动态范围（HQ 排 10bit 前）→分辨率→高码→单集平均大小；洗版记录分开留档并明确标注洗版集数。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" id=\"arch5\" class=\"mermaid mermaid-flowchart\" viewBox=\"0 0 623 2138\" width=\"100%\" role=\"img\" aria-roledescription=\"flowchart\" data-mermaid-version=\"13.0.0\" style=\"max-width:623px;--_ff:var(--mermaid-fontFamily,-apple-system, &quot;PingFang SC&quot;, &quot;Microsoft YaHei&quot;, sans-serif);--_fs:var(--mermaid-fontSize,14px);--_mb:var(--mermaid-mainBkg,#23254a);--_nb:var(--mermaid-nodeBorder,#8a8ff5);--_nt:var(--mermaid-nodeTextColor,#e8e9f7);--_sw:var(--mermaid-strokeWidth,2px);--_l:var(--mermaid-lineColor,#e8e9f7);--_ah:var(--mermaid-arrowheadColor,var(--_l));--_ds:var(--mermaid-dropShadow,drop-shadow(4px 4px 0 rgb(255 255 255 / 0.06)));--_feb:var(--mermaid-flowchartEdgeLabelBackground,var(--_el));--_el:var(--mermaid-edgeLabelBackground,var(--_bg));--_bg:var(--mermaid-background,#13141f);--_fel:var(--mermaid-flowchartEdgeLabelColor,color(from color(from var(--_feb) srgb-linear clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.143665)*1e9,1) clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.175)*1e9,1) 0 / 1) srgb calc(0.909804 + 0.090196*r + -1*g) calc(0.913725 + 0.086275*r + -1*g) calc(0.968627 + 0.031373*r + -1*g)))\" font-family=\"var(--_ff)\" font-size=\"var(--_fs)\"><g class=\"edgePaths\" fill=\"none\" stroke=\"var(--_l)\" stroke-width=\"var(--_sw)\" stroke-linecap=\"round\"><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_W0_W1_0\" data-ast=\"e:W0&gt;W1\"><path d=\"M185,112L185,149.91\" fill=\"none\"/><path class=\"marker\" d=\"M185,159.41L178.61,148.91L191.39,148.91Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_W1_S1_0\" data-ast=\"e:W1&gt;S1\"><path d=\"M151.2,374.2L151.2,421A5,5 0 0,1 146.2,426L89,426A5,5 0 0,0 84,431L84,531\" fill=\"none\"/><path class=\"marker\" d=\"M84,540.5L77.61,530L90.39,530Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_W1_W2_0\" data-ast=\"e:W1&gt;W2\"><path d=\"M218.8,374.2L218.8,421A5,5 0 0,0 223.8,426L281,426A5,5 0 0,1 286,431L286,483\" fill=\"none\"/><path class=\"marker\" d=\"M286,492.5L279.61,482L292.39,482Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_W2_W3_0\" data-ast=\"e:W2&gt;W3\"><path d=\"M286,648.5L286,686.41\" fill=\"none\"/><path class=\"marker\" d=\"M286,695.91L279.61,685.41L292.39,685.41Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_W3_S2_0\" data-ast=\"e:W3&gt;S2\"><path d=\"M266.6,877.1L266.6,909.5A5,5 0 0,1 261.6,914.5L170.5,914.5A5,5 0 0,0 165.5,919.5L165.5,1058.5\" fill=\"none\"/><path class=\"marker\" d=\"M165.5,1068L159.11,1057.5L171.89,1057.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_W3_W4_0\" data-ast=\"e:W3&gt;W4\"><path d=\"M305.4,877.1L305.4,909.5A5,5 0 0,0 310.4,914.5L401.5,914.5A5,5 0 0,1 406.5,919.5L406.5,972.91\" fill=\"none\"/><path class=\"marker\" d=\"M406.5,982.41L400.11,971.91L412.89,971.91Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_W4_S3_0\" data-ast=\"e:W4&gt;S3\"><path d=\"M377.5,1186L377.5,1228A5,5 0 0,1 372.5,1233L310.5,1233A5,5 0 0,0 305.5,1238L305.5,1656.5\" fill=\"none\"/><path class=\"marker\" d=\"M305.5,1666L299.11,1655.5L311.89,1655.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_W4_WM_0\" data-ast=\"e:W4&gt;WM\"><path d=\"M435.5,1186L435.5,1228A5,5 0 0,0 440.5,1233L494.5,1233A5,5 0 0,1 499.5,1238L499.5,1291.41\" fill=\"none\"/><path class=\"marker\" d=\"M499.5,1300.91L493.11,1290.41L505.89,1290.41Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_WM_S3_0\" data-ast=\"e:WM&gt;S3\"><path d=\"M470.5,1504.5L470.5,1546.5A5,5 0 0,1 465.5,1551.5L349.5,1551.5A5,5 0 0,0 344.5,1556.5L344.5,1656.5\" fill=\"none\"/><path class=\"marker\" d=\"M344.5,1666L338.11,1655.5L350.89,1655.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_WM_W5_0\" data-ast=\"e:WM&gt;W5\"><path d=\"M538.5,1494.5L538.5,1608.5\" fill=\"none\"/><path class=\"marker\" d=\"M538.5,1618L532.11,1607.5L544.89,1607.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_W5_W6_0\" data-ast=\"e:W5&gt;W6\"><path d=\"M538.5,1774L538.5,1810.5\" fill=\"none\"/><path class=\"marker\" d=\"M538.5,1820L532.11,1809.5L544.89,1809.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_W6_W7_0\" data-ast=\"e:W6&gt;W7\"><path d=\"M538.5,1960L538.5,1996.5\" fill=\"none\"/><path class=\"marker\" d=\"M538.5,2006L532.11,1995.5L544.89,1995.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g></g><g class=\"edgeLabels\"><g class=\"edgeLabel\" data-id=\"L_W1_S1_0\"><rect x=\"20\" y=\"444\" width=\"128\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"84\" y=\"461\" text-anchor=\"middle\">不满足或命中排除</text></g><g class=\"edgeLabel\" data-id=\"L_W1_W2_0\"><rect x=\"250\" y=\"444\" width=\"72\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"286\" y=\"461\" text-anchor=\"middle\">允许洗版</text></g><g class=\"edgeLabel\" data-id=\"L_W3_S2_0\"><rect x=\"122.5\" y=\"932.5\" width=\"86\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"165.5\" y=\"949.5\" text-anchor=\"middle\">同级或更低</text></g><g class=\"edgeLabel\" data-id=\"L_W3_W4_0\"><rect x=\"370.5\" y=\"932.5\" width=\"72\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"406.5\" y=\"949.5\" text-anchor=\"middle\">严格更高</text></g><g class=\"edgeLabel\" data-id=\"L_W4_S3_0\"><rect x=\"269.5\" y=\"1406.5\" width=\"72\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"305.5\" y=\"1423.5\" text-anchor=\"middle\">预算不足</text></g><g class=\"edgeLabel\" data-id=\"L_W4_WM_0\"><rect x=\"463.5\" y=\"1251\" width=\"72\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"499.5\" y=\"1268\" text-anchor=\"middle\">预算通过</text></g><g class=\"edgeLabel\" data-id=\"L_WM_S3_0\"><rect x=\"315.5\" y=\"1569.5\" width=\"58\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"344.5\" y=\"1586.5\" text-anchor=\"middle\">未确认</text></g><g class=\"edgeLabel\" data-id=\"L_WM_W5_0\"><rect x=\"509.5\" y=\"1569.5\" width=\"58\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"538.5\" y=\"1586.5\" text-anchor=\"middle\">已确认</text></g></g><g class=\"nodes\" fill=\"var(--_nt)\"><g class=\"node default link\" data-id=\"W0\" data-ast=\"n:W0\" transform=\"translate(185,60)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">触发：自动扫库定</tspan><tspan x=\"0\" y=\"-11\">时任务（遇大任务</tspan><tspan x=\"0\" y=\"5\">自动让路暂停）</tspan><tspan x=\"0\" y=\"21\">只产候选入候选</tspan><tspan x=\"0\" y=\"37\">表，不自动执行</tspan></text></g><g class=\"node default guard\" data-id=\"W1\" data-ast=\"n:W1\" transform=\"translate(185,285)\"><path d=\"M-2.83,-120.17Q0,-123 2.83,-120.17L120.17,-2.83Q123,0 120.17,2.83L2.83,120.17Q0,123 -2.83,120.17L-120.17,2.83Q-123,0 -120.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-35\">洗版资格与排除检</tspan><tspan x=\"0\" y=\"-19\">查</tspan><tspan x=\"0\" y=\"-3\">1. best_version=1</tspan><tspan x=\"0\" y=\"13\">且非暂停 (S)</tspan><tspan x=\"0\" y=\"29\">2. 未命中 5 项洗版</tspan><tspan x=\"0\" y=\"45\">排除规则？</tspan></text></g><g class=\"node default warn\" data-id=\"S1\" data-ast=\"n:S1\" transform=\"translate(84,572.5)\"><rect x=\"-76\" y=\"-28\" width=\"152\" height=\"56\" fill=\"#be123c\" stroke=\"#fda4af\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">跳过洗版，保留当</tspan><tspan x=\"0\" y=\"13\">前版本</tspan></text></g><g class=\"node default emby\" data-id=\"W2\" data-ast=\"n:W2\" transform=\"translate(286,572.5)\"><rect x=\"-76\" y=\"-76\" width=\"152\" height=\"152\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-51\">解析 Emby 实文件</tspan><tspan x=\"0\" y=\"-35\">画质档位</tspan><tspan x=\"0\" y=\"-19\">（整理重命名丢片</tspan><tspan x=\"0\" y=\"-3\">源标签时按 WEB-</tspan><tspan x=\"0\" y=\"13\">DL 垫底防同文件重</tspan><tspan x=\"0\" y=\"29\">洗）</tspan><tspan x=\"0\" y=\"45\">与 TTD 候选画质逐</tspan><tspan x=\"0\" y=\"61\">维对比</tspan></text></g><g class=\"node default guard\" data-id=\"W3\" data-ast=\"n:W3\" transform=\"translate(286,797.5)\"><path d=\"M-2.83,-96.17Q0,-99 2.83,-96.17L96.17,-2.83Q99,0 96.17,2.83L2.83,96.17Q0,99 -2.83,96.17L-96.17,2.83Q-99,0 -96.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-11\">候选画质是否</tspan><tspan x=\"0\" y=\"5\">严格高于 Emby 已</tspan><tspan x=\"0\" y=\"21\">有版本？</tspan></text></g><g class=\"node default warn\" data-id=\"S2\" data-ast=\"n:S2\" transform=\"translate(165.5,1100)\"><rect x=\"-76\" y=\"-28\" width=\"152\" height=\"56\" fill=\"#be123c\" stroke=\"#fda4af\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">跳过，绝不平级/降</tspan><tspan x=\"0\" y=\"13\">级洗版</tspan></text></g><g class=\"node default guard\" data-id=\"W4\" data-ast=\"n:W4\" transform=\"translate(406.5,1100)\"><path d=\"M-2.83,-112.17Q0,-115 2.83,-112.17L112.17,-2.83Q115,0 112.17,2.83L2.83,112.17Q0,115 -2.83,112.17L-112.17,2.83Q-115,0 -112.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">积分预算关口</tspan><tspan x=\"0\" y=\"-11\">0 分免费优先；付</tspan><tspan x=\"0\" y=\"5\">费 &lt;= 单条上限</tspan><tspan x=\"0\" y=\"21\">且当日累计 &lt;= 日</tspan><tspan x=\"0\" y=\"37\">总预算？</tspan></text></g><g class=\"node default warn\" data-id=\"S3\" data-ast=\"n:S3\" transform=\"translate(313.5,1698)\"><rect x=\"-76\" y=\"-28\" width=\"152\" height=\"56\" fill=\"#be123c\" stroke=\"#fda4af\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">跳过并记录原因，</tspan><tspan x=\"0\" y=\"13\">等次日签到补分</tspan></text></g><g class=\"node default guard\" data-id=\"WM\" data-ast=\"n:WM\" transform=\"translate(499.5,1418.5)\"><path d=\"M-2.83,-112.17Q0,-115 2.83,-112.17L112.17,-2.83Q115,0 112.17,2.83L2.83,112.17Q0,115 -2.83,112.17L-112.17,2.83Q-115,0 -112.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">人工确认执行？</tspan><tspan x=\"0\" y=\"-11\">（自动扫库候选须</tspan><tspan x=\"0\" y=\"5\">人工确认；</tspan><tspan x=\"0\" y=\"21\">手动一键洗版即确</tspan><tspan x=\"0\" y=\"37\">认）</tspan></text></g><g class=\"node default cloud\" data-id=\"W5\" data-ast=\"n:W5\" transform=\"translate(538.5,1698)\"><rect x=\"-76\" y=\"-76\" width=\"152\" height=\"152\" fill=\"#0f766e\" stroke=\"#2dd4bf\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-51\">【转 图 3】统一认</tspan><tspan x=\"0\" y=\"-35\">领加锁 → 直转 115</tspan><tspan x=\"0\" y=\"-19\">洗版</tspan><tspan x=\"0\" y=\"-3\">写入 90 天积分账</tspan><tspan x=\"0\" y=\"13\">本 + 留存洗版证据</tspan><tspan x=\"0\" y=\"29\">转存记录标注「已</tspan><tspan x=\"0\" y=\"45\">洗版」及具体洗版</tspan><tspan x=\"0\" y=\"61\">集数</tspan></text></g><g class=\"node default emby\" data-id=\"W6\" data-ast=\"n:W6\" transform=\"translate(538.5,1892)\"><rect x=\"-76\" y=\"-68\" width=\"152\" height=\"136\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-43\">115 整理替换 +</tspan><tspan x=\"0\" y=\"-27\">CD2/Emby 刷新</tspan><tspan x=\"0\" y=\"-11\">【转 图 5】发「洗</tspan><tspan x=\"0\" y=\"5\">版完成」通知 + 回</tspan><tspan x=\"0\" y=\"21\">写高档优先级</tspan><tspan x=\"0\" y=\"37\">不同版本洗版在转</tspan><tspan x=\"0\" y=\"53\">存记录中分开留档</tspan></text></g><g class=\"node default mp\" data-id=\"W7\" data-ast=\"n:W7\" transform=\"translate(538.5,2070)\"><rect x=\"-76\" y=\"-60\" width=\"152\" height=\"120\" fill=\"#1d4ed8\" stroke=\"#60a5fa\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-35\">达顶档 → 进 SAP</tspan><tspan x=\"0\" y=\"-19\">顶档 3 天保护期自</tspan><tspan x=\"0\" y=\"-3\">动完结</tspan><tspan x=\"0\" y=\"13\">未达顶档 → 保持 R</tspan><tspan x=\"0\" y=\"29\">态继续等待更高画</tspan><tspan x=\"0\" y=\"45\">质</tspan></text></g></g></svg>"},{"title":"图 7｜Re0 门控追更、生命周期逆向联动 & 全量防漂移看门狗运维","desc":"Re0 门控独占监控（电影 + 剧集）且接入统一认领；MP 侧任何暂停/扩集/删除/完结实时同步 TTD；底层通过配置单向同步、Re0 看门狗与每日/7 天三源账本对账确保系统长期运行零漂移。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" id=\"arch6\" class=\"mermaid mermaid-flowchart\" viewBox=\"0 0 2268 1363\" width=\"100%\" role=\"img\" aria-roledescription=\"flowchart\" data-mermaid-version=\"13.0.0\" style=\"max-width:2268px;--_ff:var(--mermaid-fontFamily,-apple-system, &quot;PingFang SC&quot;, &quot;Microsoft YaHei&quot;, sans-serif);--_fs:var(--mermaid-fontSize,14px);--_mb:var(--mermaid-mainBkg,#23254a);--_nb:var(--mermaid-nodeBorder,#8a8ff5);--_nt:var(--mermaid-nodeTextColor,#e8e9f7);--_sw:var(--mermaid-strokeWidth,2px);--_l:var(--mermaid-lineColor,#e8e9f7);--_ah:var(--mermaid-arrowheadColor,var(--_l));--_ds:var(--mermaid-dropShadow,drop-shadow(4px 4px 0 rgb(255 255 255 / 0.06)));--_cb:var(--mermaid-clusterBkg,#1e1a2e);--_cs:var(--mermaid-clusterBorder,#bdbccc);--_cw:var(--mermaid-clusterStrokeWidth,1px);--_tc:var(--mermaid-titleColor,#e8e9f7);--_feb:var(--mermaid-flowchartEdgeLabelBackground,var(--_el));--_el:var(--mermaid-edgeLabelBackground,var(--_bg));--_bg:var(--mermaid-background,#13141f);--_fel:var(--mermaid-flowchartEdgeLabelColor,color(from color(from var(--_feb) srgb-linear clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.143665)*1e9,1) clamp(0,((0.2126*r + 0.7152*g + 0.0722*b) - 0.175)*1e9,1) 0 / 1) srgb calc(0.909804 + 0.090196*r + -1*g) calc(0.913725 + 0.086275*r + -1*g) calc(0.968627 + 0.031373*r + -1*g)))\" font-family=\"var(--_ff)\" font-size=\"var(--_fs)\"><g class=\"clusters\"><g class=\"cluster\" data-id=\"RE0\" data-ast=\"s:RE0\" data-color-id=\"color-0\"><rect x=\"8\" y=\"8\" width=\"550.92\" height=\"1347\" fill=\"var(--_cb)\" stroke=\"#e879f9\" stroke-width=\"var(--_cw)\" filter=\"var(--_ds)\"/><text class=\"cluster-label\" fill=\"var(--_tc)\" x=\"283.46\" y=\"29\" text-anchor=\"middle\">通道 A：Re0 频道门控追更（ttd-toolbox re0_gate，电影 + 剧集）</text></g><g class=\"cluster\" data-id=\"LIFE\" data-ast=\"s:LIFE\" data-color-id=\"color-1\"><rect x=\"608.92\" y=\"542.5\" width=\"798\" height=\"278\" fill=\"var(--_cb)\" stroke=\"#2dd4bf\" stroke-width=\"var(--_cw)\" filter=\"var(--_ds)\"/><text class=\"cluster-label\" fill=\"var(--_tc)\" x=\"1007.92\" y=\"563.5\" text-anchor=\"middle\">通道 B：MP / SAP → TTD 生命周期逆向联动</text></g><g class=\"cluster\" data-id=\"OPS\" data-ast=\"s:OPS\" data-color-id=\"color-2\"><rect x=\"1456.92\" y=\"571.5\" width=\"802.98\" height=\"220\" fill=\"var(--_cb)\" stroke=\"#fb923c\" stroke-width=\"var(--_cw)\" filter=\"var(--_ds)\"/><text class=\"cluster-label\" fill=\"var(--_tc)\" x=\"1858.41\" y=\"592.5\" text-anchor=\"middle\">通道 C：长期防漂移运维与看门狗</text></g></g><g class=\"edgePaths\" fill=\"none\" stroke=\"var(--_l)\" stroke-width=\"var(--_sw)\" stroke-linecap=\"round\"><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_R0_R1_0\" data-ast=\"e:R0&gt;R1\"><path d=\"M224.89,80L224.89,116.5\" fill=\"none\"/><path class=\"marker\" d=\"M224.89,126L218.5,115.5L231.28,115.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_R1_R2_0\" data-ast=\"e:R1&gt;R2\"><path d=\"M224.89,234L224.89,271.91\" fill=\"none\"/><path class=\"marker\" d=\"M224.89,281.41L218.5,270.91L231.28,270.91Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_R2_R_NO_0\" data-ast=\"e:R2&gt;R_NO\"><path d=\"M200.69,473.8L200.69,511A5,5 0 0,1 195.69,516L101,516A5,5 0 0,0 96,521L96,1217.5\" fill=\"none\"/><path class=\"marker\" d=\"M96,1227L89.61,1216.5L102.39,1216.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_R2_R3_0\" data-ast=\"e:R2&gt;R3\"><path d=\"M249.09,473.8L249.09,511A5,5 0 0,0 254.09,516L325.53,516A5,5 0 0,1 330.53,521L330.53,574.41\" fill=\"none\"/><path class=\"marker\" d=\"M330.53,583.91L324.14,573.41L336.92,573.41Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_R3_R4_0\" data-ast=\"e:R3&gt;R4\"><path d=\"M301.53,787.5L301.53,829.5A5,5 0 0,1 296.53,834.5L242.14,834.5A5,5 0 0,0 237.14,839.5L237.14,1208A5,5 0 0,0 242.14,1213L307.15,1213A3.38,3.38 0 0,1 310.53,1216.38L310.53,1217.5\" fill=\"none\"/><path class=\"marker\" d=\"M310.53,1227L304.14,1216.5L316.92,1216.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_R3_R5_0\" data-ast=\"e:R3&gt;R5\"><path d=\"M359.53,787.5L359.53,829.5A5,5 0 0,0 364.53,834.5L418.92,834.5A5,5 0 0,1 423.92,839.5L423.92,892.91\" fill=\"none\"/><path class=\"marker\" d=\"M423.92,902.41L417.53,891.91L430.31,891.91Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_R5_R4_0\" data-ast=\"e:R5&gt;R4\"><path d=\"M431.92,1127L431.92,1208A5,5 0 0,1 426.92,1213L361.9,1213A3.38,3.38 0 0,0 358.53,1216.38L358.53,1217.5\" fill=\"none\"/><path class=\"marker\" d=\"M358.53,1227L352.14,1216.5L364.92,1216.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_R5_R_NO_0\" data-ast=\"e:R5&gt;R_NO\"><path d=\"M394.92,1106L394.92,1148A5,5 0 0,1 389.92,1153L154,1153A5,5 0 0,0 149,1158L149,1217.5\" fill=\"none\"/><path class=\"marker\" d=\"M149,1227L142.61,1216.5L155.39,1216.5Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_L0_L0A_0\" data-ast=\"e:L0&gt;L0A\"><path d=\"M704.92,646.5L704.92,683\" fill=\"none\"/><path class=\"marker\" d=\"M704.92,692.5L698.53,682L711.31,682Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_L1_L1A_0\" data-ast=\"e:L1&gt;L1A\"><path d=\"M906.92,646.5L906.92,683\" fill=\"none\"/><path class=\"marker\" d=\"M906.92,692.5L900.53,682L913.31,682Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_L2_L2A_0\" data-ast=\"e:L2&gt;L2A\"><path d=\"M1108.92,646.5L1108.92,683\" fill=\"none\"/><path class=\"marker\" d=\"M1108.92,692.5L1102.53,682L1115.31,682Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g><g class=\"edge flowchart-link edge-thickness-normal edge-pattern-solid\" data-id=\"L_L3_L3A_0\" data-ast=\"e:L3&gt;L3A\"><path d=\"M1310.92,646.5L1310.92,683\" fill=\"none\"/><path class=\"marker\" d=\"M1310.92,692.5L1304.53,682L1317.31,682Z\" fill=\"var(--_ah)\" stroke=\"none\"/></g></g><g class=\"edgeLabels\"><g class=\"edgeLabel\" data-id=\"L_R2_R_NO_0\"><rect x=\"34.72\" y=\"689.5\" width=\"122.55\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"96\" y=\"706.5\" text-anchor=\"middle\">未订阅或暂停 (S)</text></g><g class=\"edgeLabel\" data-id=\"L_R2_R3_0\"><rect x=\"294.53\" y=\"534\" width=\"72\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"330.53\" y=\"551\" text-anchor=\"middle\">活跃订阅</text></g><g class=\"edgeLabel\" data-id=\"L_R3_R4_0\"><rect x=\"200.36\" y=\"1008\" width=\"73.57\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"237.14\" y=\"1025\" text-anchor=\"middle\">免费 0 分</text></g><g class=\"edgeLabel\" data-id=\"L_R3_R5_0\"><rect x=\"387.92\" y=\"852.5\" width=\"72\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"423.92\" y=\"869.5\" text-anchor=\"middle\">付费资源</text></g><g class=\"edgeLabel\" data-id=\"L_R5_R4_0\"><rect x=\"409.92\" y=\"1171\" width=\"44\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"431.92\" y=\"1188\" text-anchor=\"middle\">全满</text></g><g class=\"edgeLabel\" data-id=\"L_R5_R_NO_0\"><rect x=\"106\" y=\"1171\" width=\"86\" height=\"24\" rx=\"6\" fill=\"var(--_feb)\" stroke=\"var(--_l)\" stroke-width=\"1\"/><text fill=\"var(--_fel)\" x=\"149\" y=\"1188\" text-anchor=\"middle\">任一不满足</text></g></g><g class=\"nodes\" fill=\"var(--_nt)\"><g class=\"node default cloud\" data-id=\"R0\" data-ast=\"n:R0\" transform=\"translate(224.89,60)\"><rect x=\"-76\" y=\"-20\" width=\"152\" height=\"40\" fill=\"#0f766e\" stroke=\"#2dd4bf\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" x=\"0\" y=\"5\" text-anchor=\"middle\">Re0 频道发布新帖</text></g><g class=\"node default cloud\" data-id=\"R1\" data-ast=\"n:R1\" transform=\"translate(224.89,182)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#0f766e\" stroke=\"#2dd4bf\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">解析 TMDB / 片名 /</tspan><tspan x=\"0\" y=\"-11\">季集</tspan><tspan x=\"0\" y=\"5\">匹配 MP 活跃订阅</tspan><tspan x=\"0\" y=\"21\">（电影按</tspan><tspan x=\"0\" y=\"37\">season=0）</tspan></text></g><g class=\"node default guard\" data-id=\"R2\" data-ast=\"n:R2\" transform=\"translate(224.89,391)\"><path d=\"M-2.83,-104.17Q0,-107 2.83,-104.17L104.17,-2.83Q107,0 104.17,2.83L2.83,104.17Q0,107 -2.83,104.17L-104.17,2.83Q-107,0 -104.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-19\">命中订阅且非暂停</tspan><tspan x=\"0\" y=\"-3\">(S)？</tspan><tspan x=\"0\" y=\"13\">（待定 P / 暂停 S</tspan><tspan x=\"0\" y=\"29\">不付费）</tspan></text></g><g class=\"node default warn\" data-id=\"R_NO\" data-ast=\"n:R_NO\" transform=\"translate(104,1259)\"><rect x=\"-76\" y=\"-28\" width=\"152\" height=\"56\" fill=\"#be123c\" stroke=\"#fda4af\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">直接跳过（免费与</tspan><tspan x=\"0\" y=\"13\">付费同时阻断）</tspan></text></g><g class=\"node default guard\" data-id=\"R3\" data-ast=\"n:R3\" transform=\"translate(330.53,701.5)\"><path d=\"M-2.83,-112.17Q0,-115 2.83,-112.17L112.17,-2.83Q115,0 112.17,2.83L2.83,112.17Q0,115 -2.83,112.17L-112.17,2.83Q-115,0 -112.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">查积分定免费 / 付</tspan><tspan x=\"0\" y=\"-11\">费</tspan><tspan x=\"0\" y=\"5\">（未知积分按 0 分</tspan><tspan x=\"0\" y=\"21\">+ max_points=0 硬</tspan><tspan x=\"0\" y=\"37\">顶）</tspan></text></g><g class=\"node default link\" data-id=\"R4\" data-ast=\"n:R4\" transform=\"translate(334.53,1283)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">【转 图 3】向 MP</tspan><tspan x=\"0\" y=\"-11\">/claim 申请统一认</tspan><tspan x=\"0\" y=\"5\">领锁</tspan><tspan x=\"0\" y=\"21\">通过后直转 115 +</tspan><tspan x=\"0\" y=\"37\">记账</tspan></text></g><g class=\"node default guard\" data-id=\"R5\" data-ast=\"n:R5\" transform=\"translate(423.92,1020)\"><path d=\"M-2.83,-112.17Q0,-115 2.83,-112.17L112.17,-2.83Q115,0 112.17,2.83L2.83,112.17Q0,115 -2.83,112.17L-112.17,2.83Q-115,0 -112.17,-2.83Z\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">付费四条件全满：</tspan><tspan x=\"0\" y=\"-11\">无已有 / 无下载 /</tspan><tspan x=\"0\" y=\"5\">无转存 / 最先到达</tspan><tspan x=\"0\" y=\"21\">+ 单条上限 / 日预</tspan><tspan x=\"0\" y=\"37\">算 / 积压封顶？</tspan></text></g><g class=\"node default guard\" data-id=\"L0\" data-ast=\"n:L0\" transform=\"translate(704.92,618.5)\"><rect x=\"-76\" y=\"-28\" width=\"152\" height=\"56\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">SAP 同步 TMDB</tspan><tspan x=\"0\" y=\"13\">连载总集数扩集</tspan></text></g><g class=\"node default mp\" data-id=\"L0A\" data-ast=\"n:L0A\" transform=\"translate(704.92,724.5)\"><rect x=\"-76\" y=\"-28\" width=\"152\" height=\"56\" fill=\"#1d4ed8\" stroke=\"#60a5fa\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">释放新缺集进入补</tspan><tspan x=\"0\" y=\"13\">全与追更</tspan></text></g><g class=\"node default mp\" data-id=\"L1\" data-ast=\"n:L1\" transform=\"translate(906.92,610.5)\"><rect x=\"-76\" y=\"-36\" width=\"152\" height=\"72\" fill=\"#1d4ed8\" stroke=\"#60a5fa\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-11\">MP 手动暂停 /</tspan><tspan x=\"0\" y=\"5\">SAP 播出窗口自动</tspan><tspan x=\"0\" y=\"21\">暂停 (S)</tspan></text></g><g class=\"node default link\" data-id=\"L1A\" data-ast=\"n:L1A\" transform=\"translate(906.92,748.5)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">同步停用 TTD 订阅</tspan><tspan x=\"0\" y=\"-11\">(enabled=False)</tspan><tspan x=\"0\" y=\"5\">同时阻断自动补</tspan><tspan x=\"0\" y=\"21\">全、洗版与 Re0 门</tspan><tspan x=\"0\" y=\"37\">控</tspan></text></g><g class=\"node default mp\" data-id=\"L2\" data-ast=\"n:L2\" transform=\"translate(1108.92,618.5)\"><rect x=\"-76\" y=\"-28\" width=\"152\" height=\"56\" fill=\"#1d4ed8\" stroke=\"#60a5fa\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">MP 删除订阅</tspan><tspan x=\"0\" y=\"13\">(Deleted)</tspan></text></g><g class=\"node default link\" data-id=\"L2A\" data-ast=\"n:L2A\" transform=\"translate(1108.92,748.5)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">先存 30 天台账快</tspan><tspan x=\"0\" y=\"-11\">照防迟到入库失联</tspan><tspan x=\"0\" y=\"5\">同 TMDB 无他季时</tspan><tspan x=\"0\" y=\"21\">删 TTD 订阅 + 移</tspan><tspan x=\"0\" y=\"37\">出白名单</tspan></text></g><g class=\"node default mp\" data-id=\"L3\" data-ast=\"n:L3\" transform=\"translate(1310.92,618.5)\"><rect x=\"-76\" y=\"-28\" width=\"152\" height=\"56\" fill=\"#1d4ed8\" stroke=\"#60a5fa\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-3\">【接 图 5】MP 自</tspan><tspan x=\"0\" y=\"13\">然完结 (Complete)</tspan></text></g><g class=\"node default emby\" data-id=\"L3A\" data-ast=\"n:L3A\" transform=\"translate(1310.92,748.5)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">静默温和收尾（不</tspan><tspan x=\"0\" y=\"-11\">发扰民通知）</tspan><tspan x=\"0\" y=\"5\">保留同剧其他季，</tspan><tspan x=\"0\" y=\"21\">立即清理 TTD 订阅</tspan><tspan x=\"0\" y=\"37\">与白名单</tspan></text></g><g class=\"node default cloud\" data-id=\"O1\" data-ast=\"n:O1\" transform=\"translate(1552.92,687.5)\"><rect x=\"-76\" y=\"-52\" width=\"152\" height=\"104\" fill=\"#0f766e\" stroke=\"#2dd4bf\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-27\">配置单向同步</tspan><tspan x=\"0\" y=\"-11\">(sync_config)</tspan><tspan x=\"0\" y=\"5\">MP 改地址/令牌/网</tspan><tspan x=\"0\" y=\"21\">盘/源 → toolbox 自</tspan><tspan x=\"0\" y=\"37\">动只读拉取</tspan></text></g><g class=\"node default guard\" data-id=\"O2\" data-ast=\"n:O2\" transform=\"translate(1754.92,687.5)\"><rect x=\"-76\" y=\"-76\" width=\"152\" height=\"152\" fill=\"#b45309\" stroke=\"#fbbf24\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-51\">Re0 看门狗</tspan><tspan x=\"0\" y=\"-35\">(sync_guard) + 深</tspan><tspan x=\"0\" y=\"-19\">链自检</tspan><tspan x=\"0\" y=\"-3\">(deeplink_guard)</tspan><tspan x=\"0\" y=\"13\">防误开 TTD 内置</tspan><tspan x=\"0\" y=\"29\">Re0 监控（误开自</tspan><tspan x=\"0\" y=\"45\">动关回）+ 校验跳</tspan><tspan x=\"0\" y=\"61\">转深链</tspan></text></g><g class=\"node default link\" data-id=\"O3\" data-ast=\"n:O3\" transform=\"translate(1956.92,687.5)\"><rect x=\"-76\" y=\"-76\" width=\"152\" height=\"152\" fill=\"#6d28d9\" stroke=\"#c084fc\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-51\">三源对账与审计</tspan><tspan x=\"0\" y=\"-35\">启动全量对账 + 每</tspan><tspan x=\"0\" y=\"-19\">日轻量核对 + 每 7</tspan><tspan x=\"0\" y=\"-3\">天全量账本对账</tspan><tspan x=\"0\" y=\"13\">（MP × TTD ×</tspan><tspan x=\"0\" y=\"29\">Emby 纠偏 / 白名</tspan><tspan x=\"0\" y=\"45\">单同步 / 转存浪费</tspan><tspan x=\"0\" y=\"61\">审计）</tspan></text></g><g class=\"node default emby\" data-id=\"O4\" data-ast=\"n:O4\" transform=\"translate(2161.41,687.5)\"><rect x=\"-78.49\" y=\"-84\" width=\"156.98\" height=\"168\" fill=\"#15803d\" stroke=\"#4ade80\" stroke-width=\"2px\" filter=\"var(--_ds)\"/><text fill=\"#ffffff\" text-anchor=\"middle\" xml:space=\"preserve\"><tspan x=\"0\" y=\"-59\">展示层记录分层规</tspan><tspan x=\"0\" y=\"-43\">范</tspan><tspan x=\"0\" y=\"-27\">精确标注真实渠道</tspan><tspan x=\"0\" y=\"-11\">来源；同文件多阶</tspan><tspan x=\"0\" y=\"5\">段（</tspan><tspan x=\"0\" y=\"21\">MP→115→STRM）</tspan><tspan x=\"0\" y=\"37\">默认折叠为初源+</tspan><tspan x=\"0\" y=\"53\">终态，展开/筛选/详</tspan><tspan x=\"0\" y=\"69\">情页看全阶段</tspan></text></g></g></svg>"}];
const architectureTable = {"title":"表 8｜全链路交互规则速查表","rows":[["阶段","触发事件 / 定时任务","主导组件","核心判断条件","执行动作","异常与防呆兜底"],["**1. 新增联动**","SubscribeAdded","MpTtdLink","有 TMDB 身份且非 S 态","挂 45s 探源锁；按 (类型, TMDB) 建只搜不转 TTD 订阅 + 白名单","探源期暂缓 MP 抢跑 PT；无源主动唤醒 MP 重搜兜底"],["**2. 选片与候选**","自动补全 / 手动扫描","MpTtdLink","年份/别名/单季/优于 Emby/积分预算（不设 1080p 硬门槛；维度片源→动态范围→分辨率→高码→单集大小）","0 分优先最多 10 轮降级直转；未补缺集入双方案候选表人工确认","同渠道连续失败 2 次整组降级；失败集自动重采"],["**3. 认领与直转**","任意通道提交前","统一认领账本 + SAP","同集无在途认领、非 S 态","/claim 加锁、写 note/priority、登记 transfer_pending 置 P 态","提交失败即释放锁并退预算；记 90 天积分账本"],["**4. 整理与刷新**","115 整理监视（30s/2m）","ttd-toolbox + CD2 + MpTtdLink","整理落盘成功 / 走分享 STRM","解除待定恢复 R → CD2 强制刷新缓存 → Emby 60s/900s 精准刷新 → 唤醒回写","Emby 未扫到 20 分钟内标待验真、超 20 分钟告警；分享 STRM 违规/失效/未识别进 90 天失败台账，缺库标红"],["**5. PT 与自愈**","Download* / Transfer* / 巡检","MP + MpTtdLink + SAP","实文件双源核验 / 48h 整理失败且 Emby 无此集","PT 入库写 mp_download 反向防重；整理失败自动回收释 note 重补","失败 3 次或 2h 待定超时回退缺集池；SAP 3h 孤儿待定自动恢复"],["**6. 通知与回写**","Emby Webhook / 即时回写","Emby + MpTtdLink + SAP","实文件在库、目标范围 start..total","Emby Webhook 发整合通知；电影/剧集按实文件定档回写、补下载历史与 last_update","Emby 异常安全降级；SAP 完结否决防连载剧提前归档"],["**7. 智能洗版**","自动扫库 / 一键洗版","MpTtdLink + SAP","best_version=1、未命中 5 项排除、严格更高画质、预算通过","自动扫库只产候选、人工确认后 0 分优先直转洗版、标注洗版集数、顶档进 SAP 3 天保护期满自动完结","大任务自动让路暂停；未知片源按 WEB-DL 垫底防同版重洗"],["**8. 门控与运维**","Re0 巡检 / 完结删除 / 每日对账","ttd-toolbox + MpTtdLink","暂停阻断全渠道 / 付费四条件 / 每日与 7 天周期","Re0 电影+剧集门控；完结/删除清理白名单留 30 天台账；配置同步 + Re0 看门狗 + 三源对账","误开内置 Re0 开关自动关回；同剧他季保留不误删"],["**9. 渠道定稿 [2.6.44]**","任意记录生成/筛选/TG","MpTtdLink","最初获取证据；判定序 claim锁定>手动>频道>TTD搜索>MP下载>115存量","按钮 全部|MP搜索|MP-RSS|TTD搜索|频道监控|手动链接|115网盘；来源简化「渠道 · 详情」（MP-RSS · 观众/TTD搜索 · Re0/频道监控 · Re0，渠道看触发不看归属）；MP 无证据只显 MP-PT/站点、悬浮触发方式未知","整理方式 115/网盘整理·分享整理不覆盖渠道；MP/qB 严禁 TTD/旧称冒充；有 MP 历史防误补 downloader=TTD"],["**10. 账本与红线 [2.6.44]**","提交/整理/验真/洗版","ClaimLedger","mpttd_v2 四表 claims/claim_events/points_ledger/wash_candidates；渠道字段复用 version_snapshot_json 不新建表","5 红线：职责边界/事实层锁定/时间轴终态/前端5视图/发版门禁；框架冻结、scoring/ 保留","无 claim 只读兜底不反向覆盖；<20MB 附属小文件继承主片来源默认隐藏"],["**11. 验真与排序 [2.6.44]**","整理完成/记录展示","MpTtdLink + 前端","20 分钟=待 Emby 验真展示窗；60 分钟=VERIFY_WARN 告警窗（15 分钟死口径已清）","双排序：按首次获取 first_at 倒序原地演进 / 按最终入库 final_at 倒序展开阶段；90 天分页留存","包均体积母 max(覆盖集数,包内集数)；无做种停滞进度<5%且0做种≥2h告警不自动切源"]]};

// main.js 只进调试入口 index-*.js，宿主加载 remote 时不走它，在 main.js 里 import 无用；
// 不引这里，重建的 AppPage CSS 只有 var(--mpt-*) 引用、没有 :root 定义，令牌全部失效。
const {computed,createElementVNode,createTextVNode,defineComponent,h,onMounted,onUnmounted,ref,resolveComponent,watch} = await importShared('vue');

// 承载 richSpans / flowCard / flowGridAligned 的 VNode 数组输出（VNodes 见 ./components/VNodes.vue）。
const _sfc_main = defineComponent({
  name: 'AppPage',
  components: { KpiBox, StatusTile, PosterWall: _sfc_main$8, RecordsCard: _sfc_main$7, ShowDetail: _sfc_main$6, GapfillCard: _sfc_main$3, WashCard: _sfc_main$2, LogCard: _sfc_main$1, VNodes: _sfc_main$5 },
  props: {
    api: { type: Object, default: () => ({}) },
    pluginId: { type: String, default: 'MpTtdLink' },
    sourcePluginId: { type: String, default: '' }
  },
  setup(props) {
    const mptApi = createApi(props.api, props.pluginId);
    const apiProp = computed(() => props.api);
    const loading = ref(true);
    const snapshot = ref(null);
    const snapshotMissing = ref(false);
    const snapshotLoadFailed = ref(false);
    const pluginVersion = computed(() => String(snapshot.value?.version || ''));
    const progressInfo = ref(null);
    // 2.4.51（老板 22:35）：暂停/继续乐观锁——点继续后后端要等下一批 tick 才翻
    // running，期间轮询拿到的旧 paused 会把界面打回「继续」。锁定期内（15 秒）
    // 轮询结果保留目标状态，后端对齐或到期自动释放；双向一致。
    let pauseOptimistic = null;
    function mergeProgress(p) {
      // 2.4.52：乐观锁按作业匹配，双栏时只锁点过的那一栏。
      if (pauseOptimistic && p) {
        const list = Array.isArray(p.action_progresses) ? p.action_progresses : (p.action_progress ? [p.action_progress] : []);
        const hit = list.find(x => String(x?.action || '') === pauseOptimistic.action);
        if (!hit || hit.status === pauseOptimistic.status || Date.now() > pauseOptimistic.until) {
          pauseOptimistic = null;
        } else if (['running', 'paused'].includes(hit.status)) {
          const fix = x => String(x?.action || '') === pauseOptimistic.action ? { ...x, status: pauseOptimistic.status } : x;
          return { ...p, action_progress: p.action_progress ? fix(p.action_progress) : p.action_progress, action_progresses: list.map(fix) }
        }
      }
      return p
    }
    const progressLoaded = ref(false);
    const notice = ref(null);
    const selectedSid = ref(null);
    // 折叠指示符（P2-26）：联动规则 <details> 展开时 summary 文字同步变 ▾。
    const rulesOpen = ref(false);
    function onRulesToggle(e) {
      rulesOpen.value = e.target.open;
    }
    const gapfillConfirmUntil = ref(0);
    const washConfirmUntil = ref(0);
    const gapfillCardRef = ref(null);
    const washCardRef = ref(null);
    // 2.4.48（老板 20:58/20:59）：扫描/收集运行时提示条 X 左边「展开查看」，
    // 展开下方候选表看已累积候选（每批自动追加），扫描继续不受影响；
    // 收起只折叠。补全洗版一致（按当前作业选卡）。
    const candidatesExpanded = ref(false);
    async function toggleCandidates() {
      const action = String(runningProgress.value?.action || watchedAction.value || '');
      const card = action.includes('补全') ? gapfillCardRef.value : washCardRef.value;
      candidatesExpanded.value = !candidatesExpanded.value;
      if (card?.setCollapsed) card.setCollapsed(!candidatesExpanded.value);
      if (candidatesExpanded.value) {
        await card?.reload();
        const el = document.querySelector(
          action.includes('补全') ? '.plan-card-gapfill' : '.plan-card-wash');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    const busy = ref({});
    let noticeTimer = null;
    let progressTimer = null;
    let gapfillTimer = null;
    let washTimer = null;
    let actionWatchTimer = null;
    let actionWatchTimeout = null;
    let actionWatchInFlight = false;
    const watchedAction = ref(null);
    // v2.3.20：状态栏三态——进行中（蓝色，不自动消失）/ 完成（绿色，8 秒后消失）/ 出错（红色，8 秒后消失）。
    // 进行中的动作用 action_progress 驱动：每 3 秒查一次 /progress，翻到 done/error 就把栏变绿/变红。
    function showNotice(message, ok, state) {
      const st = state || (ok ? 'success' : 'error');
      notice.value = { text: message, ok, state: st };
      if (noticeTimer) clearTimeout(noticeTimer);
      if (st !== 'running') {
        noticeTimer = setTimeout(() => {
          notice.value = null;
        }, 8e3);
      }
    }
    function stopActionWatch() {
      if (actionWatchTimer) { clearInterval(actionWatchTimer); actionWatchTimer = null; }
      if (actionWatchTimeout) { clearTimeout(actionWatchTimeout); actionWatchTimeout = null; }
      watchedAction.value = null;
    }
    async function watchActionProgress() {
      if (!watchedAction.value || actionWatchInFlight || document.hidden) return
      actionWatchInFlight = true;
      try {
        const p = await mptApi.get('/progress');
        progressInfo.value = mergeProgress(p);
        const ap = (Array.isArray(p?.action_progresses) ? p.action_progresses : [p?.action_progress]).find(x => String(x?.action || '') === watchedAction.value);
        if (!ap) return
        if (ap.status === 'done') {
          stopActionWatch();
          showNotice(String(ap.message || '操作完成'), true, 'success');
        } else if (ap.status === 'error') {
          stopActionWatch();
          showNotice(String(ap.message || '操作出错'), false, 'error');
        }
      } catch { /* 下轮重试 */ } finally { actionWatchInFlight = false; }
    }
    function showActionStart(action, message) {
      stopActionWatch();
      watchedAction.value = String(action || '');
      showNotice(message, true, 'running');
      actionWatchTimer = setInterval(() => { watchActionProgress(); }, 3e3);
      actionWatchTimeout = setTimeout(() => {
        stopActionWatch();
        showNotice('操作状态未知（等待超时），请刷新页面确认结果', false);
      }, 10 * 60 * 1e3);
    }
    async function loadSnapshot() {
      try {
        const snap = await mptApi.get('/snapshot', { timeoutMs: 240000 });
        if (snap && typeof snap === 'object' && snap.totals) {
          // 2.6.18：同一份快照不重复赋值，避免定时拉取引发无谓重渲染。
          // 2.6.57：generated_at 相同但现读覆盖的订阅状态/手动暂停已变
          // （暂停/恢复后不等全量重建），也要赋值，否则新状态被丢弃。
          const liveSig = (s) => [...(s?.shows || []), ...(s?.unlinked || [])]
            .map((r) => `${r.sid}:${r.state || ''}`).join('|')
            + '#' + Object.keys(s?.manual_paused_sids || {}).sort().join(',')
            // 2.6.92：快捷配置现读值变化也要赋值（此前 generated_at 不变就丢弃
            // 新 quick_config，快捷改完/插件配置页改完都不回显，像没联动）。
            + '#' + JSON.stringify(s?.quick_config || {});
          if (!snapshot.value || snapshot.value.generated_at !== snap.generated_at
              || liveSig(snapshot.value) !== liveSig(snap)) snapshot.value = snap;
          snapshotMissing.value = false;
          snapshotLoadFailed.value = false;
          return true
        }
        snapshotMissing.value = true;
        snapshotLoadFailed.value = false;
        return false
      } catch {
        snapshotMissing.value = false;
        snapshotLoadFailed.value = true;
        return false
      }
    }
    async function loadProgress() {
      try {
        const p = await mptApi.get('/progress');
        progressInfo.value = mergeProgress(p);
        progressLoaded.value = true;
      } catch {
        // 已有进度数据时保留旧表，不因一次失败整表消失。
        if (!progressInfo.value) progressLoaded.value = false;
      }
    }
    async function loadAll() {
      loading.value = true;
      await Promise.all([loadSnapshot(), loadProgress()]);
      loading.value = false;
    }
    let snapTimer = null;
    let snapPollDead = false;
    let snapPolling = false;
    async function pollSnapshotUntilFresh() {
      if (snapPolling) return
      snapPolling = true;
      try {
        const before = snapshot.value?.generated_at || '';
        const deadline = Date.now() + 3e5; // 2.5.9：快照后端预算240秒，轮询60秒必误报超时
        while (!snapPollDead && Date.now() < deadline) {
          await new Promise((r) => setTimeout(r, 5e3));
          if (snapPollDead) return
          const ok = await loadSnapshot();
          if (snapPollDead) return
          if (ok && snapshot.value && snapshot.value.generated_at !== before) return
          await loadProgress();
        }
        if (!snapPollDead) showNotice('快照生成超时，请稍后点重试', false);
      } finally {
        snapPolling = false;
      }
    }
    onMounted(() => {
      loadAll();
      document.addEventListener('visibilitychange', onVisChange);
      // 2.4.90（老板 14:40）：切页回来进度条恢复——定时查进度不再以
      // 已有 running 为前提，首次加载失败/执行后返回都能补上进度栏。
      progressTimer = setInterval(() => {
        if (!document.hidden) loadProgress();
      }, 1e4);
      // 2.6.18：页面开着也定时拉新快照（回写后记录即时更新），
      // 只在 generated_at 变化时替换，避免无谓重渲染。
      snapTimer = setInterval(async () => {
        if (document.hidden || loading.value || snapPolling) return
        const before = snapshot.value?.generated_at || '';
        const ok = await loadSnapshot();
        if (!ok || !snapshot.value || snapshot.value.generated_at === before) return
      }, 15e3);
    });
    onUnmounted(() => {
      snapPollDead = true;
      document.removeEventListener('visibilitychange', onVisChange);
      if (progressTimer) clearInterval(progressTimer);
      if (snapTimer) clearInterval(snapTimer);
      if (noticeTimer) clearTimeout(noticeTimer);
      if (gapfillTimer) clearTimeout(gapfillTimer);
      if (washTimer) clearTimeout(washTimer);
      stopActionWatch();
    });
    // v2.2.84：快捷配置（前端渲染——插件是 Vue 联邦模式，get_page() 的 JSON 不显示）。
    // v2.2.94：乐观更新。点击后立即翻转药丸，不等接口返回；
    // 成功后清除覆盖层并刷新快照，失败则回滚。
    // 修复前必须等 POST + GET /snapshot 全部完成才有视觉反应，中间任一步慢就表现为「点了没反应」。
    const qcLocal = ref({});
    const quickCfg = computed(() => ({
      auto_wash_scan: true,
      ...((snapshot.value && snapshot.value.quick_config) || {}),
      ...qcLocal.value
    }));
    const qcSavingKey = ref('');
    function _qcApplyOptimistic(payload) {
      const next = { ...qcLocal.value };
      if ('max_sel_points' in payload) next.max_sel_points = Number(payload.max_sel_points);
      if ('daily_points_cap' in payload) next.daily_points_cap = Number(payload.daily_points_cap);
      if ('hdhaven_daily_points_cap' in payload) next.hdhaven_daily_points_cap = Number(payload.hdhaven_daily_points_cap);
      if ('pack_text_fallback' in payload) next.pack_text_fallback = !!payload.pack_text_fallback;
      if ('auto_wash_scan' in payload) next.auto_wash_scan = !!payload.auto_wash_scan;
      if ('wash_exclude_iso' in payload) next.wash_exclude_iso = !!payload.wash_exclude_iso;
      if ('wash_exclude_bdmv' in payload) next.wash_exclude_bdmv = !!payload.wash_exclude_bdmv;
      if ('wash_exclude_strm_no_info' in payload) next.wash_exclude_strm_no_info = !!payload.wash_exclude_strm_no_info;
      if ('wash_exclude_sensitive' in payload) next.wash_exclude_sensitive = !!payload.wash_exclude_sensitive;
      if ('wash_exclude_protect' in payload) next.wash_exclude_protect = !!payload.wash_exclude_protect;
      // 2.6.53：补三键乐观更新（付费选片偏好/同规格洗版/Re0积分未知），
      // 此前漏键，点击后药丸不立即翻转、像没反应，要等快照刷新才变。
      if ('paid_strategy' in payload) next.paid_strategy = String(payload.paid_strategy || 'balanced');
      if ('wash_min_size_gain_pct' in payload) next.wash_min_size_gain_pct = Number(payload.wash_min_size_gain_pct);
      if ('re0_unknown_points_as_free' in payload) next.re0_unknown_points_as_free = !!payload.re0_unknown_points_as_free;
      const base = String(next.allowed_providers != null ? next.allowed_providers : ((snapshot.value && snapshot.value.quick_config) || {}).allowed_providers || '115,offline');
      let touched = false;
      const cur = new Set(base.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean));
      for (const k of ['use_115', 'use_123', 'use_guangya', 'use_offline']) {
        if (k in payload) {
          touched = true;
          const prov = k.replace('use_', '');
          if (payload[k]) cur.add(prov); else cur.delete(prov);
        }
      }
      if (touched) next.allowed_providers = Array.from(cur).sort().join(',');
      qcLocal.value = next;
    }
    const qcProviders = computed(() => {
      const allow = String(quickCfg.value.allowed_providers || '115,offline').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
      const conf = (quickCfg.value.ttd_configured || []).map((x) => String(x).toLowerCase());
      return [
        { key: '115', label: '115', on: allow.includes('115'), ok: conf.includes('115') },
        { key: '123', label: '123', on: allow.includes('123'), ok: conf.includes('123') },
        { key: 'guangya', label: '光鸭', on: allow.includes('guangya'), ok: conf.includes('guangya') },
        { key: 'offline', label: '磁力', on: allow.includes('offline'), ok: true }
      ]
    });
    async function saveQuickCfg(payload, label) {
      const prevLocal = { ...qcLocal.value };
      _qcApplyOptimistic(payload);
      const touchedKeys = Object.keys(payload || {});
      const hasProv = touchedKeys.some((k) => ['use_115', 'use_123', 'use_guangya', 'use_offline'].includes(k));
      const saveKey = touchedKeys[0] || '';
      qcSavingKey.value = saveKey;
      try {
        const res = await mptApi.post('/save_config', payload);
        // 2.6.92：校验后端回执 saved 与提交一致才报已保存（联动插件配置）。
        const saved = (res && res.saved) || {};
        const expectKeys = hasProv ? ['allowed_providers'] : touchedKeys;
        const missing = expectKeys.filter((k) => !(k in saved));
        if (missing.length) throw new Error('保存回执缺字段：' + missing.join('、') + '，未确认生效')
        await loadSnapshot();
        // 成功后清除乐观覆盖层，显示以后端快照（插件配置现读值）为准；
        // 此前从不清除，插件配置页改了快捷页仍被旧覆盖层盖住。
        const cleared = { ...qcLocal.value };
        for (const k of touchedKeys) delete cleared[k];
        if (hasProv) delete cleared.allowed_providers;
        qcLocal.value = cleared;
        showNotice(`已保存：${label}（已联动插件配置，即时生效）`, true);
      } catch (e) {
        const next = { ...qcLocal.value };
        for (const k of touchedKeys) {
          if (k in prevLocal) next[k] = prevLocal[k];
          else delete next[k];
        }
        if (hasProv) {
          if ('allowed_providers' in prevLocal) next.allowed_providers = prevLocal.allowed_providers;
          else delete next.allowed_providers;
        }
        qcLocal.value = next;
        showNotice(e instanceof Error ? e.message : '保存失败', false);
      } finally {
        qcSavingKey.value = '';
      }
    }
    // 2.6.20 分享 STRM 失败台账切换（快捷配置内展开，只显真失败）
    const shareLedgerOpen = ref(false);
    const shareLedgerLoading = ref(false);
    const shareLedger = ref(null);
    async function loadShareLedger(notifyErr) {
      shareLedgerLoading.value = true;
      try {
        shareLedger.value = await mptApi.get('/share_ledger_failures');
      } catch (e) {
        if (notifyErr) showNotice(e instanceof Error ? e.message : '台账读取失败', false);
      } finally {
        shareLedgerLoading.value = false;
      }
    }
    async function toggleShareLedger() {
      shareLedgerOpen.value = !shareLedgerOpen.value;
      if (!shareLedgerOpen.value) return
      await loadShareLedger(true);
    }
    // 2.6.40（哥哥定）：页面加载即读台账条数，有真失败时条数标红
    // 显示，不必先点开台账才看得见；失败静默不打扰。
    onMounted(() => { loadShareLedger(false); });
    function toggleProvider(p) {
      if (!p.ok) return
      saveQuickCfg({ ['use_' + p.key]: !p.on }, `${p.label} ${p.on ? '弃用' : '启用'}`);
    }
    // v2.2.86：四行统一为同一套药丸样式。
    // 选中 = 有框 + 主色 + 加粗；未选中 = 白字无框；未配置 = 置灰禁点。
    async function doReconcile() {
      busy.value.reconcile = true;
      try {
        await mptApi.post('/reconcile', {});
        showActionStart('全量对账', '已开始全量对账（后台执行），完成后发通知');
        loadProgress();
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '全量对账失败', false);
      } finally {
        busy.value.reconcile = false;
      }
    }
    async function doConfirmTransferred() {
      busy.value.confirm = true;
      try {
        await mptApi.post('/confirm_transferred', { subscribe_id: '' });
        showActionStart('确认回写', '已开始确认回写（后台执行），完成后发通知');
        loadProgress();
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '确认回写失败', false);
      } finally {
        busy.value.confirm = false;
      }
    }
    const washConfirmPending = computed(() => washConfirmUntil.value > Date.now());
    async function doCancelWashConfirm() {
      try {
        await mptApi.post('/cancel_wash_confirm', {});
        washConfirmUntil.value = 0;
        showNotice('已取消一键洗版确认', true);
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '取消失败', false);
      }
    }
    async function waitWashDoneAndReload(watchAction) {
      const deadline = Date.now() + 15 * 60 * 1e3;
      while (!snapPollDead && Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 5e3));
        if (snapPollDead) return
        try {
          const p = await mptApi.get('/progress');
          if (snapPollDead) return
          const list = Array.isArray(p?.action_progresses) && p.action_progresses.length
            ? p.action_progresses : [p?.action_progress];
          const ap = list.find((x) => x && String(x.action || '') === watchAction);
          if (!ap || ap.status !== 'running') break
        } catch { break }
      }
      if (snapPollDead) return
      await washCardRef.value?.reload();
      await loadProgress();
    }
    async function doWash() {
      busy.value.wash = true;
      try {
        const data = await mptApi.post('/wash_collect', {});
        if (data.confirm_pending) {
          washConfirmUntil.value = Date.now() + 6e4;
          if (washTimer) clearTimeout(washTimer);
          washTimer = setTimeout(() => { washConfirmUntil.value = 0; }, 6e4);
          showNotice(data.message || '一键洗版将扫描 Emby 全库已有资源、找出优先级明确更高的升级候选（只读收集，暂不下载/扣分），请在 60 秒内再次点击确认', true);
          return
        }
        washConfirmUntil.value = 0;
        const watchAction = data.resumed ? '自动扫库' : '一键洗版';
        showActionStart(watchAction, data.resumed ? '已从断点继续一键洗版扫描（候选保留，只读收集，暂不下载/扣分），完成后发通知' : '已开始一键洗版扫描（只读收集，暂不下载/扣分），完成后发通知');
        loadProgress();
        void waitWashDoneAndReload(watchAction);
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '一键洗版失败', false);
      } finally {
        busy.value.wash = false;
      }
    }
    async function doTestConnection() {
      busy.value.test = true;
      try {
        await mptApi.post('/test_connection', {});
        showNotice('连接测试完成', true);
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '连接测试失败', false);
      } finally {
        busy.value.test = false;
      }
    }
    const gapfillConfirmPending = computed(() => gapfillConfirmUntil.value > Date.now());
    async function waitGapfillDoneAndReload() {
      const deadline = Date.now() + 10 * 60 * 1e3;
      while (!snapPollDead && Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 5e3));
        if (snapPollDead) return
        try {
          const p = await mptApi.get('/progress');
          if (snapPollDead) return
          const list = Array.isArray(p?.action_progresses) && p.action_progresses.length
            ? p.action_progresses : [p?.action_progress];
          const stillRunning = list.some((ap) => ap && ap.status === 'running'
            && String(ap.action || '').includes('补全'));
          if (!stillRunning) break
        } catch {
          break
        }
      }
      if (snapPollDead) return
      await gapfillCardRef.value?.reload();
      await loadProgress();
    }
    async function doGapfillCollect() {
      busy.value.gapfill = true;
      try {
        const data = await mptApi.post('/gapfill_collect', {});
        if (data.confirm_pending) {
          gapfillConfirmUntil.value = Date.now() + 6e4;
          if (gapfillTimer) clearTimeout(gapfillTimer);
          gapfillTimer = setTimeout(() => {
            gapfillConfirmUntil.value = 0;
          }, 6e4);
          showNotice('一键补全将统计全部已播缺集、按剧并行搜索 MP 与 TTD 并各出一个最优方案（只读收集，暂不下载/扣分），请在 60 秒内再次点击确认', true);
        } else if (data.started) {
          gapfillConfirmUntil.value = 0;
          showNotice('已开始收集一键补全双方案候选表（后台按剧搜索 MP 与 TTD），完成后在页面提示', true);
          loadProgress();
          void waitGapfillDoneAndReload();
        }
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '一键补全失败', false);
      } finally {
        busy.value.gapfill = false;
      }
    }
    async function doCancelGapfill() {
      try {
        await mptApi.post('/cancel_gapfill', {});
        gapfillConfirmUntil.value = 0;
        showNotice('已取消一键补全确认', true);
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '取消失败', false);
      }
    }
    async function doRefreshSnapshot() {
      busy.value.refresh = true;
      try {
        await mptApi.post('/refresh_snapshot', {}, { timeoutMs: 120000 });
        showActionStart('刷新快照', '已开始刷新显示快照（后台聚合，约 40–60 秒完成），稍后自动更新');
        await pollSnapshotUntilFresh();
      } catch (e) {
        showNotice(e instanceof Error ? e.message : '刷新快照失败', false);
      } finally {
        busy.value.refresh = false;
      }
    }
    const selectedShow = computed(() => {
      if (selectedSid.value === null || !snapshot.value) return null
      return (snapshot.value.shows || []).find((s) => String(s.sid) === String(selectedSid.value)) || null
    });
    // 2.4.47（老板 19:28/19:29）：详情返回回到点击前位置（全局所有入口一致，
    // 含订阅中心海报墙/候选表/记录卡片），不再回订阅中心顶部。
    // 进详情前记滚动位置（window 与实际滚动容器都记），返回时恢复；
    // 列表重渲染高度变化时多次重试对齐。
    let savedScroll = null;
    function captureScroll() {
      const els = [];
      document.querySelectorAll('*').forEach((el) => {
        if (el.scrollTop > 0 && el.scrollHeight > el.clientHeight + 4) els.push(el);
      });
      savedScroll = { y: window.scrollY || 0, els: els.map((el) => ({ el, top: el.scrollTop })) };
    }
    function restoreScroll() {
      if (!savedScroll) return
      const { y, els } = savedScroll;
      const apply = () => {
        window.scrollTo({ top: y });
        els.forEach(({ el, top }) => { if (el.isConnected) el.scrollTop = top; });
      };
      apply()
      ;[50, 150, 350, 700].forEach((ms) => setTimeout(apply, ms));
    }
    async function goDetail(sid) {
      captureScroll();
      selectedSid.value = sid;
      try {
        await mptApi.post('/select_show', { subscribe_id: String(sid) });
      } catch {
      }
      window.scrollTo({ top: 0 });
    }
    async function goOverview() {
      selectedSid.value = null;
      try {
        await mptApi.post('/select_show', { subscribe_id: '' });
      } catch {
      }
      setTimeout(restoreScroll, 80);
    }
    function onProtectChange(list) {
      if (snapshot.value && Array.isArray(list)) {
        snapshot.value = { ...snapshot.value, wash_protected: list };
      }
    }
    const totals = computed(() => snapshot.value?.totals || {});
    const shows = computed(() => snapshot.value?.shows || []);
    const activeShows = computed(() => shows.value.filter((b) => b.state === 'R'));
    const pausedShows = computed(() => shows.value.filter((b) => b.state !== 'R'));
    const actRangeEps = computed(() => Number(totals.value.active_range_eps ?? activeShows.value.reduce((s, b) => s + Number(b.range_eps || 0), 0)));
    const actHaveEps = computed(() => Number(totals.value.active_have_eps ?? activeShows.value.reduce((s, b) => s + Number(b.have_eps || 0), 0)));
    const actMissEps = computed(() => Number(totals.value.active_missing_eps ?? activeShows.value.reduce((s, b) => s + Number(b.missing_eps || 0), 0)));
    const actMissSubs = computed(() => Number(totals.value.active_missing_subs ?? activeShows.value.filter((b) => Number(b.missing_eps || 0) > 0).length));
    const actUnairedEps = computed(() => Number(totals.value.active_unaired_eps ?? activeShows.value.reduce((s, b) => s + Number(b.unaired_eps || 0), 0)));
    const pausedMissEps = computed(() => Number(totals.value.paused_missing_eps ?? pausedShows.value.reduce((s, b) => s + Number(b.missing_eps || 0), 0)));
    const actPct = computed(
      () => actRangeEps.value > 0 ? Math.max(0, Math.min(actMissEps.value > 0 ? 99 : 100, Math.floor(actHaveEps.value * 100 / actRangeEps.value))) : 100
    );
    const missSub = computed(() => {
      let s = actMissEps.value ? `${actMissSubs.value} 部有已播缺集` : `${activeShows.value.length} 部已播全部追齐`;
      if (actUnairedEps.value) s += ` · 待播 ${actUnairedEps.value} 集`;
      if (pausedMissEps.value) s += ` · 非在追缺 ${pausedMissEps.value} 集`;
      return s
    });
    const monEn = computed(() => Number(totals.value.monitor_enabled || 0));
    const monTot = computed(() => Number(totals.value.mp_total || totals.value.monitor_total || 0));
    const overdueN = computed(() => Number(totals.value.monitor_overdue || 0));
    const unlN = computed(() => Number(totals.value.unlinked || 0));
    const inFlightTipRows = computed(() => {
      const s = snapshot.value || {};
      const v2 = s.v2_summary || {};
      const bySid = v2.by_sid || {};
      const showBySid = new Map((s.shows || []).map((sh) => [String(sh.sid), sh]));
      const stMap = {
        CLAIMED: '已认领待提交',
        SUBMITTED: '已提交下载/转存',
        DOWNLOADING: '下载中',
        TRANSFERRED: '转存待整理',
        ORGANIZED: '已整理待 Emby 验真',
        VERIFY_WARN: 'Emby 验真超时告警'
      };
      const rows = [
        { key: 'pool', label: '订阅联动', value: `已联 ${Math.max(0, monTot.value - unlN.value)} / ${monTot.value} 部（纯搜索池模式）`, tone: 'ok' }
      ];
      let idx = 0;
      for (const [sidKey, list] of Object.entries(bySid)) {
        if (!Array.isArray(list)) continue
        const sh = showBySid.get(String(sidKey)) || {};
        const title = sh.title || `订阅 #${sidKey}`;
        for (const c of list) {
          if (!c) continue
          const epTxt = c.season && c.episode ? `S${String(c.season).padStart(2, '0')}E${String(c.episode).padStart(2, '0')}` : (sh.kind === 'movie' ? '电影' : '整部');
          const stTxt = stMap[String(c.state || '')] || String(c.state || '处理中');
          const chTxt = c.channel ? ` · ${c.channel}` : '';
          rows.push({
            key: `if-${idx++}`,
            label: `《${title}》${epTxt}`,
            value: `${stTxt}${chTxt}`,
            tone: String(c.state || '') === 'VERIFY_WARN' ? 'warn' : ''
          });
          if (idx >= 12) break
        }
        if (idx >= 12) break
      }
      if (idx === 0) {
        rows.push({ key: 'empty', label: '在途任务', value: '当前无在途下载或待验真任务' });
      }
      return rows
    });
    const orgToday = computed(() => Number(totals.value.organized_today_eps || 0));
    const trToday = computed(() => Number(totals.value.transferred_today_eps || 0));
    const wbRounds = computed(() => Number(snapshot.value?.writeback_daily?.rounds || 0));
    const wbWritten = computed(() => Number(snapshot.value?.writeback_daily?.written || 0));
    const re0 = computed(() => snapshot.value?.re0_status || {});
    const haven = computed(() => snapshot.value?.hdhaven_status || {});
    const ptsVal = computed(() => {
      const p = re0.value.points;
      const h = haven.value.points;
      const re0Txt = p !== null && p !== void 0 ? `Re0 ${p}` : 'Re0 未知';
      const havenTxt = h !== null && h !== void 0 ? `栖影 ${h}` : '栖影 未知';
      return `${re0Txt} · ${havenTxt} 分`
    });
    // 2.6.90：积分卡名称暗色、数字提亮（Re0/栖影标签 dim，积分数字 bright）
    const ptsValHtml = computed(() => {
      const p = re0.value.points;
      const h = haven.value.points;
      const dim = 'color: var(--mpt-text-3); font-size: 15px; font-weight: 600';
      const bright = 'color: var(--mpt-text-1); font-weight: 800';
      const re0Num = p !== null && p !== void 0 ? String(p) : '未知';
      const havenNum = h !== null && h !== void 0 ? String(h) : '未知';
      return `<span style="${dim}">Re0</span> <span style="${bright}">${re0Num}</span> <span style="${dim}">· 栖影</span> <span style="${bright}">${havenNum}</span> <span style="${dim}">分</span>`
    });
    const todaySpent = computed(() => Number(totals.value.today_points_spent || 0));
    const todaySpentSub = computed(() => {
      const by = totals.value.today_points_by_source || {};
      const re0Cap = Number(quickCfg.value.daily_points_cap) || 100;
      const havenCap = Number(quickCfg.value.hdhaven_daily_points_cap) || 100;
      return `Re0 ${Number(by.re0 || 0)}/${re0Cap} · 栖影 ${Number(by.hdhaven || 0)}/${havenCap} 分（分开记账）`
    });
    const checkedIn = computed(() => re0.value.checked_in_today);
    const signinDays = computed(() => re0.value.signin_days_total);
    // 2.6.90：签到积分按 Re0 / 栖影分开显示（栖影接口暂无签到获分字段，显 — 不编造）
    const chkEarnedTxt = (st) => {
      const earned = st ? st.today_earned_points : null;
      if (earned !== null && earned !== void 0) return `+${earned}`
      if (st && st.checked_in_today === true) return '已签到'
      if (st && st.checked_in_today === false) return '未签到'
      return '—'
    };
    const chkVal = computed(() => `Re0 ${chkEarnedTxt(re0.value)} · 栖影 ${chkEarnedTxt(haven.value)} 分`);
    const chkValHtml = computed(() => {
      const dim = 'color: var(--mpt-text-3); font-size: 15px; font-weight: 600';
      const bright = 'color: var(--mpt-text-1); font-weight: 800';
      return `<span style="${dim}">Re0</span> <span style="${bright}">${chkEarnedTxt(re0.value)}</span> <span style="${dim}">· 栖影</span> <span style="${bright}">${chkEarnedTxt(haven.value)}</span> <span style="${dim}">分</span>`
    });
    const chkIcon = computed(
      () => checkedIn.value === true ? 'mdi-calendar-check-outline' : checkedIn.value === false ? 'mdi-calendar-alert' : 'mdi-calendar-question'
    );
    // 2.6.91：签到副行 Re0/栖影累计天数并排（栖影接口暂无累计天数显 - 不编造）
    const havenSigninDays = computed(() => haven.value.signin_days_total);
    const chkSub = computed(() => `${checkedIn.value === true ? '已签到' : checkedIn.value === false ? '未签到' : '签到状态未知'} · Re0/栖影 累计签到 ${signinDays.value !== null && signinDays.value !== void 0 ? String(signinDays.value) : '-'}/${havenSigninDays.value !== null && havenSigninDays.value !== void 0 ? String(havenSigninDays.value) : '-'} 天`);
    const ttdLiveOk = computed(() => !!re0.value.ok);
    const embyOk = computed(() => !!snapshot.value?.emby_ok);
    const connVal = computed(() => ttdLiveOk.value && embyOk.value ? '连接正常' : ttdLiveOk.value || embyOk.value ? '部分异常' : '连接异常');
    const connIcon = computed(
      () => ttdLiveOk.value && embyOk.value ? 'mdi-lan-connect' : ttdLiveOk.value || embyOk.value ? 'mdi-lan-pending' : 'mdi-lan-disconnect'
    );
    const connAccent = computed(
      () => ttdLiveOk.value && embyOk.value ? 'var(--mpt-green)' : ttdLiveOk.value || embyOk.value ? 'var(--mpt-orange)' : 'var(--mpt-red)'
    );
    const embyReason = computed(() => String(snapshot.value?.emby_error || ''));
    const ttdReason = computed(() => String(snapshot.value?.re0_status?.error || ''));
    const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const connSub = computed(() => {
      const t = ttdLiveOk.value ? '正常' : `异常：${(ttdReason.value || '原因未知').slice(0, 18)}`;
      const e = embyOk.value ? '正常' : `异常：${(embyReason.value || '原因未知').slice(0, 18)}`;
      return `TTD ${t} · Emby ${e}`
    });
    const connSubHtml = computed(() => {
      const ttdWord = ttdLiveOk.value ? `<span style="color:var(--mpt-green)">正常</span>` : `<span style="color:var(--mpt-red)">异常：${escHtml((ttdReason.value || '原因未知').slice(0, 18))}</span>`;
      const embyWord = embyOk.value ? `<span style="color:var(--mpt-green)">正常</span>` : `<span style="color:var(--mpt-red)">异常：${escHtml((embyReason.value || '原因未知').slice(0, 18))}</span>`;
      return `TTD ${ttdWord} · Emby ${embyWord}`
    });
    const connSubFull = computed(() => {
      const ttdDetail = ttdLiveOk.value ? 'TTD 正常（HTTP 200）' : `TTD 异常：${ttdReason.value || '原因未知'}`;
      const embyDetail = embyOk.value ? 'Emby 正常' : `Emby 异常：${embyReason.value || '原因未知'}`;
      return `${ttdDetail} · ${embyDetail}`
    });
    const hdrDotColor = computed(() => connAccent.value);
    const genHhmm = computed(() => {
      const g = snapshot.value?.generated_at || '';
      const m = g.match(/T(\d{2}):(\d{2})/);
      return m ? `${m[1]}:${m[2]}` : ''
    });
    const genDateTime = computed(() => {
      const g = snapshot.value?.generated_at || '';
      const m = g.match(/(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
      return m ? `${m[2]}-${m[3]} ${m[4]}:${m[5]}` : '时间未知'
    });
    const snapshotAgeMin = computed(() => {
      const g = snapshot.value?.generated_at || '';
      if (!g) return null
      const t = new Date(g).getTime();
      if (Number.isNaN(t)) return null
      return (Date.now() - t) / 6e4
    });
    const snapshotWarn = computed(() => {
      if (!snapshot.value) return ''
      const parts = [];
      if (snapshot.value.ok !== true) parts.push(snapshot.value.partial ? '快照部分失败' : '快照生成失败');
      if (snapshotAgeMin.value !== null && snapshotAgeMin.value > 60) parts.push(`快照已过期 ${Math.floor(snapshotAgeMin.value)} 分钟`);
      return parts.join(' · ')
    });
    // P1-11（a）：切回页面时，若快照已过期（generated_at 超过 SNAP_STALE_MIN 分钟）
    // 才重新加载快照；不轮询、不新增指纹接口。只调 GET /snapshot（读已建好的快照，
    // 不触发后端重建）。loading / snapVisRefreshing / snapPolling 三重 guard 防止
    // 与初始加载、手动刷新重建、重复触发互相干扰；visibilitychange 只在可见切换时
    // 触发一次，重载本身不产生新的 visibility 事件，不会形成刷新循环。
    const SNAP_STALE_MIN = 5;
    let snapVisRefreshing = false;
    async function onVisChange() {
      if (document.hidden) return
      void loadProgress(); // 2.4.90：切回页面立即恢复进度条，不等定时器
      if (loading.value || snapVisRefreshing || snapPolling) return
      const age = snapshotAgeMin.value;
      if (snapshot.value && age === null) return
      if (snapshot.value && age !== null && age <= SNAP_STALE_MIN) return
      snapVisRefreshing = true;
      try {
        await loadSnapshot();
      } finally {
        snapVisRefreshing = false;
      }
    }
    // 2.4.52（老板 22:56）：双作业状态栏——洗版/补全各一栏，标题/进度/暂停继续/副文各自独立。
    const runningProgresses = computed(() => {
      const raw = progressInfo.value?.action_progresses;
      const list = Array.isArray(raw) && raw.length ? raw : (progressInfo.value?.action_progress ? [progressInfo.value.action_progress] : []);
      return list
        .filter(p => p && typeof p === 'object' && (p.status === 'running' || p.status === 'paused'))
        .map(p => {
          const action = String(p.action || '操作');
          const current = Number(p.current || 0);
          const total = Number(p.total || 0);
          const message = String(p.message || '');
          const paused = p.status === 'paused';
          const pct = total > 0 ? Math.round(current * 100 / total) : 0;
          // 2.4.52（老板 22:54）：自动扫库标题「一键洗版·自动扫库中」，暂停态同口径。
          const title = action === '自动扫库'
            ? (paused ? '一键洗版·自动扫库暂停中' : '一键洗版·自动扫库中')
            : action + (paused ? '暂停中' : '进行中…');
          // 2.4.49（老板 21:57）：暂停后副文改暂停中口径，不再显示「正在扫描」。
          let msg = message || '正在处理，点更新进度';
          if (paused) {
            const t = (message.match(/《([^》]+)》/) || [])[1];
            msg = `${t ? `已暂停在《${t}》` : '已暂停'}（${current}/${total}，${pct}%）· 断点与候选保留`;
          }
          return { action, current, total, message, paused, pct, title, msg }
        })
    });
    const runningProgress = computed(() => runningProgresses.value[0] || null);
    // 2.4.48（老板 21:41）：进度区暂停/继续，断点保留候选不丢，补全洗版一致。
    async function togglePause(p) {
      if (!p) p = runningProgress.value;
      if (!p) return
      const base = p.action.includes('补全') ? '/gapfill' : '/wash';
      // 2.4.50（老板 22:23）：点击立即乐观更新（按钮/标题/副文即时切换），
      // 后端确认后 loadProgress 对齐，失败回滚并提示。补全洗版一致。
      const prev = progressInfo.value;
      pauseOptimistic = { action: p.action, status: p.paused ? 'running' : 'paused', until: Date.now() + 15000 };
      if (prev) {
        const fix = x => String(x?.action || '') === p.action ? { ...x, status: p.paused ? 'running' : 'paused' } : x;
        progressInfo.value = {
          ...prev,
          action_progress: prev.action_progress ? fix(prev.action_progress) : prev.action_progress,
          action_progresses: Array.isArray(prev.action_progresses) ? prev.action_progresses.map(fix) : prev.action_progresses
        };
      }
      showNotice(p.paused ? '已继续（从断点续扫）' : '已暂停（断点与候选保留）', p.paused, p.paused ? 'success' : 'warning');
      try {
        await mptApi.post(base + (p.paused ? '_resume' : '_pause'), {});
        await loadProgress();
      } catch (e) {
        pauseOptimistic = null;
        progressInfo.value = prev;
        showNotice(e instanceof Error ? e.message : '暂停/继续失败', false);
      }
    }
    const bgTaskDefs = [
      { id: 'wash', name: '一键洗版', cycle: '手动', interval: null, api: '/wash_collect', btn: '立即洗版', params: {} },
      { id: 'wash_auto', name: '洗版自动扫库', cycle: '每月', interval: null, api: '/wash_auto_trigger', btn: '立即扫库', params: {} },
      { id: 'gapfill', name: '一键补全', cycle: '手动', interval: null, api: '/gapfill_collect', btn: '立即补全', params: {} },
      { id: 'writeback_now', name: '立即回写', cycle: '手动', interval: null, api: '/confirm_transferred', btn: '立即回写', params: {} },
      { id: 'writeback', name: '回写轮询', cycle: '1 小时', interval: 3600, api: '/confirm_transferred', btn: '立即回写', params: {} },
      { id: 'reconcile', name: '全量对账', cycle: '24 小时', interval: 86400, api: '/reconcile', btn: '立即对账', params: {} },
      { id: 'verify_refresh', name: 'Emby 验真刷新', cycle: '手动', interval: null, api: '/verify_refresh', btn: '立即验真', params: {} },
      { id: 'snapshot', name: '刷新', cycle: '每轮回写', interval: 3600, api: '/refresh_snapshot', btn: '立即刷新', params: {} }
    ];
    const bgTasks = computed(() => bgTaskDefs);
    const runtimeSummary = computed(() => {
      const s = snapshot.value || {};
      const v2 = s.v2_summary || {};
      const totals = s.totals || {};
      const mode = String(v2.gateway_mode || (s.quick_config && s.quick_config.v2_gateway_mode) || 'active');
      const gwMap = { active: ['拦截生效中 (active)', 'var(--mpt-green)'], shadow: ['影子观察 (shadow)', 'var(--mpt-gold)'], off: ['已关闭 (off)', 'var(--mpt-text-3)'] };
      const [gwText, gwColor] = gwMap[mode] || [mode, 'var(--mpt-text-1)'];
      const ch = v2.circuit_health || {};
      const openSvcs = Object.entries(ch).filter(([, st]) => st && String(st.state || '').toUpperCase() !== 'CLOSED').map(([k]) => k);
      const cbText = openSvcs.length ? `熔断: ${openSvcs.join(', ')}` : '全部正常 (CLOSED)';
      const cbColor = openSvcs.length ? 'var(--mpt-red)' : 'var(--mpt-green)';
      const inFlight = Number(v2.in_flight_count || 0);
      const warnCnt = Number(v2.verify_warn_count || 0);
      const inFlightText = warnCnt > 0 ? `${inFlight} 条（${warnCnt} 条验真告警）` : `${inFlight} 条`;
      const inFlightColor = warnCnt > 0 ? 'var(--mpt-orange)' : (inFlight > 0 ? 'var(--mpt-blue-sub)' : 'var(--mpt-text-1)');
      const spent = Number(totals.today_points_spent || 0);
      const cap = Number(v2.daily_points_cap || (s.quick_config && s.quick_config.daily_points_cap) || 100);
      const ptsText = `${spent} / ${cap} 分`;
      const ptsColor = spent >= cap ? 'var(--mpt-red)' : (spent > 0 ? 'var(--mpt-gold)' : 'var(--mpt-text-1)');
      return { gwText, gwColor, cbText, cbColor, inFlightText, inFlightColor, ptsText, ptsColor }
    });
    const runningTaskIds = computed(() => {
      const ids = new Set();
      const map = {
        确认回写: ['writeback', 'writeback_now'],
        全量对账: ['reconcile'],
        一键洗版: ['wash'],
        一键补全缺集: ['gapfill'],
        自动扫库: ['wash_auto'],
        'Emby 验真刷新': ['verify_refresh'],
        刷新快照: ['snapshot']
      };
      for (const p of runningProgresses.value) {
        const list = map[p.action] || [];
        for (const id of list) ids.add(id);
      }
      return ids
    });
    let prevRunningMap = new Map();
    watch(
      () => progressInfo.value,
      (val) => {
        if (!val || typeof val !== 'object') return
        const curList = Array.isArray(val.action_progresses) && val.action_progresses.length
          ? val.action_progresses
          : (val.action_progress ? [val.action_progress] : []);
        const nextRunning = new Map();
        for (const p of curList) {
          if (!p || !p.action) continue
          const act = String(p.action);
          const st = String(p.status || '');
          if (st === 'running' || st === 'paused') {
            nextRunning.set(act, p);
          } else if (prevRunningMap.has(act) && (st === 'done' || st === 'error')) {
            const msg = String(p.message || '').trim() || (st === 'done' ? `${act}已完成` : `${act}执行失败`);
            showNotice(msg, st === 'done', st === 'done' ? 'success' : 'error');
            if (st === 'done') loadSnapshot();
          }
        }
        prevRunningMap = nextRunning;
      }
    );
    // 2.4.26（F-S7）：上海日期/时间走 helpers fmtCstDate/fmtCstHm（与 RecordsCard isTodayRec 同一入口）。
    function fmtBgTime(ts) {
      if (!ts) return '—'
      try {
        const d = new Date(ts * 1e3);
        const today = todayCst();
        const ds = fmtCstDate(d);
        const hm = fmtCstHm(d);
        if (ds === today) return hm
        return `${ds.slice(5, 7)}-${ds.slice(8, 10)} ${hm}`
      } catch {
        return '—'
      }
    }
    function bgRec(id) {
      if (id === 'writeback_now') id = 'writeback';
      const ts = progressInfo.value?.task_status;
      if (ts && typeof ts === 'object') {
        const rec = ts[id];
        if (rec && typeof rec === 'object') return rec
      }
      return null
    }
    function bgStatus(id) {
      if (id === 'wash_auto') {
        const aw = progressInfo.value?.wash_auto;
        if (aw && aw.enabled === false) return { text: '已关闭', cls: 'text-center text-no-wrap', style: 'color: var(--mpt-text-3);', err: '' }
        if (aw && aw.status === 'running') return { text: '运行中', cls: 'text-center text-no-wrap font-weight-bold', style: 'color: var(--mpt-blue);', err: '' }
        if (aw && aw.status === 'paused') return { text: '让路暂停', cls: 'text-center text-no-wrap font-weight-medium', style: 'color: var(--mpt-gold);', err: String(aw.pause_reason || '') }
        if (aw && aw.status === 'waiting') return { text: '待下轮', cls: 'text-center text-no-wrap font-weight-medium', style: 'color: var(--mpt-blue-sub);', err: '' }
      }
      const rec = bgRec(id);
      const lastResult = rec?.result ? String(rec.result) : '';
      const lastErr = rec?.error ? String(rec.error) : '';
      if (runningTaskIds.value.has(id)) return { text: '运行中', cls: 'text-center text-no-wrap font-weight-bold', style: 'color: var(--mpt-blue);', err: '' }
      if (lastResult === 'ok') return { text: '正常', cls: 'text-center text-no-wrap font-weight-medium', style: 'color: var(--mpt-green);', err: lastErr }
      if (lastResult === 'error') return { text: '异常', cls: 'text-center text-no-wrap font-weight-bold', style: 'color: var(--mpt-red);', err: lastErr }
      return { text: '未运行', cls: 'text-center text-no-wrap', style: 'color: var(--mpt-text-3);', err: '' }
    }
    function bgLast(t) {
      const rec = bgRec(t.id);
      const last = rec?.last_at ? Number(rec.last_at) : null;
      return fmtBgTime(last)
    }
    function bgNext(t) {
      if (t.id === 'wash_auto') {
        const aw = progressInfo.value?.wash_auto;
        if (aw && aw.next_due_at) return fmtBgTime(Number(aw.next_due_at))
        return '静默时推进'
      }
      const rec = bgRec(t.id);
      const last = rec?.last_at ? Number(rec.last_at) : null;
      if (t.interval && last) return fmtBgTime(last + t.interval)
      if (t.id === 'gapfill' || t.id === 'wash' || t.id === 'writeback_now' || t.id === 'verify_refresh') return '手动触发'
      return '—'
    }
    async function runBgTask(t) {
      if (busy.value['bg_' + t.id]) return
      // 2.4.87：立即洗版/补全走主按钮同一入口，处理 confirm_pending
      // 二次确认，不再把「待确认」误报成「已开始」。
      if (t.id === 'wash') return doWash()
      if (t.id === 'gapfill') return doGapfillCollect()
      busy.value['bg_' + t.id] = true;
      try {
        const data = await mptApi.post(t.api, t.params);
        if (data?.confirm_pending) {
          showNotice(data.message || `${t.name}需要再次点击确认`, true);
          return
        }
        showNotice(`已开始${t.name}（后台执行），完成后发通知`, true);
        loadProgress();
      } catch (e) {
        showNotice(e instanceof Error ? e.message : `${t.name}失败`, false);
      } finally {
        busy.value['bg_' + t.id] = false;
      }
    }
    const v2InFlightN = computed(() => Number(snapshot.value?.v2_summary?.in_flight_count || 0));
    const v2WarnN = computed(() => Number(snapshot.value?.v2_summary?.verify_warn_count || 0));
    const ruleItems = [
      { title: '1. 唯一指挥与防重账本', pts: ['**MpTtdLink** 是统一认领与裁决大脑；TTD 订阅降级为纯搜索发现池（默认停用自动转存），**ttd-toolbox** 负责 Re0 监控并接入 MP 统一认领账本。', '无论免费还是付费、MP 还是网盘，提交前都先经过统一认领账本，从源头杜绝跨渠道重复下载与重复扣分。'], icon: 'mdi-shield-lock-outline', accent: 'var(--mpt-purple)' },
      { title: '2. 免费秒转先行，站点后台洗版', pts: ['缺集时先看网盘 **0 分免费 / 已解锁** 最优源，立即秒转先看；同时 MP 设为待入库(P)不撞车；**整理成功即解除 P 恢复在追(R)**、回写画质并转洗版（不等 Emby 扫到），MP 若有更好免费资源再后台静默升级。', '不设 **1080p** 死门槛，480p/720p 珍稀老片同样自动入库；仅当 MP 存在显著跨档健康热种时才直接走站点。'], icon: 'mdi-flash-outline', accent: 'var(--mpt-blue)' },
      { title: '3. 积分未知按 0 分尝试（硬顶防误扣）', pts: ['Re0 积分字段未知时，默认按 **0 分/免费** 正常尝试选片和洗版，并在转存时强制向 TTD 传 **`max_points=0`** 硬顶。', '真免费直接转存成功；若服务端核对实际需扣分则直接硬拦截，**0 积分误扣**（也可在配置页切回直接跳过）。'], icon: 'mdi-shield-check-outline', accent: 'var(--mpt-green)' },
      { title: '4. 付费兜底与预算硬顶', pts: ['花积分只为解决「有没有」：仅在真正缺集、无免费网盘且 MP 无源（或下载超时失败）时触发。', '单集上限默认 **10 分**、全系统共享日上限默认 **100 分**（均可自定义）；新播 2 小时内剧集默认先观望 **35 分钟** 等免费源，付费选片支持 **省分优先 / 均衡 / 画质优先** 三档。'], icon: 'mdi-coins', accent: 'var(--mpt-gold)' },
      { title: '5. 洗版铁律：零积分 + 三尺合一', pts: ['任何已有资源的升级/洗版 **强制 0 积分**，绝不花积分买升级；自动扫库只产候选，绝不未经确认自动执行。', '唯一主尺用 MP 规则组顺序（去除站内促销假象），副尺按 **片源 → 动态范围（杜比>HDR10+>HDR10=Vivid>HDR>SDR，HQ 标签排 10bit 前）→ 分辨率 → 高码 → 单集平均大小** 严格比对（来源只比到 WEB-DL，未识别等同 WEB-DL）。'], icon: 'mdi-swap-horizontal-bold', accent: 'var(--mpt-pink)' },
      { title: '6. 只升不降 · 同规格体积门槛可自定', pts: ['升分辨率、升片源、升杜比视界/HDR、补中字/特效字幕 **不卡体积差**，绝不误杀补字幕或升画质。', '分辨率/片源/HDR/中字全一致的同规格换压制组，须体积大出 **≥ 自定义阈值（默认 20%）** 才允许洗版，拒绝微弱差异来回折腾。'], icon: 'mdi-scale-balance', accent: 'var(--mpt-purple)' },
      { title: '7. Emby 实查才算真入库', pts: ['下载/转存成功 ≠ 整理成功 ≠ 真入库；一律以 **Emby 实时 MediaSource 识别结果** 为唯一真入库标准。', '整理成功即解除待定(P)恢复在追(R)并回写进洗版，不等 Emby 扫到；115 实文件整理后自动先刷 **CD2 目录缓存**，再延迟 60 秒 / 900 秒精准通知 Emby 扫单库，Emby 未扫到时 **20 分钟内标待 Emby 验真**，超 20 分钟仍未入库挂出 **入库告警** 并支持一键重刷验真。'], icon: 'mdi-check-decagram-outline', accent: 'var(--mpt-green)' },
      { title: '8. 最初来源 + 最终状态 · 中间阶段按需展开', pts: ['同一文件默认只显示 **1 行：最初来源 + 最终状态**（已入库·本地/115/STRM），不是每条必经的固定流水线；115 整理、分享 STRM 等中间阶段默认隐藏，查看全部/筛选展开/详情页才显示。', '最初来源（如 MP 某站点或 115/Re0）永久锁定，绝不被午夜上云或分享 STRM 覆盖；**双源须验两个不同版本实文件同时真实存在**，同文件演进（实文件→分享 STRM、源已删）不标双源。'], icon: 'mdi-timeline-clock-outline', accent: 'var(--mpt-blue)' },
      { title: '9. 手动暂停最高权 · 不再互相覆盖', pts: ['支持在 MP 订阅页或本控制台剧集详情页一键 **手动暂停(S)**；手动暂停后所有插件与 Re0 全部停手（免费与付费一律阻断），绝不会自动恢复。', '只有 **订阅助手（自用版）** 因全集待播自动触发的 **系统暂停(S)**，才会在开播日自动恢复为 **在追(R)**。'], icon: 'mdi-pause-circle-outline', accent: 'var(--mpt-gold)' },
      { title: '10. 删种冷却与下载耐心兜底', pts: ['手动删种记为 **主动删除**（不算红色失败），并自动对同指纹进入 **7 天冷却期**（可自定义）防反复重下。', 'MP 站点下载享动态耐心监控：**3 小时死种** 自动切换兜底，**活种慢速** 最多宽限 **48 小时** 不误杀。', '转存 **失败 3 次或 2 小时超时**（含未识别）解除待定(P)恢复在追(R)；**SAP 3 小时孤儿待定**兜底防永久卡 P；近 **48 小时整理失败**且 Emby 确认未入库才回收释放重补。'], icon: 'mdi-timer-sand', accent: 'var(--mpt-green)' },
      { title: '11. 渠道与来源划分（2.6.44 定稿）', pts: ['渠道只认最初获取证据：**MP搜索 / MP-RSS / TTD搜索 / 频道监控 / 手动链接 / 115网盘**，后续传 115 与分享整理只是阶段、不覆盖渠道；来源简化「渠道 · 详情」（MP-RSS · 观众/TTD搜索 · Re0/频道监控 · Re0，渠道看触发行为不看归属），MP 无触发证据只显 MP-PT/站点。', '状态筛选无「扣分」，扣分经 TTD搜索 来源末位「扣积分」查找；验真 20 分钟展示、60 分钟 VERIFY_WARN 告警。'], icon: 'mdi-source-branch', accent: 'var(--mpt-blue)' }
    ];
    const richSpans = (text, accent) => {
      const out = [];
      text.split('**').forEach((seg, i) => {
        if (!seg) return
        if (i % 2 === 1) {
          out.push(createElementVNode('span', { style: { 'font-weight': '700', color: accent } }, seg));
        } else {
          out.push(createTextVNode(seg));
        }
      });
      return out
    };
    const flowDiagrams = [
      { title: '新订阅创建与首次入库（三层漏斗）', sub: '电影 / 剧集通用', desc: '从新建订阅到 Emby 真入库的全自动闭环', icon: 'mdi-rocket-launch-outline', accent: 'var(--mpt-blue)', steps: [
        { t: 'MP 创建订阅 & 同步白名单', d: 'MP 是唯一订阅源；**同步挂 45 秒首轮探源锁**（MP 首轮命中 PT 最多等 25 秒，超时暂缓 PT、补全结束交回重搜，防 MP 抢跑撞车）；立即单向同步至 TTD 纯搜索发现池（默认停用自动转存），电影/剧集分键隔离。', time: '⏱ **立即**', tag: 'MP 源头' },
        { t: 'Emby 实查缺集 & 统一认领', d: '以 Emby 在库为唯一基准算出真实已播缺集；提交前原子写入统一认领账本防重。', time: '⏱ 先验库再选片', tag: '防重账本' },
        { t: '第 1 层：网盘 0 分免费最优秒转', d: '含 115 免费 / Re0 免费 / 已解锁 0 分（积分未知默认按 0 分尝试并服务端 max_points=0 硬顶）；秒转期间 MP 置 **待入库(P)** 防撞车；**整理成功即解除 P 恢复在追(R)** 并回写转洗版（不等 Emby 扫到），由 MP 免费升级。', time: '⏱ 秒级转存先看', tag: '0 分优先' },
        { t: '第 2 层：MP 免费站点下载', d: '无网盘免费源（或 MP 有跨档快热种）时走 MP 免费站点；动态耐心监控：**3 小时死种**切兜底，**活种慢速**宽限至 **48 小时**。', time: '⏱ 免费高画质', tag: 'MP 站点' },
        { t: '第 3 层：Re0 付费性价比兜底', d: '仅在真缺 + 无免费 + MP 无源/超时时触发；新播集先观望 **35 分钟**；按 **省分/均衡/画质** 三档与单集/日上限原子预留预算。', time: '⏱ 单集 ≤10 分', tag: '付费兜底' },
        { t: 'CD2 刷新 + Emby 验真', d: '整理成功已解除待定并回写；再刷 CD2 目录缓存，延迟 60s/900s 精准通知 Emby 扫库；Emby 未扫到时 20 分钟内标 **待 Emby 验真**（展示窗）、整理超 60 分钟转 **VERIFY_WARN** 告警，实查识别后发 **真入库** 通知。', time: '⏱ 20 分钟未扫到自动告警', tag: 'Emby 验真' }
      ] },
      { title: '日常追更与多渠道防重', sub: '实时推送 + 定时补漏', desc: '新集播出后 MP、Re0 频道与定时补搜协同不撞车', icon: 'mdi-sync', accent: 'var(--mpt-green)', steps: [
        { t: '新集开播进入追更范围', d: '系统暂停(S) 的待播剧由 **订阅助手（自用版）** 到开播日自动恢复 **在追(R)**；手动暂停(S) 绝不自动恢复。', time: '⏱ 开播自动唤醒', tag: '状态控制' },
        { t: '多渠道发现资源，统一过认领门控', d: '', cols: [
          { label: 'MP 站点监控', text: '进入 ResourceDownload 链式网关校验认领锁与删种冷却。', color: '#c084fc' },
          { label: 'Re0 频道 gate', text: '每 5 分钟拉帖，电影+剧集都认；免费直转（先过统一认领），付费须四条件全满（无已有/无下载/无转存/最先到达）+单集/日预算，待定(P)/暂停(S) 不付费。', color: '#fbbf24' }
        ], note: '谁先抢到统一认领锁谁执行，其余渠道自动避让，零重复扣分。', time: '⏱ 原子互斥', tag: '统一网关' },
        { t: '转存待入库(P) → 整理成功回写', d: '网盘先拿到时 MP 暂置待入库(P)；**整理成功进媒体库即解除 P 恢复在追(R)**、回写画质优先级进洗版，不等 Emby 扫到（未扫到 20 分钟内标待 Emby 验真）。', time: '⏱ 实时同步', tag: '闭环回写' },
        { t: '超时自愈与手动删种冷却', d: '转存失败 3 次或 2 小时超时解除待定释放重选；SAP 3 小时孤儿待定兜底；近 48 小时整理失败且 Emby 未入库才回收；手动删种记为 **主动删除** 并进入 7 天冷却不重复拉取。', time: '⏱ 异常可恢复', tag: '异常自愈' }
      ] }
    ];
    const extraFlowDiagrams = [
      { title: '零分洗版与三尺合一', sub: '自动扫库 + 手动确认', desc: '只升不降、严禁花积分、同规格体积增幅可自定', icon: 'mdi-auto-fix', accent: 'var(--mpt-purple)', steps: [
        { t: '全库静默扫库 / 手动一键洗版', d: '每月一轮静默扫库（忙时自动让路 MP/Emby），新入库插队小扫；只产候选入 PG 表，绝不自动执行。', time: '⏱ 断点持久化', tag: '扫描发现' },
        { t: '三尺合一严格比对', d: '主尺用 MP 规则组（去站内免费促销假象），副尺比片源 → 动态范围（杜比>HDR10+>HDR10=Vivid>HDR>SDR，HQ 标签排 10bit 前）→ 分辨率 → 高码 → 单集平均大小。', time: '⏱ 旧实文件 vs 新候选', tag: '统一标尺' },
        { t: '双层升级守卫', d: '升分辨率/片源/杜比视界/补中字不卡体积差；同规格换压制组须体积大出 **≥ 自定义阈值（默认 20%）**，绝不降档、绝不花积分。', time: '⏱ 配置页可自定 %', tag: '硬守卫' },
        { t: '人工筛选与确认执行', d: '候选表支持按跨分辨率 / 杜比视界 / 补中字筛选，确认后走统一认领执行并对照洗版前基线完成 Emby 验真。', time: '⏱ 可单条或批量执行', tag: '人工确认' }
      ] },
      { title: '最初来源 + 最终状态与暂停控制', sub: '中间阶段按需展开', desc: '默认 1 行初源+终态，展开看全阶段，来源永不丢失', icon: 'mdi-timeline-check-outline', accent: 'var(--mpt-gold)', steps: [
        { t: '锁定最初来源（Origin）', d: '认领成功即永久锁定最初来源（MP 站点 / 115 Re0 等），后续上云或生成 STRM 绝不覆盖。', time: '⏱ 永久留痕', tag: '溯源锁定' },
        { t: '默认合并 1 行，展开看阶段', d: '同一文件默认显示 **最初来源 + 最终状态**（已入库·本地/115/STRM），不是固定流水线；115 整理/分享 STRM 中间阶段查看全部/筛选展开/详情页才显示。**双源须验两个不同版本实文件同时真实存在**，同文件演进不标。', time: '⏱ 悬浮看全时间线', tag: '初源+终态' },
        { t: '通用路径前缀自动识别', d: '`.strm` 扩展名全平台自动识别，本地/网盘/STRM 路径前缀均可在插件配置页自由定制，零硬编码。', time: '⏱ 开箱即用', tag: '开源通用' },
        { t: '手动暂停(S) 最高优先级', d: 'MP 订阅页或本页详情顶栏均可一键 **暂停/恢复订阅**；手动暂停同时阻断免费与付费，且系统绝不自动恢复。', time: '⏱ 边界清晰', tag: '控制权' }
      ] }
    ];
    // 联动规则条数（2.4.45 用户定图片计入）：文字规则 + 流程图（电影/电视剧 2 张
    // + 新增 4 张）。2.4.48 新增自动扫库文字条目：15 + 6 = 21 条。
    // 后端 JSON 备份 render 同步同一口径（len(rule_items) + 6）。
    const ruleTotal = ruleItems.length + flowDiagrams.length + extraFlowDiagrams.length + architectureFlows.length + labelingFlows.length + 3;
    // 备份里 flowCard / flowStepCard / flowGridAligned 定义在 render 函数内；
    // 此处移到 setup 内，用 h()/createElementVNode 实现，经 VNodes 组件在模板里渲染。
    const flowPalette = [
      { bg: 'rgba(167,139,250,0.12)', border: 'rgba(167,139,250,0.45)', solid: '#a78bfa' },
      { bg: 'rgba(251,191,36,0.10)', border: 'rgba(251,191,36,0.45)', solid: '#fbbf24' },
      { bg: 'rgba(96,165,250,0.12)', border: 'rgba(96,165,250,0.45)', solid: '#60a5fa' },
      { bg: 'rgba(244,114,182,0.12)', border: 'rgba(244,114,182,0.45)', solid: '#f472b6' }
    ];
    function flowStepCard(s, i) {
      const c = flowPalette[i % 4];
      const kids = [
        createElementVNode('div', { style: { display: 'flex', 'align-items': 'center', 'justify-content': 'space-between' } }, [
          createElementVNode('div', { style: { display: 'flex', 'align-items': 'center', 'min-width': '0' } }, [
            createElementVNode('span', { style: { width: '24px', height: '24px', 'border-radius': '50%', background: c.solid, color: '#1c1c1e', 'font-size': '13px', 'font-weight': '700', display: 'flex', 'align-items': 'center', 'justify-content': 'center', 'flex-shrink': '0', 'margin-right': '8px' } }, String(i + 1)),
            createElementVNode('span', { style: { 'font-size': '15px', 'font-weight': '700', color: 'var(--mpt-text-1)' } }, s.t)
          ]),
          createElementVNode('span', { style: { 'font-size': '12px', color: c.solid, border: '1px solid ' + c.solid, 'border-radius': '999px', padding: '2px 8px', 'flex-shrink': '0', 'margin-left': '8px' } }, s.tag)
        ])
      ];
      if (s.d) kids.push(createElementVNode('div', { style: { 'font-size': '13px', color: 'var(--mpt-text-2)', 'line-height': '1.65', 'margin-top': '6px' } }, richSpans(s.d, c.solid)));
      // 双/多渠道并列子框（2.4.45）：一行排开等宽，框间可选优先箭头（三档选源）。
      if (s.cols && s.cols.length) {
        const boxes = [];
        s.cols.forEach((col, ci) => {
          if (ci > 0 && s.colsArrow) boxes.push(createElementVNode('div', { style: { 'align-self': 'center', color: 'var(--mpt-text-4)', 'font-size': '14px', 'flex-shrink': '0' } }, '→'));
          boxes.push(createElementVNode('div', { style: { flex: '1', 'min-width': '0', background: 'var(--mpt-w-0045)', border: '1px solid ' + col.color, 'border-radius': '10px', padding: '10px 12px' } }, [
            createElementVNode('div', { style: { 'font-size': '13px', 'font-weight': '700', color: col.color } }, col.label),
            createElementVNode('div', { style: { 'font-size': '13px', color: 'var(--mpt-text-2)', 'line-height': '1.65', 'margin-top': '4px' } }, richSpans(col.text, col.color))
          ]));
        });
        kids.push(createElementVNode('div', { style: { display: 'flex', gap: '10px', 'margin-top': '8px', 'align-items': 'stretch' } }, boxes));
      }
      if (s.note) kids.push(createElementVNode('div', { style: { 'font-size': '13px', color: 'var(--mpt-text-2)', 'line-height': '1.65', 'margin-top': '8px' } }, richSpans(s.note, c.solid)));
      kids.push(createElementVNode('div', { style: { 'font-size': '12px', color: c.solid, 'line-height': '1.6', 'margin-top': '4px' } }, richSpans(s.time, c.solid)));
      return createElementVNode('div', { style: { background: c.bg, border: '1px solid ' + c.border, 'border-radius': '12px', padding: '12px 14px', flex: '1' } }, kids)
    }
    function flowCard(f) {
      const kids = [
        createElementVNode('div', { style: { 'font-size': '16px', 'font-weight': '700', color: 'var(--mpt-text-1)' } }, f.title + ' · ' + f.sub),
        createElementVNode('div', { style: { 'font-size': '13px', color: 'var(--mpt-text-2)', 'margin-top': '2px', 'margin-bottom': '12px' } }, f.desc)
      ];
      f.steps.forEach((s, i) => {
        kids.push(flowStepCard(s, i));
        if (i < f.steps.length - 1) kids.push(createElementVNode('div', { style: { 'text-align': 'center', color: 'var(--mpt-text-4)', 'font-size': '14px', 'line-height': '1.6' } }, '↓'));
      });
      // 步骤卡片复用 flowStepCard（外层多一个 flex:1，在块级上下堆叠布局中无视觉差异，用户 2.4.15 已确认视觉）。
      // 2.4.45：内层卡片改纵向 flex，并列等高时多余高度由步骤框均分（与确认图一致）；
      // 窄屏上下堆叠时卡片高度随内容，flex 分布无视觉差异。
      return h(resolveComponent('v-col'), { key: f.title, class: 'd-flex', cols: '12', md: '6', style: { 'box-sizing': 'border-box' } }, {
        default: () => [
          createElementVNode('div', { class: 'pa-4 rounded-lg', style: { height: '100%', width: '100%', 'box-sizing': 'border-box', display: 'flex', 'flex-direction': 'column', background: 'var(--mpt-w-0025)', border: '1px solid var(--mpt-w-007)' } }, kids)
        ]
      })
    }
    // 桌面端左右对齐版流程图（v2.3.13）：电影/电视剧第 i 步同行等高、箭头对齐；
    // 窄屏（<=960px）仍用 flowCard 上下堆叠（.flow-desk/.flow-mob 切换）。
    function flowGridAligned() {
      const maxSteps = Math.max.apply(null, flowDiagrams.map((f) => f.steps.length));
      const cells = [];
      flowDiagrams.forEach((f) => {
        cells.push(createElementVNode('div', { style: { 'padding-bottom': '12px' } }, [
          createElementVNode('div', { style: { 'font-size': '16px', 'font-weight': '700', color: 'var(--mpt-text-1)' } }, f.title + ' · ' + f.sub),
          createElementVNode('div', { style: { 'font-size': '13px', color: 'var(--mpt-text-2)', 'margin-top': '2px' } }, f.desc)
        ]));
      });
      for (let i = 0; i < maxSteps; i++) {
        flowDiagrams.forEach((f) => {
          const s = f.steps[i];
          if (!s) { cells.push(createElementVNode('div', null, null)); return }
          const hasNext = i < f.steps.length - 1;
          cells.push(createElementVNode('div', { style: { display: 'flex', 'flex-direction': 'column' } }, [
            flowStepCard(s, i),
            createElementVNode('div', { style: { 'text-align': 'center', color: 'var(--mpt-text-4)', 'font-size': '14px', 'line-height': '1.6', visibility: hasNext ? 'visible' : 'hidden' } }, '↓')
          ]));
        });
      }
      return createElementVNode('div', { class: 'pa-4 rounded-lg', style: { display: 'grid', 'grid-template-columns': '1fr 1fr', gap: '0 12px', background: 'var(--mpt-w-0025)', border: '1px solid var(--mpt-w-007)' } }, cells)
    }

    return {
      mptApi, apiProp, loading, snapshot, snapshotMissing, snapshotLoadFailed, pluginVersion,
      progressLoaded, notice, selectedSid, selectedShow,
      rulesOpen, onRulesToggle, gapfillConfirmPending, washConfirmPending, doCancelWashConfirm, gapfillCardRef, washCardRef, busy, candidatesExpanded, toggleCandidates,
      showNotice, showActionStart, pollSnapshotUntilFresh,
      quickCfg, qcSavingKey, qcProviders, saveQuickCfg, toggleProvider, shareLedgerOpen, shareLedgerLoading, shareLedger, toggleShareLedger,
      doReconcile, doConfirmTransferred, doWash, doTestConnection, doGapfillCollect, doCancelGapfill, doRefreshSnapshot,
      goDetail, goOverview, onProtectChange,
      actRangeEps, actHaveEps, actMissEps, actPct, missSub,
      monEn, monTot, overdueN, unlN, v2InFlightN, v2WarnN, orgToday, trToday, wbRounds, wbWritten, ptsVal, ptsValHtml,
      todaySpent, todaySpentSub, haven, checkedIn, chkVal, chkValHtml, chkIcon, chkSub,
      ttdLiveOk, embyOk, connVal, connIcon, connAccent,
      connSub, connSubHtml, connSubFull, hdrDotColor, genHhmm, genDateTime, snapshotWarn,
      runningProgress, runningProgresses, togglePause,
      bgTasks, runtimeSummary, inFlightTipRows, bgStatus, bgLast, bgNext, runBgTask,
      ruleItems, richSpans, flowDiagrams, extraFlowDiagrams, ruleTotal, flowCard, flowGridAligned, labelingFlows, labelingContract, labelingAreas, architectureFlows, architectureTable
    }
  }
});

const {createTextVNode:_createTextVNode,resolveComponent:_resolveComponent,withCtx:_withCtx,createVNode:_createVNode,createElementVNode:_createElementVNode,toDisplayString:_toDisplayString,openBlock:_openBlock,createElementBlock:_createElementBlock,createCommentVNode:_createCommentVNode,normalizeStyle:_normalizeStyle,Fragment:_Fragment,renderList:_renderList,createBlock:_createBlock,withModifiers:_withModifiers,createSlots:_createSlots,normalizeClass:_normalizeClass} = await importShared('vue');


const _hoisted_1 = { class: "mpttd-page" };
const _hoisted_2 = { class: "site-header" };
const _hoisted_3 = { class: "d-flex flex-wrap align-center ga-3" };
const _hoisted_4 = { class: "d-flex align-center justify-center rounded-lg site-logo" };
const _hoisted_5 = { class: "d-flex flex-wrap align-center ga-2" };
const _hoisted_6 = {
  key: 0,
  class: "version-badge"
};
const _hoisted_7 = { class: "d-flex flex-wrap align-center ga-2 mt-1" };
const _hoisted_8 = {
  key: 1,
  style: {"font-size":"12px","color":"var(--mpt-text-4)"}
};
const _hoisted_9 = {
  class: "d-flex flex-wrap align-center",
  style: {"gap":"8px"}
};
const _hoisted_10 = { class: "d-inline-flex" };
const _hoisted_11 = {
  key: 1,
  class: "d-inline-flex"
};
const _hoisted_12 = {
  key: 3,
  class: "d-inline-flex"
};
const _hoisted_13 = { class: "d-inline-flex" };
const _hoisted_14 = { class: "d-inline-flex" };
const _hoisted_15 = { class: "d-inline-flex" };
const _hoisted_16 = {
  key: 0,
  style: {"padding":"12px 20px 0"}
};
const _hoisted_17 = { class: "d-flex justify-space-between align-center mb-2" };
const _hoisted_18 = { class: "d-flex align-center ga-2" };
const _hoisted_19 = { class: "text-caption text-medium-emphasis mt-2" };
const _hoisted_20 = {
  key: 1,
  style: {"padding":"16px 20px 0"}
};
const _hoisted_21 = {
  key: 2,
  style: {"padding":"16px 20px"}
};
const _hoisted_22 = { style: {"padding":"4px 2px","min-width":"240px"} };
const _hoisted_23 = { style: {"color":"var(--mpt-text-3)","flex-shrink":"0"} };
const _hoisted_24 = { class: "d-flex align-center ga-2 mt-3 px-3 py-2 rounded-lg last-status-row" };
const _hoisted_25 = {
  class: "text-body-2 text-medium-emphasis",
  style: {"line-height":"1.5"}
};
const _hoisted_26 = { class: "text-h6 font-weight-bold mb-2" };
const _hoisted_27 = { class: "text-body-2 text-medium-emphasis mb-4" };
const _hoisted_28 = {
  class: "qc-td-opts",
  style: {"padding":"0 6px"}
};
const _hoisted_29 = ["title", "tabindex", "onClick", "onKeydown"];
const _hoisted_30 = { class: "qc-td-note" };
const _hoisted_31 = {
  class: "qc-td-opts",
  style: {"padding":"0 6px"}
};
const _hoisted_32 = { class: "qc-td-note" };
const _hoisted_33 = {
  class: "qc-td-opts",
  style: {"padding":"0 6px"}
};
const _hoisted_34 = { class: "qc-td-note" };
const _hoisted_35 = {
  class: "qc-td-opts",
  style: {"padding":"0 6px"}
};
const _hoisted_36 = { class: "qc-td-note" };
const _hoisted_37 = {
  class: "qc-td-opts",
  style: {"padding":"0 6px"}
};
const _hoisted_38 = { class: "qc-td-note" };
const _hoisted_39 = {
  class: "qc-td-opts",
  style: {"padding":"0 6px"}
};
const _hoisted_40 = { class: "qc-td-note" };
const _hoisted_41 = {
  class: "qc-td-opts qc-td-opts--single",
  style: {"padding":"0 6px"}
};
const _hoisted_42 = { class: "qc-td-note" };
const _hoisted_43 = { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} };
const _hoisted_44 = {
  class: "qc-td-opts",
  style: {"padding":"0 6px"}
};
const _hoisted_45 = { class: "qc-td-note" };
const _hoisted_46 = {
  class: "qc-td-opts",
  style: {"padding":"0 6px"}
};
const _hoisted_47 = { class: "qc-td-note" };
const _hoisted_48 = {
  class: "qc-td-opts",
  style: {"padding":"0 6px"}
};
const _hoisted_49 = { class: "qc-td-note" };
const _hoisted_50 = {
  class: "qc-td-opts",
  style: {"padding":"0 6px"}
};
const _hoisted_51 = { class: "qc-td-note" };
const _hoisted_52 = {
  class: "qc-td-opts",
  style: {"padding":"0 6px"}
};
const _hoisted_53 = {
  key: 0,
  class: "text-caption ml-2"
};
const _hoisted_54 = { class: "qc-td-note" };
const _hoisted_55 = {
  key: 0,
  class: "mt-2",
  style: {"max-height":"320px","overflow-y":"auto"}
};
const _hoisted_56 = {
  key: 0,
  class: "text-caption text-medium-emphasis pa-2"
};
const _hoisted_57 = {
  key: 1,
  class: "text-caption text-medium-emphasis pa-2"
};
const _hoisted_58 = { style: {"display":"flex","gap":"8px","align-items":"baseline","flex-wrap":"wrap"} };
const _hoisted_59 = { style: {"font-size":"12.5px","font-weight":"600"} };
const _hoisted_60 = {
  key: 0,
  class: "text-caption text-medium-emphasis"
};
const _hoisted_61 = { class: "text-caption text-medium-emphasis" };
const _hoisted_62 = {
  class: "text-caption text-medium-emphasis",
  style: {"word-break":"break-all"}
};
const _hoisted_63 = {
  key: 0,
  class: "text-caption",
  style: {"word-break":"break-all"}
};
const _hoisted_64 = {
  key: 1,
  class: "text-caption text-medium-emphasis",
  style: {"word-break":"break-all"}
};
const _hoisted_65 = {
  class: "font-weight-medium text-no-wrap",
  style: {"width":"20%","padding":"0 6px 0 26px"}
};
const _hoisted_66 = {
  class: "text-center text-no-wrap text-medium-emphasis",
  style: {"width":"12%","padding":"0 6px"}
};
const _hoisted_67 = ["title"];
const _hoisted_68 = {
  class: "text-center text-no-wrap",
  style: {"width":"16%","padding":"0 6px"}
};
const _hoisted_69 = {
  class: "text-center text-no-wrap text-medium-emphasis",
  style: {"width":"16%","padding":"0 6px"}
};
const _hoisted_70 = {
  class: "text-center text-no-wrap",
  style: {"width":"24%","padding":"0 6px"}
};
const _hoisted_71 = { class: "bg-runtime-grid mt-3" };
const _hoisted_72 = { class: "bg-runtime-cell" };
const _hoisted_73 = { class: "bg-runtime-cell" };
const _hoisted_74 = { class: "bg-runtime-cell" };
const _hoisted_75 = { style: {"padding":"4px 2px","min-width":"240px"} };
const _hoisted_76 = { style: {"color":"var(--mpt-text-3)","flex-shrink":"0"} };
const _hoisted_77 = { class: "bg-runtime-cell" };
const _hoisted_78 = {
  class: "fold-summary",
  style: {"font-size":"13.5px"}
};
const _hoisted_79 = { style: {"width":"100%","padding":"12px 14px","border-top":"1px solid var(--mpt-w-006)"} };
const _hoisted_80 = {
  class: "flow-desk",
  style: {"width":"100%"}
};
const _hoisted_81 = {
  class: "flow-mob",
  style: {"width":"100%"}
};
const _hoisted_82 = { class: "flow-desk" };
const _hoisted_83 = {
  class: "pa-4 rounded-lg",
  style: {"height":"100%","background":"var(--mpt-w-0025)","border":"1px solid var(--mpt-w-007)"}
};
const _hoisted_84 = { class: "d-flex align-center mb-2" };
const _hoisted_85 = { style: {"font-size":"15px","font-weight":"600","color":"var(--mpt-text-1b)","letter-spacing":"0.01em"} };
const _hoisted_86 = { style: {"flex":"1","min-width":"0","color":"var(--mpt-text-2)","font-size":"13.5px"} };
const _hoisted_87 = {
  class: "fold-summary",
  style: {"font-size":"13.5px"}
};
const _hoisted_88 = { style: {"padding":"12px 14px","border-top":"1px solid var(--mpt-w-006)"} };
const _hoisted_89 = {
  key: 0,
  style: {"font-size":"13px","color":"var(--mpt-text-2)","line-height":"1.65","margin-bottom":"10px"}
};
const _hoisted_90 = ["innerHTML"];
const _hoisted_91 = {
  key: 0,
  class: "fold-box",
  style: {"margin-bottom":"10px"}
};
const _hoisted_92 = {
  class: "fold-summary",
  style: {"font-size":"13.5px"}
};
const _hoisted_93 = { style: {"padding":"12px 14px","border-top":"1px solid var(--mpt-w-006)","overflow-x":"auto"} };
const _hoisted_94 = {
  class: "fold-summary",
  style: {"font-size":"13.5px"}
};
const _hoisted_95 = { style: {"padding":"12px 14px","border-top":"1px solid var(--mpt-w-006)"} };
const _hoisted_96 = {
  key: 0,
  style: {"font-size":"13px","color":"var(--mpt-text-2)","line-height":"1.65","margin-bottom":"10px"}
};
const _hoisted_97 = ["innerHTML"];
const _hoisted_98 = {
  key: 1,
  class: "fold-box",
  style: {"margin-bottom":"10px"}
};
const _hoisted_99 = {
  class: "fold-summary",
  style: {"font-size":"13.5px"}
};
const _hoisted_100 = { style: {"padding":"12px 14px","border-top":"1px solid var(--mpt-w-006)","overflow-x":"auto"} };
const _hoisted_101 = {
  key: 2,
  class: "fold-box",
  style: {"margin-bottom":"10px"}
};
const _hoisted_102 = {
  class: "fold-summary",
  style: {"font-size":"13.5px"}
};
const _hoisted_103 = { style: {"padding":"12px 14px","border-top":"1px solid var(--mpt-w-006)","overflow-x":"auto"} };

function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  const _component_v_icon = _resolveComponent("v-icon");
  const _component_v_btn = _resolveComponent("v-btn");
  const _component_v_tooltip = _resolveComponent("v-tooltip");
  const _component_v_progress_linear = _resolveComponent("v-progress-linear");
  const _component_v_card = _resolveComponent("v-card");
  const _component_v_alert = _resolveComponent("v-alert");
  const _component_KpiBox = _resolveComponent("KpiBox");
  const _component_v_col = _resolveComponent("v-col");
  const _component_v_row = _resolveComponent("v-row");
  const _component_StatusTile = _resolveComponent("StatusTile");
  const _component_v_card_text = _resolveComponent("v-card-text");
  const _component_v_progress_circular = _resolveComponent("v-progress-circular");
  const _component_ShowDetail = _resolveComponent("ShowDetail");
  const _component_GapfillCard = _resolveComponent("GapfillCard");
  const _component_WashCard = _resolveComponent("WashCard");
  const _component_PosterWall = _resolveComponent("PosterWall");
  const _component_RecordsCard = _resolveComponent("RecordsCard");
  const _component_v_card_title = _resolveComponent("v-card-title");
  const _component_v_table = _resolveComponent("v-table");
  const _component_v_spacer = _resolveComponent("v-spacer");
  const _component_v_chip = _resolveComponent("v-chip");
  const _component_VNodes = _resolveComponent("VNodes");
  const _component_LogCard = _resolveComponent("LogCard");

  return (_openBlock(), _createElementBlock("div", _hoisted_1, [
    _createVNode(_component_v_card, { class: "mb-4 plugin-card" }, {
      default: _withCtx(() => [
        _createElementVNode("div", _hoisted_2, [
          _createElementVNode("div", _hoisted_3, [
            _createElementVNode("div", _hoisted_4, [
              _createVNode(_component_v_icon, {
                size: "20",
                style: {"color":"var(--mpt-gold)"}
              }, {
                default: _withCtx(() => [...(_cache[18] || (_cache[18] = [
                  _createTextVNode("mdi-television-play", -1)
                ]))]),
                _: 1
              })
            ]),
            _createElementVNode("div", null, [
              _createElementVNode("div", _hoisted_5, [
                _cache[19] || (_cache[19] = _createElementVNode("span", { style: {"font-size":"17px","font-weight":"700","color":"var(--mpt-text-1)","letter-spacing":"0.01em"} }, "MP-TTD联动控制台", -1)),
                (_ctx.pluginVersion)
                  ? (_openBlock(), _createElementBlock("span", _hoisted_6, "v" + _toDisplayString(_ctx.pluginVersion), 1))
                  : _createCommentVNode("", true)
              ]),
              _createElementVNode("div", _hoisted_7, [
                _cache[20] || (_cache[20] = _createElementVNode("span", { style: {"font-size":"12px","color":"var(--mpt-text-3)"} }, "MpTtdLink 插件 × ttd-toolbox", -1)),
                (_ctx.snapshot)
                  ? (_openBlock(), _createElementBlock("span", {
                      key: 0,
                      class: "hdr-badge",
                      style: _normalizeStyle({ color: _ctx.hdrDotColor })
                    }, [
                      _createElementVNode("span", {
                        class: "hdr-dot",
                        style: _normalizeStyle({ background: _ctx.hdrDotColor })
                      }, null, 4),
                      _createTextVNode(" " + _toDisplayString(_ctx.connVal), 1)
                    ], 4))
                  : _createCommentVNode("", true),
                (_ctx.snapshot)
                  ? (_openBlock(), _createElementBlock("span", _hoisted_8, "截至 " + _toDisplayString(_ctx.genDateTime), 1))
                  : _createCommentVNode("", true)
              ])
            ])
          ]),
          _createElementVNode("div", _hoisted_9, [
            _createElementVNode("span", _hoisted_10, [
              _createVNode(_component_v_btn, {
                size: "small",
                variant: "outlined",
                rounded: "lg",
                class: "text-no-wrap",
                "prepend-icon": "mdi-lan-connect",
                loading: _ctx.busy.test,
                onClick: _ctx.doTestConnection
              }, {
                default: _withCtx(() => [...(_cache[21] || (_cache[21] = [
                  _createTextVNode("测试连接", -1)
                ]))]),
                _: 1
              }, 8, ["loading", "onClick"]),
              _createVNode(_component_v_tooltip, {
                activator: "parent",
                location: "top",
                "max-width": 320
              }, {
                default: _withCtx(() => [...(_cache[22] || (_cache[22] = [
                  _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "测一下到 MP、TTD、Emby、115 这些服务的连接通不通。", -1)
                ]))]),
                _: 1
              })
            ]),
            (_ctx.washConfirmPending)
              ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                  _createVNode(_component_v_btn, {
                    size: "small",
                    variant: "elevated",
                    color: "success",
                    rounded: "lg",
                    class: "text-no-wrap",
                    "prepend-icon": "mdi-auto-fix",
                    style: {"background":"#16a34a","color":"#fff","font-weight":"700"},
                    loading: _ctx.busy.wash,
                    onClick: _ctx.doWash
                  }, {
                    default: _withCtx(() => [...(_cache[23] || (_cache[23] = [
                      _createTextVNode("确认洗版", -1)
                    ]))]),
                    _: 1
                  }, 8, ["loading", "onClick"]),
                  _createVNode(_component_v_btn, {
                    size: "small",
                    variant: "outlined",
                    rounded: "lg",
                    class: "text-no-wrap",
                    onClick: _ctx.doCancelWashConfirm
                  }, {
                    default: _withCtx(() => [...(_cache[24] || (_cache[24] = [
                      _createTextVNode("取消", -1)
                    ]))]),
                    _: 1
                  }, 8, ["onClick"])
                ], 64))
              : (_openBlock(), _createElementBlock("span", _hoisted_11, [
                  _createVNode(_component_v_btn, {
                    size: "small",
                    variant: "outlined",
                    rounded: "lg",
                    class: "text-no-wrap",
                    "prepend-icon": "mdi-auto-fix",
                    loading: _ctx.busy.wash,
                    onClick: _ctx.doWash
                  }, {
                    default: _withCtx(() => [...(_cache[25] || (_cache[25] = [
                      _createTextVNode("一键洗版", -1)
                    ]))]),
                    _: 1
                  }, 8, ["loading", "onClick"]),
                  _createVNode(_component_v_tooltip, {
                    activator: "parent",
                    location: "top",
                    "max-width": 320
                  }, {
                    default: _withCtx(() => [...(_cache[26] || (_cache[26] = [
                      _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "扫描 Emby 全库已有资源，找出优先级明确更高的升级候选，逐剧确认后执行；洗版绝不花积分。", -1)
                    ]))]),
                    _: 1
                  })
                ])),
            (_ctx.gapfillConfirmPending)
              ? (_openBlock(), _createElementBlock(_Fragment, { key: 2 }, [
                  _createVNode(_component_v_btn, {
                    size: "small",
                    variant: "elevated",
                    color: "warning",
                    rounded: "lg",
                    class: "text-no-wrap",
                    "prepend-icon": "mdi-playlist-check",
                    loading: _ctx.busy.gapfill,
                    onClick: _ctx.doGapfillCollect
                  }, {
                    default: _withCtx(() => [...(_cache[27] || (_cache[27] = [
                      _createTextVNode("确认补全", -1)
                    ]))]),
                    _: 1
                  }, 8, ["loading", "onClick"]),
                  _createVNode(_component_v_btn, {
                    size: "small",
                    variant: "outlined",
                    rounded: "lg",
                    class: "text-no-wrap",
                    onClick: _ctx.doCancelGapfill
                  }, {
                    default: _withCtx(() => [...(_cache[28] || (_cache[28] = [
                      _createTextVNode("取消", -1)
                    ]))]),
                    _: 1
                  }, 8, ["onClick"])
                ], 64))
              : (_openBlock(), _createElementBlock("span", _hoisted_12, [
                  _createVNode(_component_v_btn, {
                    size: "small",
                    variant: "outlined",
                    rounded: "lg",
                    class: "text-no-wrap",
                    "prepend-icon": "mdi-playlist-plus",
                    loading: _ctx.busy.gapfill,
                    onClick: _ctx.doGapfillCollect
                  }, {
                    default: _withCtx(() => [...(_cache[29] || (_cache[29] = [
                      _createTextVNode("一键补全", -1)
                    ]))]),
                    _: 1
                  }, 8, ["loading", "onClick"]),
                  _createVNode(_component_v_tooltip, {
                    activator: "parent",
                    location: "top",
                    "max-width": 320
                  }, {
                    default: _withCtx(() => [...(_cache[30] || (_cache[30] = [
                      _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "统计全部已播缺集，按剧搜 MP 与 TTD 各出一个最优方案，逐剧二选一确认后执行。", -1)
                    ]))]),
                    _: 1
                  })
                ])),
            _createElementVNode("span", _hoisted_13, [
              _createVNode(_component_v_btn, {
                size: "small",
                variant: "outlined",
                rounded: "lg",
                class: "text-no-wrap",
                "prepend-icon": "mdi-scale-balance",
                loading: _ctx.busy.reconcile,
                onClick: _ctx.doReconcile
              }, {
                default: _withCtx(() => [...(_cache[31] || (_cache[31] = [
                  _createTextVNode("全量对账", -1)
                ]))]),
                _: 1
              }, 8, ["loading", "onClick"]),
              _createVNode(_component_v_tooltip, {
                activator: "parent",
                location: "top",
                "max-width": 320
              }, {
                default: _withCtx(() => [...(_cache[32] || (_cache[32] = [
                  _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "补齐 MP 订阅与 TTD 的联动映射并回写一轮已入库记录；平时 24 小时自动跑一次，点这个手动立即跑一次。", -1)
                ]))]),
                _: 1
              })
            ]),
            _createElementVNode("span", _hoisted_14, [
              _createVNode(_component_v_btn, {
                size: "small",
                variant: "outlined",
                rounded: "lg",
                class: "text-no-wrap",
                "prepend-icon": "mdi-check-all",
                loading: _ctx.busy.confirm,
                onClick: _ctx.doConfirmTransferred
              }, {
                default: _withCtx(() => [...(_cache[33] || (_cache[33] = [
                  _createTextVNode("立即回写", -1)
                ]))]),
                _: 1
              }, 8, ["loading", "onClick"]),
              _createVNode(_component_v_tooltip, {
                activator: "parent",
                location: "top",
                "max-width": 320
              }, {
                default: _withCtx(() => [...(_cache[34] || (_cache[34] = [
                  _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "双向回写已入库记录：MP 入库的告诉 TTD、TTD 入库的告诉 MP，避免重复下载/转存和主动订阅重复扣积分。", -1)
                ]))]),
                _: 1
              })
            ]),
            _createElementVNode("span", _hoisted_15, [
              _createVNode(_component_v_btn, {
                size: "small",
                variant: "outlined",
                rounded: "lg",
                class: "text-no-wrap",
                "prepend-icon": "mdi-refresh",
                loading: _ctx.busy.refresh,
                onClick: _ctx.doRefreshSnapshot
              }, {
                default: _withCtx(() => [...(_cache[35] || (_cache[35] = [
                  _createTextVNode("刷新快照", -1)
                ]))]),
                _: 1
              }, 8, ["loading", "onClick"]),
              _createVNode(_component_v_tooltip, {
                activator: "parent",
                location: "top",
                "max-width": 320
              }, {
                default: _withCtx(() => [...(_cache[36] || (_cache[36] = [
                  _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "重新算一遍显示快照（约 10–30 秒），让数字、状态、记录更新到最新。", -1)
                ]))]),
                _: 1
              })
            ])
          ])
        ]),
        (_ctx.runningProgresses.length)
          ? (_openBlock(), _createElementBlock("div", _hoisted_16, [
              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.runningProgresses, (rp) => {
                return (_openBlock(), _createBlock(_component_v_card, {
                  key: '901-' + rp.action,
                  class: "mb-3 pa-3",
                  variant: "outlined"
                }, {
                  default: _withCtx(() => [
                    _createElementVNode("div", _hoisted_17, [
                      _createElementVNode("span", {
                        style: _normalizeStyle(`font-size: 13px; font-weight: 700; color: ${rp.paused ? 'var(--mpt-orange)' : 'var(--mpt-green)'}`)
                      }, _toDisplayString(rp.title), 5),
                      _createElementVNode("span", _hoisted_18, [
                        (['一键洗版', '自动扫库', '一键补全缺集'].includes(rp.action))
                          ? (_openBlock(), _createBlock(_component_v_btn, {
                              key: 0,
                              size: "small",
                              variant: "outlined",
                              rounded: "lg",
                              color: rp.paused ? 'success' : 'warning',
                              "prepend-icon": rp.paused ? 'mdi-play' : 'mdi-pause',
                              onClick: $event => (_ctx.togglePause(rp))
                            }, {
                              default: _withCtx(() => [
                                _createTextVNode(_toDisplayString(rp.paused ? '继续' : '暂停'), 1)
                              ]),
                              _: 2
                            }, 1032, ["color", "prepend-icon", "onClick"]))
                          : _createCommentVNode("", true),
                        _createElementVNode("span", {
                          style: _normalizeStyle(`font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; color: ${rp.paused ? 'var(--mpt-orange)' : 'var(--mpt-green)'}`)
                        }, _toDisplayString(rp.total > 0 ? rp.current + '/' + rp.total + '（' + rp.pct + '%）' : '进行中'), 5)
                      ])
                    ]),
                    _createVNode(_component_v_progress_linear, {
                      "model-value": rp.pct,
                      indeterminate: rp.total <= 0,
                      color: rp.paused ? 'warning' : 'success',
                      height: "8",
                      rounded: "",
                      striped: ""
                    }, null, 8, ["model-value", "indeterminate", "color"]),
                    _createElementVNode("div", _hoisted_19, _toDisplayString(rp.msg), 1)
                  ]),
                  _: 2
                }, 1024))
              }), 128))
            ]))
          : _createCommentVNode("", true),
        (!_ctx.snapshot && _ctx.notice)
          ? (_openBlock(), _createElementBlock("div", _hoisted_20, [
              _createVNode(_component_v_alert, {
                type: _ctx.notice.state === 'running' ? 'info' : (_ctx.notice.state === 'warning' ? 'warning' : (_ctx.notice.ok ? 'success' : 'error')),
                variant: "elevated",
                density: "compact",
                closable: "",
                class: "mb-3",
                "onClick:close": _cache[0] || (_cache[0] = $event => (_ctx.notice = null))
              }, {
                default: _withCtx(() => [
                  _createTextVNode(_toDisplayString(_ctx.notice.text), 1)
                ]),
                _: 1
              }, 8, ["type"])
            ]))
          : _createCommentVNode("", true),
        (_ctx.snapshot && !_ctx.selectedSid)
          ? (_openBlock(), _createElementBlock("div", _hoisted_21, [
              (_ctx.notice)
                ? (_openBlock(), _createBlock(_component_v_alert, {
                    key: 0,
                    type: _ctx.notice.state === 'running' ? 'info' : (_ctx.notice.state === 'warning' ? 'warning' : (_ctx.notice.ok ? 'success' : 'error')),
                    variant: "elevated",
                    density: "compact",
                    closable: "",
                    class: "mb-3",
                    "onClick:close": _cache[1] || (_cache[1] = $event => (_ctx.notice = null))
                  }, _createSlots({
                    default: _withCtx(() => [
                      _createTextVNode(_toDisplayString(_ctx.notice.text), 1)
                    ]),
                    _: 2
                  }, [
                    (_ctx.notice.state === 'running')
                      ? {
                          name: "append",
                          fn: _withCtx(() => [
                            _createVNode(_component_v_btn, {
                              size: "small",
                              variant: "text",
                              "prepend-icon": _ctx.candidatesExpanded ? 'mdi-chevron-up' : 'mdi-chevron-down',
                              onClick: _withModifiers(_ctx.toggleCandidates, ["stop"])
                            }, {
                              default: _withCtx(() => [
                                _createTextVNode(_toDisplayString(_ctx.candidatesExpanded ? '收起查看' : '展开查看'), 1)
                              ]),
                              _: 1
                            }, 8, ["prepend-icon", "onClick"])
                          ]),
                          key: "0"
                        }
                      : undefined
                  ]), 1032, ["type"]))
                : _createCommentVNode("", true),
              _createVNode(_component_v_row, null, {
                default: _withCtx(() => [
                  _createVNode(_component_v_col, {
                    cols: "6",
                    sm: "6",
                    md: "3"
                  }, {
                    default: _withCtx(() => [
                      _createVNode(_component_KpiBox, {
                        label: "在追已播缺集（R 总体）",
                        value: `${_ctx.actMissEps} 集`,
                        sub: _ctx.missSub,
                        accent: _ctx.actMissEps ? 'rgb(var(--v-theme-warning))' : null,
                        "val-color": _ctx.actMissEps ? 'var(--mpt-gold)' : 'var(--mpt-green)'
                      }, null, 8, ["value", "sub", "accent", "val-color"])
                    ]),
                    _: 1
                  }),
                  _createVNode(_component_v_col, {
                    cols: "6",
                    sm: "6",
                    md: "3"
                  }, {
                    default: _withCtx(() => [
                      _createVNode(_component_KpiBox, {
                        label: "在追已播进度（R 总体）",
                        value: `${_ctx.actPct}%`,
                        sub: `在追已入库 ${_ctx.actHaveEps} / 已播 ${_ctx.actRangeEps} 集`,
                        pct: _ctx.actPct,
                        accent: _ctx.actPct >= 100 ? 'var(--mpt-green)' : 'rgb(var(--v-theme-primary))'
                      }, null, 8, ["value", "sub", "pct", "accent"])
                    ]),
                    _: 1
                  }),
                  _createVNode(_component_v_col, {
                    cols: "6",
                    sm: "6",
                    md: "3"
                  }, {
                    default: _withCtx(() => [
                      _createVNode(_component_KpiBox, {
                        label: "订阅池与在途",
                        value: `${Math.max(0, _ctx.monTot - _ctx.unlN)}/${_ctx.monTot} 已联`,
                        sub: `在途 ${_ctx.v2InFlightN} · 验真告警 ${_ctx.v2WarnN} · 未联 ${_ctx.unlN} 部`,
                        accent: _ctx.v2WarnN > 0 || _ctx.overdueN > 0 ? 'rgb(var(--v-theme-warning))' : null
                      }, {
                        "value-tip": _withCtx(() => [
                          _createVNode(_component_v_tooltip, {
                            activator: "parent",
                            location: "top",
                            "max-width": 460
                          }, {
                            default: _withCtx(() => [
                              _createElementVNode("div", _hoisted_22, [
                                (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.inFlightTipRows, (row) => {
                                  return (_openBlock(), _createElementBlock("div", {
                                    key: row.key,
                                    style: {"display":"flex","gap":"8px","font-size":"10px","line-height":"1.7"}
                                  }, [
                                    _createElementVNode("span", _hoisted_23, _toDisplayString(row.label), 1),
                                    _createElementVNode("span", {
                                      style: _normalizeStyle(row.tone === 'warn' ? 'color: var(--mpt-orange);' : (row.tone === 'ok' ? 'color: var(--mpt-green);' : 'color: var(--mpt-text-1);'))
                                    }, _toDisplayString(row.value), 5)
                                  ]))
                                }), 128))
                              ])
                            ]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }, 8, ["value", "sub", "accent"])
                    ]),
                    _: 1
                  }),
                  _createVNode(_component_v_col, {
                    cols: "6",
                    sm: "6",
                    md: "3"
                  }, {
                    default: _withCtx(() => [
                      _createVNode(_component_KpiBox, {
                        label: "今日入库与整理",
                        value: `今日新入库 ${_ctx.orgToday} 集`,
                        sub: `今日转存 ${_ctx.trToday} 集 · 回写 ${_ctx.wbRounds} 轮（${_ctx.wbWritten} 集）`
                      }, null, 8, ["value", "sub"])
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              }),
              _createVNode(_component_v_row, { class: "mt-2" }, {
                default: _withCtx(() => [
                  _createVNode(_component_v_col, {
                    cols: "6",
                    sm: "6",
                    md: "3"
                  }, {
                    default: _withCtx(() => [
                      _createVNode(_component_StatusTile, {
                        icon: "mdi-star-circle-outline",
                        label: "积分余额",
                        value: _ctx.ptsVal,
                        "value-html": _ctx.ptsValHtml,
                        sub: `Re0 / 栖影余额 · 截至 ${_ctx.genDateTime}`,
                        accent: "#22d3ee",
                        "val-color": "var(--mpt-text-1)"
                      }, null, 8, ["value", "value-html", "sub"])
                    ]),
                    _: 1
                  }),
                  _createVNode(_component_v_col, {
                    cols: "6",
                    sm: "6",
                    md: "3"
                  }, {
                    default: _withCtx(() => [
                      _createVNode(_component_StatusTile, {
                        icon: "mdi-fire",
                        label: "今日消耗积分",
                        value: `${_ctx.todaySpent} 分`,
                        sub: _ctx.todaySpentSub,
                        "val-color": _ctx.todaySpent >= (Number(_ctx.quickCfg.daily_points_cap) || 100) * 0.8 ? 'var(--mpt-orange)' : 'var(--mpt-text-1)'
                      }, null, 8, ["value", "sub", "val-color"])
                    ]),
                    _: 1
                  }),
                  _createVNode(_component_v_col, {
                    cols: "6",
                    sm: "6",
                    md: "3"
                  }, {
                    default: _withCtx(() => [
                      _createVNode(_component_StatusTile, {
                        icon: _ctx.chkIcon,
                        label: "今日赚取积分",
                        value: _ctx.chkVal,
                        "value-html": _ctx.chkValHtml,
                        sub: _ctx.chkSub,
                        accent: _ctx.checkedIn === true ? null : 'var(--mpt-gold)',
                        "val-color": _ctx.checkedIn === true ? 'var(--mpt-text-1)' : _ctx.checkedIn === false ? 'var(--mpt-gold)' : 'var(--mpt-text-3)'
                      }, null, 8, ["icon", "value", "value-html", "sub", "accent", "val-color"])
                    ]),
                    _: 1
                  }),
                  _createVNode(_component_v_col, {
                    cols: "6",
                    sm: "6",
                    md: "3"
                  }, {
                    default: _withCtx(() => [
                      _createVNode(_component_StatusTile, {
                        icon: _ctx.connIcon,
                        label: "连接状态",
                        value: _ctx.connVal,
                        sub: _ctx.connSub,
                        "sub-html": _ctx.connSubHtml,
                        "sub-title": _ctx.connSubFull,
                        accent: (_ctx.ttdLiveOk && _ctx.embyOk) ? null : _ctx.connAccent,
                        "val-color": _ctx.connAccent
                      }, null, 8, ["icon", "value", "sub", "sub-html", "sub-title", "accent", "val-color"])
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              }),
              (_ctx.snapshotWarn)
                ? (_openBlock(), _createBlock(_component_v_alert, {
                    key: 1,
                    type: _ctx.snapshot.partial || _ctx.snapshot.ok === true ? 'warning' : 'error',
                    variant: "tonal",
                    density: "compact",
                    class: "mt-2"
                  }, {
                    default: _withCtx(() => [
                      _createTextVNode(_toDisplayString(_ctx.snapshotWarn), 1)
                    ]),
                    _: 1
                  }, 8, ["type"]))
                : _createCommentVNode("", true),
              _createElementVNode("div", _hoisted_24, [
                _createVNode(_component_v_icon, {
                  size: "small",
                  style: {"color":"var(--mpt-text-3)"}
                }, {
                  default: _withCtx(() => [...(_cache[37] || (_cache[37] = [
                    _createTextVNode("mdi-history", -1)
                  ]))]),
                  _: 1
                }),
                _createElementVNode("span", _hoisted_25, "最近一次回写：" + _toDisplayString(_ctx.snapshot.last_status || '—'), 1)
              ]),
              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList((_ctx.snapshot.errors || []).slice(0, 2), (err) => {
                return (_openBlock(), _createBlock(_component_v_alert, {
                  key: err,
                  type: "warning",
                  variant: "tonal",
                  density: "compact",
                  class: "mt-2"
                }, {
                  default: _withCtx(() => [
                    _createTextVNode(" 快照异常：" + _toDisplayString(err), 1)
                  ]),
                  _: 2
                }, 1024))
              }), 128))
            ]))
          : _createCommentVNode("", true)
      ]),
      _: 1
    }),
    (!_ctx.snapshot && !_ctx.loading)
      ? (_openBlock(), _createBlock(_component_v_card, {
          key: 0,
          class: "mb-4 plugin-card"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card_text, { class: "pa-6 text-center" }, {
              default: _withCtx(() => [
                _createElementVNode("div", _hoisted_26, _toDisplayString(_ctx.snapshotMissing ? '快照生成中' : _ctx.snapshotLoadFailed ? '快照加载失败' : '快照接口待后端补齐'), 1),
                _createElementVNode("div", _hoisted_27, _toDisplayString(_ctx.snapshotMissing ? '显示快照尚未生成，点手动生成一次（约 10–30 秒），或稍后重新打开本页。' : _ctx.snapshotLoadFailed ? '快照请求失败（网络超时或后端异常），点下方“刷新快照”重试，或稍后重新打开本页。' : 'Vue 前端需要后端提供 GET /snapshot 接口才能渲染页面主体（详见 BACKEND-CONTRACT.md）。'), 1),
                _createVNode(_component_v_btn, {
                  color: "primary",
                  variant: "elevated",
                  "prepend-icon": "mdi-refresh",
                  loading: _ctx.busy.refresh,
                  onClick: _ctx.doRefreshSnapshot
                }, {
                  default: _withCtx(() => [...(_cache[38] || (_cache[38] = [
                    _createTextVNode("刷新快照", -1)
                  ]))]),
                  _: 1
                }, 8, ["loading", "onClick"])
              ]),
              _: 1
            })
          ]),
          _: 1
        }))
      : _createCommentVNode("", true),
    (_ctx.loading)
      ? (_openBlock(), _createBlock(_component_v_card, {
          key: 1,
          class: "mb-4 plugin-card"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_card_text, { class: "pa-6 text-center" }, {
              default: _withCtx(() => [
                _createVNode(_component_v_progress_circular, {
                  indeterminate: "",
                  color: "primary"
                }),
                _cache[39] || (_cache[39] = _createElementVNode("div", { class: "text-body-2 text-medium-emphasis mt-3" }, "正在加载联动数据…", -1))
              ]),
              _: 1
            })
          ]),
          _: 1
        }))
      : _createCommentVNode("", true),
    (_ctx.snapshot && _ctx.selectedShow && _ctx.notice)
      ? (_openBlock(), _createBlock(_component_v_alert, {
          key: 2,
          type: _ctx.notice.state === 'running' ? 'info' : (_ctx.notice.state === 'warning' ? 'warning' : (_ctx.notice.ok ? 'success' : 'error')),
          variant: "elevated",
          density: "compact",
          closable: "",
          class: "mb-3",
          "onClick:close": _cache[2] || (_cache[2] = $event => (_ctx.notice = null))
        }, _createSlots({
          default: _withCtx(() => [
            _createTextVNode(_toDisplayString(_ctx.notice.text), 1)
          ]),
          _: 2
        }, [
          (_ctx.notice.state === 'running')
            ? {
                name: "append",
                fn: _withCtx(() => [
                  _createVNode(_component_v_btn, {
                    size: "small",
                    variant: "text",
                    "prepend-icon": _ctx.candidatesExpanded ? 'mdi-chevron-up' : 'mdi-chevron-down',
                    onClick: _withModifiers(_ctx.toggleCandidates, ["stop"])
                  }, {
                    default: _withCtx(() => [
                      _createTextVNode(_toDisplayString(_ctx.candidatesExpanded ? '收起查看' : '展开查看'), 1)
                    ]),
                    _: 1
                  }, 8, ["prepend-icon", "onClick"])
                ]),
                key: "0"
              }
            : undefined
        ]), 1032, ["type"]))
      : _createCommentVNode("", true),
    (_ctx.snapshot && _ctx.selectedShow)
      ? (_openBlock(), _createBlock(_component_ShowDetail, {
          key: 3,
          show: _ctx.selectedShow,
          snapshot: _ctx.snapshot,
          api: _ctx.mptApi,
          "on-back": _ctx.goOverview,
          "on-notice": _ctx.showNotice,
          "on-action-start": _ctx.showActionStart,
          "on-refresh": _ctx.pollSnapshotUntilFresh,
          "on-protect-change": _ctx.onProtectChange
        }, null, 8, ["show", "snapshot", "api", "on-back", "on-notice", "on-action-start", "on-refresh", "on-protect-change"]))
      : _createCommentVNode("", true),
    (_ctx.snapshot && !_ctx.selectedSid)
      ? (_openBlock(), _createElementBlock(_Fragment, { key: 4 }, [
          _createVNode(_component_GapfillCard, {
            ref: "gapfillCardRef",
            api: _ctx.apiProp,
            "plugin-id": _ctx.pluginId,
            "today-spent": _ctx.todaySpent,
            "daily-cap": Number(_ctx.quickCfg.daily_points_cap) || 100,
            snapshot: _ctx.snapshot,
            "on-show": _ctx.goDetail
          }, null, 8, ["api", "plugin-id", "today-spent", "daily-cap", "snapshot", "on-show"]),
          _createVNode(_component_WashCard, {
            ref: "washCardRef",
            api: _ctx.apiProp,
            "plugin-id": _ctx.pluginId,
            "today-spent": _ctx.todaySpent,
            "daily-cap": Number(_ctx.quickCfg.daily_points_cap) || 100,
            "wash-excludes": { iso: _ctx.quickCfg.wash_exclude_iso !== false, bdmv: _ctx.quickCfg.wash_exclude_bdmv !== false, strm_no_info: !!_ctx.quickCfg.wash_exclude_strm_no_info, wash_protect: _ctx.quickCfg.wash_exclude_protect !== false, sensitive: _ctx.quickCfg.wash_exclude_sensitive !== false },
            snapshot: _ctx.snapshot,
            "on-show": _ctx.goDetail
          }, null, 8, ["api", "plugin-id", "today-spent", "daily-cap", "wash-excludes", "snapshot", "on-show"]),
          _createVNode(_component_PosterWall, {
            snapshot: _ctx.snapshot,
            api: _ctx.mptApi,
            "on-show": _ctx.goDetail,
            "on-notice": _ctx.showNotice,
            "on-refresh": _ctx.pollSnapshotUntilFresh
          }, null, 8, ["snapshot", "api", "on-show", "on-notice", "on-refresh"]),
          _createVNode(_component_RecordsCard, {
            snapshot: _ctx.snapshot,
            "on-show": _ctx.goDetail,
            api: _ctx.mptApi
          }, null, 8, ["snapshot", "on-show", "api"]),
          _createVNode(_component_v_row, { class: "mb-4" }, {
            default: _withCtx(() => [
              _createVNode(_component_v_col, {
                cols: "12",
                lg: "6",
                class: "d-flex align-stretch"
              }, {
                default: _withCtx(() => [
                  _createVNode(_component_v_card, {
                    class: "plugin-card",
                    style: {"flex":"1 1 auto","width":"100%","margin-bottom":"0"}
                  }, {
                    default: _withCtx(() => [
                      _createVNode(_component_v_card_title, { class: "d-flex align-center" }, {
                        default: _withCtx(() => [
                          _createVNode(_component_v_icon, {
                            size: "18",
                            class: "mr-2 card-title-icon"
                          }, {
                            default: _withCtx(() => [...(_cache[40] || (_cache[40] = [
                              _createTextVNode("mdi-cog-outline", -1)
                            ]))]),
                            _: 1
                          }),
                          _cache[41] || (_cache[41] = _createElementVNode("span", { class: "card-title-text" }, "快捷配置", -1)),
                          _cache[42] || (_cache[42] = _createElementVNode("span", { class: "text-caption text-medium-emphasis ml-2" }, "点选即改 · 与插件配置联动 · 立即生效", -1))
                        ]),
                        _: 1
                      }),
                      _createVNode(_component_v_card_text, null, {
                        default: _withCtx(() => [
                          _createVNode(_component_v_table, {
                            class: "qc-vtable",
                            hover: "",
                            density: "compact",
                            style: {"width":"100%","table-layout":"fixed"}
                          }, {
                            default: _withCtx(() => [
                              _cache[91] || (_cache[91] = _createElementVNode("thead", null, [
                                _createElementVNode("tr", null, [
                                  _createElementVNode("th", {
                                    class: "text-start text-no-wrap",
                                    style: {"width":"116px","padding":"0 8px 0 20px"}
                                  }, "配置项"),
                                  _createElementVNode("th", {
                                    class: "text-start text-no-wrap",
                                    style: {"padding":"0 6px"}
                                  }, "可选项"),
                                  _createElementVNode("th", {
                                    class: "text-end text-no-wrap",
                                    style: {"width":"168px","padding":"0 20px 0 6px"}
                                  }, "说明")
                                ])
                              ], -1)),
                              _createElementVNode("tbody", null, [
                                _createElementVNode("tr", null, [
                                  _cache[45] || (_cache[45] = _createElementVNode("td", {
                                    class: "qc-td-name",
                                    style: {"width":"116px","padding":"0 8px 0 20px"}
                                  }, "资源类型", -1)),
                                  _createElementVNode("td", _hoisted_28, [
                                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.qcProviders, (pv) => {
                                      return (_openBlock(), _createElementBlock("span", {
                                        key: pv.key,
                                        class: _normalizeClass(pv.ok ? (pv.on ? 'qc-pill qc-pill--on' : 'qc-pill') : 'qc-pill qc-pill--off'),
                                        title: pv.ok ? (pv.on ? `已启用，点击弃用「${pv.label}」` : `未启用，点击启用「${pv.label}」`) : `TTD 未配置「${pv.label}」，无法启用`,
                                        role: "button",
                                        tabindex: pv.ok ? '0' : '-1',
                                        onClick: $event => (_ctx.toggleProvider(pv)),
                                        onKeydown: $event => (pv.ok && ($event.key === 'Enter' || $event.key === ' ') && ($event.preventDefault(), _ctx.toggleProvider(pv)))
                                      }, _toDisplayString(pv.ok ? pv.label : pv.label + '·未配置'), 43, _hoisted_29))
                                    }), 128))
                                  ]),
                                  _createElementVNode("td", _hoisted_30, [
                                    _createElementVNode("span", null, [
                                      _cache[44] || (_cache[44] = _createTextVNode("未配置置灰", -1)),
                                      _createVNode(_component_v_tooltip, {
                                        activator: "parent",
                                        location: "top",
                                        "open-delay": 120,
                                        "max-width": 320
                                      }, {
                                        default: _withCtx(() => [...(_cache[43] || (_cache[43] = [
                                          _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "仅 TTD 已配置的网盘类型可选；未配置的置灰，网盘账号在 TTD 侧维护。", -1)
                                        ]))]),
                                        _: 1
                                      })
                                    ])
                                  ])
                                ]),
                                _createElementVNode("tr", null, [
                                  _cache[48] || (_cache[48] = _createElementVNode("td", {
                                    class: "qc-td-name",
                                    style: {"width":"116px","padding":"0 8px 0 20px"}
                                  }, "单项积分上限", -1)),
                                  _createElementVNode("td", _hoisted_31, [
                                    (_openBlock(), _createElementBlock(_Fragment, null, _renderList([5, 10], (v) => {
                                      return _createVNode(_component_v_btn, {
                                        key: v,
                                        size: "x-small",
                                        variant: "outlined",
                                        class: _normalizeClass(Number(_ctx.quickCfg.max_sel_points) === v ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                        loading: _ctx.qcSavingKey === 'max_sel_points',
                                        onClick: $event => (_ctx.saveQuickCfg({ max_sel_points: v }, `单项积分上限 ${v} 分`))
                                      }, {
                                        default: _withCtx(() => [
                                          _createTextVNode(_toDisplayString(v) + " 分", 1)
                                        ]),
                                        _: 2
                                      }, 1032, ["class", "loading", "onClick"])
                                    }), 64))
                                  ]),
                                  _createElementVNode("td", _hoisted_32, [
                                    _createElementVNode("span", null, [
                                      _cache[47] || (_cache[47] = _createTextVNode("默认 10 分 · 超限不转", -1)),
                                      _createVNode(_component_v_tooltip, {
                                        activator: "parent",
                                        location: "top",
                                        "open-delay": 120,
                                        "max-width": 320
                                      }, {
                                        default: _withCtx(() => [...(_cache[46] || (_cache[46] = [
                                          _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "默认 10 分。单集所需积分超过上限时不转存，避免单项扣分过高。", -1)
                                        ]))]),
                                        _: 1
                                      })
                                    ])
                                  ])
                                ]),
                                _createElementVNode("tr", null, [
                                  _cache[51] || (_cache[51] = _createElementVNode("td", {
                                    class: "qc-td-name",
                                    style: {"width":"116px","padding":"0 8px 0 20px"}
                                  }, "Re0 每日上限", -1)),
                                  _createElementVNode("td", _hoisted_33, [
                                    (_openBlock(), _createElementBlock(_Fragment, null, _renderList([100, 200, 500], (v) => {
                                      return _createVNode(_component_v_btn, {
                                        key: v,
                                        size: "x-small",
                                        variant: "outlined",
                                        class: _normalizeClass(Number(_ctx.quickCfg.daily_points_cap) === v ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                        loading: _ctx.qcSavingKey === 'daily_points_cap',
                                        onClick: $event => (_ctx.saveQuickCfg({ daily_points_cap: v }, `每日积分上限 ${v} 分`))
                                      }, {
                                        default: _withCtx(() => [
                                          _createTextVNode(_toDisplayString(v) + " 分", 1)
                                        ]),
                                        _: 2
                                      }, 1032, ["class", "loading", "onClick"])
                                    }), 64))
                                  ]),
                                  _createElementVNode("td", _hoisted_34, [
                                    _createElementVNode("span", null, [
                                      _cache[50] || (_cache[50] = _createTextVNode("默认 100 分 · 超限停付", -1)),
                                      _createVNode(_component_v_tooltip, {
                                        activator: "parent",
                                        location: "top",
                                        "open-delay": 120,
                                        "max-width": 320
                                      }, {
                                        default: _withCtx(() => [...(_cache[49] || (_cache[49] = [
                                          _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "默认 100 分。当日累计积分不超过此值；达到上限后不再解锁付费资源。", -1)
                                        ]))]),
                                        _: 1
                                      })
                                    ])
                                  ])
                                ]),
                                _createElementVNode("tr", null, [
                                  _cache[54] || (_cache[54] = _createElementVNode("td", {
                                    class: "qc-td-name",
                                    style: {"width":"116px","padding":"0 8px 0 20px"}
                                  }, "栖影每日上限", -1)),
                                  _createElementVNode("td", _hoisted_35, [
                                    (_openBlock(), _createElementBlock(_Fragment, null, _renderList([100, 200, 500], (v) => {
                                      return _createVNode(_component_v_btn, {
                                        key: 'haven-' + v,
                                        size: "x-small",
                                        variant: "outlined",
                                        class: _normalizeClass(Number(_ctx.quickCfg.hdhaven_daily_points_cap ?? 100) === v ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                        loading: _ctx.qcSavingKey === 'hdhaven_daily_points_cap',
                                        onClick: $event => (_ctx.saveQuickCfg({ hdhaven_daily_points_cap: v }, `栖影每日积分上限 ${v} 分`))
                                      }, {
                                        default: _withCtx(() => [
                                          _createTextVNode(_toDisplayString(v) + " 分", 1)
                                        ]),
                                        _: 2
                                      }, 1032, ["class", "loading", "onClick"])
                                    }), 64))
                                  ]),
                                  _createElementVNode("td", _hoisted_36, [
                                    _createElementVNode("span", null, [
                                      _cache[53] || (_cache[53] = _createTextVNode("默认 100 分 · 分开记账", -1)),
                                      _createVNode(_component_v_tooltip, {
                                        activator: "parent",
                                        location: "top",
                                        "open-delay": 120,
                                        "max-width": 320
                                      }, {
                                        default: _withCtx(() => [...(_cache[52] || (_cache[52] = [
                                          _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "栖影与 Re0 同等地位、同档付费优先栖影；每日上限分开记账，达到上限后不再解锁栖影付费资源。", -1)
                                        ]))]),
                                        _: 1
                                      })
                                    ])
                                  ])
                                ]),
                                _createElementVNode("tr", null, [
                                  _cache[59] || (_cache[59] = _createElementVNode("td", {
                                    class: "qc-td-name",
                                    style: {"width":"116px","padding":"0 8px 0 20px"}
                                  }, "整包兜底", -1)),
                                  _createElementVNode("td", _hoisted_37, [
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass(_ctx.quickCfg.pack_text_fallback ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 'pack_text_fallback',
                                      onClick: _cache[3] || (_cache[3] = $event => (_ctx.saveQuickCfg({ pack_text_fallback: true }, '整包兜底 开')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[55] || (_cache[55] = [
                                        _createTextVNode("开", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"]),
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass(!_ctx.quickCfg.pack_text_fallback ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 'pack_text_fallback',
                                      onClick: _cache[4] || (_cache[4] = $event => (_ctx.saveQuickCfg({ pack_text_fallback: false }, '整包兜底 关')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[56] || (_cache[56] = [
                                        _createTextVNode("关", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"])
                                  ]),
                                  _createElementVNode("td", _hoisted_38, [
                                    _createElementVNode("span", null, [
                                      _cache[58] || (_cache[58] = _createTextVNode("默认开 · 文本匹配", -1)),
                                      _createVNode(_component_v_tooltip, {
                                        activator: "parent",
                                        location: "top",
                                        "open-delay": 120,
                                        "max-width": 320
                                      }, {
                                        default: _withCtx(() => [...(_cache[57] || (_cache[57] = [
                                          _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "默认开。资源没有明确集号时，按标题或备注文本匹配覆盖集数。", -1)
                                        ]))]),
                                        _: 1
                                      })
                                    ])
                                  ])
                                ]),
                                _createElementVNode("tr", null, [
                                  _cache[64] || (_cache[64] = _createElementVNode("td", {
                                    class: "qc-td-name",
                                    style: {"width":"116px","padding":"0 8px 0 20px"}
                                  }, "洗版自动扫库", -1)),
                                  _createElementVNode("td", _hoisted_39, [
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass(_ctx.quickCfg.auto_wash_scan ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 'auto_wash_scan',
                                      onClick: _cache[5] || (_cache[5] = $event => (_ctx.saveQuickCfg({ auto_wash_scan: true }, '洗版自动扫库 开')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[60] || (_cache[60] = [
                                        _createTextVNode("开", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"]),
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass(!_ctx.quickCfg.auto_wash_scan ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 'auto_wash_scan',
                                      onClick: _cache[6] || (_cache[6] = $event => (_ctx.saveQuickCfg({ auto_wash_scan: false }, '洗版自动扫库 关')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[61] || (_cache[61] = [
                                        _createTextVNode("关", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"])
                                  ]),
                                  _createElementVNode("td", _hoisted_40, [
                                    _createElementVNode("span", null, [
                                      _cache[63] || (_cache[63] = _createTextVNode("默认开 · 静默月扫", -1)),
                                      _createVNode(_component_v_tooltip, {
                                        activator: "parent",
                                        location: "top",
                                        "open-delay": 120,
                                        "max-width": 320
                                      }, {
                                        default: _withCtx(() => [...(_cache[62] || (_cache[62] = [
                                          _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "默认开。静默时每月扫一轮，只生成洗版候选，不自动执行、不花积分。", -1)
                                        ]))]),
                                        _: 1
                                      })
                                    ])
                                  ])
                                ]),
                                _createElementVNode("tr", null, [
                                  _cache[70] || (_cache[70] = _createElementVNode("td", {
                                    class: "qc-td-name",
                                    style: {"width":"116px","padding":"0 8px 0 20px"}
                                  }, "洗版排除", -1)),
                                  _createElementVNode("td", _hoisted_41, [
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass(_ctx.quickCfg.wash_exclude_iso !== false ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 'wash_exclude_iso',
                                      title: "点亮=排除：现有文件为 ISO 的资源全部列表显示、默认跳过，候选表筛选 ISO 可见",
                                      onClick: _cache[7] || (_cache[7] = $event => (_ctx.saveQuickCfg({ wash_exclude_iso: _ctx.quickCfg.wash_exclude_iso === false }, _ctx.quickCfg.wash_exclude_iso === false ? '洗版排除ISO 开' : '洗版排除ISO 关')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[65] || (_cache[65] = [
                                        _createTextVNode("ISO", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"]),
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass(_ctx.quickCfg.wash_exclude_bdmv !== false ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 'wash_exclude_bdmv',
                                      title: "点亮=排除：原盘 BDMV 全部列表显示、默认跳过，候选表筛选原盘可见",
                                      onClick: _cache[8] || (_cache[8] = $event => (_ctx.saveQuickCfg({ wash_exclude_bdmv: _ctx.quickCfg.wash_exclude_bdmv === false }, _ctx.quickCfg.wash_exclude_bdmv === false ? '洗版排除原盘 开' : '洗版排除原盘 关')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[66] || (_cache[66] = [
                                        _createTextVNode("原盘", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"]),
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass(_ctx.quickCfg.wash_exclude_sensitive !== false ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 'wash_exclude_sensitive',
                                      title: "点亮=排除：情色纳入扫描产候选，全部列表显示、默认跳过，候选表筛选情色可见",
                                      onClick: _cache[9] || (_cache[9] = $event => (_ctx.saveQuickCfg({ wash_exclude_sensitive: _ctx.quickCfg.wash_exclude_sensitive === false }, _ctx.quickCfg.wash_exclude_sensitive === false ? '洗版排除情色 开' : '洗版排除情色 关')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[67] || (_cache[67] = [
                                        _createTextVNode("情色", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"]),
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass(_ctx.quickCfg.wash_exclude_protect !== false ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 'wash_exclude_protect',
                                      title: "点亮=排除：点了洗版保护的资源全部列表显示、默认跳过，候选表筛选洗版保护可查看/取消",
                                      onClick: _cache[10] || (_cache[10] = $event => (_ctx.saveQuickCfg({ wash_exclude_protect: _ctx.quickCfg.wash_exclude_protect === false }, _ctx.quickCfg.wash_exclude_protect === false ? '洗版排除洗版保护 开' : '洗版排除洗版保护 关')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[68] || (_cache[68] = [
                                        _createTextVNode("洗版保护", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"]),
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass(_ctx.quickCfg.wash_exclude_strm_no_info ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 'wash_exclude_strm_no_info',
                                      title: "点亮=排除：信息缺失的 STRM 全部列表显示、默认跳过，候选表筛选无信息STRM可见",
                                      onClick: _cache[11] || (_cache[11] = $event => (_ctx.saveQuickCfg({ wash_exclude_strm_no_info: !_ctx.quickCfg.wash_exclude_strm_no_info }, _ctx.quickCfg.wash_exclude_strm_no_info ? '洗版排除无信息STRM 关' : '洗版排除无信息STRM 开')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[69] || (_cache[69] = [
                                        _createTextVNode("无信息STRM", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"])
                                  ]),
                                  _createElementVNode("td", _hoisted_42, [
                                    _createElementVNode("span", null, [
                                      _createTextVNode("已保护 " + _toDisplayString((_ctx.snapshot && _ctx.snapshot.wash_protected || []).length) + " 部", 1),
                                      _createVNode(_component_v_tooltip, {
                                        activator: "parent",
                                        location: "top",
                                        "open-delay": 120,
                                        "max-width": 320
                                      }, {
                                        default: _withCtx(() => [
                                          _createElementVNode("div", _hoisted_43, "点亮的类别默认隐藏且不执行洗版；候选表可按标签筛选查看。已保护 " + _toDisplayString((_ctx.snapshot && _ctx.snapshot.wash_protected || []).length) + " 部。", 1)
                                        ]),
                                        _: 1
                                      })
                                    ])
                                  ])
                                ]),
                                _createElementVNode("tr", null, [
                                  _cache[76] || (_cache[76] = _createElementVNode("td", {
                                    class: "qc-td-name",
                                    style: {"width":"116px","padding":"0 8px 0 20px"}
                                  }, "付费选片偏好", -1)),
                                  _createElementVNode("td", _hoisted_44, [
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass((_ctx.quickCfg.paid_strategy || 'balanced') === 'save' ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 'paid_strategy',
                                      title: "尽量买便宜的，省分优先",
                                      onClick: _cache[12] || (_cache[12] = $event => (_ctx.saveQuickCfg({ paid_strategy: 'save' }, '付费选片偏好 省分优先')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[71] || (_cache[71] = [
                                        _createTextVNode("省分优先", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"]),
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass((_ctx.quickCfg.paid_strategy || 'balanced') === 'balanced' ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 'paid_strategy',
                                      title: "好画质和省分兼顾（推荐）",
                                      onClick: _cache[13] || (_cache[13] = $event => (_ctx.saveQuickCfg({ paid_strategy: 'balanced' }, '付费选片偏好 均衡')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[72] || (_cache[72] = [
                                        _createTextVNode("均衡（推荐）", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"]),
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass((_ctx.quickCfg.paid_strategy || 'balanced') === 'quality' ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 'paid_strategy',
                                      title: "在单集积分上限内优先买高画质版本",
                                      onClick: _cache[14] || (_cache[14] = $event => (_ctx.saveQuickCfg({ paid_strategy: 'quality' }, '付费选片偏好 画质优先')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[73] || (_cache[73] = [
                                        _createTextVNode("画质优先", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"])
                                  ]),
                                  _createElementVNode("td", _hoisted_45, [
                                    _createElementVNode("span", null, [
                                      _cache[75] || (_cache[75] = _createTextVNode("画质与省分平衡", -1)),
                                      _createVNode(_component_v_tooltip, {
                                        activator: "parent",
                                        location: "top",
                                        "open-delay": 120,
                                        "max-width": 320
                                      }, {
                                        default: _withCtx(() => [...(_cache[74] || (_cache[74] = [
                                          _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "Re0 与栖影同等地位，同档都需积分优先栖影；省分=尽量买便宜的；均衡=好画质和省分兼顾；画质=上限内直接买最好的", -1)
                                        ]))]),
                                        _: 1
                                      })
                                    ])
                                  ])
                                ]),
                                _createElementVNode("tr", null, [
                                  _cache[79] || (_cache[79] = _createElementVNode("td", {
                                    class: "qc-td-name",
                                    style: {"width":"116px","padding":"0 8px 0 20px"}
                                  }, "同规格洗版", -1)),
                                  _createElementVNode("td", _hoisted_46, [
                                    (_openBlock(), _createElementBlock(_Fragment, null, _renderList([15, 20, 30], (pct) => {
                                      return _createVNode(_component_v_btn, {
                                        key: 'wmg-' + pct,
                                        size: "x-small",
                                        variant: "outlined",
                                        class: _normalizeClass(Number(_ctx.quickCfg.wash_min_size_gain_pct ?? 20) === pct ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                        loading: _ctx.qcSavingKey === 'wash_min_size_gain_pct',
                                        onClick: $event => (_ctx.saveQuickCfg({ wash_min_size_gain_pct: pct }, '同规格洗版增幅 ' + pct + '%'))
                                      }, {
                                        default: _withCtx(() => [
                                          _createTextVNode(_toDisplayString(pct) + "%", 1)
                                        ]),
                                        _: 2
                                      }, 1032, ["class", "loading", "onClick"])
                                    }), 64))
                                  ]),
                                  _createElementVNode("td", _hoisted_47, [
                                    _createElementVNode("span", null, [
                                      _cache[78] || (_cache[78] = _createTextVNode("默认 20% · 设置可改", -1)),
                                      _createVNode(_component_v_tooltip, {
                                        activator: "parent",
                                        location: "top",
                                        "open-delay": 120,
                                        "max-width": 320
                                      }, {
                                        default: _withCtx(() => [...(_cache[77] || (_cache[77] = [
                                          _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "同分辨率/片源/HDR/字幕换压制组须体积大出此比例；升分辨率/杜比视界/补中字不受限制；配置页可自定义任意数值", -1)
                                        ]))]),
                                        _: 1
                                      })
                                    ])
                                  ])
                                ]),
                                _createElementVNode("tr", null, [
                                  _cache[84] || (_cache[84] = _createElementVNode("td", {
                                    class: "qc-td-name",
                                    style: {"width":"116px","padding":"0 8px 0 20px"}
                                  }, "付费源积分未知", -1)),
                                  _createElementVNode("td", _hoisted_48, [
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass(_ctx.quickCfg.re0_unknown_points_as_free !== false ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 're0_unknown_points_as_free',
                                      title: "按 0 分/免费尝试，并强制服务端 max_points=0 硬顶防误扣",
                                      onClick: _cache[15] || (_cache[15] = $event => (_ctx.saveQuickCfg({ re0_unknown_points_as_free: true }, '付费源积分未知按免费尝试')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[80] || (_cache[80] = [
                                        _createTextVNode("按 0 分尝试", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"]),
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass(_ctx.quickCfg.re0_unknown_points_as_free === false ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.qcSavingKey === 're0_unknown_points_as_free',
                                      title: "积分未知直接跳过不尝试",
                                      onClick: _cache[16] || (_cache[16] = $event => (_ctx.saveQuickCfg({ re0_unknown_points_as_free: false }, '付费源积分未知直接跳过')))
                                    }, {
                                      default: _withCtx(() => [...(_cache[81] || (_cache[81] = [
                                        _createTextVNode("跳过", -1)
                                      ]))]),
                                      _: 1
                                    }, 8, ["class", "loading"])
                                  ]),
                                  _createElementVNode("td", _hoisted_49, [
                                    _createElementVNode("span", null, [
                                      _cache[83] || (_cache[83] = _createTextVNode("0 分硬顶 · 防误扣", -1)),
                                      _createVNode(_component_v_tooltip, {
                                        activator: "parent",
                                        location: "top",
                                        "open-delay": 120,
                                        "max-width": 320
                                      }, {
                                        default: _withCtx(() => [...(_cache[82] || (_cache[82] = [
                                          _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "栖影报价恒已知，本项实际只影响 Re0；默认按 0 分/免费尝试，服务端强制 0 分硬顶，真扣分会直接拦截、绝不误扣分", -1)
                                        ]))]),
                                        _: 1
                                      })
                                    ])
                                  ])
                                ]),
                                _createElementVNode("tr", null, [
                                  _cache[87] || (_cache[87] = _createElementVNode("td", {
                                    class: "qc-td-name",
                                    style: {"width":"116px","padding":"0 8px 0 20px"}
                                  }, "付费源积分阈值", -1)),
                                  _createElementVNode("td", _hoisted_50, [
                                    _createElementVNode("span", {
                                      class: _normalizeClass(_ctx.quickCfg.re0_threshold == null ? 'qc-pill qc-pill--off' : 'qc-pill qc-pill--ro'),
                                      title: "来源：TTD 设置「REO 频道积分阈值」（TTD 设置项原名，REO 为原名拼写），存为环境变量 HDHIVE_MAX_Points。\n本项仅读展示，修改请到 TTD 设置页；ttd-toolbox 的 Re0 gate（解锁门控）每轮实时读取。"
                                    }, _toDisplayString('Re0 ' + (_ctx.quickCfg.re0_threshold == null ? '读取失败' : _ctx.quickCfg.re0_threshold + ' 分') + ' · 栖影 ' + ((_ctx.snapshot && _ctx.snapshot.hdhaven_status && _ctx.snapshot.hdhaven_status.forward_max_points) ?? _ctx.quickCfg.max_sel_points ?? 10) + ' 分（TTD 侧）'), 3)
                                  ]),
                                  _createElementVNode("td", _hoisted_51, [
                                    _createElementVNode("span", null, [
                                      _cache[86] || (_cache[86] = _createTextVNode("超限不解锁", -1)),
                                      _createVNode(_component_v_tooltip, {
                                        activator: "parent",
                                        location: "top",
                                        "open-delay": 120,
                                        "max-width": 320
                                      }, {
                                        default: _withCtx(() => [...(_cache[85] || (_cache[85] = [
                                          _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "Re0 与栖影单条资源所需积分超过各自阈值时不解锁；阈值在 TTD 侧维护。", -1)
                                        ]))]),
                                        _: 1
                                      })
                                    ])
                                  ])
                                ]),
                                _createElementVNode("tr", null, [
                                  _cache[90] || (_cache[90] = _createElementVNode("td", {
                                    class: "qc-td-name",
                                    style: {"width":"116px","padding":"0 8px 0 20px"}
                                  }, "分享STRM台账", -1)),
                                  _createElementVNode("td", _hoisted_52, [
                                    _createVNode(_component_v_btn, {
                                      size: "x-small",
                                      variant: "outlined",
                                      class: _normalizeClass(_ctx.shareLedgerOpen ? 'qc-pill qc-pill--on' : 'qc-pill'),
                                      loading: _ctx.shareLedgerLoading,
                                      onClick: _ctx.toggleShareLedger
                                    }, {
                                      default: _withCtx(() => [
                                        _createTextVNode(_toDisplayString(_ctx.shareLedgerOpen ? '隐藏失败台账' : '显示失败台账'), 1)
                                      ]),
                                      _: 1
                                    }, 8, ["class", "loading", "onClick"]),
                                    (_ctx.shareLedger)
                                      ? (_openBlock(), _createElementBlock("span", _hoisted_53, [
                                          _createElementVNode("span", {
                                            style: _normalizeStyle({ color: (_ctx.shareLedger.total || 0) > 0 ? 'var(--mpt-red)' : 'var(--mpt-text-3)', fontWeight: (_ctx.shareLedger.total || 0) > 0 ? '700' : '400' })
                                          }, "真失败 " + _toDisplayString(_ctx.shareLedger.total || 0) + " 条", 5),
                                          _createElementVNode("span", {
                                            style: _normalizeStyle({ color: _ctx.shareLedger.red ? 'var(--mpt-red)' : 'var(--mpt-text-3)', fontWeight: _ctx.shareLedger.red ? '700' : '400' })
                                          }, " · 红项 " + _toDisplayString(_ctx.shareLedger.red || 0), 5)
                                        ]))
                                      : _createCommentVNode("", true)
                                  ]),
                                  _createElementVNode("td", _hoisted_54, [
                                    _createElementVNode("span", null, [
                                      _cache[89] || (_cache[89] = _createTextVNode("只显真失败", -1)),
                                      _createVNode(_component_v_tooltip, {
                                        activator: "parent",
                                        location: "top",
                                        "open-delay": 120,
                                        "max-width": 320
                                      }, {
                                        default: _withCtx(() => [...(_cache[88] || (_cache[88] = [
                                          _createElementVNode("div", { style: {"padding":"2px","font-size":"10px","line-height":"1.7"} }, "ttd-toolbox share_ledger 台账：只显示违规/失效/未解释/未识别/提取失败，删新留旧不算失败；备注库里是否已有 STRM 版，违规且库里没有标红。", -1)
                                        ]))]),
                                        _: 1
                                      })
                                    ])
                                  ])
                                ])
                              ])
                            ]),
                            _: 1
                          }),
                          (_ctx.shareLedgerOpen)
                            ? (_openBlock(), _createElementBlock("div", _hoisted_55, [
                                (_ctx.shareLedger && _ctx.shareLedger.pending)
                                  ? (_openBlock(), _createElementBlock("div", _hoisted_56, "台账尚未回传，等工具箱下轮同步（约 5 分钟）后刷新。"))
                                  : (_ctx.shareLedger && !(_ctx.shareLedger.items || []).length)
                                    ? (_openBlock(), _createElementBlock("div", _hoisted_57, "暂无真失败（删新留旧/洗版替换/清理性删除不计）。" + _toDisplayString(_ctx.shareLedger.at ? '台账时间 ' + _ctx.shareLedger.at : ''), 1))
                                    : _createCommentVNode("", true),
                                (_openBlock(true), _createElementBlock(_Fragment, null, _renderList((_ctx.shareLedger && _ctx.shareLedger.items) || [], (it, idx) => {
                                  return (_openBlock(), _createElementBlock("div", {
                                    key: idx,
                                    class: "pa-2 mb-1 rounded",
                                    style: _normalizeStyle({ background: it.red ? 'rgba(255,60,60,0.10)' : 'var(--mpt-w-0025)', border: '1px solid ' + (it.red ? 'rgba(255,60,60,0.45)' : 'var(--mpt-w-007)') })
                                  }, [
                                    _createElementVNode("div", _hoisted_58, [
                                      _createElementVNode("span", {
                                        style: _normalizeStyle({ color: it.red ? 'var(--mpt-red)' : 'var(--mpt-gold)', fontWeight: '700', fontSize: '12px' })
                                      }, _toDisplayString(it.red ? '🔴 ' : '') + _toDisplayString(it.category), 5),
                                      _createElementVNode("span", _hoisted_59, _toDisplayString(it.title || it.name || it.rel_path), 1),
                                      (it.season && it.episode)
                                        ? (_openBlock(), _createElementBlock("span", _hoisted_60, "S" + _toDisplayString(String(it.season).padStart(2, '0')) + "E" + _toDisplayString(it.episode), 1))
                                        : _createCommentVNode("", true),
                                      _createElementVNode("span", {
                                        class: "text-caption",
                                        style: _normalizeStyle({ color: it.library_has === 1 ? 'var(--mpt-green)' : (it.library_has === 0 ? 'var(--mpt-red)' : 'var(--mpt-text-3)') })
                                      }, _toDisplayString(it.library_has === 1 ? '库里已有STRM版' : (it.library_has === 0 ? '库里没有STRM版' : '库内未核对')), 5),
                                      _createElementVNode("span", _hoisted_61, _toDisplayString(it.batch_at), 1)
                                    ]),
                                    _createElementVNode("div", _hoisted_62, _toDisplayString(it.rel_path || it.name), 1),
                                    (it.message)
                                      ? (_openBlock(), _createElementBlock("div", _hoisted_63, _toDisplayString(it.message), 1))
                                      : _createCommentVNode("", true),
                                    (it.library_match)
                                      ? (_openBlock(), _createElementBlock("div", _hoisted_64, _toDisplayString(it.library_match), 1))
                                      : _createCommentVNode("", true)
                                  ], 4))
                                }), 128))
                              ]))
                            : _createCommentVNode("", true),
                          _cache[92] || (_cache[92] = _createElementVNode("div", { class: "qc-note" }, "网盘账号与付费源积分阈值（Re0 / 栖影）在 TTD 侧维护；更多自定义参数（路径映射 / 夜间静默 / CD2 等）请在插件配置页调整。", -1))
                        ]),
                        _: 1
                      })
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              }),
              _createVNode(_component_v_col, {
                cols: "12",
                lg: "6",
                class: "d-flex align-stretch"
              }, {
                default: _withCtx(() => [
                  _createVNode(_component_v_card, {
                    class: "plugin-card",
                    style: {"flex":"1 1 auto","width":"100%","margin-bottom":"0"}
                  }, {
                    default: _withCtx(() => [
                      _createVNode(_component_v_card_title, { class: "d-flex align-center" }, {
                        default: _withCtx(() => [
                          _createVNode(_component_v_icon, {
                            size: "18",
                            class: "mr-2 card-title-icon"
                          }, {
                            default: _withCtx(() => [...(_cache[93] || (_cache[93] = [
                              _createTextVNode("mdi-clock-outline", -1)
                            ]))]),
                            _: 1
                          }),
                          _cache[95] || (_cache[95] = _createElementVNode("span", { class: "card-title-text" }, "后台任务", -1)),
                          _createVNode(_component_v_spacer),
                          _createVNode(_component_v_chip, {
                            size: "small",
                            variant: "tonal"
                          }, {
                            default: _withCtx(() => [...(_cache[94] || (_cache[94] = [
                              _createTextVNode("点 ▶ 立即触发", -1)
                            ]))]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }),
                      _createVNode(_component_v_card_text, null, {
                        default: _withCtx(() => [
                          (_ctx.progressLoaded)
                            ? (_openBlock(), _createBlock(_component_v_table, {
                                key: 0,
                                hover: "",
                                density: "compact",
                                style: {"width":"100%","table-layout":"fixed"}
                              }, {
                                default: _withCtx(() => [
                                  _cache[96] || (_cache[96] = _createElementVNode("thead", null, [
                                    _createElementVNode("tr", null, [
                                      _createElementVNode("th", {
                                        class: "text-start text-no-wrap",
                                        style: {"width":"20%","padding":"0 6px 0 26px"}
                                      }, "任务"),
                                      _createElementVNode("th", {
                                        class: "text-center text-no-wrap",
                                        style: {"width":"12%","padding":"0 6px"}
                                      }, "周期"),
                                      _createElementVNode("th", {
                                        class: "text-center text-no-wrap",
                                        style: {"width":"12%","padding":"0 6px"}
                                      }, "状态"),
                                      _createElementVNode("th", {
                                        class: "text-center text-no-wrap",
                                        style: {"width":"16%","padding":"0 6px"}
                                      }, "上次运行"),
                                      _createElementVNode("th", {
                                        class: "text-center text-no-wrap",
                                        style: {"width":"16%","padding":"0 6px"}
                                      }, "下次运行"),
                                      _createElementVNode("th", {
                                        class: "text-center text-no-wrap",
                                        style: {"width":"24%","padding":"0 6px"}
                                      }, "操作")
                                    ])
                                  ], -1)),
                                  _createElementVNode("tbody", null, [
                                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.bgTasks, (t) => {
                                      return (_openBlock(), _createElementBlock("tr", {
                                        key: t.id
                                      }, [
                                        _createElementVNode("td", _hoisted_65, _toDisplayString(t.name), 1),
                                        _createElementVNode("td", _hoisted_66, _toDisplayString(t.cycle), 1),
                                        _createElementVNode("td", {
                                          class: _normalizeClass(_ctx.bgStatus(t.id).cls),
                                          style: _normalizeStyle([_ctx.bgStatus(t.id).style, {"width":"12%","padding":"0 6px"}]),
                                          title: _ctx.bgStatus(t.id).err
                                        }, _toDisplayString(_ctx.bgStatus(t.id).text), 15, _hoisted_67),
                                        _createElementVNode("td", _hoisted_68, _toDisplayString(_ctx.bgLast(t)), 1),
                                        _createElementVNode("td", _hoisted_69, _toDisplayString(_ctx.bgNext(t)), 1),
                                        _createElementVNode("td", _hoisted_70, [
                                          _createVNode(_component_v_btn, {
                                            size: "small",
                                            density: "compact",
                                            variant: "outlined",
                                            color: "primary",
                                            loading: _ctx.busy['bg_' + t.id],
                                            disabled: _ctx.busy['bg_' + t.id],
                                            onClick: $event => (_ctx.runBgTask(t))
                                          }, {
                                            default: _withCtx(() => [
                                              _createTextVNode("▶ " + _toDisplayString(t.btn), 1)
                                            ]),
                                            _: 2
                                          }, 1032, ["loading", "disabled", "onClick"])
                                        ])
                                      ]))
                                    }), 128))
                                  ])
                                ]),
                                _: 1
                              }))
                            : (_openBlock(), _createBlock(_component_v_alert, {
                                key: 1,
                                type: "warning",
                                variant: "tonal",
                                density: "compact"
                              }, {
                                default: _withCtx(() => [...(_cache[97] || (_cache[97] = [
                                  _createTextVNode(" 后台任务状态加载失败，请刷新页面重试；仍可点 ▶ 立即触发，状态列暂不可用。 ", -1)
                                ]))]),
                                _: 1
                              })),
                          _createElementVNode("div", _hoisted_71, [
                            _createElementVNode("div", _hoisted_72, [
                              _cache[98] || (_cache[98] = _createElementVNode("span", { class: "bg-runtime-lab" }, "认领网关", -1)),
                              _createElementVNode("span", {
                                class: "bg-runtime-val",
                                style: _normalizeStyle({ color: _ctx.runtimeSummary.gwColor })
                              }, _toDisplayString(_ctx.runtimeSummary.gwText), 5)
                            ]),
                            _createElementVNode("div", _hoisted_73, [
                              _cache[99] || (_cache[99] = _createElementVNode("span", { class: "bg-runtime-lab" }, "熔断器", -1)),
                              _createElementVNode("span", {
                                class: "bg-runtime-val",
                                style: _normalizeStyle({ color: _ctx.runtimeSummary.cbColor })
                              }, _toDisplayString(_ctx.runtimeSummary.cbText), 5)
                            ]),
                            _createElementVNode("div", _hoisted_74, [
                              _cache[100] || (_cache[100] = _createElementVNode("span", { class: "bg-runtime-lab" }, "在途认领", -1)),
                              _createElementVNode("span", {
                                class: "bg-runtime-val",
                                style: _normalizeStyle({ color: _ctx.runtimeSummary.inFlightColor })
                              }, [
                                _createTextVNode(_toDisplayString(_ctx.runtimeSummary.inFlightText) + " ", 1),
                                _createVNode(_component_v_tooltip, {
                                  activator: "parent",
                                  location: "top",
                                  "max-width": 460
                                }, {
                                  default: _withCtx(() => [
                                    _createElementVNode("div", _hoisted_75, [
                                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.inFlightTipRows, (row) => {
                                        return (_openBlock(), _createElementBlock("div", {
                                          key: row.key,
                                          style: {"display":"flex","gap":"8px","font-size":"10px","line-height":"1.7"}
                                        }, [
                                          _createElementVNode("span", _hoisted_76, _toDisplayString(row.label), 1),
                                          _createElementVNode("span", {
                                            style: _normalizeStyle(row.tone === 'warn' ? 'color: var(--mpt-orange);' : (row.tone === 'ok' ? 'color: var(--mpt-green);' : 'color: var(--mpt-text-1);'))
                                          }, _toDisplayString(row.value), 5)
                                        ]))
                                      }), 128))
                                    ])
                                  ]),
                                  _: 1
                                })
                              ], 4)
                            ]),
                            _createElementVNode("div", _hoisted_77, [
                              _cache[101] || (_cache[101] = _createElementVNode("span", { class: "bg-runtime-lab" }, "今日积分", -1)),
                              _createElementVNode("span", {
                                class: "bg-runtime-val",
                                style: _normalizeStyle({ color: _ctx.runtimeSummary.ptsColor })
                              }, _toDisplayString(_ctx.runtimeSummary.ptsText), 5)
                            ])
                          ]),
                          _cache[102] || (_cache[102] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mt-3" }, "点 ▶ 立即触发一次；状态、上下次运行来自最近一次自动或手动执行。", -1))
                        ]),
                        _: 1
                      })
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              })
            ]),
            _: 1
          }),
          _createVNode(_component_v_card, {
            class: "mb-4 plugin-card",
            style: {"margin-bottom":"84px"}
          }, {
            default: _withCtx(() => [
              _createVNode(_component_v_card_title, { class: "d-flex align-center" }, {
                default: _withCtx(() => [
                  _createVNode(_component_v_icon, {
                    size: "18",
                    class: "mr-2 card-title-icon"
                  }, {
                    default: _withCtx(() => [...(_cache[103] || (_cache[103] = [
                      _createTextVNode("mdi-information-outline", -1)
                    ]))]),
                    _: 1
                  }),
                  _cache[104] || (_cache[104] = _createElementVNode("span", { class: "card-title-text" }, "联动规则速览", -1))
                ]),
                _: 1
              }),
              _createVNode(_component_v_card_text, null, {
                default: _withCtx(() => [
                  _createElementVNode("details", {
                    class: "fold-box",
                    onToggle: _cache[17] || (_cache[17] = (...args) => (_ctx.onRulesToggle && _ctx.onRulesToggle(...args)))
                  }, [
                    _createElementVNode("summary", _hoisted_78, _toDisplayString((_ctx.rulesOpen ? ' ▾ 点击收起联动规则（共 ' : ' ▸ 点击展开查看联动规则（共 ') + _ctx.ruleTotal + ' 条） '), 1),
                    _createElementVNode("div", _hoisted_79, [
                      _createVNode(_component_v_row, { class: "mb-4" }, {
                        default: _withCtx(() => [
                          _createElementVNode("div", _hoisted_80, [
                            _createVNode(_component_VNodes, {
                              nodes: [_ctx.flowGridAligned()]
                            }, null, 8, ["nodes"])
                          ]),
                          _createElementVNode("div", _hoisted_81, [
                            _createVNode(_component_VNodes, {
                              nodes: _ctx.flowDiagrams.concat(_ctx.extraFlowDiagrams).map((f) => _ctx.flowCard(f))
                            }, null, 8, ["nodes"])
                          ])
                        ]),
                        _: 1
                      }),
                      _createElementVNode("div", _hoisted_82, [
                        _createVNode(_component_v_row, { class: "mb-4" }, {
                          default: _withCtx(() => [
                            _createVNode(_component_VNodes, {
                              nodes: _ctx.extraFlowDiagrams.map((f) => _ctx.flowCard(f))
                            }, null, 8, ["nodes"])
                          ]),
                          _: 1
                        })
                      ]),
                      _createVNode(_component_v_row, null, {
                        default: _withCtx(() => [
                          (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.ruleItems, (r) => {
                            return (_openBlock(), _createBlock(_component_v_col, {
                              key: r.title,
                              cols: "12",
                              md: "6"
                            }, {
                              default: _withCtx(() => [
                                _createElementVNode("div", _hoisted_83, [
                                  _createElementVNode("div", _hoisted_84, [
                                    _createVNode(_component_v_icon, {
                                      size: "small",
                                      class: "mr-2",
                                      style: _normalizeStyle({ color: r.accent, opacity: 0.9 })
                                    }, {
                                      default: _withCtx(() => [
                                        _createTextVNode(_toDisplayString(r.icon), 1)
                                      ]),
                                      _: 2
                                    }, 1032, ["style"]),
                                    _createElementVNode("span", _hoisted_85, _toDisplayString(r.title), 1)
                                  ]),
                                  (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(r.pts, (p, pi) => {
                                    return (_openBlock(), _createElementBlock("div", {
                                      key: pi,
                                      style: {"display":"flex","line-height":"1.65","margin-bottom":"6px"}
                                    }, [
                                      _createElementVNode("span", {
                                        style: _normalizeStyle({ color: r.accent, 'margin-right': '6px', 'flex-shrink': '0' })
                                      }, "·", 4),
                                      _createElementVNode("div", _hoisted_86, [
                                        _createVNode(_component_VNodes, {
                                          nodes: _ctx.richSpans(p, r.accent)
                                        }, null, 8, ["nodes"])
                                      ])
                                    ]))
                                  }), 128))
                                ])
                              ]),
                              _: 2
                            }, 1024))
                          }), 128))
                        ]),
                        _: 1
                      }),
                      _cache[105] || (_cache[105] = _createElementVNode("div", { style: {"margin-top":"20px","font-size":"16px","font-weight":"700","color":"var(--mpt-text-1)"} }, "全链路联动架构流程图（完整原图）", -1)),
                      _cache[106] || (_cache[106] = _createElementVNode("div", { style: {"font-size":"13px","color":"var(--mpt-text-2)","margin":"4px 0 12px"} }, "MoviePilot × MpTtdLink × TgtoDrive/TTD × ttd-toolbox × CloudDrive2 × Emby × SubscribeAssistantPlus 全链路协作、选片、认领、回写、洗版与门控流程，与 docs/architecture.md 同源。", -1)),
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.architectureFlows, (f) => {
                        return (_openBlock(), _createElementBlock("details", {
                          key: f.title,
                          class: "fold-box",
                          style: {"margin-bottom":"10px"}
                        }, [
                          _createElementVNode("summary", _hoisted_87, _toDisplayString(f.title), 1),
                          _createElementVNode("div", _hoisted_88, [
                            (f.desc)
                              ? (_openBlock(), _createElementBlock("div", _hoisted_89, _toDisplayString(f.desc), 1))
                              : _createCommentVNode("", true),
                            _createElementVNode("div", {
                              class: "mpt-flow-svg",
                              innerHTML: f.svg
                            }, null, 8, _hoisted_90)
                          ])
                        ]))
                      }), 128)),
                      (_ctx.architectureTable)
                        ? (_openBlock(), _createElementBlock("details", _hoisted_91, [
                            _createElementVNode("summary", _hoisted_92, _toDisplayString(_ctx.architectureTable.title), 1),
                            _createElementVNode("div", _hoisted_93, [
                              _createVNode(_component_v_table, {
                                density: "compact",
                                class: "rec-table"
                              }, {
                                default: _withCtx(() => [
                                  _createElementVNode("tbody", null, [
                                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.architectureTable.rows, (row, ri) => {
                                      return (_openBlock(), _createElementBlock("tr", { key: ri }, [
                                        (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(row, (cell, ci) => {
                                          return (_openBlock(), _createElementBlock("td", {
                                            key: ci,
                                            style: _normalizeStyle({ fontWeight: ri === 0 ? '700' : '400', fontSize: '13px', whiteSpace: 'normal', minWidth: '140px' })
                                          }, _toDisplayString(cell), 5))
                                        }), 128))
                                      ]))
                                    }), 128))
                                  ])
                                ]),
                                _: 1
                              })
                            ])
                          ]))
                        : _createCommentVNode("", true),
                      _cache[107] || (_cache[107] = _createElementVNode("div", { style: {"margin-top":"20px","font-size":"16px","font-weight":"700","color":"var(--mpt-text-1)"} }, "转存与下载记录标注判定规则（终极规格完整原图）", -1)),
                      _cache[108] || (_cache[108] = _createElementVNode("div", { style: {"font-size":"13px","color":"var(--mpt-text-2)","margin":"4px 0 12px"} }, "端到端流水线总览、来源列与子阶段、状态词与颜色与悬停隔离、时间一致与集数压缩与今日快筛、多阶段折叠与 5 大视图五图，及全状态机矩阵与各区域显示规格（与 docs/records-rules.md、docs/records-labeling-rules.md 同源）。", -1)),
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.labelingFlows, (f) => {
                        return (_openBlock(), _createElementBlock("details", {
                          key: f.title,
                          class: "fold-box",
                          style: {"margin-bottom":"10px"}
                        }, [
                          _createElementVNode("summary", _hoisted_94, _toDisplayString(f.title), 1),
                          _createElementVNode("div", _hoisted_95, [
                            (f.desc)
                              ? (_openBlock(), _createElementBlock("div", _hoisted_96, _toDisplayString(f.desc), 1))
                              : _createCommentVNode("", true),
                            _createElementVNode("div", {
                              class: "mpt-flow-svg",
                              innerHTML: f.svg
                            }, null, 8, _hoisted_97)
                          ])
                        ]))
                      }), 128)),
                      (_ctx.labelingContract)
                        ? (_openBlock(), _createElementBlock("details", _hoisted_98, [
                            _createElementVNode("summary", _hoisted_99, _toDisplayString(_ctx.labelingContract.title), 1),
                            _createElementVNode("div", _hoisted_100, [
                              _createVNode(_component_v_table, {
                                density: "compact",
                                class: "rec-table"
                              }, {
                                default: _withCtx(() => [
                                  _createElementVNode("tbody", null, [
                                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.labelingContract.rows, (row, ri) => {
                                      return (_openBlock(), _createElementBlock("tr", { key: ri }, [
                                        (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(row, (cell, ci) => {
                                          return (_openBlock(), _createElementBlock("td", {
                                            key: ci,
                                            style: _normalizeStyle({ fontWeight: ri === 0 ? '700' : '400', fontSize: '13px', whiteSpace: 'normal', minWidth: '140px' })
                                          }, _toDisplayString(cell), 5))
                                        }), 128))
                                      ]))
                                    }), 128))
                                  ])
                                ]),
                                _: 1
                              })
                            ])
                          ]))
                        : _createCommentVNode("", true),
                      (_ctx.labelingAreas)
                        ? (_openBlock(), _createElementBlock("details", _hoisted_101, [
                            _createElementVNode("summary", _hoisted_102, _toDisplayString(_ctx.labelingAreas.title), 1),
                            _createElementVNode("div", _hoisted_103, [
                              _createVNode(_component_v_table, {
                                density: "compact",
                                class: "rec-table"
                              }, {
                                default: _withCtx(() => [
                                  _createElementVNode("tbody", null, [
                                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_ctx.labelingAreas.rows, (row, ri) => {
                                      return (_openBlock(), _createElementBlock("tr", { key: ri }, [
                                        (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(row, (cell, ci) => {
                                          return (_openBlock(), _createElementBlock("td", {
                                            key: ci,
                                            style: _normalizeStyle({ fontWeight: ri === 0 ? '700' : '400', fontSize: '13px', whiteSpace: 'normal', minWidth: '140px' })
                                          }, _toDisplayString(cell), 5))
                                        }), 128))
                                      ]))
                                    }), 128))
                                  ])
                                ]),
                                _: 1
                              })
                            ])
                          ]))
                        : _createCommentVNode("", true)
                    ])
                  ], 32)
                ]),
                _: 1
              })
            ]),
            _: 1
          }),
          _createVNode(_component_LogCard, {
            api: _ctx.apiProp,
            "plugin-id": _ctx.pluginId
          }, null, 8, ["api", "plugin-id"])
        ], 64))
      : _createCommentVNode("", true)
  ]))
}
const AppPage = /*#__PURE__*/_export_sfc(_sfc_main, [['render',_sfc_render]]);

export { AppPage as default };
