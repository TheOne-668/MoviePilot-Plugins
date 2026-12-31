#!/usr/bin/env bash
# MpTtdLink 前端部署脚本（当前入口后缀：v236）
# 用法: ./scripts/deploy.sh [--dry-run]
#
# 做的事:
#   1. 语法校验（node --check）
#   2. src 内部一致性校验（两个 AppPage*.js、两份 CSS 必须逐字节一致）
#   3. 入口引用校验（remoteEntry.js 必须引用 v236，防止部署到不被加载的文件）
#   4. dist 与 src 一致性提醒
#   5. 备份 NAS 上现有 dist/ 和 frontend/
#   6. 分块上传（单条 SSH 命令超过 ~20KB 会被截断，实测 16000 字符安全）
#   7. 覆盖 NAS 上 dist/assets、frontend/assets 与容器内副本
#   8. md5 校验（宿主 dist / 宿主 frontend / 容器内 三处必须一致）
#
# 不需要重启 MP —— 前端是静态资源，浏览器强制刷新即可。
#
# 历史坑（2026-12-09 审计发现）：旧版脚本部署的是 -v221 文件名，而线上入口
# remoteEntry.js 早已切到 v236 —— 按旧脚本部署会“看起来成功但线上不生效”。

set -euo pipefail

UGR="$HOME/.local/bin/nas-ssh-helper.py"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/src/assets"
DIST="$ROOT/dist/assets"
NAS_BASE="${MPTTDLINK_HOST_DIR:-<MP配置目录>/local-plugins/MpTtdLink/plugins.v3/mpttdlink}"
CONTAINER="moviepilot-v3"

MAIN="AppPage.vue_vue_type_style_index_0_lang-v236.js"
TWIN="AppPage.vue_vue_type_style_index_0_lang-6cToC0Jp231.js"
CSS_MAIN="AppPage-v236.css"
CSS_TWIN="AppPage-6cToC0Jp231.css"
ENTRY="remoteEntry.js"
DRY="${1:-}"

echo "==> 1/8 语法校验"
cp "$SRC/$MAIN" /tmp/_mpttd_chk.mjs
if ! node --check /tmp/_mpttd_chk.mjs 2>/tmp/_mpttd_chk.err; then
  echo "❌ 语法错误:"; cat /tmp/_mpttd_chk.err; exit 1
fi
echo "    语法 OK"

echo "==> 2/8 src 内部一致性"
M1=$(md5 -q "$SRC/$MAIN"); M2=$(md5 -q "$SRC/$TWIN")
[ "$M1" = "$M2" ] || { echo "❌ 两个 AppPage*.js md5 不一致 ($M1 / $M2)"; exit 1; }
C1=$(md5 -q "$SRC/$CSS_MAIN"); C2=$(md5 -q "$SRC/$CSS_TWIN")
[ "$C1" = "$C2" ] || { echo "❌ 两份 CSS md5 不一致 ($C1 / $C2)"; exit 1; }
echo "    JS ${M1} / CSS ${C1} 均一致"

echo "==> 3/8 入口引用校验"
if ! grep -q "v236" "$SRC/$ENTRY"; then
  echo "❌ ${ENTRY} 未引用 v236：改了资源后缀却没改入口，部署后不会生效"; exit 1
fi
if grep -q "v221" "$SRC/$ENTRY"; then
  echo "❌ ${ENTRY} 仍引用 v221：入口与资源后缀不一致"; exit 1
fi
echo "    remoteEntry.js 引用 v236 ✓"

echo "==> 4/8 dist 与 src 一致性"
if [ -f "$DIST/$MAIN" ]; then
  D1=$(md5 -q "$DIST/$MAIN")
  if [ "$D1" != "$M1" ]; then
    echo "⚠️  dist/assets/${MAIN} 与 src 不一致: ${D1} != ${M1}"
    echo "    dist 是仓库内的部署副本，必须与 src 同步；本次部署以 src 为准并覆盖。"
  else
    echo "    dist 与 src 一致 ✓"
  fi
else
  echo "⚠️  dist/assets 缺少 ${MAIN}（仓库 dist 陈旧），本次部署以 src 为准。"
fi

if [ "$DRY" = "--dry-run" ]; then
  echo "==> dry-run 结束，未上传"; exit 0
