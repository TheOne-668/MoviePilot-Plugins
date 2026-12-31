<template>
  <div class="hr-cfg">
    <div class="hr-cfg-head">
      <div>
        <div class="hr-cfg-title">HrLink · 分流与自动保种清理设置</div>
        <div class="hr-cfg-sub">HR 种子自动定向至独立硬链目录，满足保种时长且已整理后安全释放；首次使用建议先开演练模式观察 1~2 轮</div>
      </div>
      <v-btn icon="mdi-close" size="small" variant="text" class="hr-close" @click="emit('close')" />
    </div>

    <div class="hr-cfg-card">
      <div class="hr-cfg-sec">一、基础分流配置</div>
      <v-row dense>
        <v-col cols="12" sm="6">
          <v-switch v-model="form.enabled" label="启用插件" color="primary" density="compact" hide-details />
          <div class="hr-fhint"><span class="hr-rec">推荐：开</span> 自动监听新下载的 HR 种子并打标签、分流至 HR 专用目录</div>
        </v-col>
        <v-col cols="12" sm="6">
          <v-switch v-model="form.notify_on_fail" label="分流失败时发送通知" color="primary" density="compact" hide-details />
          <div class="hr-fhint"><span class="hr-rec">推荐：开</span> 下载器离线或目录不可达时立即告警，避免漏保 HR 遭扣分</div>
        </v-col>
      </v-row>
      <v-row dense class="mt-3">
        <v-col cols="12" sm="4">
          <v-combobox
            v-model="selectedDownloaders"
            :items="downloaderOptions"
            label="监听下载器"
            multiple
            chips
            closable-chips
            variant="outlined"
            density="compact"
            hide-details="auto"
          />
          <div class="hr-fhint"><span class="hr-rec">推荐：主力 qB</span> 自动读取 MP 已配置下载器，支持下拉多选或手填</div>
        </v-col>
        <v-col cols="12" sm="4">
          <v-text-field v-model="form.hr_dir" label="HR 定向保存目录" variant="outlined" density="compact" hide-details="auto" />
          <div class="hr-fhint"><span class="hr-rec">推荐：/downloads/hr</span> 须与媒体库同盘，支持无拷贝硬链接</div>
        </v-col>
        <v-col cols="12" sm="4">
          <v-text-field v-model="form.hr_tag" label="HR 种子标签" variant="outlined" density="compact" hide-details="auto" />
          <div class="hr-fhint"><span class="hr-rec">推荐：HR</span> 命中站点 HR 规则时自动打标用于后续追踪</div>
        </v-col>
      </v-row>
    </div>

    <div class="hr-cfg-card">
      <div class="hr-cfg-sec">二、到期自动清理策略（安全双守卫：满时长 + 已整理）</div>
      <div class="hr-tip-bar mb-3">
        <v-icon size="16" color="warning">mdi-shield-check-outline</v-icon>
        <span>推荐阈值 <b>144 小时</b>（覆盖最严 H5 站 120h 考核 + 24h 安全缓冲）。未打「已整理」标签的种子绝不会被误删。</span>
      </div>
      <v-row dense>
        <v-col cols="12" sm="6">
          <v-switch v-model="form.cleanup_enabled" label="启用定时清理巡检" color="primary" density="compact" hide-details />
          <div class="hr-fhint"><span class="hr-rec">推荐：开</span> 定时扫描 HR 目录，识别满时长且已整理的种子</div>
        </v-col>
        <v-col cols="12" sm="6">
          <v-switch v-model="form.cleanup_live" label="实删开关（关=演练 / 开=真实删种及文件）" color="warning" density="compact" hide-details />
          <div class="hr-fhint"><span class="hr-rec-warn">新装推荐：先关</span> 先演练 1~2 次确认到期列表无误，再开启实删自动腾空间</div>
        </v-col>
      </v-row>
      <v-row dense class="mt-3">
        <v-col cols="12" sm="6">
          <v-text-field v-model.number="form.cleanup_interval_hours" type="number" label="巡检周期（小时）" variant="outlined" density="compact" hide-details="auto" />
          <div class="hr-fhint"><span class="hr-rec">推荐：6 小时</span> 无需太高频，每 6 小时检查一次即可</div>
        </v-col>
        <v-col cols="12" sm="6">
          <v-text-field v-model.number="form.cleanup_threshold_hours" type="number" label="达标保种时长（小时）" variant="outlined" density="compact" hide-details="auto" />
          <div class="hr-fhint"><span class="hr-rec">推荐：144 小时</span> 累计做种满该时长且带「已整理」标签才允许清理</div>
        </v-col>
      </v-row>
    </div>

    <div class="hr-cfg-foot">
      <v-btn variant="text" color="warning" size="small" prepend-icon="mdi-restore" @click="resetRecommended">恢复推荐默认值</v-btn>
      <div class="hr-cfg-foot-right">
        <v-btn variant="outlined" @click="emit('close')">关闭</v-btn>
        <v-btn color="primary" variant="flat" prepend-icon="mdi-content-save-outline" @click="save">保存设置</v-btn>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'

