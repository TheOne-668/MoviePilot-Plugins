#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""MpTtdLink 三端同步与发版门禁（2.6.34 阶段1）。

根治 v2.6.33 漏同步 /config/local-plugins/（三端版本不一致）：
单一脚本强制串行执行，任一步失败直接非零退出，禁止带病发布。

默认只校验不改动：
    python3 scripts/release_gate.py
同步三端后校验（源码库 -> /config/local-plugins + 容器 /app）：
    python3 scripts/release_gate.py --sync
同步 + 重启容器校验 healthy：
    python3 scripts/release_gate.py --sync --restart

校验内容：
1. 全量单测（tests/ + ttd-toolbox/tests/，--skip-tests 可跳过，
   仅限已在别处跑过全量时使用，门禁日志会明示跳过）；
2. 版本一致：__init__.py plugin_version == package.v3.json
   version == README 当前版本，三端 plugin_version 相同；
3. 三端 MD5 完全一致：源码库、/config/local-plugins/.../mpttdlink、
   容器 /app/app/plugins/mpttdlink 的运行时文件清单；
4. 前端：dist/assets/remoteEntry.js 三端 MD5 一致，且其引用的
   chunk/expose/CSS 文件在源码 dist/assets 真实存在（防 404
   组件加载错误，见 AGENTS.md 教训）。
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

# 三端 MD5 强制一致的运行时文件（相对插件根）。
GATE_FILES = [
    "__init__.py",
    "package.v3.json",
    "README.md",
    "ledger/claims.py",
    "ledger/budget.py",
    "gateway/submission.py",
    "verifier/emby_verifier.py",
    "db/schema.py",
    "db/session.py",
    "wash/store.py",
    "scripts/release_gate.py",
    "dist/assets/remoteEntry.js",
]
# --sync 时同步的目录（运行时代码；排除备份与 __pycache__）。
SYNC_DIRS = ["core", "db", "ledger", "wash", "scoring", "funnel",
             "gateway", "notify", "verifier", "dist", "scripts"]
SYNC_FILES = ["__init__.py", "package.v3.json", "README.md",
              "mpttdlink.png"]
DEFAULT_CONFIG_DIR = os.environ.get(
    "MPTTDLINK_CONFIG_DIR",
    "<MP配置目录>/local-plugins/MpTtdLink/plugins.v3/mpttdlink")
DEFAULT_CONTAINER = "moviepilot-v3"
DEFAULT_CONTAINER_DIR = "/app/app/plugins/mpttdlink"


def log(ok: bool, msg: str) -> None:
    print(f"[{'PASS' if ok else 'FAIL'}] {msg}", flush=True)


def md5_file(path: Path) -> str:
    h = hashlib.md5()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def plugin_version_of(init_text: str) -> str:
    m = re.search(r'plugin_version\s*=\s*"([^"]+)"', init_text)
    return m.group(1) if m else ""


def run(cmd, **kw):
    print("+ " + " ".join(str(c) for c in cmd), flush=True)
    return subprocess.run(cmd, **kw)


def docker_md5(container: str, container_dir: str, rel: str) -> str:
    target = f"{container_dir}/{rel}"
    res = subprocess.run(
        ["docker", "exec", container, "md5sum", target],
        capture_output=True, text=True)
    if res.returncode != 0:
        return ""
    return res.stdout.split()[0].strip() if res.stdout.split() else ""


def docker_text(container: str, path: str) -> str:
    res = subprocess.run(["docker", "exec", container, "cat", path],
                         capture_output=True, text=True)
    return res.stdout if res.returncode == 0 else ""


def check_tests(source: Path) -> bool:
    env = dict(os.environ)
    # mpttdlink 包导入（部分单测 from mpttdlink.db...）：源码父目录
    # 须含名为 mpttdlink 的目录/软链指向源码根。
    env["PYTHONPATH"] = str(source.parent) + os.pathsep + env.get("PYTHONPATH", "")
    ok = True
    for sub in ("tests", "ttd-toolbox/tests"):
        test_dir = source / sub
        if not test_dir.is_dir():
            log(False, f"单测目录缺失 {test_dir}")
            ok = False
            continue
        res = run([sys.executable, "-m", "unittest", "discover",
                   "-s", ".", "-p", "test_*.py"],
                  cwd=str(test_dir), env=env)
        log(res.returncode == 0, f"全量单测 {sub} exit={res.returncode}")
        ok = ok and res.returncode == 0
    return ok


