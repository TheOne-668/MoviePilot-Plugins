#!/usr/bin/env python3
"""从三个自有公开仓同步运行版插件到聚合仓。

聚合仓只做分发镜像：保留插件运行所需文件（后端模块 + 当前前端
remoteEntry 引用链），源码、测试与文档回原仓。用法：
  python3 scripts/sync_plugins.py [--src-dir DIR]
默认把三仓克隆/更新到聚合仓同级的 .agg-src-cache/。
"""
import argparse, json, re, shutil, subprocess, sys
from pathlib import Path

REPOS = {
    "MpTtdLink": ("MpTtdLink", "mpttdlink"),
    "SubscribeAssistantPlus": ("SubscribeAssistantPlus", "subscribeassistantplus"),
    "MP-EmbyRefreshPlus": ("EmbyRefreshPlus", "embyrefreshplus"),
}
# 运行版排除：测试/文档/工具与前端源码（dist 引用链单独保留）
EXCLUDE_DIRS = {"tests", "docs", "phase1", "tools", "changes", "scripts", "__pycache__"}
EXCLUDE_FILES = {"package.v3.json"}  # 插件目录内嵌清单，聚合仓用根清单
HISTORY_KEEP = 5
ICONS = {
    "MpTtdLink": "mpttdlink.svg",
    "SubscribeAssistantPlus": "subscribeassistantplus.svg",
    "EmbyRefreshPlus": "embyrefreshplus.svg",
}
RAW = "https://raw.githubusercontent.com/TheOne-668/MoviePilot-Plugins/main/icons/"

def clone_or_pull(src_dir: Path, repo: str) -> Path:
    dst = src_dir / repo
    if (dst / ".git").exists():
        subprocess.run(["git", "-C", str(dst), "pull", "--ff-only"], check=True)
    else:
        subprocess.run(["git", "clone", "--depth", "1",
                        f"https://github.com/TheOne-668/{repo}.git", str(dst)], check=True)
    return dst

def dist_closure(assets: Path) -> set:
    """remoteEntry 引用链闭包（只认真实存在的文件名引用）。"""
    keep, queue = set(), ["remoteEntry.js"]
    names = {p.name for p in assets.iterdir() if p.is_file()}
    while queue:
        name = queue.pop()
        if name in keep or name not in names:
            continue
        keep.add(name)
        text = (assets / name).read_text(encoding="utf-8", errors="ignore")
        for ref in re.findall(r"[A-Za-z0-9_.-]+\.(?:js|css|mjs)", text):
            if ref in names and ref not in keep:
                queue.append(ref)
    return keep

def copy_plugin(src: Path, dst: Path):
    if dst.exists():
        shutil.rmtree(dst)
    for p in src.rglob("*"):
        rel = p.relative_to(src)
        if any(part in EXCLUDE_DIRS for part in rel.parts):
            continue
        if p.is_dir():
            continue
        if p.name in EXCLUDE_FILES or p.suffix.lower() in {".png", ".jpg", ".jpeg", ".ico"}:
            continue
        # 前端只留 dist；MpTtdLink 的 served 前端在插件根 dist/，frontend/ 整体不进聚合仓
        if rel.parts[0] == "frontend" and "dist" not in rel.parts:
            continue
        if dst.name == "mpttdlink" and rel.parts[0] == "frontend":
            continue
        out = dst / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(p, out)
    # dist 只留当前引用链，清掉历史 chunk
    for assets in dst.rglob("assets"):
        if (assets / "remoteEntry.js").exists():
            keep = dist_closure(assets)
            for p in assets.iterdir():
                if p.is_file() and p.name not in keep:
                    p.unlink()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src-dir", default=None)
    args = ap.parse_args()
    root = Path(__file__).resolve().parent.parent
    src_dir = Path(args.src_dir) if args.src_dir else root.parent / ".agg-src-cache"
    src_dir.mkdir(parents=True, exist_ok=True)
    merged = {}
    for repo, (pid, dirname) in REPOS.items():
        src = clone_or_pull(src_dir, repo)
        pkg = json.loads((src / "package.v3.json").read_text(encoding="utf-8"))
        entry = dict(pkg[pid])
        hist = entry.get("history") or {}
        entry["history"] = dict(list(hist.items())[:HISTORY_KEEP])
        entry["icon"] = RAW + ICONS[pid]
        merged[pid] = entry
        copy_plugin(src / "plugins.v3" / dirname, root / "plugins.v3" / dirname)
        print(pid, entry["version"])
    (root / "package.v3.json").write_text(
        json.dumps(merged, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