const props = defineProps({
  initialConfig: { type: Object, default: () => ({}) },
  api: { type: Object, default: null },
})
const emit = defineEmits(['save', 'close', 'layout'])
emit('layout', { maxWidth: '54rem' })

function parseDownloaders(val) {
  if (Array.isArray(val)) return val.map(x => String(x).trim()).filter(Boolean)
  return String(val || 'qBittorrent').split(',').map(x => x.trim()).filter(Boolean)
}

const form = reactive({
  enabled: false,
  notify_on_fail: true,
  downloaders: 'qBittorrent',
  hr_dir: '/downloads/hr',
  hr_tag: 'HR',
  cleanup_enabled: false,
  cleanup_live: false,
  cleanup_interval_hours: 6,
  cleanup_threshold_hours: 144,
  ...(props.initialConfig || {}),
})

const selectedDownloaders = ref(parseDownloaders(form.downloaders))
const downloaderOptions = ref([...selectedDownloaders.value])

onMounted(async () => {
  if (!props.api) return
  try {
    const res = await props.api.get('plugin/HrLink/status')
    const avail = res?.data?.available_downloaders
    if (Array.isArray(avail) && avail.length) {
      downloaderOptions.value = Array.from(new Set([...avail, ...selectedDownloaders.value]))
    }
  } catch (_) {}
})

function resetRecommended() {
  form.enabled = true
  form.notify_on_fail = true
  form.hr_tag = 'HR'
  form.cleanup_enabled = true
  form.cleanup_interval_hours = 6
  form.cleanup_threshold_hours = 144
}

function save() {
  const cleaned = selectedDownloaders.value.map(x => String(x).trim()).filter(Boolean)
  emit('save', {
    ...form,
    downloaders: cleaned.join(',') || 'qBittorrent',
  })
}
</script>

<style scoped>
.hr-cfg { display: flex; flex-direction: column; gap: 14px; padding: 20px 24px 22px; box-sizing: border-box; }
.hr-cfg-head {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
  padding-bottom: 12px; border-bottom: 1px solid rgba(var(--v-border-color), 0.14);
}
.hr-close { opacity: 0.72; flex-shrink: 0; }
.hr-close:hover { opacity: 1; }
.hr-cfg-title { font-size: 17px; font-weight: 700; line-height: 1.3; }
.hr-cfg-sub { font-size: 12.5px; opacity: 0.7; margin-top: 4px; line-height: 1.5; }
.hr-cfg-card {
  padding: 16px 18px; border-radius: 14px;
  background: rgba(var(--v-theme-surface-variant), 0.12);
  border: 1px solid rgba(var(--v-border-color), 0.13);
}
.hr-cfg-sec { font-size: 13.5px; font-weight: 600; margin-bottom: 10px; opacity: 0.9; }
.hr-tip-bar {
  display: flex; align-items: center; gap: 8px; padding: 9px 12px; border-radius: 10px;
  background: rgba(251, 146, 60, 0.1); border: 1px solid rgba(251, 146, 60, 0.25); font-size: 12.5px;
}
.hr-fhint { font-size: 11.5px; opacity: 0.74; margin-top: 5px; padding-left: 2px; line-height: 1.45; }
.hr-rec {
  display: inline-block; font-size: 10.5px; font-weight: 600; padding: 1px 7px; border-radius: 999px;
  background: rgba(52, 211, 153, 0.16); color: #34d399; margin-right: 4px;
}
.hr-rec-warn {
  display: inline-block; font-size: 10.5px; font-weight: 600; padding: 1px 7px; border-radius: 999px;
  background: rgba(251, 146, 60, 0.18); color: #fb923c; margin-right: 4px;
}
.hr-cfg-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding-top: 12px; border-top: 1px solid rgba(var(--v-border-color), 0.14); flex-wrap: wrap;
}
.hr-cfg-foot-right { display: flex; gap: 10px; }
@media (max-width: 720px) { .hr-cfg { padding: 14px 14px 18px; } }
</style>