def check_version(source: Path, config_dir: Path, container: str,
                  container_dir: str, skip_container: bool) -> bool:
    init_text = (source / "__init__.py").read_text(encoding="utf-8")
    ver = plugin_version_of(init_text)
    pkg = json.loads((source / "package.v3.json").read_text(encoding="utf-8"))
    pkg_ver = str((pkg.get("MpTtdLink") or {}).get("version") or "")
    ok = bool(ver) and ver == pkg_ver
    log(ok, f"版本 __init__={ver} package.v3.json={pkg_ver}")
    readme = source / "README.md"
    if readme.exists():
        m = re.search(r"当前版本 `([^`]+)`", readme.read_text(encoding="utf-8"))
        if m:
            rok = m.group(1) == ver
            log(rok, f"README 当前版本={m.group(1)}")
            ok = ok and rok
    # 三端 plugin_version
    cfg_init = config_dir / "__init__.py"
    if cfg_init.exists():
        cfg_ver = plugin_version_of(cfg_init.read_text(encoding="utf-8"))
        cok = cfg_ver == ver
        log(cok, f"/config 端 plugin_version={cfg_ver}（期望 {ver}）")
        ok = ok and cok
    else:
        log(False, f"/config 端 __init__.py 缺失 {cfg_init}")
        ok = False
    if not skip_container:
        cont_ver = plugin_version_of(
            docker_text(container, f"{container_dir}/__init__.py"))
        cok = cont_ver == ver
        log(cok, f"容器端 plugin_version={cont_ver}（期望 {ver}）")
        ok = ok and cok
    return ok


def check_md5(source: Path, config_dir: Path, container: str,
              container_dir: str, skip_container: bool) -> bool:
    ok = True
    for rel in GATE_FILES:
        src = source / rel
        if not src.exists():
            log(False, f"MD5 {rel} 源码缺失")
            ok = False
            continue
        src_md5 = md5_file(src)
        cfg = config_dir / rel
        cfg_md5 = md5_file(cfg) if cfg.exists() else ""
        cont_md5 = "" if skip_container else docker_md5(
            container, container_dir, rel)
        same = src_md5 == cfg_md5 and (skip_container or src_md5 == cont_md5)
        log(same, f"MD5 {rel} src={src_md5} config={cfg_md5 or '缺失'}"
                  f" container={cont_md5 or ('跳过' if skip_container else '缺失')}")
        ok = ok and same
    return ok


def check_frontend(source: Path) -> bool:
    """remoteEntry 引用的版本化文件必须真实存在（整套一起建）。"""
    assets = source / "dist" / "assets"
    entry = assets / "remoteEntry.js"
    if not entry.exists():
        log(False, "前端 remoteEntry.js 缺失")
        return False
    text = entry.read_text(encoding="utf-8", errors="replace")
    refs = sorted(set(re.findall(r"[\w./-]+\.(?:js|css|mjs)", text)))
    ok = True
    checked = 0
    for ref in refs:
        name = ref.rsplit("/", 1)[-1]
        # 只校验同目录资产引用（外链/绝对路径不算）。
        if ref.startswith(("http:", "https:", "//")):
            continue
        if "/" in ref and not ref.startswith(("./", "assets/")):
            continue
        checked += 1
        exists = (assets / name).exists()
        if not exists:
            log(False, f"remoteEntry 引用缺失 {name}")
            ok = False
    log(ok, f"前端 remoteEntry 引用校验 {checked} 个文件")
    return ok


def _copy_host_file(src: Path, dst: Path) -> None:
    """宿主侧拷贝：临时文件 + replace（/config 端文件属主 root，
    直接 open('wb')/chmod 会 PermissionError，目录可写时 rename 可行）。"""
    dst.parent.mkdir(parents=True, exist_ok=True)
    tmp = dst.with_name(dst.name + ".gate-tmp")
    shutil.copyfile(src, tmp)
    os.replace(tmp, dst)


def sync_three_ends(source: Path, config_dir: Path, container: str,
                    container_dir: str, skip_container: bool,
                    config_container_dir: str = "/config/local-plugins/"
                    "MpTtdLink/plugins.v3/mpttdlink") -> bool:
    ok = True
    if skip_container:
        for rel in SYNC_FILES:
            src = source / rel
            if src.exists():
                _copy_host_file(src, config_dir / rel)
        for d in SYNC_DIRS:
            src_dir = source / d
            if not src_dir.is_dir():
                continue
            for path in src_dir.rglob("*"):
                if path.is_dir() or "__pycache__" in path.parts:
                    continue
                if ".bak" in path.name or path.name.startswith("backup-"):
                    continue
                _copy_host_file(path, config_dir / path.relative_to(source))
        log(True, f"已同步源码 -> {config_dir}（宿主侧）")
        return ok
    # 1) 源码 -> 容器 /app（docker cp，root 属主）
    for rel in SYNC_FILES:
        src = source / rel
        if src.exists():
            res = run(["docker", "cp", str(src),
                       f"{container}:{container_dir}/{rel}"])
            ok = ok and res.returncode == 0
    for d in SYNC_DIRS:
        src_dir = source / d
        if not src_dir.is_dir():
            continue
        res = run(["docker", "exec", container, "mkdir", "-p",
                   f"{container_dir}/{d}"])
        ok = ok and res.returncode == 0
        res = run(["docker", "cp", str(src_dir) + "/.",
                   f"{container}:{container_dir}/{d}/"])
        ok = ok and res.returncode == 0
    # 清容器内插件 __pycache__，防旧编译结果被加载。
    run(["docker", "exec", container, "sh", "-c",
         f"find {container_dir} -name __pycache__ -type d "
         "-exec rm -rf {} + 2>/dev/null; true"])
    log(ok, f"已同步源码 -> 容器 {container}:{container_dir}")
    # 2) 容器 /app -> /config/local-plugins（容器内 root 拷贝，
    # 宿主 AI 账号对 root 属主文件无写权限，见 v2.6.33 漏同步根因之一）
    cmds = []
    for rel in SYNC_FILES:
        if (source / rel).exists():
            cmds.append(f"cp -f {container_dir}/{rel} "
                        f"{config_container_dir}/{rel}")
    for d in SYNC_DIRS:
        if (source / d).is_dir():
            cmds.append(f"mkdir -p {config_container_dir}/{d} && "
                        f"cp -rf {container_dir}/{d}/. "
                        f"{config_container_dir}/{d}/")
    cmds.append(f"find {config_container_dir} -name __pycache__ "
                "-type d -exec rm -rf {} + 2>/dev/null; true")
    res = run(["docker", "exec", container, "sh", "-c", " && ".join(cmds)])
    ok = ok and res.returncode == 0
    log(ok, f"已同步容器 -> /config 端 {config_container_dir}")
    return ok


