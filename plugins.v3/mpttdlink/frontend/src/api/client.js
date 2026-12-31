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

export { createApi };
