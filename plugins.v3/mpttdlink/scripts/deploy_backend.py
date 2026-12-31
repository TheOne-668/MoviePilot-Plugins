#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""MpTtdLink 后端部署脚本（分块上传 + 三处同步 + 可选重启）。

用法：
    python3 scripts/deploy_backend.py --stage upload     # 上传并校验
    python3 scripts/deploy_backend.py --stage install    # 备份 + 三处同步 + 清 __pycache__
    python3 scripts/deploy_backend.py --stage restart    # 重启 MP（会中断播放）

背景：单次把 ~700KB 文件塞进一条 SSH 命令会被 SIGTERM（exit 137），
所以先 gzip+base64，再按 200KB 分块用 printf 追加到远端临时文件。
"""
import argparse
import base64
import gzip
import hashlib
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UGR = os.path.expanduser("~/.local/bin/nas-ssh-helper.py")
SRC_PY = os.path.join(ROOT, "__init__.py")
SRC_PKG = os.path.join(ROOT, "package.v3.json")

REPO_DIR = os.environ.get("MPTTDLINK_SRC", "<源码目录>")
HOST_DIR = os.environ.get("MPTTDLINK_HOST_DIR", "<MP配置目录>/local-plugins/MpTtdLink/plugins.v3/mpttdlink")
HOST_PKG = os.environ.get("MPTTDLINK_HOST_PKG", "<MP配置目录>/local-plugins/MpTtdLink/package.v3.json")
CONTAINER = "moviepilot-v3"
CONTAINER_DIR = "/app/app/plugins/mpttdlink"

REMOTE_B64 = "/tmp/_mpttd_new.b64"
REMOTE_GZ = "/tmp/_mpttd_new.gz"
REMOTE_PY = "/tmp/_mpttd_new.py"
REMOTE_PKG = "/tmp/_mpttd_new_pkg.json"
# 实测：单条 SSH 命令超过约 20KB 会被截断（200KB 分块只落地 21KB）。
# 16000 字符已验证完整落地。
CHUNK = 16_000


def ugr(cmd, sudo=False):
    args = [sys.executable, UGR]
    if sudo:
        args.append("--sudo")
    args.append(cmd)
    p = subprocess.run(args, capture_output=True, text=True, timeout=300)
    if p.returncode != 0:
        print(p.stdout[-2000:])
        print(p.stderr[-2000:], file=sys.stderr)
        raise SystemExit(f"远端命令失败 rc={p.returncode}: {cmd[:120]}")
    return p.stdout


def local_md5(path):
    h = hashlib.md5()
    with open(path, "rb") as fh:
        for block in iter(lambda: fh.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def stage_upload():
    data = open(SRC_PY, "rb").read()
    gz = gzip.compress(data, 9)
    b64 = base64.b64encode(gz).decode()
    print(f"本地 __init__.py {len(data)} 字节, gzip {len(gz)}, b64 {len(b64)}, md5 {local_md5(SRC_PY)}")

    ugr(f"rm -f {REMOTE_B64} {REMOTE_GZ} {REMOTE_PY}; : > {REMOTE_B64}")
    chunks = [b64[i:i + CHUNK] for i in range(0, len(b64), CHUNK)]
    for i, c in enumerate(chunks, 1):
        ugr("printf '%%s' '%s' >> %s" % (c, REMOTE_B64))
        print(f"  上传块 {i}/{len(chunks)}")

    out = ugr(f"base64 -d {REMOTE_B64} > {REMOTE_GZ} && gunzip -c {REMOTE_GZ} > {REMOTE_PY} && md5sum {REMOTE_PY} && wc -c {REMOTE_PY}")
    print(out.strip())
    remote_md5 = out.split()[0]
    expect = local_md5(SRC_PY)
    if remote_md5 != expect:
        raise SystemExit(f"md5 不一致：远端 {remote_md5} != 本地 {expect}")
    print("✅ 上传校验通过")

    pkg_b64 = base64.b64encode(open(SRC_PKG, "rb").read()).decode()
    # 注意：这里不能用 %-格式化（会把 printf 的 %s 吃掉），必须用字符串拼接。
    ugr("printf '%s' '" + pkg_b64 + f"' | base64 -d > {REMOTE_PKG} && md5sum {REMOTE_PKG} && wc -c {REMOTE_PKG}")
    print(f"✅ package.v3.json 已上传（本地 md5 {local_md5(SRC_PKG)}）")


def stage_install():
    ts = subprocess.run(["date", "+%Y%m%d-%H%M%S"], capture_output=True, text=True).stdout.strip()
    script = f"""
set -e
TS={ts}
echo "== 备份 =="
cp -a {REPO_DIR}/__init__.py {REPO_DIR}/__init__.py.bak.$TS-pre2273
cp -a {HOST_DIR}/__init__.py {HOST_DIR}/__init__.py.bak.$TS-pre2273
cp -a {HOST_PKG} {HOST_PKG}.bak.$TS-pre2273
docker exec {CONTAINER} sh -c 'cp -a {CONTAINER_DIR}/__init__.py {CONTAINER_DIR}/__init__.py.bak.'$TS'-pre2273'
echo "== 安装（源码库 / 宿主 / 容器）=="
cp {REMOTE_PY} {REPO_DIR}/__init__.py
cp {REMOTE_PY} {HOST_DIR}/__init__.py
cp {REMOTE_PKG} {HOST_PKG}
docker cp {REMOTE_PY} {CONTAINER}:{CONTAINER_DIR}/__init__.py
echo "== 清 __pycache__ =="
rm -rf {REPO_DIR}/__pycache__ {HOST_DIR}/__pycache__
docker exec {CONTAINER} sh -c 'rm -rf {CONTAINER_DIR}/__pycache__'
echo "== 校验三处 md5 =="
md5sum {REMOTE_PY} {REPO_DIR}/__init__.py {HOST_DIR}/__init__.py
docker exec {CONTAINER} md5sum {CONTAINER_DIR}/__init__.py
echo "== 版本号 =="
grep -n 'plugin_version = ' {HOST_DIR}/__init__.py | head -2
grep -n '"version"' {HOST_PKG} | head -2
"""
    out = ugr(script, sudo=True)
    print(out)


def stage_restart():
    out = ugr(f"docker restart {CONTAINER} && sleep 5 && docker ps --filter name={CONTAINER} --format '{{{{.Names}}}} {{{{.Status}}}}'", sudo=True)
    print(out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--stage", required=True, choices=["upload", "install", "restart"])
    args = ap.parse_args()
    {"upload": stage_upload, "install": stage_install, "restart": stage_restart}[args.stage]()
