#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把前端产物里的硬编码颜色换成设计令牌（CSS 变量），补齐深/浅色主题适配。

背景（2026-12-09 审计 + 实机截图取证）：
- 前端 282KB 产物里有 147 处硬编码 hex + 98 处 rgba，其中大量是
  “白色 + 透明度”的文字与表面（rgba(255,255,255,0.48~0.86) 作 color、
  rgba(255,255,255,0.01~0.16) 作 background/border）。
- 这套配色是按深色背景设计的。实机截图确认：MP 处于浅色主题时，
  片名、时间戳、规格信息几乎完全不可读，卡片边界消失 —— 属于 P0 缺陷。
- 产物里 0 处 dark / isDark / prefers-color-scheme，即完全没有主题适配。

主题作用域（实测确认，非猜测）：
- MP 在 <html> 上设置 data-glass-color-scheme="light"|"dark"
  （data-theme 是布局名 "plain"/"glass"，不是明暗，不能用）。
- 因此令牌块用属性选择器切换，无需任何 JS 参与。

关键设计约束（本次重写的重点）：
1. **深色令牌值完全等于当前硬编码值** —— 深色主题（当前唯一可用状态）视觉零变化，
   杜绝回归。
2. **默认（无属性/属性缺失）走深色** —— 若 MP 未来改版不再输出该属性，
   插件退回当前可用的深色外观，而不是变成不可读的浅色。
3. **固定深底/彩底上的浅色文字不做令牌化** —— 海报角标、表格吸顶表头等
   背景是固定深色（rgba(15,23,42,0.76) 等），与主题无关；它们的浅色前景
   若被换成"浅色主题下会变深"的文字令牌，会导致深灰字压深灰底而不可读。
   这类前景一律保留原字面量。

用法：
    python3 scripts/apply_theme_tokens.py --dry-run
    python3 scripts/apply_theme_tokens.py --apply