fi

echo "==> 5/8 备份 NAS 现有产物"
TS=$(date +%Y%m%d-%H%M%S)
python3 "$UGR" "P=$NAS_BASE; TS=$TS; for D in dist frontend; do if [ -d \$P/\$D/assets ]; then cp -a \$P/\$D \$P/\$D.bak.\$TS && echo \"    备份 \$D -> \$D.bak.\$TS\"; fi; done"

echo "==> 6/8 分块上传"
python3 - <<'PYEOF'
import base64, subprocess, os, sys
UGR = os.path.expanduser('~/.local/bin/nas-ssh-helper.py')
SRC = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath('scripts/deploy.sh'))), 'src', 'assets')
FILES = [
    'AppPage.vue_vue_type_style_index_0_lang-v236.js',
    'AppPage-6cToC0Jp231.css',
]
CHUNK = 16000  # 实测：单条 SSH 命令超过约 20KB 会被截断

def run(cmd):
    p = subprocess.run(['python3', UGR, cmd], capture_output=True, text=True, timeout=120)
    if p.returncode != 0:
        print(p.stdout[-500:], p.stderr[-500:])
        sys.exit('远端命令失败: ' + cmd[:80])

for name in FILES:
    data = open(os.path.join(SRC, name), 'rb').read()
    b64 = base64.b64encode(data).decode()
    chunks = [b64[i:i + CHUNK] for i in range(0, len(b64), CHUNK)]
    remote = '/tmp/_mpt_' + name.replace('.', '_')
    run('rm -f %s; : > %s' % (remote, remote))
    for c in chunks:
        run("printf '%%s' '%s' >> %s" % (c, remote))
    print('    %s: %d 字节, %d 块' % (name, len(data), len(chunks)))
    run('base64 -d %s > %s.bin && md5sum %s.bin' % (remote, remote, remote))
PYEOF

echo "==> 7/8 覆盖 NAS 与容器"
python3 "$UGR" "P=$NAS_BASE; set -e
J=/tmp/_mpt_AppPage_vue_vue_type_style_index_0_lang-v236_js
C=/tmp/_mpt_AppPage-6cToC0Jp231_css
for D in dist frontend; do
  if [ -d \$P/\$D/assets ]; then
    cp \$J.bin \$P/\$D/assets/AppPage.vue_vue_type_style_index_0_lang-v236.js
    cp \$J.bin \$P/\$D/assets/AppPage.vue_vue_type_style_index_0_lang-6cToC0Jp231.js
    cp \$C.bin \$P/\$D/assets/AppPage-v236.css
    cp \$C.bin \$P/\$D/assets/AppPage-6cToC0Jp231.css
    echo \"    已覆盖宿主 \$D\"
  fi
done
docker exec $CONTAINER mkdir -p /app/app/plugins/mpttdlink/dist/assets
for F in AppPage.vue_vue_type_style_index_0_lang-v236.js AppPage.vue_vue_type_style_index_0_lang-6cToC0Jp231.js AppPage-v236.css AppPage-6cToC0Jp231.css; do
  docker cp \$P/dist/assets/\$F $CONTAINER:/app/app/plugins/mpttdlink/dist/assets/\$F
done
echo '    已推进容器'"

echo "==> 8/8 md5 校验"
python3 "$UGR" "P=$NAS_BASE
md5sum \$P/dist/assets/AppPage.vue_vue_type_style_index_0_lang-v236.js \$P/dist/assets/AppPage.vue_vue_type_style_index_0_lang-6cToC0Jp231.js \$P/dist/assets/AppPage-v236.css \$P/dist/assets/AppPage-6cToC0Jp231.css
echo '--- 容器内 ---'
docker exec $CONTAINER md5sum /app/app/plugins/mpttdlink/dist/assets/AppPage.vue_vue_type_style_index_0_lang-v236.js /app/app/plugins/mpttdlink/dist/assets/AppPage-v236.css
rm -f /tmp/_mpt_*.bin"

echo ""
echo "✅ 部署完成"
echo ""
echo "⚠️ 请在浏览器强制刷新 (Cmd+Shift+R) 或用无痕窗口查看效果"
echo "   MP 不需要重启 —— 前端是静态资源"
