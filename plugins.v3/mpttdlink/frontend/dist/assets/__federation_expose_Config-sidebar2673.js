import { importShared } from './__federation_fn_import-JrT3xvdd.js';

const {createElementVNode:_createElementVNode,resolveComponent:_resolveComponent,createVNode:_createVNode,withCtx:_withCtx,createTextVNode:_createTextVNode,toDisplayString:_toDisplayString,normalizeClass:_normalizeClass,openBlock:_openBlock,createElementBlock:_createElementBlock,createCommentVNode:_createCommentVNode} = await importShared('vue');


const _hoisted_1 = { class: "pa-4" };
const _hoisted_2 = { class: "d-flex align-center ga-3 mt-3" };
const _hoisted_3 = {
  key: 0,
  class: "text-caption text-warning",
  style: {"margin-top":"4px"}
};
const _hoisted_4 = { class: "d-flex align-center ga-3" };
const _hoisted_5 = {
  key: 0,
  class: "text-caption text-medium-emphasis"
};
const _hoisted_6 = {
  key: 1,
  class: "text-caption text-error"
};

const {onMounted,ref,watch} = await importShared('vue');



const _sfc_main = {
  __name: 'Config',
  props: {
  initialConfig: { type: Object, default: () => ({}) },
  api: { type: Object, default: () => ({}) },
  pluginId: { type: String, default: '' },
  sourcePluginId: { type: String, default: '' }
},
  emits: ['save', 'close'],
  setup(__props, { emit: __emit }) {

const props = __props;
const emit = __emit;

const DEFAULTS = {
  enabled: false,
  show_sidebar_nav: true,
  notify: true,
  notify_linked: false,
  notify_link_failed: true,
  notify_unlinked: false,
  notify_ingest: true,
  notify_auto_gapfill: true,
  notify_alert: true,
  notify_wash: false,
  notify_movie_oneshot: false,
  notify_quiet_enabled: false,
  notify_quiet_start: '00:00',
  notify_quiet_end: '07:30',
  integrated_notify: true,
  emby_refresh_115: true,
  cd2_move_enabled: false,
  cd2_move_mappings: '',
  cd2_move_interval_minutes: 5,
  cd2_move_verify_timeout_minutes: 15,
  cd2_move_require_dest: true,
  cd2_move_cleanup_old: true,
  cd2_move_alert: true,
  cd2_move_max_per_round: 500,
  cd2_move_api_enabled: true,
  cd2_move_api_interval_seconds: 60,
  cd2_webhook_enabled: false,
  cd2_webhook_secret: '',
  cd2_webhook_debounce_seconds: 10,
  cd2_webhook_max_wait_seconds: 60,
  cd2_webhook_dedup_ttl_seconds: 600,
  cd2_webhook_replay_window_seconds: 600,
  cd2_webhook_poll_interval_seconds: 300,
  cd2_webhook_path_map: '',
  emby_refresh_via: 'auto',
  cd2_base: '',
  cd2_token: '',
  cd2_mount_prefix: '/115open',
  organize_immediate_115: true,
  ad_video_clean: true,
  ad_video_bases: '',
  v2_gateway_mode: 'active',
  paid_strategy: 'balanced',
  wash_min_size_gain_pct: 20,
  re0_unknown_points_as_free: true,
  fast_hot_torrent_skip_free: false,
  new_ep_grace_min: 35,
  manual_delete_cooldown_days: 7,
  emby_local_prefixes: '/media',
  emby_cloud_prefixes: '/media-115-CD2,/CloudNAS',
  emby_strm_prefixes: '/media-115-strm',
  emby_midnight_prefixes: '',
  auto_run: true,
  start_ep_auto: true,
  start_ep_back: 3,
  writeback: true,
  auto_gapfill: true,
  wash_exclude_iso: true,
  wash_exclude_bdmv: true,
  wash_exclude_strm_no_info: false,
  wash_exclude_sensitive: true,
  wash_exclude_protect: true,
  selection_driver: false,
  ttd_base: '',
  ttd_token: '',
  emby_server: '',
  dedup_enabled: true,
  ledger_enabled: true,
  ledger_reconcile_interval: '1/7',
  ledger_fallback: 'emby',
  auto_wash_scan: true,
  sync_toolbox: true,
  emby_public_host: '',
  max_sel_points: 10,
  daily_points_cap: 100,
  pack_text_fallback: true,
  log_display_limit: 1000,
  ttd_search_timeout: 120,
  ledger_transferred_ttl_days: 7,
  single_ep_max_gb: 20,
  max_pack_episodes: 2000,
  allowed_providers: '115,offline'
};
const config = ref({ ...DEFAULTS, ...(props.initialConfig || {}) });
const clampStartEpBack = () => {
  const n = Number(config.value.start_ep_back);
  config.value.start_ep_back = Number.isFinite(n) ? Math.max(0, Math.min(10, Math.round(n))) : 3;
};
clampStartEpBack();
// 高级参数数值钳制（与后端 _cfg_int 范围一致，非法回退默认，保存不冲默认）
const NUM_RANGES = {
  max_sel_points: [1, 10, 10], daily_points_cap: [1, 10000, 100],
  log_display_limit: [50, 2000, 1000], ttd_search_timeout: [10, 600, 120],
  ledger_transferred_ttl_days: [1, 365, 7], single_ep_max_gb: [1, 200, 20],
  max_pack_episodes: [100, 10000, 2000],
  wash_min_size_gain_pct: [0, 200, 20],
  new_ep_grace_min: [0, 120, 35],
  manual_delete_cooldown_days: [0, 90, 7],
  cd2_move_api_interval_seconds: [15, 600, 60],
  cd2_webhook_debounce_seconds: [0, 120, 10],
  cd2_webhook_max_wait_seconds: [10, 600, 60],
  cd2_webhook_dedup_ttl_seconds: [60, 86400, 600],
  cd2_webhook_replay_window_seconds: [0, 86400, 600],
  cd2_webhook_poll_interval_seconds: [60, 3600, 300]
};
const embyRefreshViaOptions = [
  { title: 'auto：优先 EmbyRefreshPlus，失败直连兜底（默认）', value: 'auto' },
  { title: 'erp：只走 EmbyRefreshPlus', value: 'erp' },
  { title: 'direct：直连 Emby Media/Updated', value: 'direct' }
];
const paidStrategyOptions = [
  { title: '省分优先（尽量买便宜的）', value: 'save' },
  { title: '均衡（推荐 · 画质与省分兼顾）', value: 'balanced' },
  { title: '画质优先（上限内直接买最好的）', value: 'quality' }
];
const gatewayModeOptions = [
  { title: '正常生效（推荐 · 原子防重拦截）', value: 'active' },
  { title: '影子观察（只记日志不拦截）', value: 'shadow' },
  { title: '关闭', value: 'off' }
];
const clampAdvanced = () => {
  for (const [k, [lo, hi, dflt]] of Object.entries(NUM_RANGES)) {
    const n = Number(config.value[k]);
    config.value[k] = Number.isFinite(n) && config.value[k] !== '' && config.value[k] != null
      ? Math.max(lo, Math.min(hi, Math.round(n))) : dflt;
  }
  if (!String(config.value.allowed_providers || '').trim()) config.value.allowed_providers = '115,offline';
};
clampAdvanced();
const embyOptions = ref([
  config.value.emby_server
    ? { title: String(config.value.emby_server), value: String(config.value.emby_server) }
    : { title: '自动选择第一个 Emby 服务器', value: '' }
]);
const reconcileOptions = [
  { title: '每天轻量 + 每 3 天全量', value: '1/3' },
  { title: '每天轻量 + 每 7 天全量（默认）', value: '1/7' },
  { title: '每天轻量 + 每 14 天全量', value: '1/14' }
];
const fallbackOptions = [
  { title: '回退现查 Emby（默认）', value: 'emby' },
  { title: '按缺处理', value: 'missing' },
  { title: '按不缺处理', value: 'present' }
];
const saved = ref(false);
const saving = ref(false);
const embyLoadFailed = ref(false);
const formError = ref('');
const testingNotify = ref(false);
const testNotifyMsg = ref('');
const testNotifyOk = ref(false);
watch(config, () => {
  saved.value = false;
  formError.value = '';
}, { deep: true });

function findEmbyItems(node) {
  if (!node || typeof node !== 'object') return null
  if (node.props && node.props.model === 'emby_server' && Array.isArray(node.props.items)) {
    return node.props.items
  }
  const children = Array.isArray(node) ? node : node.children ?? node.content ?? [];
  if (Array.isArray(children)) {
    for (const child of children) {
      const found = findEmbyItems(child);
      if (found) return found
    }
  }
  if (node.props && typeof node.props === 'object') {
    for (const v of Object.values(node.props)) {
      const found = findEmbyItems(v);
      if (found) return found
    }
  }
  return null
}
// Emby 下拉选项加载（P1-19）：失败时显示“加载失败，点重试”，不静默空下拉。
const loadEmbyOptions = async () => {
  if (!props.api || typeof props.api.get !== 'function' || !props.pluginId) return
  embyLoadFailed.value = false;
  try {
    const raw = await props.api.get('plugin/form/' + props.pluginId);
    const res = raw && raw.data && typeof raw.data === 'object' && ('conf' in raw.data || 'model' in raw.data) ? raw.data : raw;
    const items = findEmbyItems(res && res.conf);
    if (items && items.length) {
      embyOptions.value = items.map(
        (it) => typeof it === 'string' ? { title: it, value: it } : { title: String(it.title ?? it.value), value: String(it.value ?? it.title) }
      );
    } else if (!res) {
      // 接口无返回才算加载失败；有返回但无 Emby 选项，可能是确实没配 Emby，不报错。
      embyLoadFailed.value = true;
    }
  } catch {
    embyLoadFailed.value = true;
  }
};
onMounted(loadEmbyOptions);

// 保存回执校验（P1-19）：emit("save") 只是发给宿主的异步保存请求，不等回执
// 就显示“已保存”不可信。保存后立即用同一通道（plugin/form）读回已保存的配置：
// 该接口返回的 model 是“默认值 + 已保存配置”合并后的值，可直接与提交值比对。
// 宿主保存是异步的，轮询等它落库（最多约 5 秒）；比对一致才置 saved，
// 不一致或读回失败时明确报错，绝不显示“已保存”。
function sameConfigValue(a, b, key) {
  if (a === b) return true
  // 令牌若被宿主打码回显（全 *），无法逐字比对，按“已保存”处理，不误报。
  if ((key === 'ttd_token' || key === 'cd2_token' || key === 'cd2_webhook_secret') && typeof a === 'string' && typeof b === 'string' && b && /^\*+$/.test(a)) return true
  return String(a) === String(b)
}
async function verifySavedConfig(submitted) {
  const keys = Object.keys(submitted);
  for (let attempt = 0; attempt < 10; attempt++) {
    try {
      const raw = await props.api.get('plugin/form/' + props.pluginId);
      const res = raw && raw.data && typeof raw.data === 'object' && ('conf' in raw.data || 'model' in raw.data) ? raw.data : raw;
      const model = res && res.model && typeof res.model === 'object' ? res.model : null;
      if (model) {
        const mismatched = keys.filter((k) => !sameConfigValue(model[k], submitted[k], k));
        if (mismatched.length === 0) return { ok: true }
        if (attempt === 9) return { ok: false, mismatched }
      }
    } catch (e) {
      if (attempt === 9) return { ok: false, readError: true }
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return { ok: false, readError: true }
}
async function onTestIntegratedNotify() {
  testNotifyMsg.value = '';
  if (!props.api || typeof props.api.post !== 'function' || !props.pluginId) {
    testNotifyOk.value = false;
    testNotifyMsg.value = '宿主未提供接口，无法发送测试通知';
    return
  }
  testingNotify.value = true;
  try {
    const raw = await props.api.post('plugin/' + props.pluginId + '/test_integrated_notify', {});
    const res = raw && raw.data && typeof raw.data === 'object' && ('success' in raw.data || 'message' in raw.data) ? raw.data : raw;
    testNotifyOk.value = !!(res && res.success);
    testNotifyMsg.value = String((res && res.message) || (testNotifyOk.value ? '测试通知已发送' : '测试通知发送失败'));
  } catch (e) {
    testNotifyOk.value = false;
    testNotifyMsg.value = '测试通知发送失败：' + (e && e.message ? e.message : e);
  } finally {
    testingNotify.value = false;
  }
}
async function onSave() {
  clampStartEpBack();
  clampAdvanced();
  const base = String(config.value.ttd_base || '').trim();
  if (base && !/^https?:\/\//i.test(base)) {
    formError.value = 'TgtoDrive 地址格式不对，请以 http:// 或 https:// 开头。';
    return
  }
  formError.value = '';
  const submitted = { ...(props.initialConfig || {}), ...config.value };
  emit('save', submitted);
  if (!props.api || typeof props.api.get !== 'function' || !props.pluginId) {
    // 没有回读通道时不谎报成功：宿主未提供 api，无法校验。
    formError.value = '已提交保存，但无法回读校验（宿主未提供配置读取接口），请到插件列表确认是否生效。';
    return
  }
  saving.value = true;
  const result = await verifySavedConfig(submitted);
  saving.value = false;
  if (result.ok) {
    saved.value = true;
  } else if (result.readError) {
    formError.value = '保存后回读配置失败，请检查网络后重试；不要以“已保存”为准。';
  } else {
    formError.value = '保存校验不一致（' + (result.mismatched || []).join('、') + ' 与提交值不符），配置可能未保存成功，请重试。';
  }
}

return (_ctx, _cache) => {
  const _component_v_switch = _resolveComponent("v-switch");
  const _component_v_col = _resolveComponent("v-col");
  const _component_v_text_field = _resolveComponent("v-text-field");
  const _component_v_row = _resolveComponent("v-row");
  const _component_v_divider = _resolveComponent("v-divider");
  const _component_v_btn = _resolveComponent("v-btn");
  const _component_v_select = _resolveComponent("v-select");

  return (_openBlock(), _createElementBlock("div", _hoisted_1, [
    _cache[79] || (_cache[79] = _createElementVNode("div", { class: "text-h6 mb-1" }, "MpTtdLink 插件（MP-TTD联动）配置", -1)),
    _cache[80] || (_cache[80] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mb-4" }, "与 ttd-toolbox（MP-TTD联动工具箱）成对使用；配置只在本页填写，自动同步到 TTD 侧只读展示。各开关后括号为默认值。", -1)),
    _cache[81] || (_cache[81] = _createElementVNode("div", { class: "text-subtitle-1 mb-2" }, "基本", -1)),
    _createVNode(_component_v_row, { dense: "" }, {
      default: _withCtx(() => [
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.enabled,
              "onUpdate:modelValue": _cache[0] || (_cache[0] = $event => ((config.value.enabled) = $event)),
              label: "启用插件（默认关）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.show_sidebar_nav,
              "onUpdate:modelValue": $event => ((config.value.show_sidebar_nav) = $event),
              label: "侧边栏显示（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _createElementVNode("div", { class: "text-caption text-medium-emphasis mt-1" }, "在 MP 侧边栏订阅分组显示「MP-TTD联动」入口；关掉只隐藏入口，不停插件功能，保存后刷新页面生效。", 1)
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.notify,
              "onUpdate:modelValue": _cache[1] || (_cache[1] = $event => ((config.value.notify) = $event)),
              label: "发送通知（总开关，默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.auto_run,
              "onUpdate:modelValue": _cache[2] || (_cache[2] = $event => ((config.value.auto_run) = $event)),
              label: "新建订阅后立即检查（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.start_ep_auto,
              "onUpdate:modelValue": _cache[3] || (_cache[3] = $event => ((config.value.start_ep_auto) = $event)),
              label: "新剧默认从最新集往前开始（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.start_ep_back,
              "onUpdate:modelValue": _cache[4] || (_cache[4] = $event => ((config.value.start_ep_back) = $event)),
              modelModifiers: { number: true },
              label: "往前集数（默认 3）",
              type: "number",
              min: "0",
              max: "10",
              hint: "0–10，默认 3 集",
              "persistent-hint": "",
              density: "compact",
              onChange: clampStartEpBack,
              onBlur: clampStartEpBack
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        })
      ]),
      _: 1
    }),
    _createVNode(_component_v_divider, { class: "my-4" }),
    _cache[82] || (_cache[82] = _createElementVNode("div", { class: "text-subtitle-1 mb-2" }, "通知设置", -1)),
    _cache[83] || (_cache[83] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mb-2" }, "总开关「发送通知」关则全部不发；总开关开时，关掉哪类就只停哪类。各开关括号内为默认值，已有配置不被覆盖。", -1)),
    _createVNode(_component_v_row, { dense: "" }, {
      default: _withCtx(() => [
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "3"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.notify_linked,
              "onUpdate:modelValue": _cache[5] || (_cache[5] = $event => ((config.value.notify_linked) = $event)),
              label: "已联动（默认关）",
              color: "primary",
              "hide-details": "",
              density: "compact",
              disabled: !config.value.notify
            }, null, 8, ["modelValue", "disabled"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "3"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.notify_link_failed,
              "onUpdate:modelValue": _cache[6] || (_cache[6] = $event => ((config.value.notify_link_failed) = $event)),
              label: "联动失败（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact",
              disabled: !config.value.notify
            }, null, 8, ["modelValue", "disabled"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "3"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.notify_unlinked,
              "onUpdate:modelValue": _cache[7] || (_cache[7] = $event => ((config.value.notify_unlinked) = $event)),
              label: "已取消联动（默认关）",
              color: "primary",
              "hide-details": "",
              density: "compact",
              disabled: !config.value.notify
            }, null, 8, ["modelValue", "disabled"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "3"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.notify_ingest,
              "onUpdate:modelValue": _cache[8] || (_cache[8] = $event => ((config.value.notify_ingest) = $event)),
              label: "入库（含洗版入库、整理失败，默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact",
              disabled: !config.value.notify
            }, null, 8, ["modelValue", "disabled"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "3"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.notify_auto_gapfill,
              "onUpdate:modelValue": _cache[9] || (_cache[9] = $event => ((config.value.notify_auto_gapfill) = $event)),
              label: "新增订阅补全（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact",
              disabled: !config.value.notify
            }, null, 8, ["modelValue", "disabled"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "3"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.notify_alert,
              "onUpdate:modelValue": _cache[10] || (_cache[10] = $event => ((config.value.notify_alert) = $event)),
              label: "验真告警与异常（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact",
              disabled: !config.value.notify
            }, null, 8, ["modelValue", "disabled"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "3"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.notify_wash,
              "onUpdate:modelValue": _cache[11] || (_cache[11] = $event => ((config.value.notify_wash) = $event)),
              label: "一键洗版汇总（默认关）",
              color: "primary",
              "hide-details": "",
              density: "compact",
              disabled: !config.value.notify
            }, null, 8, ["modelValue", "disabled"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "3"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.notify_movie_oneshot,
              "onUpdate:modelValue": _cache[12] || (_cache[12] = $event => ((config.value.notify_movie_oneshot) = $event)),
              label: "电影一次性搜索（默认关）",
              color: "primary",
              "hide-details": "",
              density: "compact",
              disabled: !config.value.notify
            }, null, 8, ["modelValue", "disabled"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.notify_quiet_enabled,
              "onUpdate:modelValue": _cache[13] || (_cache[13] = $event => ((config.value.notify_quiet_enabled) = $event)),
              label: "夜间通知静默汇总（默认关）",
              color: "primary",
              "hide-details": "",
              density: "compact",
              disabled: !config.value.notify
            }, null, 8, ["modelValue", "disabled"]),
            _cache[63] || (_cache[63] = _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "开启后静默时段内普通入库/洗版通知合并至早报推送，紧急告警照常即时发送。", -1))
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.notify_quiet_start,
              "onUpdate:modelValue": _cache[14] || (_cache[14] = $event => ((config.value.notify_quiet_start) = $event)),
              label: "静默开始时间（默认 00:00）",
              hint: "24 小时制，如 00:00 或 23:30",
              "persistent-hint": "",
              density: "compact",
              disabled: !config.value.notify || !config.value.notify_quiet_enabled
            }, null, 8, ["modelValue", "disabled"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.notify_quiet_end,
              "onUpdate:modelValue": _cache[15] || (_cache[15] = $event => ((config.value.notify_quiet_end) = $event)),
              label: "静默结束时间（默认 07:30）",
              hint: "到点自动汇总推送早报",
              "persistent-hint": "",
              density: "compact",
              disabled: !config.value.notify || !config.value.notify_quiet_enabled
            }, null, 8, ["modelValue", "disabled"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.integrated_notify,
              "onUpdate:modelValue": _cache[16] || (_cache[16] = $event => ((config.value.integrated_notify) = $event)),
              label: "整合通知（下载/转存/真入库，默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact",
              disabled: !config.value.notify
            }, null, 8, ["modelValue", "disabled"]),
            _cache[65] || (_cache[65] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mt-1" }, "开启后由本插件统一发整合通知，共三类：①下载（MP 开始下载，含洗版下载对比）；②转存（TTD 新转存，含 115 频道监控/主动转存/Re0）；③真入库（MP 主动订阅/手动下载本地入库、115 网盘整理实文件入库、午夜转移入库、洗版入库带旧版对比）。分享整理（另一 bot 发）与 MP 传 115 的第二份跳过，同一集多版本只发第一条。未识别/整理失败自动智能整理，仍失败发带按钮通知。需配合关闭 MediaServerMsg 新入库与 MP 整理入库通知，避免重复。关闭时保持旧行为（各通知照旧）。", -1)),
            _createElementVNode("div", _hoisted_2, [
              _createVNode(_component_v_btn, {
                size: "small",
                variant: "outlined",
                rounded: "lg",
                "prepend-icon": "mdi-bell-ring-outline",
                loading: testingNotify.value,
                disabled: !config.value.notify,
                onClick: onTestIntegratedNotify
              }, {
                default: _withCtx(() => [...(_cache[64] || (_cache[64] = [
                  _createTextVNode("发送整合通知测试", -1)
                ]))]),
                _: 1
              }, 8, ["loading", "disabled"]),
              (testNotifyMsg.value)
                ? (_openBlock(), _createElementBlock("span", {
                    key: 0,
                    class: _normalizeClass(["text-caption", testNotifyOk.value ? 'text-success' : 'text-error'])
                  }, _toDisplayString(testNotifyMsg.value), 3))
                : _createCommentVNode("", true)
            ]),
            _cache[66] || (_cache[66] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mt-2" }, "点一次发五条标记【测试】的样例（下载 / 转存 / 新入库 / 洗版入库 / 整理失败带按钮，均带海报）到通知渠道，先看效果再决定是否开启整合通知；不写台账、不触发整理。", -1))
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.emby_refresh_115,
              "onUpdate:modelValue": _cache[17] || (_cache[17] = $event => ((config.value.emby_refresh_115) = $event)),
              label: "115整理后刷新Emby（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _cache[67] || (_cache[67] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mt-1" }, "TTD 115网盘整理（实文件）完成后，本插件按实际落点路径通知 Emby 精准刷新该路径，Emby 立即扫入库并触发真入库通知，不用等定时扫描（TTD 本身只对分享 STRM 整理通知 Emby）。Emby 地址与 Key 直接读 MP 已配置的媒体服务器，路径自动推导，不用额外设置；MP 没配 Emby 时自动不生效、不报错。关闭后恢复等 Emby 定时扫描。", -1))
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.cd2_move_enabled,
              "onUpdate:modelValue": $event => ((config.value.cd2_move_enabled) = $event),
              label: "CD2搬运后刷新Emby（默认关，配好映射再开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _createElementVNode("div", { class: "text-caption text-medium-emphasis mt-1" }, "CD2 备份把本地实文件搬去网盘并删源后，Emby 实时监控只删旧本地条目、网盘挂载无变化通知不加新条目，会显示缺集。开启后按映射快照对账：本地消失且目标存在才判定搬运完成，对目标目录精准刷新、清理旧本地路径、逐集验真，超时告警。首轮只建基线不触发；不做全库扫描。", 1)
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_move_mappings,
              "onUpdate:modelValue": $event => ((config.value.cd2_move_mappings) = $event),
              label: "CD2搬运映射（本地源根|网盘目标根|Emby本地前缀|Emby目标前缀）",
              hint: "路径均为 MP/Emby 容器内可见的绝对路径，多条用分号分隔；后两段可省。例：/downloads/影视中心（已整理）|/media-115-CD2/01-影视-115网盘|/media|/media-115-CD2/01-影视-115网盘",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12", sm: "4" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_move_interval_minutes,
              "onUpdate:modelValue": $event => ((config.value.cd2_move_interval_minutes) = $event),
              label: "CD2搬运检查间隔分钟（默认 5）",
              type: "number",
              hint: "1–60 分钟",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12", sm: "4" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_move_verify_timeout_minutes,
              "onUpdate:modelValue": $event => ((config.value.cd2_move_verify_timeout_minutes) = $event),
              label: "CD2搬运验真超时告警分钟（默认 15）",
              type: "number",
              hint: "3–120 分钟，超时仍缺集合并告警一次",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12", sm: "4" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_move_max_per_round,
              "onUpdate:modelValue": $event => ((config.value.cd2_move_max_per_round) = $event),
              label: "CD2搬运单轮最多处理文件数（默认 500）",
              type: "number",
              hint: "10–5000，防大面积误触发",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.cd2_move_require_dest,
              "onUpdate:modelValue": $event => ((config.value.cd2_move_require_dest) = $event),
              label: "CD2搬运须目标文件存在才刷新（默认开，防误触发）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.cd2_move_cleanup_old,
              "onUpdate:modelValue": $event => ((config.value.cd2_move_cleanup_old) = $event),
              label: "CD2搬运清理Emby旧本地路径（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _createElementVNode("div", { class: "text-caption text-medium-emphasis mt-1" }, "搬运确认后通知 Emby 删除旧本地文件条目，避免留无效播放路径；关则只刷新目标目录。", 1)
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.cd2_move_alert,
              "onUpdate:modelValue": $event => ((config.value.cd2_move_alert) = $event),
              label: "CD2搬运缺集告警（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.cd2_move_api_enabled,
              "onUpdate:modelValue": $event => ((config.value.cd2_move_api_enabled) = $event),
              label: "CD2 API 感知搬运完成（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _createElementVNode("div", { class: "text-caption text-medium-emphasis mt-1" }, "通过 CD2 自有 API 轮询备份任务状态与逐文件上传记录，感知搬运完成即触发对账刷新，不必等定时对账；地址与令牌复用下方 CD2 设置（令牌需勾选查看备份/传输任务权限），API 不可用时自动退回定时对账兜底。", 1)
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12", sm: "4" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_move_api_interval_seconds,
              "onUpdate:modelValue": $event => ((config.value.cd2_move_api_interval_seconds) = $event),
              modelModifiers: { number: true },
              label: "CD2 API 轮询间隔秒（默认 60）",
              type: "number",
              hint: "15–600 秒",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.cd2_webhook_enabled,
              "onUpdate:modelValue": $event => ((config.value.cd2_webhook_enabled) = $event),
              label: "CD2 Webhook 主通道（默认关）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _createElementVNode("div", { class: "text-caption text-medium-emphasis mt-1" }, "CD2 文件变化事件实时推送到本插件（/api/v1/plugin/MpTtdLink/cd2_webhook），按目录映射精准刷新并逐集验真，为搬运感知主通道；开启后 CD2 API 轮询自动降频、5 分钟快照对账保留兜底。需在 CD2 设置→Webhook 添加 file_system_watcher 配置，请求头带与下方一致的 secret（Authorization: Bearer 或 X-CD2-Webhook-Secret）。", 1)
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12", sm: "8" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_webhook_secret,
              "onUpdate:modelValue": $event => ((config.value.cd2_webhook_secret) = $event),
              label: "CD2 Webhook secret",
              type: "password",
              hint: "独立密钥，与 CD2 侧请求头一致；留空则拒绝全部事件",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12", sm: "4" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_webhook_debounce_seconds,
              "onUpdate:modelValue": $event => ((config.value.cd2_webhook_debounce_seconds) = $event),
              label: "Webhook 防抖秒（默认 10）",
              type: "number",
              hint: "0–120 秒，事件合并后统一刷新",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12", sm: "4" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_webhook_max_wait_seconds,
              "onUpdate:modelValue": $event => ((config.value.cd2_webhook_max_wait_seconds) = $event),
              label: "Webhook 最长等待秒（默认 60）",
              type: "number",
              hint: "10–600 秒，持续事件最迟此时刷新",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12", sm: "4" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_webhook_poll_interval_seconds,
              "onUpdate:modelValue": $event => ((config.value.cd2_webhook_poll_interval_seconds) = $event),
              label: "Webhook 开启后 API 轮询降频秒（默认 300）",
              type: "number",
              hint: "60–3600 秒",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12", sm: "4" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_webhook_dedup_ttl_seconds,
              "onUpdate:modelValue": $event => ((config.value.cd2_webhook_dedup_ttl_seconds) = $event),
              label: "Webhook 去重 TTL 秒（默认 600）",
              type: "number",
              hint: "60–86400 秒，同事件指纹只处理一次",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12", sm: "4" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_webhook_replay_window_seconds,
              "onUpdate:modelValue": $event => ((config.value.cd2_webhook_replay_window_seconds) = $event),
              label: "Webhook 防重放窗口秒（默认 600）",
              type: "number",
              hint: "0 关；事件时间偏差超窗拒绝",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12", sm: "8" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_webhook_path_map,
              "onUpdate:modelValue": $event => ((config.value.cd2_webhook_path_map) = $event),
              label: "Webhook 路径前缀翻译（可选）",
              hint: "CD2前缀|映射前缀，多条分号分隔；留空按映射自动推导",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12", sm: "8" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_select, {
              modelValue: config.value.emby_refresh_via,
              "onUpdate:modelValue": $event => ((config.value.emby_refresh_via) = $event),
              items: embyRefreshViaOptions,
              "item-title": "title",
              "item-value": "value",
              label: "精准刷新通知通道（默认 auto）",
              hint: "CD2/115 变化由本插件做目录映射与逐集验真，通知统一经 Emby精准刷新插件（EmbyRefreshPlus）发给 Emby，不各刷各的；auto 在其不可用时直连兜底。",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        })
      ]),
      _: 1
    }),
    _createVNode(_component_v_divider, { class: "my-4" }),
    _cache[84] || (_cache[84] = _createElementVNode("div", { class: "text-subtitle-1 mb-2" }, "回写与选片", -1)),
    _createVNode(_component_v_row, { dense: "" }, {
      default: _withCtx(() => [
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.writeback,
              "onUpdate:modelValue": _cache[18] || (_cache[18] = $event => ((config.value.writeback) = $event)),
              label: "回写集数优先级 episode_priority（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _cache[68] || (_cache[68] = _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "开启后每 1 小时检查：已转存且已入库的集按画质定档回写集数优先级 episode_priority；只对分集洗版订阅生效。入库时另有立即回写（主路），轮询只做兜底。", -1))
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.auto_gapfill,
              "onUpdate:modelValue": _cache[19] || (_cache[19] = $event => ((config.value.auto_gapfill) = $event)),
              label: "首次订阅自动补全（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _createVNode(_component_v_switch, {
              modelValue: config.value.wash_exclude_iso,
              "onUpdate:modelValue": _cache[20] || (_cache[20] = $event => ((config.value.wash_exclude_iso) = $event)),
              label: "洗版排除 ISO（默认开，逐集排除）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _createVNode(_component_v_switch, {
              modelValue: config.value.wash_exclude_bdmv,
              "onUpdate:modelValue": _cache[21] || (_cache[21] = $event => ((config.value.wash_exclude_bdmv) = $event)),
              label: "洗版排除原盘 BDMV（默认开，逐集排除）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _createVNode(_component_v_switch, {
              modelValue: config.value.wash_exclude_sensitive,
              "onUpdate:modelValue": _cache[22] || (_cache[22] = $event => ((config.value.wash_exclude_sensitive) = $event)),
              label: "洗版排除情色（默认开，纳入扫描、全部列表显示默认跳过）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _createVNode(_component_v_switch, {
              modelValue: config.value.wash_exclude_protect,
              "onUpdate:modelValue": _cache[23] || (_cache[23] = $event => ((config.value.wash_exclude_protect) = $event)),
              label: "洗版排除洗版保护（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _createVNode(_component_v_switch, {
              modelValue: config.value.wash_exclude_strm_no_info,
              "onUpdate:modelValue": _cache[24] || (_cache[24] = $event => ((config.value.wash_exclude_strm_no_info) = $event)),
              label: "洗版排除无信息 STRM（默认关，逐集排除）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _cache[69] || (_cache[69] = _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "与控制台快捷配置「洗版排除」同字段同步，改哪边都生效。", -1))
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.selection_driver,
              "onUpdate:modelValue": _cache[25] || (_cache[25] = $event => ((config.value.selection_driver) = $event)),
              label: "选片执行器（默认关）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _cache[70] || (_cache[70] = _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "开启后按三层漏斗自动执行选片与缺集转存（单集积分受上限保护）；关闭时仅做评估记录，不主动转存扣分。", -1)),
            _createVNode(_component_v_switch, {
              modelValue: config.value.organize_immediate_115,
              "onUpdate:modelValue": _cache[26] || (_cache[26] = $event => ((config.value.organize_immediate_115) = $event)),
              label: "转存后即时触发 115 整理（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact",
              class: "mt-2"
            }, null, 8, ["modelValue"]),
            _createVNode(_component_v_switch, {
              modelValue: config.value.ad_video_clean,
              "onUpdate:modelValue": _cache[27] || (_cache[27] = $event => ((config.value.ad_video_clean) = $event)),
              label: "源目录小广告视频清理（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        })
      ]),
      _: 1
    }),
    _createVNode(_component_v_divider, { class: "my-4" }),
    _cache[85] || (_cache[85] = _createElementVNode("div", { class: "text-subtitle-1 mb-2" }, "智能选片、洗版与防重策略（通用可自定义）", -1)),
    _cache[86] || (_cache[86] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mb-2" }, "所有规则均支持按自身环境自由调整，默认参数开箱即用。", -1)),
    _createVNode(_component_v_row, { dense: "" }, {
      default: _withCtx(() => [
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_select, {
              modelValue: config.value.paid_strategy,
              "onUpdate:modelValue": _cache[28] || (_cache[28] = $event => ((config.value.paid_strategy) = $event)),
              items: paidStrategyOptions,
              "item-title": "title",
              "item-value": "value",
              label: "付费选片偏好（默认均衡）",
              hint: "省分=尽量买便宜的；均衡=好画质和省分兼顾；画质=单集上限内直接买最好的",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.wash_min_size_gain_pct,
              "onUpdate:modelValue": _cache[29] || (_cache[29] = $event => ((config.value.wash_min_size_gain_pct) = $event)),
              modelModifiers: { number: true },
              label: "同规格洗版最低体积增幅 %（默认 20）",
              type: "number",
              min: "0",
              max: "200",
              hint: "仅约束同分辨率/片源/HDR/字幕下的换压制组；升分辨率/杜比视界/补中字不受限制",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_select, {
              modelValue: config.value.v2_gateway_mode,
              "onUpdate:modelValue": _cache[30] || (_cache[30] = $event => ((config.value.v2_gateway_mode) = $event)),
              items: gatewayModeOptions,
              "item-title": "title",
              "item-value": "value",
              label: "统一认领防重网关（默认正常生效）",
              hint: "跨 MP/TTD/Re0 原子防重；可切影子观察排查或关闭",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.re0_unknown_points_as_free,
              "onUpdate:modelValue": _cache[31] || (_cache[31] = $event => ((config.value.re0_unknown_points_as_free) = $event)),
              label: "Re0 积分未知按 0 分/免费尝试（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _cache[71] || (_cache[71] = _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "开启时按 0 分尝试并强制服务端 0 分硬顶，真免费直接转存、真扣分由服务端硬拦截（0 误扣）；关闭则直接跳过。", -1))
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.fast_hot_torrent_skip_free,
              "onUpdate:modelValue": _cache[32] || (_cache[32] = $event => ((config.value.fast_hot_torrent_skip_free) = $event)),
              label: "MP 有高画质快热种时跳过低清网盘免费版（默认关）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _cache[72] || (_cache[72] = _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "默认关闭：优先网盘免费秒转先看，再由 MP 后台免费洗版；开启后遇高做种快热种直接走站点下载。", -1))
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.new_ep_grace_min,
              "onUpdate:modelValue": _cache[33] || (_cache[33] = $event => ((config.value.new_ep_grace_min) = $event)),
              modelModifiers: { number: true },
              label: "新播集付费观望窗 分钟（默认 35）",
              type: "number",
              min: "0",
              max: "120",
              hint: "刚播出 2 小时内的新集暂缓花积分，先等免费源（0 表示不等待）",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.manual_delete_cooldown_days,
              "onUpdate:modelValue": _cache[34] || (_cache[34] = $event => ((config.value.manual_delete_cooldown_days) = $event)),
              modelModifiers: { number: true },
              label: "主动删除防重下冷却天数（默认 7）",
              type: "number",
              min: "0",
              max: "90",
              hint: "手动删种/拒收后同指纹冷却期内不再重复下载（0 表示不冷却）",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        })
      ]),
      _: 1
    }),
    _createVNode(_component_v_divider, { class: "my-4" }),
    _cache[87] || (_cache[87] = _createElementVNode("div", { class: "text-subtitle-1 mb-2" }, "连接与 CloudDrive2（可选）", -1)),
    _createVNode(_component_v_row, { dense: "" }, {
      default: _withCtx(() => [
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "6"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.ttd_base,
              "onUpdate:modelValue": _cache[35] || (_cache[35] = $event => ((config.value.ttd_base) = $event)),
              label: "TgtoDrive 地址",
              placeholder: "http://172.17.0.1:12366",
              hint: "MP 容器内请填 Docker 网关地址或宿主机可达地址，127.0.0.1 在容器内不通",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "6"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.ttd_token,
              "onUpdate:modelValue": _cache[36] || (_cache[36] = $event => ((config.value.ttd_token) = $event)),
              label: "TgtoDrive 访问令牌",
              type: "password",
              hint: "令牌只存配置，不会出现在日志与通知中",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_base,
              "onUpdate:modelValue": _cache[37] || (_cache[37] = $event => ((config.value.cd2_base) = $event)),
              label: "CloudDrive2 地址（可选，留空跳过）",
              placeholder: "http://172.17.0.1:19798",
              hint: "115 整理后先通知 CD2 强制刷新目录缓存再扫 Emby；直读本地留空即可",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_token,
              "onUpdate:modelValue": _cache[38] || (_cache[38] = $event => ((config.value.cd2_token) = $event)),
              label: "CloudDrive2 令牌（可选）",
              type: "password",
              hint: "Bearer 令牌只存配置，不回显不打日志",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.cd2_mount_prefix,
              "onUpdate:modelValue": _cache[39] || (_cache[39] = $event => ((config.value.cd2_mount_prefix) = $event)),
              label: "CD2 挂载根前缀（默认 /115open）",
              hint: "CD2 内部网盘根路径前缀，不同云盘/命名可按需修改",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        })
      ]),
      _: 1
    }),
    _createVNode(_component_v_divider, { class: "my-4" }),
    _cache[88] || (_cache[88] = _createElementVNode("div", { class: "text-subtitle-1 mb-2" }, "媒体库路径映射（5 阶段追踪·通用自定义）", -1)),
    _cache[89] || (_cache[89] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mb-2" }, "用于自动识别 Emby 中文件的存储位置（本地盘 / 网盘挂载 / 分享 STRM）；`.strm` 扩展名会自动识别，以下路径支持英文逗号分隔多个前缀。", -1)),
    _createVNode(_component_v_row, { dense: "" }, {
      default: _withCtx(() => [
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "6"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.emby_local_prefixes,
              "onUpdate:modelValue": _cache[40] || (_cache[40] = $event => ((config.value.emby_local_prefixes) = $event)),
              label: "Emby 本地盘路径前缀（默认 /media）",
              hint: "如 /media,/data/media",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "6"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.emby_cloud_prefixes,
              "onUpdate:modelValue": _cache[41] || (_cache[41] = $event => ((config.value.emby_cloud_prefixes) = $event)),
              label: "Emby 网盘挂载路径前缀（默认 /media-115-CD2,/CloudNAS）",
              hint: "115/CD2 挂载给 Emby 的目录前缀",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "6"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.emby_strm_prefixes,
              "onUpdate:modelValue": _cache[42] || (_cache[42] = $event => ((config.value.emby_strm_prefixes) = $event)),
              label: "Emby 分享 STRM 路径前缀（默认 /media-115-strm）",
              hint: "所有 .strm 文件也会自动识别为分享 STRM",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "6"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.emby_midnight_prefixes,
              "onUpdate:modelValue": _cache[43] || (_cache[43] = $event => ((config.value.emby_midnight_prefixes) = $event)),
              label: "午夜归档目录前缀（可选，默认留空）",
              hint: "如有本地定时上传网盘的备份目录，可填路径关键词便于归类",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, { cols: "12" }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.ad_video_bases,
              "onUpdate:modelValue": _cache[44] || (_cache[44] = $event => ((config.value.ad_video_bases) = $event)),
              label: "115 转存源目录路径（可选，供小广告视频清理使用，留空跳过）",
              hint: "MP 容器内可见的转存源目录绝对路径，多个用逗号分隔；不开启广告清理留空即可",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        })
      ]),
      _: 1
    }),
    _createVNode(_component_v_divider, { class: "my-4" }),
    _cache[90] || (_cache[90] = _createElementVNode("div", { class: "text-subtitle-1 mb-2" }, "账本与去重", -1)),
    _cache[91] || (_cache[91] = _createElementVNode("div", { class: "text-body-2 text-medium-emphasis mb-3" }, "账本与去重：Emby 账本是第一道缺集判断（Emby 里有没有）的快速通道，账本一行就是一集的“已转存一次”去重记录。以下改动保存即生效。", -1)),
    _createVNode(_component_v_row, { dense: "" }, {
      default: _withCtx(() => [
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_select, {
              modelValue: config.value.emby_server,
              "onUpdate:modelValue": _cache[45] || (_cache[45] = $event => ((config.value.emby_server) = $event)),
              items: embyOptions.value,
              "item-title": "title",
              "item-value": "value",
              label: "认哪个 Emby（默认自动选第一个）",
              hint: "所有缺集判断与账本都认该 Emby；留空自动选择 MP 中配置的第一个 Emby 服务器。",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue", "items"]),
            (embyLoadFailed.value)
              ? (_openBlock(), _createElementBlock("div", _hoisted_3, [
                  _cache[74] || (_cache[74] = _createTextVNode(" Emby 列表加载失败，", -1)),
                  _createVNode(_component_v_btn, {
                    variant: "outlined",
                    size: "small",
                    density: "compact",
                    onClick: loadEmbyOptions
                  }, {
                    default: _withCtx(() => [...(_cache[73] || (_cache[73] = [
                      _createTextVNode("点重试", -1)
                    ]))]),
                    _: 1
                  })
                ]))
              : _createCommentVNode("", true)
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.dedup_enabled,
              "onUpdate:modelValue": _cache[46] || (_cache[46] = $event => ((config.value.dedup_enabled) = $event)),
              label: "同一集只转存一次（去重，默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _cache[75] || (_cache[75] = _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "关 → 同一集多帖/多版本各自评估，可能重复花积分。", -1))
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.ledger_enabled,
              "onUpdate:modelValue": _cache[47] || (_cache[47] = $event => ((config.value.ledger_enabled) = $event)),
              label: "Emby 账本（快速通道，默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"]),
            _cache[76] || (_cache[76] = _createElementVNode("div", { class: "text-caption text-medium-emphasis" }, "关 → 不查账本、每次现查 Emby（更慢）。", -1))
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "6"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_select, {
              modelValue: config.value.ledger_reconcile_interval,
              "onUpdate:modelValue": _cache[48] || (_cache[48] = $event => ((config.value.ledger_reconcile_interval) = $event)),
              items: reconcileOptions,
              "item-title": "title",
              "item-value": "value",
              label: "账本与 Emby 对账周期（默认每 7 天全量）",
              hint: "全量对账更勤 → 账本更准、Emby 读负担更大；更疏 → 账本更可能过期。轻量核对固定每天 1 次。",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "6"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_select, {
              modelValue: config.value.ledger_fallback,
              "onUpdate:modelValue": _cache[49] || (_cache[49] = $event => ((config.value.ledger_fallback) = $event)),
              items: fallbackOptions,
              "item-title": "title",
              "item-value": "value",
              label: "账本不确定时回退策略（默认回退现查）",
              hint: "账本说没有/不确定时：回退现查最稳；按缺处理可能花冤枉积分；按不缺处理可能漏集。",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        })
      ]),
      _: 1
    }),
    _createVNode(_component_v_divider, { class: "my-4" }),
    _cache[92] || (_cache[92] = _createElementVNode("div", { class: "text-subtitle-1 mb-2" }, "高级参数（保存即生效）", -1)),
    _cache[93] || (_cache[93] = _createElementVNode("div", { class: "text-caption text-medium-emphasis mb-2" }, "以下参数控制积分风控与筛选阈值，范围外非法值自动回退默认；控制台「快捷配置」也能改其中常用值。另含洗版自动扫库、配置同步与 Emby 浏览器地址。", -1)),
    _createVNode(_component_v_row, { dense: "" }, {
      default: _withCtx(() => [
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.auto_wash_scan,
              "onUpdate:modelValue": _cache[50] || (_cache[50] = $event => ((config.value.auto_wash_scan) = $event)),
              label: "洗版自动扫库（默认开，每月一轮静默扫）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.sync_toolbox,
              "onUpdate:modelValue": _cache[51] || (_cache[51] = $event => ((config.value.sync_toolbox) = $event)),
              label: "同步配置到 TTD 工具箱（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_switch, {
              modelValue: config.value.pack_text_fallback,
              "onUpdate:modelValue": _cache[52] || (_cache[52] = $event => ((config.value.pack_text_fallback) = $event)),
              label: "整包无集号时按文本兜底（默认开）",
              color: "primary",
              "hide-details": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.max_sel_points,
              "onUpdate:modelValue": _cache[53] || (_cache[53] = $event => ((config.value.max_sel_points) = $event)),
              modelModifiers: { number: true },
              label: "单项积分上限（默认 10）",
              type: "number",
              min: "1",
              max: "10",
              hint: "单集转存最多花多少分，上限 10",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.daily_points_cap,
              "onUpdate:modelValue": _cache[54] || (_cache[54] = $event => ((config.value.daily_points_cap) = $event)),
              modelModifiers: { number: true },
              label: "每日积分上限（默认 100）",
              type: "number",
              min: "1",
              hint: "TTD + 选片共享的当日总分上限",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.allowed_providers,
              "onUpdate:modelValue": _cache[55] || (_cache[55] = $event => ((config.value.allowed_providers) = $event)),
              label: "资源类型（默认 115,offline）",
              hint: "逗号分隔：115/123/guangya/offline，未配置网盘自动排除",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.emby_public_host,
              "onUpdate:modelValue": _cache[56] || (_cache[56] = $event => ((config.value.emby_public_host) = $event)),
              label: "Emby 浏览器地址（可选，默认留空）",
              hint: "留空自动跟随浏览器当前地址（推荐）",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.log_display_limit,
              "onUpdate:modelValue": _cache[57] || (_cache[57] = $event => ((config.value.log_display_limit) = $event)),
              modelModifiers: { number: true },
              label: "日志显示条数（默认 1000）",
              type: "number",
              min: "50",
              max: "2000",
              hint: "候选表日志区最多显示条数（50–2000）",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.ttd_search_timeout,
              "onUpdate:modelValue": _cache[58] || (_cache[58] = $event => ((config.value.ttd_search_timeout) = $event)),
              modelModifiers: { number: true },
              label: "TTD 搜索超时秒（默认 120）",
              type: "number",
              min: "10",
              max: "600",
              hint: "网络慢时可调大（10–600 秒）",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.ledger_transferred_ttl_days,
              "onUpdate:modelValue": _cache[59] || (_cache[59] = $event => ((config.value.ledger_transferred_ttl_days) = $event)),
              modelModifiers: { number: true },
              label: "账本转存态保留天数 TTL（默认 7）",
              type: "number",
              min: "1",
              max: "365",
              hint: "已转存未入库超过该天数视为过期",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.single_ep_max_gb,
              "onUpdate:modelValue": _cache[60] || (_cache[60] = $event => ((config.value.single_ep_max_gb) = $event)),
              modelModifiers: { number: true },
              label: "单集体积上限 GB（默认 20）",
              type: "number",
              min: "1",
              max: "200",
              hint: "超过该值的单集按集平均视为不可信",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        }),
        _createVNode(_component_v_col, {
          cols: "12",
          sm: "4"
        }, {
          default: _withCtx(() => [
            _createVNode(_component_v_text_field, {
              modelValue: config.value.max_pack_episodes,
              "onUpdate:modelValue": _cache[61] || (_cache[61] = $event => ((config.value.max_pack_episodes) = $event)),
              modelModifiers: { number: true },
              label: "整包集数上限（默认 2000）",
              type: "number",
              min: "100",
              max: "10000",
              hint: "整包展开/统计的集数上限",
              "persistent-hint": "",
              density: "compact"
            }, null, 8, ["modelValue"])
          ]),
          _: 1
        })
      ]),
      _: 1
    }),
    _createVNode(_component_v_divider, { class: "my-4" }),
    _createElementVNode("div", _hoisted_4, [
      _createVNode(_component_v_btn, {
        color: "primary",
        disabled: saving.value,
        onClick: onSave
      }, {
        default: _withCtx(() => [...(_cache[77] || (_cache[77] = [
          _createTextVNode("保存配置", -1)
        ]))]),
        _: 1
      }, 8, ["disabled"]),
      _createVNode(_component_v_btn, {
        variant: "outlined",
        onClick: _cache[62] || (_cache[62] = $event => (emit('close')))
      }, {
        default: _withCtx(() => [...(_cache[78] || (_cache[78] = [
          _createTextVNode("关闭", -1)
        ]))]),
        _: 1
      }),
      (saved.value)
        ? (_openBlock(), _createElementBlock("span", _hoisted_5, "配置已提交保存，插件将自动重载（如未生效请手动重启插件）"))
        : _createCommentVNode("", true),
      (formError.value)
        ? (_openBlock(), _createElementBlock("span", _hoisted_6, _toDisplayString(formError.value), 1))
        : _createCommentVNode("", true)
    ])
  ]))
}
}

};

export { _sfc_main as default };
