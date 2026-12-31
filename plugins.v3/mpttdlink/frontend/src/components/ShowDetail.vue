<!-- ShowDetail —— 反推自备份 v252（AppPage.vue_vue_type_style_index_0_lang-v252.js:2030-3094）。
     无 scopeId（.detail-* / .ep-* / .season-tabs 样式为全局，见下方非 scoped <style>）。
     还原完整度：完整（脚本逐字还原，模板由 render 函数还原）。
     注意：备份里 _hoisted_1$2/_hoisted_15$2/_hoisted_16$2/_hoisted_22$2/_hoisted_34 定义了但
     render 未使用，属编译产物死节点，还原时不引入。 -->
<template>
  <div>
    <!-- Phase 2C：当前版本与在途决策摘要条（有在途认领或验真告警时直出，提供一键再刷验真） -->
    <v-card v-if="activeClaims.length || verifyWarnClaims.length" class="mb-4 plugin-card">
      <v-card-text class="py-3">
        <div class="d-flex flex-wrap align-center justify-space-between ga-2 mb-2">
          <div class="d-flex align-center ga-2">
            <v-icon size="18" :color="verifyWarnClaims.length ? 'warning' : 'info'">{{ verifyWarnClaims.length ? 'mdi-alert-circle-outline' : 'mdi-progress-clock' }}</v-icon>
            <span class="text-subtitle-2 font-weight-bold">当前在途认领与 Emby 验真</span>
            <v-chip size="x-small" variant="tonal" :color="verifyWarnClaims.length ? 'warning' : 'info'">
              {{ verifyWarnClaims.length ? `验真告警 ${verifyWarnClaims.length} 项` : `在途 ${activeClaims.length} 项` }}
            </v-chip>
          </div>
          <v-btn
            size="x-small"
            variant="outlined"
            rounded="lg"
            color="warning"
            prepend-icon="mdi-refresh"
            :loading="detailBusy.verify"
            :disabled="detailBusy.verify"
            @click="onVerifyRefresh"
          >再刷 CD2 + Emby 验真</v-btn>
        </div>
        <div class="d-flex flex-column ga-1">
          <div
            v-for="cl in activeClaims.slice(0, 6)"
            :key="cl.claim_id"
            class="d-flex flex-wrap align-center ga-2 text-caption px-2 py-1 rounded"
            style="background: var(--mpt-w-0024); border: 1px solid var(--mpt-w-006)"
          >
            <v-chip size="x-small" variant="flat" :color="cl.state === 'VERIFY_WARN' ? 'warning' : (cl.state === 'ORGANIZED' ? 'amber' : 'info')">
              {{ claimStateZh(cl.state) }}
            </v-chip>
            <span class="font-weight-medium">{{ isMovie ? '电影' : `S${String(cl.season || displaySeason).padStart(2, '0')}E${String(cl.episode || 0).padStart(2, '0')}` }}</span>
            <span v-if="cl.origin" style="color: var(--mpt-blue-2)">{{ cl.origin }}</span>
            <span v-if="cl.decision_reason" class="text-medium-emphasis">· {{ cl.decision_reason }}</span>
          </div>
        </div>
      </v-card-text>
    </v-card>

    <v-card class="mb-4 plugin-card">
      <div class="detail-header-bar">
        <div class="d-flex flex-wrap align-center ga-2">
          <span class="card-title-text ml-1">《{{ title }}》</span>
          <v-chip v-if="heroHint" size="small" variant="outlined" :color="heroHintColor">{{ heroHint }}</v-chip>
        </div>
        <div class="d-flex flex-wrap align-center ga-2">
          <v-btn size="small" variant="outlined" rounded="lg" prepend-icon="mdi-movie-search-outline" @click="gotoMpSearch">MP搜索</v-btn>
          <v-btn size="small" variant="outlined" rounded="lg" prepend-icon="mdi-cloud-search-outline" @click="gotoTtdSearch">TTD搜索</v-btn>
          <v-btn size="small" variant="outlined" rounded="lg" prepend-icon="mdi-magnify-plus-outline" :loading="detailBusy.search" :disabled="detailBusy.search" @click="onSearchMissing">补搜缺集</v-btn>
          <v-btn size="small" variant="outlined" rounded="lg" prepend-icon="mdi-check-all" :loading="detailBusy.confirm" :disabled="detailBusy.confirm" @click="onConfirm">确认回写</v-btn>
          <!-- 洗版保护开关 -->
          <v-btn size="small" rounded="lg" :variant="washProtected ? 'elevated' : 'outlined'" :color="washProtected ? 'success' : undefined" :style="washProtected ? '' : 'color: var(--mpt-text-3); border-color: var(--mpt-w-016)'" :prepend-icon="washProtected ? 'mdi-shield-check' : 'mdi-shield-outline'" :loading="detailBusy.protect" :disabled="detailBusy.protect" :title="washProtected ? '已归入洗版排除·洗版保护类，点击取消保护' : '点一下归入洗版排除·洗版保护类，全部列表显示、默认跳过'" @click="onToggleWashProtect">{{ washProtected ? '已洗版保护' : '洗版保护' }}</v-btn>
          <!-- Phase 2C：详情页一键手动暂停/恢复订阅（严格走手动暂停语义，不与系统暂停打架） -->
          <v-btn size="small" rounded="lg" :variant="isPausedState ? 'elevated' : 'outlined'" :color="isPausedState ? 'warning' : undefined" :prepend-icon="isPausedState ? 'mdi-play-circle-outline' : 'mdi-pause-circle-outline'" :loading="detailBusy.pause" :disabled="detailBusy.pause || pauseRefreshing" :title="isPausedState ? '当前已暂停(S)，点击恢复为在追(R)' : '手动暂停订阅(S)：暂停后所有插件与自动补搜均停手，直到手动恢复'" @click="onTogglePause">{{ isPausedState ? '恢复订阅' : '暂停订阅' }}</v-btn>
          <v-btn size="small" variant="outlined" rounded="lg" color="success" prepend-icon="mdi-arrow-left" @click="onBack">返回首页</v-btn>
        </div>
      </div>
      <v-card-text>
        <v-row align="center">
          <v-col cols="12" sm="4" md="3" lg="2">
            <div class="detail-poster">
              <img v-if="poster" :src="poster" loading="lazy" decoding="async" style="width: 100%; height: 100%; object-fit: cover; display: block" @error="$event.target.style.display = 'none'" />
              <div v-else class="d-flex align-center justify-center text-h3 font-weight-bold text-medium-emphasis" style="width: 100%; height: 100%">{{ title.slice(0, 1) || '?' }}</div>
              <div class="poster-badge-tl">{{ catText }}</div>
              <div v-if="topR" class="poster-badge-tr" :style="{ background: topR[1], color: topR[2] }">{{ topR[0] }}</div>
              <div v-if="maxHave > 0" class="poster-badge-bl" :title="`媒体库最新一集：${seasonPrefix}E${maxHave}`">库 {{ seasonPrefix }}E{{ maxHave }}</div>
              <div v-else-if="totalEp > 0" class="poster-badge-bl" style="color: rgba(248, 250, 252, 0.92)" title="媒体库暂无已入库集数">未入库</div>
              <div v-if="maxAired > maxHave" class="poster-badge-br" :style="{ color: 'var(--mpt-gold)' }" :title="`TMDB 最新已播：E${maxAired}`">新 E{{ maxAired }}</div>
            </div>
          </v-col>
          <v-col cols="12" sm="8" md="9" lg="10">
            <div class="d-flex flex-wrap align-center ga-2">
              <span style="font-size: 20px; font-weight: 700; color: var(--mpt-text-1)">《{{ title }}》</span>
              <v-chip size="small" variant="outlined">{{ isMovie ? '电影' : `第 ${displaySeason} 季` }}</v-chip>
              <v-chip size="small" variant="outlined" :color="isPausedState ? 'warning' : (effectiveState === 'R' ? 'success' : 'info')">{{ effectiveStateLabel }}</v-chip>
              <v-chip v-if="isPausedState && pauseReasonText" size="small" variant="tonal" color="warning">{{ pauseReasonText }}</v-chip>
              <v-chip v-if="pauseRefreshing" size="small" variant="tonal" color="info">状态已生效，正在刷新显示</v-chip>
              <v-chip v-if="maxAired && latestAirD" size="small" variant="outlined" color="primary">最新集 E{{ maxAired }} · {{ latestAirD }}</v-chip>
              <v-chip v-else-if="latestAirD" size="small" variant="outlined">最新播出 {{ latestAirD }}</v-chip>
              <v-chip v-else-if="maxAired" size="small" variant="outlined">最新已播 E{{ maxAired }}（播出时间未知）</v-chip>
              <v-chip v-if="nextEp && nextAirD" size="small" variant="outlined">下集 E{{ nextEp }} · {{ nextAirD }}</v-chip>
            </div>
            <div class="mt-2">
              <div class="detail-meta-strip">
                <!-- 2.4.52（老板 22:58）：删「监控：」前缀，直接显示状态。 --><span>{{ monStatusText }}</span>
                <span style="opacity: 0.4">·</span>
                <span>下次检查 {{ nextChk }}</span>
                <span v-if="show.tmdb_id">
                  <span style="opacity: 0.4; margin-right: 6px">·</span>
                  <a :href="`https://www.themoviedb.org/${isMovie ? 'movie' : 'tv'}/${show.tmdb_id}`" target="_blank" rel="noopener noreferrer" style="color: var(--mpt-blue-2); text-decoration: none">TMDB {{ show.tmdb_id }} ↗</a>
                </span>
                <span v-if="embyUrl">
                  <span style="opacity: 0.4; margin-right: 6px">·</span>
                  <a :href="embyUrl" target="_blank" rel="noopener noreferrer" style="color: var(--mpt-blue-2); text-decoration: none">Emby ↗</a>
                </span>
                <span v-if="show.ttd_id">
                  <span style="opacity: 0.4; margin-right: 6px">·</span>
                  TTD #{{ show.ttd_id }}
                </span>
              </div>
            </div>
            <v-row class="mt-2">
              <v-col cols="6" sm="6" md="3">
                <KpiBox
                  label="已播进度"
                  :value="isMovie ? (movieIn ? '已入库' : '未入库') : `${pct}%`"
                  :sub="isMovie ? '电影' : `已入库 ${haveN} / ${rangeN} 集`"
                  accent="var(--mpt-gold)"
                  :pct="isMovie ? (movieIn ? 100 : 0) : pct"
                />
              </v-col>
              <v-col cols="6" sm="6" md="3">
                <KpiBox
                  label="已播缺集"
                  :value="isMovie ? '—' : `${missN} 集`"
                  :sub="isMovie ? '电影无集数' : (missList.length ? fmtEpRanges(missList) : '已播剧集已全部追齐')"
                  :accent="isMovie ? 'var(--mpt-text-3)' : (missN ? 'rgb(var(--v-theme-warning))' : 'rgb(var(--v-theme-success))')"
                />
              </v-col>
              <v-col cols="6" sm="6" md="3">
                <KpiBox
                  label="待播计划"
                  :value="isMovie ? '—' : `${unairedN} 集`"
                  :sub="isMovie ? '电影无待播' : planSub"
                  accent="rgb(var(--v-theme-info))"
                />
              </v-col>
              <v-col cols="6" sm="6" md="3">
                <KpiBox
                  label="在途与履约"
                  :value="activeClaims.length ? `在途 ${activeClaims.length}` : `${show.transferred_eps || 0} / ${show.confirmed_eps || 0}`"
                  :sub="verifyWarnClaims.length ? `验真告警 ${verifyWarnClaims.length} · 最近 ${lastChk}` : `转存 ${show.transferred_eps || 0} / 回写 ${show.confirmed_eps || 0}`"
                  :accent="verifyWarnClaims.length ? 'rgb(var(--v-theme-warning))' : (activeClaims.length ? 'rgb(var(--v-theme-info))' : 'rgb(var(--v-theme-success))')"
                  :pct="wbPct"
                />
              </v-col>
            </v-row>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Phase 2C：当前版本与在途决策摘要条（有在途认领或验真告警时直出，提供一键再刷验真） -->
    <v-card v-if="activeClaims.length || verifyWarnClaims.length" class="mb-4 plugin-card">
      <v-card-text class="py-3">
        <div class="d-flex flex-wrap align-center justify-space-between ga-2 mb-2">
          <div class="d-flex align-center ga-2">
            <v-icon size="18" :color="verifyWarnClaims.length ? 'warning' : 'info'">{{ verifyWarnClaims.length ? 'mdi-alert-circle-outline' : 'mdi-progress-clock' }}</v-icon>
            <span class="text-subtitle-2 font-weight-bold">当前在途认领与 Emby 验真</span>
            <v-chip size="x-small" variant="tonal" :color="verifyWarnClaims.length ? 'warning' : 'info'">
              {{ verifyWarnClaims.length ? `验真告警 ${verifyWarnClaims.length} 项` : `在途 ${activeClaims.length} 项` }}
            </v-chip>
          </div>
          <v-btn
            size="x-small"
            variant="outlined"
            rounded="lg"
            color="warning"
            prepend-icon="mdi-refresh"
            :loading="detailBusy.verify"
            :disabled="detailBusy.verify"
            @click="onVerifyRefresh"
          >再刷 CD2 + Emby 验真</v-btn>
        </div>
        <div class="d-flex flex-column ga-1">
          <div
            v-for="cl in activeClaims.slice(0, 6)"
            :key="cl.claim_id"
            class="d-flex flex-wrap align-center ga-2 text-caption px-2 py-1 rounded"
            style="background: var(--mpt-w-0024); border: 1px solid var(--mpt-w-006)"
          >
            <v-chip size="x-small" variant="flat" :color="cl.state === 'VERIFY_WARN' ? 'warning' : (cl.state === 'ORGANIZED' ? 'amber' : 'info')">
              {{ claimStateZh(cl.state) }}
            </v-chip>
            <span class="font-weight-medium">{{ isMovie ? '电影' : `S${String(cl.season || displaySeason).padStart(2, '0')}E${String(cl.episode || 0).padStart(2, '0')}` }}</span>
            <span v-if="cl.origin" style="color: var(--mpt-blue-2)">{{ cl.origin }}</span>
            <span v-if="cl.decision_reason" class="text-medium-emphasis">· {{ cl.decision_reason }}</span>
          </div>
        </div>
      </v-card-text>
    </v-card>

    <v-card class="mb-4 plugin-card">
      <v-card-title class="d-flex align-center">
        <v-icon size="18" class="mr-2 card-title-icon">mdi-grid</v-icon>
        <span class="card-title-text">分集播出与入库状态墙</span>
        <v-spacer />
        <v-chip size="small" variant="outlined">{{ epEnd ? `S${displaySeason}E1–E${epEnd}` : '电影' }}</v-chip>
      </v-card-title>
      <v-card-text>
        <div v-if="!isMovie && seasons.length >= 1" class="mb-3" style="display: inline-block; vertical-align: middle; margin-right: 16px">
          <div class="season-tabs">
            <v-btn
              v-for="s in seasons"
              :key="s.season"
              size="small"
              rounded="lg"
              :variant="displaySeason === s.season ? 'elevated' : 'outlined'"
              :color="(s.missing_list || []).length > 0 ? 'warning' : ((s.unaired_list || []).length > 0 ? 'info' : (displaySeason === s.season ? 'primary' : undefined))"
              @click="selectedSeason = s.season"
            >S{{ s.season }}{{ Number(s.total || s.max_aired || 0) > 0 ? ' · ' + (s.total || s.max_aired) + '集' : '' }}</v-btn>
            <span v-if="seasonsLoading" class="text-caption text-medium-emphasis px-2">加载季列表…</span>
          </div>
        </div>
        <div v-else-if="!isMovie && seasonsLoading" class="text-caption text-medium-emphasis mb-3">正在加载全部季…</div>
        <div v-if="!isMovie && epEnd > 0" class="mb-3" style="width: 100%">
          <div class="ep-bar">
            <!-- 2.4.15：进度条按集数位置分段（用 epTiles runs，缺集段落在它真正的位置，如妖神记 S1 绿380+橙51+绿57）；只显示当前季，切季跟着变；分母沿用 epBarTotal。段太窄（<5%）时不显示数字，只留 title 提示。 -->
            <div
              v-for="t in epTiles"
              :key="`bar-${t.a}-${t.b}`"
              :class="['ep-bar-seg', t.code === 'miss' ? 'ep-bar-seg-miss' : t.code === 'unaired' ? 'ep-bar-seg-unaired' : 'ep-bar-seg-have']"
              :style="{ width: ((t.b - t.a + 1) / epBarTotal * 100) + '%', cursor: 'pointer' }"
              @click="toggleEpTip(t)"
            >{{ (t.b - t.a + 1) / epBarTotal >= 0.05 ? (t.b - t.a + 1) : '' }}</div>
          </div>
        </div>
        <div v-if="!isMovie" class="d-flex flex-wrap align-center ga-4 mb-2 text-caption text-medium-emphasis">
          <span v-if="missN > 0"><span style="display: inline-block; width: 10px; height: 10px; border-radius: 3px; background: rgba(217, 119, 6, 0.22); border: 1px solid rgba(245, 158, 11, 0.78); margin-right: 4px; vertical-align: middle"></span>已播缺集</span>
          <span v-if="inFlightEpSet.size > 0"><span style="display: inline-block; width: 10px; height: 10px; border-radius: 3px; background: rgba(59, 130, 246, 0.22); border: 1px solid rgba(96, 165, 250, 0.78); margin-right: 4px; vertical-align: middle"></span>在途下载/转存</span>
          <span v-if="warnEpSet.size > 0"><span style="display: inline-block; width: 10px; height: 10px; border-radius: 3px; background: rgba(245, 158, 11, 0.28); border: 1px solid rgba(251, 191, 36, 0.9); margin-right: 4px; vertical-align: middle"></span>待验真/告警</span>
          <span v-if="haveN > 0"><span style="display: inline-block; width: 10px; height: 10px; border-radius: 3px; background: rgba(16, 185, 129, 0.16); border: 1px solid rgba(16, 185, 129, 0.55); margin-right: 4px; vertical-align: middle"></span>已入库</span>
          <span v-if="unairedN > 0"><span style="display: inline-block; width: 10px; height: 10px; border-radius: 3px; background: rgba(128, 128, 128, 0.06); border: 1px dashed rgba(128, 128, 128, 0.35); margin-right: 4px; vertical-align: middle"></span>未播</span>
        </div>
        <div v-if="!isMovie" class="ep-wall">
          <div v-for="t in epTiles" :key="`${t.a}-${t.b}`" class="ep-tile" :style="{ background: t.bg, border: t.bd, color: t.fg, cursor: 'pointer' }" @click="toggleEpTip(t)">{{ t.label }}</div>
          <div v-if="!epTiles.length" class="text-body-2 text-medium-emphasis">暂无分集范围数据</div>
        </div>
        <v-alert v-else :type="movieIn ? 'success' : 'warning'" variant="tonal" density="compact">
          {{ movieIn ? '电影已完成入库。' : '电影尚未入库，可点击上方「MP搜索」或「TTD搜索」查找资源。' }}
        </v-alert>
        <!-- 2.4.26（U-S3）：点分段条/集块后在此显示该段说明（手机无 hover，title 不可达）；再点同一段收起。 -->
        <div
          v-if="!isMovie && epTip"
          class="d-flex align-center ga-2 mt-3 px-3 py-2 rounded-lg text-body-2"
          style="background: var(--mpt-w-0024); border: 1px solid var(--mpt-w-007); color: var(--mpt-text-2)"
        >
          <v-icon size="16" style="color: var(--mpt-text-3)">mdi-information-outline</v-icon>
          <span>{{ epTip }}</span>
        </div>
        <div
          v-if="!isMovie"
          class="d-flex align-center ga-2 mt-3 px-3 py-2 rounded-lg text-body-2"
          :style="missList.length ? 'background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.25); color: var(--mpt-gold-sub);' : 'background: rgba(16, 185, 129, 0.06); border: 1px solid rgba(16, 185, 129, 0.2); color: var(--mpt-text-1);'"
        >
          <v-icon size="16" :style="{ color: missList.length ? 'var(--mpt-gold)' : 'var(--mpt-green)' }">{{ missList.length ? 'mdi-alert-circle-outline' : 'mdi-check-circle-outline' }}</v-icon>
          <span>{{ missList.length ? `已播缺集清单：${fmtEpRanges(missList)}` : '当前已播集数已全部入库，无需补搜。' }}</span>
        </div>
      </v-card-text>
    </v-card>

    <v-card class="mb-4 plugin-card" style="margin-bottom: 84px">
      <v-card-title class="d-flex align-center">
        <v-icon size="18" class="mr-2 card-title-icon">mdi-history</v-icon>
        <span class="card-title-text">最近转存与监控动态</span>
        <v-spacer />
        <v-chip size="small" variant="outlined">最新 {{ recs.length }} 条</v-chip>
      </v-card-title>
      <v-card-text>
        <div v-if="recs.length" style="width: 100%; overflow: auto">
          <v-table density="compact" class="rec-table">
            <thead>
              <tr style="height: 38px; border-bottom: 1px solid rgba(128,128,128,0.22)">
                <th class="text-start text-no-wrap" style="width: calc(15% + 40px); padding: 0 8px; font-weight: 600; font-size: 13px">集数</th>
                <th class="text-center text-no-wrap" style="width: 11%; padding: 0 8px; font-weight: 600; font-size: 13px">时间</th>
                <th class="text-center text-no-wrap" style="width: 14%; padding: 0 8px; font-weight: 600; font-size: 13px">来源</th>
                <th class="text-center text-no-wrap" style="width: 23%; padding: 0 8px; font-weight: 600; font-size: 13px">画质 / 体积 / 积分</th>
                <th class="text-center text-no-wrap" style="width: 11%; padding: 0 8px; font-weight: 600; font-size: 13px">状态</th>
                <th class="text-center text-no-wrap" style="width: calc(26% - 40px); padding: 0 8px; font-weight: 600; font-size: 13px">原因 / 备注</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in recs" :key="recKey(r)" style="height: 38px; border-bottom: 1px solid rgba(128,128,128,0.12)">
                <td class="font-weight-medium text-no-wrap" style="width: calc(15% + 40px); padding: 0 10px">
                  <span v-if="r._epsCount > 1" class="mpt-ep-total" style="font-weight: 600; color: var(--mpt-text-2c); white-space: nowrap">共{{ r._epsCount }}集 · </span><span :style="{ color: r._epsCount >= 1 ? 'var(--mpt-text-3)' : 'inherit' }">{{ r._epsShort }}</span>
                </td>
                <td class="text-center text-no-wrap" style="width: 11%; padding: 0 8px">{{ recDisplayText(r) }}</td>
                <td class="text-center text-no-wrap font-weight-medium" style="width: 14%; padding: 0 8px">
                  <!-- 2.5.18（哥哥定）：来源仍写 115/分享整理，悬停来源字体显示最初来源与时间 -->
                  <span><span :style="{ color: r._srcColors.catColor }">{{ dispSourceCat(r._srcParts.cat) }}</span><span v-if="r._srcParts.sub" :style="{ color: r._srcColors.subColor, fontWeight: String(r._srcParts.sub || '').includes('Re0') ? '600' : '400' }">{{ String(r._srcParts.sub).startsWith('→') ? ' ' + r._srcParts.sub : '/' + r._srcParts.sub }}</span><v-tooltip v-if="r._originTip" activator="parent" location="top" :max-width="480"><div style="padding: 4px 2px; min-width: 240px; font-size: 10px; line-height: 1.7; white-space: pre-line; word-break: break-word; overflow-wrap: anywhere">{{ r._originTip }}</div></v-tooltip></span>
                </td>
                <td class="text-center text-no-wrap" style="width: 23%; padding: 0 8px">
                  <!-- 2.4.25：与 RecordsCard 统一——格子画质过滤 WEB-DL（_qual），悬浮窗画质完整含 WEB-DL（_qualTip）；activator 只挂文字 span（2.4.22 同款）。2.4.26（U-S2）：原生 title 气泡已删。 -->
                  <span>
                  <template v-if="r._qual.pts !== null">
                    <span v-if="r._qual.q">{{ r._qual.q }} · </span><span v-if="r._qual.size">{{ r._qual.size }} · </span>
                    <span :style="{ color: r._qual.isPaid ? 'var(--mpt-gold)' : 'var(--mpt-text-3)', fontWeight: r._qual.isPaid ? '600' : '400' }">{{ r._qual.pts }}</span>
                  </template>
                  <template v-else>{{ r._qual.text }}</template>
                  <v-tooltip activator="parent" location="top" :max-width="480">
                    <div style="padding: 4px 2px; min-width: 240px; white-space: normal; word-break: break-word; overflow-wrap: anywhere">
                      <div v-for="row in r._qualTip" :key="row.label" style="display: flex; gap: 8px; font-size: 10px; line-height: 1.7">
                        <span style="color: var(--mpt-text-3); flex-shrink: 0">{{ row.label }}</span>
                        <span :style="(row.tone === 'gold' ? 'color: var(--mpt-gold); font-weight: 600;' : 'color: var(--mpt-text-1);') + ' min-width: 0; white-space: normal; word-break: break-word; overflow-wrap: anywhere;'">{{ row.value }}</span>
                      </div>
                    </div>
                  </v-tooltip>
                  </span>
                </td>
                <!-- 2.4.46（用户 2026-12-12 18:13 定）：已入库理由不直写，滑到「已入库」状态文字悬浮显示，
                     悬浮只挂状态文字 span；其余状态 error_msg 悬浮与原因直写保持现状。 -->
                <td :class="['text-center text-no-wrap', r.status_dim ? 'font-weight-medium' : (r._statusStyle[1] ? 'font-weight-bold' : 'font-weight-medium')]" :style="{ width: '11%', padding: '0 8px', color: r.status_dim ? 'var(--mpt-text-3)' : r._statusStyle[0] }">
                  <span>
                    {{ r._statusText }}
                    <v-tooltip activator="parent" location="top" :max-width="480">
                      <div style="padding: 4px 2px; min-width: 240px; white-space: normal; word-break: break-word; overflow-wrap: anywhere">
                        <div v-for="row in recTimeTip(r)" :key="row.label" style="display: flex; gap: 8px; font-size: 10px; line-height: 1.7">
                          <span style="color: var(--mpt-text-3); flex-shrink: 0">{{ row.label }}</span>
                          <span :style="(row.tone === 'warn' ? 'color: var(--mpt-orange);' : 'color: var(--mpt-text-1);') + ' min-width: 0; white-space: normal; word-break: break-word; overflow-wrap: anywhere;'">{{ row.value }}</span>
                        </div>
                      </div>
                    </v-tooltip>
                  </span>
                </td>
                <td class="text-center text-medium-emphasis rec-reason-td" style="width: calc(26% - 40px); padding: 0 8px; white-space: pre-line">
                  <span><span v-if="r.warn" :style="{ color: 'var(--mpt-gold)', fontWeight: '600' }">{{ r.warn }}</span><template v-if="!String(r._statusText || '').startsWith('已入库')"><span v-if="r.warn && r._reasonDisp"> · </span><span class="rec-reason-short">{{ shortReason(r._reasonDisp || '') }}</span><span class="rec-reason-full">{{ r._reasonDisp || '' }}</span></template><v-tooltip v-if="!String(r._statusText || '').startsWith('已入库') && r._reasonFull" activator="parent" location="top" :max-width="480"><div style="padding: 4px 2px; min-width: 240px; font-size: 10px; line-height: 1.7; white-space: normal; word-break: break-word; overflow-wrap: anywhere">{{ r._reasonFull }}</div></v-tooltip></span>
                </td>
              </tr>
            </tbody>
          </v-table>
        </div>
        <v-alert v-else type="info" variant="tonal" density="compact">暂无该剧近 90 天转存、整理或 PT 下载记录。</v-alert>
        <div class="d-flex align-center ga-2 mt-3 px-3 py-2 rounded-lg last-status-row">
          <v-icon size="small" style="color: var(--mpt-text-3)">mdi-history</v-icon>
          <span class="text-caption text-medium-emphasis">最近一次系统回写（全部剧集）：{{ snapshot.last_status || '—' }}</span>
        </div>
      </v-card-text>
    </v-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import KpiBox from './KpiBox.vue'
