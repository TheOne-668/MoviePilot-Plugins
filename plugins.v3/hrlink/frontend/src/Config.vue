<template>
  <div class="hr-cfg">
    <div class="hr-cfg-head">
      <div>
        <div class="hr-cfg-title">HrLink · 分流与自动保种清理设置</div>
        <div class="hr-cfg-sub">HR 种子自动定向至独立硬链目录，满足保种时长且已整理后安全释放；首次使用建议先开演练模式观察 1~2 轮</div>
      </div>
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
          <div class="hr-fhint"><span class="hr-rec">推荐：开</span> 若下载器离线或目录不可达，立即告警避免漏保 HR 遭扣分</div>
        </v-col>
        <v-col cols="12" sm="4" class="mt-3">
          <v-text-field v-model="form.downloaders" label="监听下载器【推荐：主力 qB】" variant="outlined" density="compact" hint="多个用英文逗号分隔，需与 MP 下载器名称完全一致" persistent-hint />
        </v-col>
        <v-col cols="12" sm="4" class="mt-3">
          <v-text-field v-model="form.hr_dir" label="HR 定向保存目录【推荐：/downloads/hr】" variant="outlined" density="compact" hint="须与媒体库在同一文件系统，以支持无拷贝硬链接" persistent-hint />
        </v-col>
        <v-col cols="12" sm="4" class="mt-3">
          <v-text-field v-model="form.hr_tag" label="HR 种子标签【推荐：HR】" variant="outlined" density="compact" hint="自动为命中站点 HR 规则的种子打上该标签用于追踪" persistent-hint />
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
        <v-col cols="12" sm="6" class="mt-3">
          <v-text-field v-model.number="form.cleanup_interval_hours" type="number" label="巡检周期（小时）【推荐：6】" variant="outlined" density="compact" hint="每 6 小时检查一次即可，频率过高无额外收益" persistent-hint />
        </v-col>
        <v-col cols="12" sm="6" class="mt-3">
          <v-text-field v-model.number="form.cleanup_threshold_hours" type="number" label="达标保种时长（小时）【推荐：144】" variant="outlined" density="compact" hint="累计做种满该小时数且带「已整理」标签才允许清理" persistent-hint />
        </v-col>
      </v-row>
    </div>

    <div class="hr-cfg-foot">
      <v-btn variant="text" color="warning" size="small" prepend-icon="mdi-restore" @click="resetRecommended">恢复推荐默认值</v-btn>
      <div class="hr-cfg-foot-right">
        <v-btn variant="outlined" @click="emit('close')">关闭</v-btn>
        <v-btn color="primary" variant="flat" prepend-icon="mdi-content-save-outline" @click="emit('save', { ...form })">保存设置</v-btn>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive } from 'vue'

const props = defineProps({ initialConfig: { type: Object, default: () => ({}) } })
const emit = defineEmits(['save', 'close', 'layout'])
emit('layout', { maxWidth: '50rem' })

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

function resetRecommended() {
  form.enabled = true
  form.notify_on_fail = true
  form.hr_tag = 'HR'
  form.cleanup_enabled = true
  form.cleanup_interval_hours = 6
  form.cleanup_threshold_hours = 144
}
</script>

<style scoped>
.hr-cfg { display: flex; flex-direction: column; gap: 14px; padding: 4px 2px; }
.hr-cfg-head { padding-bottom: 10px; border-bottom: 1px solid rgba(var(--v-border-color), 0.14); }
.hr-cfg-title { font-size: 16px; font-weight: 700; }
.hr-cfg-sub { font-size: 12px; opacity: 0.7; margin-top: 3px; }
.hr-cfg-card {
  padding: 14px 16px; border-radius: 13px;
  background: rgba(var(--v-theme-surface-variant), 0.12);
  border: 1px solid rgba(var(--v-border-color), 0.12);
}
.hr-cfg-sec { font-size: 13px; font-weight: 600; margin-bottom: 10px; opacity: 0.88; }
.hr-tip-bar {
  display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 10px;
  background: rgba(251, 146, 60, 0.1); border: 1px solid rgba(251, 146, 60, 0.25); font-size: 12px;
}
.hr-fhint { font-size: 11.5px; opacity: 0.72; margin-top: 2px; padding-left: 4px; line-height: 1.45; }
.hr-rec {
  display: inline-block; font-size: 10.5px; font-weight: 600; padding: 0 6px; border-radius: 999px;
  background: rgba(52, 211, 153, 0.16); color: #34d399; margin-right: 4px;
}
.hr-rec-warn {
  display: inline-block; font-size: 10.5px; font-weight: 600; padding: 0 6px; border-radius: 999px;
  background: rgba(251, 146, 60, 0.18); color: #fb923c; margin-right: 4px;
}
.hr-cfg-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-top: 4px; flex-wrap: wrap; }
.hr-cfg-foot-right { display: flex; gap: 10px; }
</style>