def restart_and_verify(container: str) -> bool:
    res = run(["docker", "restart", container])
    if res.returncode != 0:
        log(False, f"容器重启失败 {container}")
        return False
    deadline = time.time() + 240
    health = ""
    while time.time() < deadline:
        out = subprocess.run(
            ["docker", "inspect", container, "--format",
             "{{.State.Health.Status}} {{.RestartCount}} {{.State.StartedAt}}"],
            capture_output=True, text=True)
        parts = out.stdout.split()
        health = parts[0] if parts else ""
        if health == "healthy":
            log(True, f"容器 healthy（RestartCount={parts[1] if len(parts) > 1 else '?'} "
                      f"StartedAt={parts[2] if len(parts) > 2 else '?'}）")
            break
        time.sleep(5)
    if health != "healthy":
        log(False, f"容器未 healthy（当前 {health or '未知'}）")
        return False
    logs = subprocess.run(["docker", "logs", "--since", "5m", container],
                          capture_output=True, text=True)
    bad = [ln for ln in (logs.stdout + logs.stderr).splitlines()
           if "MpTtdLink" in ln and ("ERROR" in ln or "Traceback" in ln)]
    log(not bad, f"重启后 MpTtdLink ERROR/Traceback {len(bad)} 行")
    for ln in bad[:10]:
        print("  " + ln[:300])
    return not bad


def main() -> int:
    ap = argparse.ArgumentParser(description="MpTtdLink 三端发版门禁")
    ap.add_argument("--source", default=str(Path(__file__).resolve().parent.parent),
                    help="源码库插件根（默认脚本上两级）")
    ap.add_argument("--config-dir", default=DEFAULT_CONFIG_DIR)
    ap.add_argument("--container", default=DEFAULT_CONTAINER)
    ap.add_argument("--container-dir", default=DEFAULT_CONTAINER_DIR)
    ap.add_argument("--sync", action="store_true",
                    help="先同步三端再校验（默认只校验）")
    ap.add_argument("--restart", action="store_true",
                    help="同步后重启容器并校验 healthy（须配合 --sync）")
    ap.add_argument("--skip-tests", action="store_true",
                    help="跳过全量单测（仅限已别处跑过，日志明示）")
    ap.add_argument("--skip-container", action="store_true",
                    help="跳过容器端（本地校验用）")
    args = ap.parse_args()
    source = Path(args.source).resolve()
    config_dir = Path(args.config_dir)
    print(f"MpTtdLink 发版门禁 source={source} config={config_dir} "
          f"container={args.container}:{args.container_dir} "
          f"sync={args.sync} restart={args.restart}", flush=True)
    ok = True
    if args.skip_tests:
        print("[SKIP] 全量单测已跳过（--skip-tests）", flush=True)
    else:
        ok = check_tests(source) and ok
    if args.sync:
        ok = sync_three_ends(source, config_dir, args.container,
                             args.container_dir, args.skip_container) and ok
    ok = check_version(source, config_dir, args.container,
                       args.container_dir, args.skip_container) and ok
    ok = check_md5(source, config_dir, args.container,
                   args.container_dir, args.skip_container) and ok
    ok = check_frontend(source) and ok
    if args.restart:
        if not args.sync:
            log(False, "--restart 须配合 --sync")
            ok = False
        elif not args.skip_container:
            ok = restart_and_verify(args.container) and ok
    print("门禁结果：" + ("全部 PASS" if ok else "FAIL，禁止发布"), flush=True)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