"""
import argparse
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src", "assets")
JS_MAIN = os.path.join(SRC, "AppPage.vue_vue_type_style_index_0_lang-v222.js")
JS_TWIN = os.path.join(SRC, "AppPage.vue_vue_type_style_index_0_lang-6cToC0Jp222.js")
CSS_MAIN = os.path.join(SRC, "AppPage-v222.css")
CSS_TWIN = os.path.join(SRC, "AppPage-6cToC0Jp222.css")

# ---------------------------------------------------------------------------
# 令牌定义：token -> (深色值, 浅色值)
# 深色值 = 现状硬编码值（零变化）；浅色值 = 按白底对比度 >=4.5:1 推导
# ---------------------------------------------------------------------------

TEXT_TOKENS = {
    "--mpt-text-0": ("#ffffff", "#0f172a"),   # 最高对比
    "--mpt-text-1": ("#f8fafc", "#0f172a"),   # 主文字
    "--mpt-text-1b": ("#f1f5f9", "#0f172a"),  # 主文字·浅变体（原 #f1f5f9，保留以免深色偏移）
    "--mpt-text-2": ("#e2e8f0", "#334155"),   # 次级
    "--mpt-text-2b": ("#e0e6ed", "#334155"),  # 次级·变体（原 #e0e6ed）
    "--mpt-text-2c": ("#cbd5e1", "#334155"),  # 次级·偏暗（原 #cbd5e1，版本徽章/表头）
    "--mpt-text-3": ("#94a3b8", "#475569"),   # 弱化
    "--mpt-text-4": ("#64748b", "#64748b"),   # 提示/占位（两主题同值，本身够深）
}

ACCENT_TOKENS = {
    "--mpt-gold": ("#fbbf24", "#b45309"),
    "--mpt-gold-sub": ("#fde68a", "#92400e"),
    "--mpt-green": ("#34d399", "#047857"),
    "--mpt-teal": ("#2dd4bf", "#0f766e"),
    "--mpt-blue": ("#38bdf8", "#0369a1"),
    "--mpt-blue-2": ("#60a5fa", "#1d4ed8"),
    "--mpt-blue-sub": ("#93c5fd", "#1e40af"),
    "--mpt-purple": ("#a78bfa", "#6d28d9"),
    "--mpt-purple-2": ("#c084fc", "#7e22ce"),
    "--mpt-purple-sub": ("#d8b4fe", "#6b21a8"),
    "--mpt-cyan": ("#22d3ee", "#0e7490"),
    "--mpt-pink": ("#f472b6", "#be185d"),
    "--mpt-red": ("#f87171", "#b91c1c"),
    "--mpt-orange": ("#fb923c", "#c2410c"),
}

# hex -> 令牌
HEX_MAP = {
    "#ffffff": "--mpt-text-0",
    "#fff": "--mpt-text-0",
    "#f8fafc": "--mpt-text-1",
    "#f1f5f9": "--mpt-text-1b",
    "#e2e8f0": "--mpt-text-2",
    "#e0e6ed": "--mpt-text-2b",
    "#cbd5e1": "--mpt-text-2c",
    "#94a3b8": "--mpt-text-3",
    "#64748b": "--mpt-text-4",
    "#fbbf24": "--mpt-gold",
    "#fde68a": "--mpt-gold-sub",
    "#34d399": "--mpt-green",
    "#2dd4bf": "--mpt-teal",
    "#38bdf8": "--mpt-blue",
    "#60a5fa": "--mpt-blue-2",
    "#93c5fd": "--mpt-blue-sub",
    "#a78bfa": "--mpt-purple",
    "#c084fc": "--mpt-purple-2",
    "#d8b4fe": "--mpt-purple-sub",
    "#22d3ee": "--mpt-cyan",
    "#f472b6": "--mpt-pink",
    "#f87171": "--mpt-red",
    "#fb923c": "--mpt-orange",
}

# 白色透明度 -> 文字令牌（产物中这些都用作 color）
WHITE_ALPHA_TEXT = {
    "0.86": "--mpt-text-1",
    "0.78": "--mpt-text-1",
    "0.68": "--mpt-text-2",
    "0.54": "--mpt-text-3",
    "0.52": "--mpt-text-3",
    "0.48": "--mpt-text-4",
}

# 白色透明度 -> 表面令牌（background / border）
SURFACE_ALPHAS = [
    "0.01", "0.014", "0.015", "0.016", "0.018", "0.02", "0.022", "0.024",
    "0.025", "0.028", "0.03", "0.045", "0.05", "0.06", "0.07", "0.08",
    "0.1", "0.11", "0.12", "0.14", "0.16",
]

# ---------------------------------------------------------------------------
# 保护规则：固定深底/彩底上的浅色前景，必须保留字面量
# ---------------------------------------------------------------------------

# 不透明/半不透明的固定深色或彩色背景（与主题无关，叠在海报图或吸顶栏上）
FIXED_BG_RE = re.compile(
    r"rgba\(\s*(?:"
    r"15\s*,\s*23\s*,\s*42"        # 深蓝黑（海报角标、吸顶表头）
    r"|51\s*,\s*65\s*,\s*85"        # slate-700
    r"|71\s*,\s*85\s*,\s*105"       # slate-600
    r"|58\s*,\s*110\s*,\s*165"      # 蓝（待定徽章）
    r"|217\s*,\s*119\s*,\s*6"       # 琥珀（缺集徽章）
    r"|245\s*,\s*158\s*,\s*11"      # amber
    r"|248\s*,\s*113\s*,\s*113"     # 红
    r"|16\s*,\s*185\s*,\s*129"      # 绿
    r"|156\s*,\s*163\s*,\s*175"     # 灰
    r")\s*,\s*(?:0\.[6-9][0-9]*|1(?:\.0+)?)\s*\)"
)

# 「背景, 前景」成对出现的三元组数组：[文案, 固定底色, 浅色前景]
BADGE_TRIPLE_RE = re.compile(
    r"\[\s*[`\"][^`\"]{0,24}[`\"]\s*,\s*\"rgba\([^)]*\)\"\s*,\s*\"#[0-9a-fA-F]{3,8}\"\s*\]"
)

WHITE_RGBA_RE = re.compile(
    r"rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*([0-9]*\.?[0-9]+)\s*\)"
)
HEX_RE = re.compile(r"#[0-9a-fA-F]{3,8}\b")


def norm_alpha(a: str) -> str:
    f = float(a)
    return ("%f" % f).rstrip("0").rstrip(".")


def surface_token(alpha: str) -> str:
    return "--mpt-w-" + alpha.replace(".", "")


def find_protected_spans(text: str):
    """返回必须保留字面量的字符区间列表 [(start, end)]。

    覆盖两类：
    1. 徽章三元组 [文案, 固定底色, 浅色前景] 整体。
    2. 含固定深/彩底的 style 串或 CSS 规则块中，**全部** color 声明的值。
       注意 color 可能写在 background 之前（如 .gapfill-table thead th），
       因此必须按整个块双向查找，不能只看 background 之后。
    """
    spans = []

    # 1) 徽章三元组整体保护
    for m in BADGE_TRIPLE_RE.finditer(text):
        spans.append((m.start(), m.end()))

    # 2) 含固定深底的块内所有 color 值
    for m in FIXED_BG_RE.finditer(text):
        # CSS：以最近的 { 为块起点、} 为终点；JS：以引号为界
        brace_open = text.rfind("{", 0, m.start())
        brace_close = text.find("}", m.end())
        quote = -1
        for q in ('"', "`", "'"):
            i = text.rfind(q, max(0, m.start() - 600), m.start())
            if i != -1 and i > quote:
                quote = i
        # 若最近的引号比最近的 { 更靠近匹配点，说明是 JS 内联 style 串
        if quote != -1 and (brace_open == -1 or quote > brace_open):
            start = quote
            # 向后找同种引号作为终点
            qch = text[quote]
            end = text.find(qch, m.end())
            end = len(text) if end == -1 else end
        else:
            start = brace_open if brace_open != -1 else 0
            end = brace_close + 1 if brace_close != -1 else len(text)
        block = text[start:end]
        for cm in re.finditer(r"(?<![-\w])color\s*:\s*([^;}`]+)", block):
            spans.append((start + cm.start(1), start + cm.end(1)))
        # 保护形如 ${tmdbColor} 的动态前景（其字面量定义在别处，需单独处理）
        for cm in re.finditer(r"color\s*:\s*\$\{[^}]*\}", block):
            spans.append((start + cm.start(), start + cm.end()))

    # 3) 动态前景变量的定义：形如 const tmdbColor = cond ? "#FBBF24" : "#e2e8f0";
    #    该变量只用于固定深底（海报右下角标），浅色主题下不能变深。
    for m in re.finditer(
        r"const\s+\w*[Cc]olor\w*\s*=\s*[^;]*?#[0-9a-fA-F]{3,8}[^;]*?;",
        text,
    ):
        spans.append((m.start(), m.end()))

    if not spans:
        return []
    spans.sort()
    merged = [spans[0]]
    for s, e in spans[1:]:
        if s <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], e))
        else:
            merged.append((s, e))
    return merged


def in_spans(pos: int, spans) -> bool:
    for s, e in spans:
        if s <= pos < e:
            return True
        if pos < s:
            break
    return False


def build_token_css() -> str:
    lines = []
    lines.append("")
    lines.append("/* ===== MpTtdLink 设计令牌（2026-12-09 交付前补齐深/浅色适配） =====")
    lines.append("/* 深色令牌值 = 原硬编码值，深色主题视觉零变化；浅色为按对比度推导的新值。 */")
    lines.append("/* 主题信号：MP 在 <html> 上设置 data-glass-color-scheme=\"light|dark\"（实测确认）。 */")
    lines.append("/* 默认（属性缺失）走深色：若 MP 改版不再输出该属性，退回当前可用外观而非不可读的浅色。 */")
    lines.append("")
    lines.append("/* —— 深色（默认） —— */")
    lines.append(":root,")
    lines.append("html[data-glass-color-scheme=\"dark\"] {")
    for tok, (dark, _light) in TEXT_TOKENS.items():
        lines.append(f"  {tok}: {dark};")
    for tok, (dark, _light) in ACCENT_TOKENS.items():
        lines.append(f"  {tok}: {dark};")
    for a in SURFACE_ALPHAS:
        lines.append(f"  {surface_token(a)}: rgba(255, 255, 255, {a});")
    lines.append("}")
    lines.append("")
    lines.append("/* —— 浅色 —— */")
    lines.append("html[data-glass-color-scheme=\"light\"] {")
    for tok, (_dark, light) in TEXT_TOKENS.items():
        lines.append(f"  {tok}: {light};")
    for tok, (_dark, light) in ACCENT_TOKENS.items():
        lines.append(f"  {tok}: {light};")
    for a in SURFACE_ALPHAS:
        f = float(a)
        light_alpha = min(0.2, round(f * 1.3, 3))
        lines.append(f"  {surface_token(a)}: rgba(15, 23, 42, {light_alpha});")
    lines.append("}")
    lines.append("")
    return "\n".join(lines)


def transform(text: str, stats: dict):
    spans = find_protected_spans(text)
    stats["protected_spans"] += len(spans)

    def _rgba(m):
        if in_spans(m.start(), spans):
            stats["rgba_protected"] += 1
            return m.group(0)
        a = norm_alpha(m.group(1))
        if a in WHITE_ALPHA_TEXT:
            stats["rgba_text"] += 1
            return f"var({WHITE_ALPHA_TEXT[a]})"
        if a in SURFACE_ALPHAS:
            stats["rgba_surface"] += 1
            return f"var({surface_token(a)})"
        stats["rgba_skipped"].add(a)
        return m.group(0)

    text = WHITE_RGBA_RE.sub(_rgba, text)

    def _hex(m):
        if in_spans(m.start(), spans):
            stats["hex_protected"] += 1
            return m.group(0)
        key = m.group(0).lower()
        if key in HEX_MAP:
            stats["hex"] += 1
            return f"var({HEX_MAP[key]})"
        stats["hex_skipped"].add(key)
        return m.group(0)

    text = HEX_RE.sub(_hex, text)
    return text


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()

    js = open(JS_MAIN, encoding="utf-8").read()
    css = open(CSS_MAIN, encoding="utf-8").read()

    if "MpTtdLink 设计令牌" in css:
        print("⚠️  CSS 里已有令牌块，请先清理再运行（避免重复追加）")
        sys.exit(1)

    stats = {
        "rgba_text": 0, "rgba_surface": 0, "rgba_skipped": set(),
        "rgba_protected": 0, "hex": 0, "hex_skipped": set(),
        "hex_protected": 0, "protected_spans": 0,
    }
    new_js = transform(js, stats)
    new_css = transform(css, stats)
    new_css = new_css.rstrip("\n") + "\n" + build_token_css()

    print(f"受保护区间 {stats['protected_spans']} 段"
          f"（保留 hex {stats['hex_protected']} 处、白色透明度 {stats['rgba_protected']} 处）")
    print(f"hex 替换 {stats['hex']} 处；白色文字透明度 {stats['rgba_text']} 处；白色表面 {stats['rgba_surface']} 处")
    print(f"未映射 hex: {sorted(stats['hex_skipped'])}")
    print(f"未映射白色透明度: {sorted(stats['rgba_skipped'])}")

    if not args.apply:
        print("（dry-run，未写入）")
        return

    open(JS_MAIN, "w", encoding="utf-8").write(new_js)
    shutil.copyfile(JS_MAIN, JS_TWIN)
    open(CSS_MAIN, "w", encoding="utf-8").write(new_css)
    shutil.copyfile(CSS_MAIN, CSS_TWIN)
    # 项目规则 4：改完 JS 复制为 .mjs 供 node --check
    for name in (JS_MAIN, JS_TWIN):
        shutil.copyfile(name, name.replace(".js", ".mjs"))
    print("✅ 已写入 src/assets（JS/CSS 各两份保持一致，并同步 .mjs）")


if __name__ == "__main__":
    main()
