#!/bin/bash
# MpTtdLink 自动备份：代码 + 配置 + plugindata 关键数据
# 输出: <备份目录>/auto/mpttdlink-YYYYMMDD-HHMMSS.tar.gz
# 保留最近 14 份。只备份，不删任何源数据。
set -u
SRC="${MPTTDLINK_SRC:-<源码目录>}"
INSTALLED="${MPTTDLINK_HOST_DIR:-<MP配置目录>/local-plugins/MpTtdLink/plugins.v3/mpttdlink}"
OUTDIR="${MPTTDLINK_BACKUP_DIR:-<备份目录>/auto}"
KEEP=14
TS=$(date +%Y%m%d-%H%M%S)
STAGE=$(mktemp -d /tmp/mpttd-backup.XXXXXX)
trap 'rm -rf "$STAGE"' EXIT
mkdir -p "$OUTDIR" "$STAGE/code" "$STAGE/data"

# 1) 代码（源码库为准）
cp "$SRC/__init__.py" "$SRC/package.v3.json" "$SRC/README.md" "$SRC/FOR_HANA.md" "$STAGE/code/" 2>/dev/null
mkdir -p "$STAGE/code/frontend"
cp -r "$SRC/frontend/src" "$STAGE/code/frontend/" 2>/dev/null
for f in package.json package-lock.json vite.config.js index.html jsconfig.json REBUILD.md README.md; do
  cp "$SRC/frontend/$f" "$STAGE/code/frontend/" 2>/dev/null
done
cp -r "$SRC/dist" "$STAGE/code/dist" 2>/dev/null
cp -r "$SRC/tests" "$STAGE/code/tests" 2>/dev/null
cp -r "$SRC/scripts" "$STAGE/code/scripts" 2>/dev/null

# 2) 数据：plugindata 全部键（候选表/账本/自动扫库状态等）+ 插件实例配置
#    COPY 文本格式，恢复见包内 RESTORE.md。配置含敏感项，备份包勿外传。
docker exec moviepilot-postgresql-1 psql -U moviepilot -d moviepilot -q \
  -c "\copy (select plugin_id, key, value from public.plugindata where plugin_id='MpTtdLink') to stdout" \
  > "$STAGE/data/plugindata.copy" 2>"$STAGE/data/plugindata.err"
docker exec moviepilot-postgresql-1 psql -U moviepilot -d moviepilot -q \
  -c "\copy (select instance_id, source_plugin_id, plugin_name, plugin_desc, plugin_icon, config_data, log_level, is_enabled from public.plugininstance where source_plugin_id='MpTtdLink') to stdout" \
  > "$STAGE/data/plugininstance.copy" 2>"$STAGE/data/plugininstance.err"

# 3) 清单：版本 + 三处 md5（源码库/宿主安装/容器运行）
{
  echo "backup_time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
  echo "plugin_version: $(grep -o 'plugin_version = "[^"]*"' "$SRC/__init__.py" | head -1)"
  echo "md5 source __init__.py: $(md5sum "$SRC/__init__.py" | cut -d' ' -f1)"
  echo "md5 installed __init__.py: $(md5sum "$INSTALLED/__init__.py" 2>/dev/null | cut -d' ' -f1)"
  echo "md5 container __init__.py: $(docker exec moviepilot-v3 md5sum /app/app/plugins/mpttdlink/__init__.py 2>/dev/null | cut -d' ' -f1)"
  echo "plugindata rows: $(wc -l < "$STAGE/data/plugindata.copy")"
  echo "plugininstance rows: $(wc -l < "$STAGE/data/plugininstance.copy")"
} > "$STAGE/MANIFEST.txt"

cat > "$STAGE/RESTORE.md" <<'EOF'
# MpTtdLink 恢复步骤（误删插件后）
1. 代码：把 code/ 内容放回源码库 <源码目录>/，
   再按常规部署同步宿主安装副本与容器副本
   （宿主 <MP配置目录>/local-plugins/MpTtdLink/plugins.v3/mpttdlink/，
    容器 /app/app/plugins/mpttdlink/，dist 同步插件根 dist/ 五处），清 __pycache__ 重启 MP。
2. 数据（plugindata）：先删残留再导入（在 NAS 上执行）：
   docker exec -i moviepilot-postgresql-1 psql -U moviepilot -d moviepilot \
     -c "delete from public.plugindata where plugin_id='MpTtdLink';"
   docker exec -i moviepilot-postgresql-1 psql -U moviepilot -d moviepilot \
     -c "\copy public.plugindata(plugin_id,key,value) from stdin" < data/plugindata.copy
3. 配置（plugininstance）：若实例行还在，只需核对 is_enabled=true；
   若行没了，先在 MP 界面重新安装/启用插件生成实例行，再把 config_data 补回：
   先看 data/plugininstance.copy 的 config_data 列，UPDATE 对应行。
   注意 config_data 含 TTD token 等敏感项，勿外传。
4. 重启 MP，快照核对 version/29 部/ok，候选表与账本抽查。
EOF

tar -czf "$OUTDIR/mpttdlink-$TS.tar.gz" -C "$STAGE" .
ln -sfn "mpttdlink-$TS.tar.gz" "$OUTDIR/latest.tar.gz"
# 保留最近 KEEP 份
ls -1t "$OUTDIR"/mpttdlink-*.tar.gz 2>/dev/null | tail -n +$((KEEP+1)) | while read -r old; do rm -f "$old"; done
echo "OK $OUTDIR/mpttdlink-$TS.tar.gz $(du -h "$OUTDIR/mpttdlink-$TS.tar.gz" | cut -f1)"
cat "$STAGE/MANIFEST.txt"