import {
  fmtEpRanges, countEps, shortEps, shortReason,
  parseRecTime, movieSets, qualAndTip, sourceColors,
  latestAirDate, nextAirDate, normStatusText, statusBadgeStyle,
  splitSource, dispSourceCat, dispRecordCat, dispRecordSub, normRecEps, fmtRecTime, recTimeTip,
  mpSearchUrl, ttdSearchUrl, rewriteInnerHost, normalizeRecord, originTip, posterStateMap, posterTopBadge, stageLabel, recSortTs, recDisplayText
} from '../utils/helpers.js'

const props = defineProps({
  show: {},
  snapshot: {},
  api: {},
  onBack: { type: Function },
  onNotice: { type: Function },
  onActionStart: { type: Function },
  onRefresh: { type: Function },
  onProtectChange: { type: Function }
})

const stateMap = posterStateMap
const sid = computed(() => props.show.sid)
const title = computed(() => String(props.show.title || sid.value || ''))
const st = computed(() => String(props.show.state || ''))
const seasonN = computed(() => Number(props.show.season || 1))
const isMovie = computed(() => String(props.show.kind || '') === 'movie')
const movieIn = computed(() => !!props.show.movie_obtained)
const poster = computed(() => String(props.show.poster || '').trim())
const mon = computed(() => props.show.monitor || {})
const nextChk = computed(() => {
  const n = String(mon.value.next || '—')
  return mon.value.overdue ? `${n}（过期）` : n
})
const lastChk = computed(() => String(mon.value.last || '—'))
// 2.4.51（老板 22:30）：后端 status_text 为准；旧快照无此字段时按 enabled/status/overdue 兜底推导，不再满屏「未知」。
const monStatusText = computed(() => {
  const t = String(mon.value.status_text || '').trim()
  if (t) return t
  if (!mon.value || !Object.keys(mon.value).length) return '未关联 TTD 订阅'
  if (mon.value.enabled === false) return '已停用'
  if (mon.value.overdue) return '监控中 · 检查已过期'
  if (mon.value.status === 'success') return '监控中 · 上次有更新'
  if (mon.value.status === 'no_update') return '监控中 · 上次无更新'
  return '监控中'
})
const seasons = ref([])
const embyUrl = ref('')
const seasonsLoading = ref(false)
const selectedSeason = ref(null)
let seasonsSeq = 0
async function loadSeasons() {
  const seq = ++seasonsSeq
  const wantSid = sid.value
  seasonsLoading.value = true
  try {
    const data = await props.api.post('/show_seasons', { sid: wantSid })
    if (seq !== seasonsSeq || wantSid !== sid.value) return
    // 2.5.16：后端 emby_url 若是内网/回环 host（emby_public_host 默认值脱敏误伤），
    // 前端按浏览器当前 hostname 派生，与 TTD 深链同口径；显式配置的真实 host 不动。
    embyUrl.value = rewriteInnerHost(String(data?.emby_url || ''))
    if (isMovie.value) return
    const list = Array.isArray(data?.seasons) ? data.seasons : []
    seasons.value = list
    if (list.length && !list.some((s) => s.season === (selectedSeason.value ?? seasonN.value))) {
      selectedSeason.value = seasonN.value
    }
  } catch (e) {
    if (seq !== seasonsSeq) return
    seasons.value = []
    props.onNotice?.(e instanceof Error ? e.message : '季列表加载失败', false)
  } finally {
    if (seq === seasonsSeq) seasonsLoading.value = false
  }
}
onMounted(loadSeasons)
watch(sid, () => {
  seasons.value = []
  embyUrl.value = ''
  selectedSeason.value = null
  loadSeasons()
})
const displaySeason = computed(() => selectedSeason.value ?? seasonN.value)
// 2.4.26（F-M3）：与 PosterWall 同口径的季前缀——多季带 S 前缀（S03，季号补 0 到两位），单季为空。
// seasons_total 是快照 show 对象的 TMDB 季数字段（PosterWall 同款判定）；若快照缺失，
// 以 /show_seasons 拉回的季列表长度兜底（>1 即多季）。“库”角标与 title 同步用它。
const seasonPrefix = computed(() => {
  const multi = Number(props.show.seasons_total || 0) > 1 || seasons.value.length > 1
  return multi ? `S${String(displaySeason.value).padStart(2, '0')}` : ''
})
const seasonView = computed(() => {
  const sel = selectedSeason.value ?? seasonN.value
  const found = seasons.value.find((s) => s.season === sel)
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
})
const view = computed(() => seasonView.value ?? props.show)
const rawHaveSet = computed(
  () => new Set((view.value.have_list || []).map((x) => Number(x)).filter((n) => Number.isFinite(n)))
)
const missList = computed(() => {
  const src = view.value.emby_missing_list !== null && view.value.emby_missing_list !== undefined ? view.value.emby_missing_list : view.value.missing_list || []
  return src.map((x) => Number(x)).filter((n) => Number.isFinite(n))
})
const missSet = computed(() => new Set(missList.value))
const unairedSet = computed(
  () => new Set((view.value.unaired_list || []).map((x) => Number(x)).filter((n) => Number.isFinite(n)))
)
const pendingEmbySet = computed(() => new Set([...rawHaveSet.value].filter((e) => missSet.value.has(e))))
const haveSet = computed(() => {
  if (view.value.emby_aired_total !== null && view.value.emby_aired_total !== undefined && view.value.emby_missing_list !== null && view.value.emby_missing_list !== undefined && rangeN.value > 0) {
    const s = new Set()
    for (let e = 1; e <= rangeN.value; e++) if (!missSet.value.has(e)) s.add(e)
    for (const e of rawHaveSet.value) if (!missSet.value.has(e)) s.add(e)
    return s
  }
  return new Set([...rawHaveSet.value].filter((e) => !missSet.value.has(e)))
})
const haveN = computed(() => {
  if (view.value.emby_aired_total !== null && view.value.emby_aired_total !== undefined && view.value.emby_missing_list !== null && view.value.emby_missing_list !== undefined && rangeN.value > 0) {
    let n = 0
    for (let e = 1; e <= rangeN.value; e++) if (haveSet.value.has(e)) n++
    return n
  }
  return view.value.emby_have_total !== null && view.value.emby_have_total !== undefined ? Number(view.value.emby_have_total) : Number(view.value.have_eps || 0)
})
const rangeN = computed(
  () => view.value.emby_aired_total !== null && view.value.emby_aired_total !== undefined ? Number(view.value.emby_aired_total) : Number(view.value.range_eps || 0)
)
const missN = computed(() => {
  if (view.value.emby_aired_total !== null && view.value.emby_aired_total !== undefined && view.value.emby_missing_list !== null && view.value.emby_missing_list !== undefined && rangeN.value > 0) {
    let n = 0
    for (let e = 1; e <= rangeN.value; e++) if (missSet.value.has(e)) n++
    return n
  }
  return view.value.emby_missing_total !== null && view.value.emby_missing_total !== undefined ? Number(view.value.emby_missing_total) : Number(view.value.missing_eps || 0)
})
const unairedN = computed(() => Number(view.value.unaired_eps || 0))
const startEp = computed(() => Number(view.value.start || 1))
const totalEp = computed(() => Number(view.value.total || 0))
const pct = computed(
  () => rangeN.value > 0 ? Math.max(0, Math.min(missN.value > 0 ? 99 : 100, Math.floor(haveN.value * 100 / rangeN.value))) : 100
)
const wbPct = computed(() => {
  // 2.4.87：季视图 view 无 transferred/confirmed 字段恒 0，
  // 与上方数值同口径用整剧 props.show。
  const tr = Number(props.show.transferred_eps || 0)
  const cf = Number(props.show.confirmed_eps || 0)
  if (tr <= 0) return 0
  return Math.max(0, Math.min(100, Math.floor(cf * 100 / tr)))
})
const latestAir = computed(() => latestAirDate(view.value))
const maxAired = computed(() => latestAir.value[0])
const latestAirD = computed(() => latestAir.value[1])
const nextAir = computed(() => nextAirDate(view.value))
const nextEp = computed(() => nextAir.value[0])
const nextAirD = computed(() => nextAir.value[1])
const airDates = computed(() => view.value.air_dates || {})
const maxHave = computed(() => {
  const nums = [...haveSet.value]
  return nums.length ? Math.max(...nums) : 0
})
const planSub = computed(() => {
  if (maxAired.value && latestAirD.value) {
    return `最新 E${maxAired.value}（${latestAirD.value}）` + (nextAirD.value ? ` · 下集 ${nextAirD.value}` : ` · 共 ${totalEp.value} 集`)
  }
  if (maxAired.value) return `已播至 E${maxAired.value} · 计划至 E${totalEp.value}`
  return `计划范围 E${startEp.value}-E${totalEp.value}`
})
const catText = computed(() => {
  const kind = String(props.show.kind || '')
  return kind === 'movie' ? '电影' : kind === 'tv' ? '剧集' : `S${displaySeason.value}`
})
const topR = computed(() => posterTopBadge({ state: effectiveState.value, isMovie: isMovie.value, missN: missN.value, unairedN: unairedN.value, maxAired: maxAired.value }))
const heroHint = computed(
  () => isMovie.value ? `电影 · ${movieIn.value ? '已入库' : '未入库'}` : missN.value ? `缺 ${missN.value} 集` : ''
)
const heroHintColor = computed(
  () => isMovie.value ? movieIn.value ? 'success' : 'warning' : missN.value ? 'warning' : 'success'
)
const epEnd = computed(() => {
  const haveMax = haveSet.value.size ? Math.max(...haveSet.value) : 0
  const missMax = missSet.value.size ? Math.max(...missSet.value) : 0
  return Math.max(totalEp.value, rangeN.value, haveMax, missMax)
})
// 2.4.14：分段进度条分母——本季总数与三段之和取大，防止三段之和偶超总数时溢出条外。
const epBarTotal = computed(() => Math.max(epEnd.value, haveN.value + missN.value + unairedN.value))
function epStateOf(epNo) {
  if (warnEpSet.value.has(epNo)) {
    return { code: 'warn', bg: 'rgba(245, 158, 11, 0.26)', bd: '1px solid rgba(251, 191, 36, 0.92)', fg: '#fbbf24', lbl: '待 Emby 验真 / 告警' }
  }
  if (inFlightEpSet.value.has(epNo)) {
    return { code: 'inflight', bg: 'rgba(59, 130, 246, 0.22)', bd: '1px solid rgba(96, 165, 250, 0.80)', fg: '#60a5fa', lbl: '在途下载 / 转存中' }
  }
  if (missSet.value.has(epNo)) {
    const lbl = pendingEmbySet.value.has(epNo) ? '已播缺集（待 Emby 入库）' : '已播缺集'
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
const epTiles = computed(() => {
  const end = epEnd.value
  if (end <= 0) return []
  const runs = []
  let cur = epStateOf(1)
  let a = 1
  let b = 1
  for (let ep = 2; ep <= end; ep++) {
    const s = epStateOf(ep)
    if (s.code === cur.code) b = ep
    else {
      runs.push({ a, b, st: cur })
      cur = s
      a = ep
      b = ep
    }
  }
  runs.push({ a, b, st: cur })
  return runs.map(({ a: ra, b: rb, st: s }) => {
    const cnt = rb - ra + 1
    const label = ra === rb ? `E${ra}` : `E${ra}–E${rb} · ${cnt}集`
    const dA = airDates.value[String(ra)] || ''
    const dZ = airDates.value[String(rb)] || ''
    const dTip = dA && dZ && ra !== rb && dA !== dZ ? ` · ${dA}~${dZ}` : dA || dZ ? ` · ${dA || dZ}` : ''
    const tip = `S${String(displaySeason.value).padStart(2, '0')} ${ra === rb ? `E${ra}` : `E${ra}–E${rb}`}（共 ${cnt} 集）· ${s.lbl}${dTip}`
    return { a: ra, b: rb, label, tip, bg: s.bg, bd: s.bd, fg: s.fg, code: s.code }
  })
})
// 2.4.26（U-S3）：集墙段提示改点击展开（手机无 hover，title 不可达）——点分段条/集块显示该段说明，再点同一段收起。
const epTip = ref('')
function toggleEpTip(t) {
  const tip = String((t && t.tip) || '')
  epTip.value = epTip.value === tip ? '' : tip
}
const movieSids = computed(() => movieSets(props.snapshot.shows).sids)
const movieTitles = computed(() => movieSets(props.snapshot.shows).titles)
// 2.4.26（F-S2/F-S9）：记录归一化已抽 helpers.js normalizeRecord（以 RecordsCard 版为准，含 source_cat/sub 预拆）；
// 此处只传本剧的 title/sid/poster 回退（RecordsCard 传 posterByTitle，共用同一入口）。
function normCloudRec(r, fallbackTitle, fallbackSid, fallbackPoster) {
  return normalizeRecord(r, 'cloud', { title: fallbackTitle, sid: fallbackSid, poster: fallbackPoster })
}
function normPtRec(r, fallbackTitle, fallbackSid, fallbackPoster) {
  return normalizeRecord(r, 'pt', { title: fallbackTitle, sid: fallbackSid, poster: fallbackPoster })
}
const recs = computed(() => {
  const bTitle = title.value
  const bPoster = poster.value
  const bSid = sid.value
  const matches = (r) => {
    const rSid = r.sid
    if (bSid !== null && bSid !== undefined && rSid !== null && rSid !== undefined && String(rSid) === String(bSid)) return true
    const rTitle = String(r.title || '').trim()
    return !!bTitle && !!rTitle && rTitle === bTitle
  }
  const cands = []
  for (const r of props.show.recent_transfers || []) {
    if (!r || typeof r !== 'object') continue
    cands.push(normCloudRec(r, bTitle, bSid, bPoster))
  }
  for (const r of props.snapshot.recent_transfers || []) {
    if (r && typeof r === 'object' && matches(r)) cands.push(normCloudRec(r, bTitle, bSid, bPoster))
  }
  for (const r of props.snapshot.recent_downloads || []) {
    if (r && typeof r === 'object' && matches(r)) cands.push(normPtRec(r, bTitle, bSid, bPoster))
  }
  const seen = new Map()
  const out = []
  for (const nr of cands) {
    const dk = [
      String(nr.channel || ''),
      String(nr.eps || '').trim(),
      String(nr.at_raw || '').slice(0, 16) || String(nr.at || '').trim(),
      String(nr.status || '').trim(),
      String(nr.source || '').trim()
    ].join('|')
    const prev = seen.get(dk)
    if (prev) {
      if (prev.points === null || prev.points === undefined) prev.points = nr.points
      for (const fk of ['resolution', 'quality', 'size', 'reason', 'error_msg', 'downloader', 'torrent_name']) {
        if (!prev[fk] && nr[fk]) prev[fk] = nr[fk]
      }
      if (!prev.is_failed && nr.is_failed) prev.is_failed = true
      continue
    }
    seen.set(dk, nr)
    out.push(nr)
  }
  // 2.6.26 详情页：全部阶段展开，同集子行紧贴主行下方
  const _rank = (r) => r.stage_hidden_default ? (stageLabel(r) === '分享STRM' ? 3 : 2) : 1
  const _groupTs = new Map()
  for (const r of out) {
    const g = r.stage_group || `${r.title}|${r.eps}|${r.at_raw}`
    _groupTs.set(g, Math.max(_groupTs.get(g) || 0, recSortTs(r)))
  }
  out.sort((a, b) => {
    const ga = a.stage_group || `${a.title}|${a.eps}|${a.at_raw}`
    const gb = b.stage_group || `${b.title}|${b.eps}|${b.at_raw}`
    if (ga === gb) return _rank(a) - _rank(b) || recSortTs(a) - recSortTs(b)
    return (_groupTs.get(gb) || 0) - (_groupTs.get(ga) || 0) || recSortTs(b) - recSortTs(a)
  })
  const rows = out.slice(0, 15)
  // 2.4.26（F-S5）：行级派生字段一次算好（集数/来源色/画质/悬浮窗/状态样式/原因全文），模板不再反复调同一表达式；
  // computed 派生，响应性不变。
  for (const nr of rows) {
    nr._eps = normRecEps(nr, movieSids.value, movieTitles.value)
    nr._epsShort = shortEps(nr._eps)
    nr._epsCount = countEps(nr._eps)
    // 2.6.26 详情页子行缩进标注：↳ 115整理 / ↳ 分享STRM；主行保留最初来源
    nr._srcParts = (nr.organize_method && nr.stage_hidden_default)
      ? { cat: `↳ ${stageLabel(nr)}`, sub: '' }
      : { cat: dispRecordCat(nr), sub: dispRecordSub(nr) }
    nr._srcColors = sourceColors(nr._srcParts.cat, nr._srcParts.sub)
    nr._originTip = originTip(nr)
    nr._qual = showQual(nr)
    nr._qualTip = showQualTip(nr)
    nr._statusText = normStatusText(nr.status, nr)
    nr._statusStyle = statusBadgeStyle(nr._statusText, !!nr.is_failed)
    // 2.6.28（#15/#8）：原因与状态词相同隐藏，不重复两遍主动删除。
    const _rFull0 = String(nr.reason || nr.error_msg || '')
    const _rFull = (_rFull0.trim() === nr._statusText || shortReason(_rFull0) === nr._statusText) ? '' : _rFull0
    nr._reasonDisp = _rFull
    nr._reasonFull = nr.warn
      ? (nr.warn + (_rFull ? ' · ' + _rFull : ''))
      : _rFull
  }
  return rows
})
function recKey(r) {
  return `${r.channel}|${r.title}|${r.eps}|${r.at_raw}|${r.status}|${r.source}`
}
// 2.4.38：画质格/悬浮窗统一走 helpers qualAndTip（与 RecordsCard 同口径）。
function showQual(r) { return qualAndTip(r).qual }
function showQualTip(r) { return qualAndTip(r).tip }
const detailBusy = ref({ search: false, confirm: false, protect: false, pause: false, verify: false })
// Phase 2C：详情页一键手动暂停/恢复订阅 + 实时在途认领与验真状态
const pauseStateOverride = ref(null)
const manualPauseOverride = ref(null)
const pauseRefreshing = ref(false)
watch(sid, () => { pauseStateOverride.value = null; manualPauseOverride.value = null; pauseRefreshing.value = false })
const effectiveState = computed(() => pauseStateOverride.value !== null ? pauseStateOverride.value : st.value)
const isPausedState = computed(() => effectiveState.value === 'S')
const manualPausedMap = computed(() => (props.snapshot && props.snapshot.manual_paused_sids) || {})
const manualPauseInfo = computed(() => manualPausedMap.value[String(sid.value)] || null)
const effectiveManualPaused = computed(() => manualPauseOverride.value !== null ? manualPauseOverride.value : !!manualPauseInfo.value)
const effectiveStateLabel = computed(() => {
  if (effectiveState.value === 'S') return effectiveManualPaused.value ? '手动暂停(S)' : '系统暂停(S)'
  return stateMap[effectiveState.value] || effectiveState.value || '—'
})
const pauseReasonText = computed(() => {
  if (effectiveManualPaused.value) {
    if (manualPauseInfo.value && manualPauseInfo.value.reason) return `${manualPauseInfo.value.reason}${manualPauseInfo.value.at ? ' · ' + manualPauseInfo.value.at : ''}`
    return '控制台手动暂停'
  }
  if (nextEp.value && nextAirD.value) return `待播暂停 · 预计 ${nextAirD.value} 恢复`
  return ''
})
// 2.6.57：快照现读覆盖追上乐观状态后，清覆盖层与刷新提示，
// 后续以快照为准（全量重建在后台校准，不阻塞显示）。
watch([st, manualPauseInfo], () => {
  if (pauseStateOverride.value !== null && st.value === pauseStateOverride.value
      && !!manualPauseInfo.value === effectiveManualPaused.value) {
    pauseStateOverride.value = null
    manualPauseOverride.value = null
    pauseRefreshing.value = false
  }
})
const activeClaims = computed(() => {
  const bySid = props.snapshot?.v2_summary?.by_sid || {}
  const list = bySid[String(sid.value)] || []
  return Array.isArray(list) ? list : []
})
const verifyWarnClaims = computed(() => activeClaims.value.filter((c) => c.state === 'VERIFY_WARN'))
const inFlightEpSet = computed(() => {
  const s = new Set()
  for (const cl of activeClaims.value) {
    if (['CLAIMED', 'SUBMITTED'].includes(String(cl.state || '')) && Number(cl.season || displaySeason.value) === Number(displaySeason.value)) {
      const ep = Number(cl.episode || 0)
      if (ep > 0) s.add(ep)
    }
  }
  return s
})
const warnEpSet = computed(() => {
  const s = new Set()
  for (const cl of activeClaims.value) {
    if (['ORGANIZED', 'VERIFY_WARN'].includes(String(cl.state || '')) && Number(cl.season || displaySeason.value) === Number(displaySeason.value)) {
      const ep = Number(cl.episode || 0)
      if (ep > 0) s.add(ep)
    }
  }
  return s
})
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
  const targetPaused = !isPausedState.value
  const prevStateOverride = pauseStateOverride.value
  const prevManualOverride = manualPauseOverride.value
  // 2.6.57 乐观更新：点击立即翻按钮/状态标签/暂停原因/海报角标，
  // 不等接口与全量快照重建（35-42 秒）；接口失败回滚到点击前。
  pauseStateOverride.value = targetPaused ? 'S' : 'R'
  manualPauseOverride.value = targetPaused
  detailBusy.value.pause = true
  try {
    const data = await props.api.post('/subscribe_pause', { sid: sid.value, paused: targetPaused })
    // 接口返回 state 为准（与乐观值不一致时以服务端为准）。
    if (data?.state) pauseStateOverride.value = String(data.state)
    if (typeof data?.manual_paused === 'boolean') manualPauseOverride.value = data.manual_paused
    pauseRefreshing.value = true
    props.onNotice?.((data?.message || (targetPaused ? `已手动暂停《${title.value}》(S)` : `已恢复《${title.value}》为在追(R)`)) + '，状态已生效，正在刷新显示', true)
    if (typeof props.onRefresh === 'function') props.onRefresh()
    // 兜底：快照迟迟未追上也别把按钮锁死（状态已落库，覆盖层保留显示）。
    setTimeout(() => { pauseRefreshing.value = false }, 60000)
  } catch (e) {
    pauseStateOverride.value = prevStateOverride
    manualPauseOverride.value = prevManualOverride
    pauseRefreshing.value = false
    props.onNotice?.(e instanceof Error ? e.message : '切换暂停状态失败', false)
  } finally {
    detailBusy.value.pause = false
  }
}
async function onVerifyRefresh() {
  detailBusy.value.verify = true
  try {
    const firstWarn = verifyWarnClaims.value[0] || activeClaims.value[0] || {}
    const data = await props.api.post('/verify_refresh', { claim_id: firstWarn.claim_id || '' })
    props.onNotice?.(data?.message || '已触发 CD2 + Emby 精准刷新验真', true)
  } catch (e) {
    props.onNotice?.(e instanceof Error ? e.message : '触发验真刷新失败', false)
  } finally {
    detailBusy.value.verify = false
  }
}
// 洗版保护状态：快照 wash_protected（后端现读下发）为准，切换后本地乐观覆盖，
// 切剧重置。匹配口径同后端：tmdb_id+类型主键，无 tmdb 退标题+年份+类型。
const washProtectOverride = ref(null)
watch(sid, () => { washProtectOverride.value = null })
const washProtected = computed(() => {
  if (washProtectOverride.value !== null) return washProtectOverride.value
  const kind = isMovie.value ? 'movie' : 'tv'
  const list = Array.isArray(props.snapshot?.wash_protected) ? props.snapshot.wash_protected : []
  return list.some((entry) => {
    if ((entry.kind || 'tv') !== kind) return false
    if (props.show.tmdb_id && entry.tmdb_id) return String(entry.tmdb_id) === String(props.show.tmdb_id)
    return String(entry.title || '').trim().toLowerCase() === title.value.trim().toLowerCase()
      && String(entry.year || '') === String(props.show.year || '')
  })
})
async function onToggleWashProtect() {
  const target = !washProtected.value
  detailBusy.value.protect = true
  try {
    const data = await props.api.post('/wash_protect', {
      tmdb_id: props.show.tmdb_id || null, kind: isMovie.value ? 'movie' : 'tv',
      title: title.value, year: props.show.year || null, protected: target
    })
    washProtectOverride.value = target
    if (Array.isArray(data?.protected_list) && typeof props.onProtectChange === 'function') {
      props.onProtectChange(data.protected_list)
    }
    if (typeof props.onNotice === 'function') {
      props.onNotice(data?.message || (target
        ? `已开启洗版保护：《${title.value}》归入洗版排除类，全部列表显示、默认跳过`
        : `已取消洗版保护：《${title.value}》恢复正常显示与洗版`), true)
    }
  } catch (e) {
    if (typeof props.onNotice === 'function') props.onNotice(e instanceof Error ? e.message : '洗版保护切换失败', false)
  } finally {
    detailBusy.value.protect = false
  }
}
// v2.2.84：补搜区双选项——点「MP搜索」「TTD搜索」直接跳到该资源搜索到的资源页面。
// 2.4.26（F-S1）：跳转构造已抽 helpers.js（mpSearchUrl/ttdSearchUrl），此处只传参。
function mpSearchUrlDetail() {
  return mpSearchUrl(title.value, isMovie.value, (typeof window !== 'undefined' && window.location && window.location.origin) || '')
}
function ttdSearchUrlDetail() {
  const cfg = (props.snapshot && props.snapshot.quick_config) || {}
  return ttdSearchUrl({ title: title.value, tmdbId: (props.show && props.show.tmdb_id) || '', isMovie: isMovie.value, ttdBase: cfg.ttd_base || '' })
}
function gotoMpSearch() {
  const u = mpSearchUrlDetail()
  if (u) window.open(u, '_blank', 'noopener,noreferrer')
  else props.onNotice('无法生成 MP 搜索链接', false)
}
function gotoTtdSearch() {
  const u = ttdSearchUrlDetail()
  if (u) window.open(u, '_blank', 'noopener,noreferrer')
  else props.onNotice('未配置 TTD 地址，无法跳转', false)
}
// v2.3.20：详情页动作走进行中状态栏（蓝底 + 进度），完成后才变绿/变红；老前端没传 onActionStart 时回退到普通通知。
function startAction(action, message) {
  if (typeof props.onActionStart === 'function') props.onActionStart(action, message)
  else if (typeof props.onNotice === 'function') props.onNotice(message, true)
}
async function onSearchMissing() {
  detailBusy.value.search = true
  try {
    await props.api.post('/search_missing', { subscribe_id: sid.value, stay_detail: true })
    startAction(isMovie.value ? '一次性搜索' : '补搜缺集', isMovie.value ? `已开始为电影《${title.value}》执行一次性搜索，完成后发通知` : `已开始为《${title.value}》补搜网盘缺集，完成后发通知`)
  } catch (e) {
    props.onNotice(e instanceof Error ? e.message : '补搜失败', false)
  } finally {
    detailBusy.value.search = false
  }
}
async function onConfirm() {
  detailBusy.value.confirm = true
  try {
    await props.api.post('/confirm_transferred', { subscribe_id: sid.value, stay_detail: true })
    startAction('确认回写', '已开始确认回写（后台执行），完成后发通知')
  } catch (e) {
    props.onNotice(e instanceof Error ? e.message : '确认回写失败', false)
  } finally {
    detailBusy.value.confirm = false
  }
}
</script>

<style>
/* 备份 v252 全局样式（AppPage-v252.css:274-397）：详情页与分集墙，非 scoped，照原样保留。 */
.detail-header-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 20px;
  background: var(--mpt-w-0022);
  border-bottom: 1px solid var(--mpt-w-007);
}
.detail-poster {
  position: relative;
  width: 100%;
  max-width: 176px;
  aspect-ratio: 2 / 3;
  border-radius: 12px;
  overflow: hidden;
  background: rgba(128, 128, 128, 0.12);
  border: 1px solid var(--mpt-w-01);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  margin: 0 auto;
}
.detail-meta-strip {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  background: var(--mpt-w-0028);
  border: 1px solid var(--mpt-w-006);
  font-size: 13px;
  color: var(--mpt-text-2);
}
.season-tabs {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: 10px;
  background: var(--mpt-w-003);
  border: 1px solid var(--mpt-w-007);
}
.poster-badge-tl {
  position: absolute;
  top: 6px;
  left: 6px;
  padding: 2px 6px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
  background: rgba(15, 23, 42, 0.75);
  backdrop-filter: blur(6px);
  color: rgba(248, 250, 252, 0.94);
  z-index: 2;
  pointer-events: none;
}
.poster-badge-tr {
  position: absolute;
  top: 6px;
  right: 6px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.35;
  backdrop-filter: blur(6px);
  z-index: 2;
  pointer-events: none;
}
.poster-badge-bl {
  position: absolute;
  bottom: 6px;
  left: 6px;
  padding: 2px 5px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
  background: rgba(15, 23, 42, 0.78);
  backdrop-filter: blur(4px);
  color: rgba(248, 250, 252, 0.92);
  z-index: 2;
}
.poster-badge-br {
  position: absolute;
  bottom: 6px;
  right: 6px;
  padding: 2px 5px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
  background: rgba(15, 23, 42, 0.78);
  backdrop-filter: blur(4px);
  color: rgba(248, 250, 252, 0.92);
  z-index: 2;
}
.ep-wall {
  width: 100%;
  border: 1px solid var(--mpt-w-008);
  border-radius: 11px;
  padding: 14px 16px;
  background: var(--mpt-w-0016);
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
/* 分集墙分段进度条（2.4.14，代替统计药丸行）：绿=已入库、橙=缺集、灰虚线=未播，颜色与图例/范围药丸同色系；段内数字为该段集数。 */
.ep-bar {
  display: flex;
  width: 100%;
  height: 18px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(128, 128, 128, 0.12);
}
.ep-bar-seg {
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  flex: none;
}
.ep-bar-seg-have {
  background: rgba(16, 185, 129, 0.85);
  color: #fff;
}
.ep-bar-seg-miss {
  background: rgba(245, 158, 11, 0.9);
  color: #fff;
}
.ep-bar-seg-unaired {
  background: rgba(128, 128, 128, 0.06);
  border: 1px dashed rgba(128, 128, 128, 0.35);
  box-sizing: border-box;
  color: rgba(156, 163, 175, 0.9);
}
.ep-tile {
  padding: 6px 12px;
  border-radius: 8px;
  text-align: center;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.ep-tile:hover {
  transform: translateY(-1px);
  filter: brightness(1.08);
}

@media (max-width: 768px) { .detail-hero, .sd-hero { flex-direction: column !important; align-items: flex-start !important; } .sd-actions, .detail-actions { width: 100%; flex-wrap: wrap; } }
</style>
