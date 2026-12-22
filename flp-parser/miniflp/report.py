"""Self-contained HTML report (stdlib only, inline SVG, no external assets).

``render_report(project)`` returns a single HTML document with:

* summary cards and parser warnings;
* channel table;
* one piano-roll SVG per pattern that contains notes, colored by rack channel;
* mixer routing matrix (source insert -> destination insert) + effect slots;
* one curve SVG per automation clip.

Everything is escaped; the report is generated from a :class:`Project` only.
"""

from __future__ import annotations

import html

from .parser import Insert, Pattern, Project

_PALETTE = (
    "#2563eb", "#dc2626", "#059669", "#d97706", "#7c3aed", "#0891b2",
    "#db2777", "#65a30d", "#ea580c", "#4f46e5", "#0d9488", "#be123c",
)
_BLACK_KEYS = {1, 3, 6, 8, 10}
_NOTE_NAMES = ("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")


def _esc(value: object) -> str:
    return html.escape("" if value is None else str(value), quote=True)


def _fmt_num(value: float | None, digits: int = 2) -> str:
    if value is None:
        return "—"
    if abs(float(value)) < 1e-12:
        return "0"
    if isinstance(value, int) or float(value).is_integer():
        return str(int(value))
    return f"{value:.{digits}f}".rstrip("0").rstrip(".")


def _channel_colors(project: Project) -> dict[int, str]:
    return {c.iid: _PALETTE[i % len(_PALETTE)] for i, c in enumerate(project.channels)}


def _channel_label(project: Project, iid: int) -> str:
    for channel in project.channels:
        if channel.iid == iid:
            return channel.name or f"channel {iid}"
    return f"unknown channel {iid}"


def _piano_roll(project: Project, pattern: Pattern, colors: dict[int, str]) -> str:
    notes = pattern.notes
    if not notes:
        return '<p class="empty">这个 Pattern 没有音符。</p>'

    ppq = project.header.ppq or 96
    default_len = max(1, ppq // 4)
    keys = [max(0, min(127, n.key)) for n in notes]
    lo, hi = min(keys), max(keys)
    lo = max(0, lo - 2)
    hi = min(127, hi + 2)
    if hi - lo + 1 < 24:
        missing = 24 - (hi - lo + 1)
        lo = max(0, lo - missing // 2)
        hi = min(127, lo + 23)
        lo = max(0, hi - 23)

    ends = [n.position + max(n.length, default_len) for n in notes]
    span = max(ends)
    total = max(span, pattern.length or 0, 1)

    width = 980
    left, right, top, bottom = 48, 14, 12, 26
    plot_w = width - left - right
    nkeys = hi - lo + 1
    row_h = 10.0 if nkeys <= 48 else 7.5 if nkeys <= 80 else 6.0
    plot_h = nkeys * row_h
    height = top + plot_h + bottom
    scale = plot_w / total

    def y_of(key: int) -> float:
        return top + (hi - key) * row_h

    parts: list[str] = []
    # Horizontal lanes: shade black-key rows, label each C.
    for key in range(hi, lo - 1, -1):
        y = y_of(key)
        if key % 12 in _BLACK_KEYS:
            parts.append(
                f'<rect x="{left}" y="{y:.2f}" width="{plot_w}" height="{row_h:.2f}" '
                'fill="#0f172a" fill-opacity="0.045"/>'
            )
        if key % 12 == 0:
            parts.append(
                f'<line x1="{left}" y1="{y + row_h:.2f}" x2="{width - right}" '
                f'y2="{y + row_h:.2f}" stroke="#94a3b8" stroke-width="0.8"/>'
            )
            parts.append(
                f'<text x="{left - 6}" y="{y + row_h - 1:.2f}" text-anchor="end" '
                f'class="axis">C{key // 12}</text>'
            )

    # Vertical grid: bars if they fit, otherwise beats, otherwise beat groups.
    bar = ppq * 4
    beat = ppq
    if total / bar <= 40:
        step = bar
    elif total / beat <= 80:
        step = beat
    else:
        step = beat * 4
    tick = 0
    while tick <= total:
        x = left + tick * scale
        strong = tick % bar == 0
        parts.append(
            f'<line x1="{x:.2f}" y1="{top}" x2="{x:.2f}" y2="{top + plot_h}" '
            f'stroke="#cbd5e1" stroke-width="{1 if strong else 0.5}" '
            f'stroke-dasharray="{"none" if strong else "3 3"}"/>'
        )
        if strong and total / bar <= 24:
            parts.append(
                f'<text x="{x + 3:.2f}" y="{height - 8}" class="axis">{tick // bar + 1}</text>'
            )
        tick += step

    # Notes.
    for note in notes:
        key = max(0, min(127, note.key))
        dur = note.length if note.length > 0 else default_len
        x1 = left + note.position * scale
        x2 = left + (note.position + dur) * scale
        w = max(2.0, x2 - x1)
        h = max(3.0, row_h - 1.0)
        y = y_of(key) + (row_h - h) / 2
        color = colors.get(note.rack_channel, "#64748b")
        if note.velocity == 0:
            opacity = 0.25
            stroke, dash = "#ef4444", ' stroke-dasharray="3 2"'
        else:
            opacity = 0.35 + 0.65 * min(note.velocity, 127) / 127
            stroke, dash = "#ffffff", (' stroke-dasharray="4 2"' if note.slide else "")
        tip = (
            f"{_channel_label(project, note.rack_channel)} (iid {note.rack_channel}) · "
            f"{_NOTE_NAMES[key % 12]}{key // 12} · pos {note.position} · len {note.length} · "
            f"vel {note.velocity} · pan {note.pan} · release {note.release}"
            + (" · slide" if note.slide else "")
            + (" · silent" if note.velocity == 0 else "")
        )
        parts.append(
            f'<rect class="note" x="{x1:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" '
            f'rx="1.5" fill="{color}" fill-opacity="{opacity:.2f}" stroke="{stroke}" '
            f'stroke-width="0.7"{dash}><title>{_esc(tip)}</title></rect>'
        )

    # Legend for channels used in this pattern.
    used: dict[int, int] = {}
    for note in notes:
        used[note.rack_channel] = used.get(note.rack_channel, 0) + 1
    legend = "".join(
        f'<span class="legend-item"><i style="background:{colors.get(iid, "#64748b")}"></i>'
        f'{_esc(_channel_label(project, iid))} <small>iid {iid} · {count}</small></span>'
        for iid, count in sorted(used.items())
    )

    svg = (
        f'<svg class="roll" viewBox="0 0 {width} {height}" role="img" '
        f'aria-label="Piano roll for pattern {pattern.iid}">'
        + "".join(parts)
        + "</svg>"
    )
    meta = (
        f'length {pattern.length if pattern.length else "未设置"} ticks · '
        f'{len(notes)} note(s) · scale {total} ticks'
    )
    return f'<div class="roll-wrap">{svg}</div><div class="legend">{legend}</div><p class="meta">{meta}</p>'


def _routing_svg(project: Project, active: list[Insert], dests: list[int]) -> str:
    by_index = {i.index: i for i in project.inserts}
    cell_w, cell_h = 62, 28
    label_w = 190
    top = 34
    width = label_w + len(dests) * cell_w + 14
    height = top + len(active) * cell_h + 8
    parts: list[str] = []
    for col, dest in enumerate(dests):
        x = label_w + col * cell_w + cell_w / 2
        name = (by_index[dest].name if dest in by_index and by_index[dest].name else "")[:10]
        parts.append(
            f'<text x="{x:.1f}" y="13" text-anchor="middle" class="axis">→ {dest}</text>'
        )
        if name:
            parts.append(
                f'<text x="{x:.1f}" y="26" text-anchor="middle" class="axis small">{_esc(name)}</text>'
            )
    for row, insert in enumerate(active):
        y = top + row * cell_h
        label = f"[{insert.index}] {insert.name or ''}".strip()
        parts.append(
            f'<text x="6" y="{y + 18}" class="axis">{_esc(label[:28])}</text>'
        )
        for col, dest in enumerate(dests):
            x = label_w + col * cell_w
            if dest in insert.sends:
                level = insert.sends[dest]
                fill = "#0f766e"
                text = "默认" if level is None else str(level)
                tip = (
                    f"[{insert.index}] {insert.name or ''} → [{dest}] "
                    f"{by_index.get(dest).name if dest in by_index and by_index[dest].name else ''} · "
                    + ("默认电平（文件未存该参数）" if level is None else f"原始电平 {level} (0..12800)")
                )
                parts.append(
                    f'<rect x="{x + 3}" y="{y + 3}" width="{cell_w - 6}" height="{cell_h - 6}" '
                    f'rx="4" fill="{fill}"><title>{_esc(tip)}</title></rect>'
                    f'<text x="{x + cell_w / 2:.1f}" y="{y + 18}" text-anchor="middle" '
                    f'class="celltext">{text}</text>'
                )
            else:
                parts.append(
                    f'<rect x="{x + 3}" y="{y + 3}" width="{cell_w - 6}" height="{cell_h - 6}" '
                    'rx="4" fill="#e2e8f0"/>'
                )
    return (
        f'<div class="scroll matrix-wrap"><svg class="matrix" viewBox="0 0 {width} {height}" '
        f'style="min-width:{min(width, 900)}px" role="img" aria-label="Mixer routing matrix">'
        + "".join(parts)
        + "</svg></div>"
    )


def _automation_svg(points: list, color: str) -> str:
    width, height = 520, 176
    left, right, top, bottom = 58, 18, 16, 30
    plot_w = width - left - right
    plot_h = height - top - bottom
    xs = [p.position for p in points]
    ys = [p.value for p in points]
    xmin, xmax = min(xs), max(xs)
    if xmax - xmin < 1e-9:
        xmin -= 1.0
        xmax += 1.0
    ymin, ymax = min(ys), max(ys)
    if ymax - ymin < 1e-9:
        pad = abs(ymax) * 0.1 or 1.0
        ymin -= pad
        ymax += pad
    else:
        pad = (ymax - ymin) * 0.08
        ymin -= pad
        ymax += pad

    def x_of(value: float) -> float:
        return left + (value - xmin) / (xmax - xmin) * plot_w

    def y_of(value: float) -> float:
        return top + (ymax - value) / (ymax - ymin) * plot_h

    parts: list[str] = []
    for frac in (0.0, 0.5, 1.0):
        gy = top + frac * plot_h
        val = ymax - frac * (ymax - ymin)
        parts.append(
            f'<line x1="{left}" y1="{gy:.2f}" x2="{width - right}" y2="{gy:.2f}" '
            'stroke="#e2e8f0" stroke-width="1"/>'
            f'<text x="{left - 6}" y="{gy + 4:.2f}" text-anchor="end" class="axis">'
            f"{_fmt_num(val, 3)}</text>"
        )
    coords = " ".join(f"{x_of(x):.2f},{y_of(y):.2f}" for x, y in zip(xs, ys))
    if len(points) > 1:
        area = (
            f"{left},{top + plot_h:.2f} " + coords + f" {width - right},{top + plot_h:.2f}"
        )
        parts.append(
            f'<polygon points="{area}" fill="{color}" fill-opacity="0.10"/>'
            f'<polyline points="{coords}" fill="none" stroke="{color}" stroke-width="2.2" '
            'stroke-linejoin="round" stroke-linecap="round"/>'
        )
    for index, point in enumerate(points):
        cx, cy = x_of(point.position), y_of(point.value)
        tip = (
            f"#{index} pos={point.position:g} value={point.value:g} "
            f"tension={point.tension:g}"
        )
        parts.append(
            f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="4" fill="#ffffff" stroke="{color}" '
            f'stroke-width="2.2"><title>{_esc(tip)}</title></circle>'
        )
    for frac, val in ((0.0, xmin), (0.5, (xmin + xmax) / 2), (1.0, xmax)):
        x = left + frac * plot_w
        parts.append(
            f'<text x="{x:.2f}" y="{height - 9}" text-anchor="middle" class="axis">'
            f"{_fmt_num(val, 2)}</text>"
        )
    return (
        f'<svg class="curve" viewBox="0 0 {width} {height}" role="img" '
        'aria-label="Automation curve">' + "".join(parts) + "</svg>"
    )


def render_report(project: Project, source: str = "") -> str:
    """Render *project* as one self-contained HTML document."""
    colors = _channel_colors(project)
    note_total = sum(len(p.notes) for p in project.patterns)
    controller_total = sum(len(p.controllers) for p in project.patterns)
    auto_channels = [c for c in project.channels if c.automation]
    routed = [i for i in project.inserts if i.routes]
    named_slots = [(i, s) for i in project.inserts for s in i.slots
                   if s.name or s.internal_name]
    used_channels = sum(1 for c in project.channels if c.insert is not None)

    out: list[str] = []
    fallback = source.replace("\\", "/").rsplit("/", 1)[-1] if source else ""
    title = project.title or fallback or "FL Studio project"
    out.append(
        "<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"utf-8\">\n"
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
        f"<title>miniflp report — {_esc(title)}</title>\n<style>\n{CSS}\n</style>\n</head>\n<body>\n"
    )
    out.append('<main class="page">')
    out.append(
        '<header class="hero"><div><p class="eyebrow">miniflp · .flp report</p>'
        f'<h1>{_esc(title)}</h1>'
        f'<p class="sub">{_esc(source or "（未提供源文件名）")} · FL Studio {_esc(project.version or "?")}</p>'
        "</div>"
        f'<div class="badge">PPQ {project.header.ppq}</div></header>'
    )

    cards = [
        ("Tempo", f"{_fmt_num(project.tempo)} BPM" if project.tempo is not None else "未知"),
        ("通道", str(len(project.channels))),
        ("Pattern", str(len(project.patterns))),
        ("音符", str(note_total)),
        ("控制器", str(controller_total)),
        ("Mixer Insert", str(len(project.inserts))),
        ("激活发送", str(len(routed))),
        ("自动化 Clip", str(len(auto_channels))),
    ]
    out.append('<section class="cards">')
    for label, value in cards:
        out.append(f'<div class="card"><span class="card-label">{_esc(label)}</span><strong>{_esc(value)}</strong></div>')
    out.append("</section>")

    if project.warnings:
        out.append('<section class="warnings"><h2>解析警告</h2><ul>')
        for warning in project.warnings:
            out.append(f"<li>{_esc(warning)}</li>")
        out.append("</ul></section>")

    # Channels
    out.append('<section class="panel"><h2>通道 <span class="hint">Channels</span></h2>')
    if project.channels:
        out.append('<div class="table-wrap"><table><thead><tr>'
                   "<th>IID</th><th>类型</th><th>名称</th><th>Insert</th><th>启用</th>"
                   "<th>Volume</th><th>Pan</th><th>自动化点</th></tr></thead><tbody>")
        for c in project.channels:
            insert = "—" if c.insert is None else str(c.insert)
            auto = str(len(c.automation)) if c.automation else "—"
            cls = ' class="muted"' if not c.enabled else ""
            out.append(
                f"<tr{cls}><td>{c.iid}</td><td>{_esc(c.type_name)}</td>"
                f"<td>{_esc(c.name or '（未命名）')}</td><td>{insert}</td>"
                f"<td>{'是' if c.enabled else '否'}</td>"
                f"<td>{_esc(_fmt_num(c.volume))}</td><td>{_esc(_fmt_num(c.pan))}</td>"
                f"<td>{auto}</td></tr>"
            )
        out.append("</tbody></table></div>")
        out.append('<p class="meta">Volume / Pan 为文件原始值（Volume 0..12800，Pan 6400 居中）；未做推子曲线换算。</p>')
    else:
        out.append('<p class="empty">没有解析到通道。</p>')
    out.append("</section>")

    # Piano rolls
    out.append('<section class="panel"><h2>钢琴卷帘 <span class="hint">Patterns</span></h2>')
    patterns_with_notes = [p for p in project.patterns if p.notes]
    if patterns_with_notes:
        for p in patterns_with_notes:
            out.append('<article class="pattern"><h3>')
            out.append(f'Pattern {p.iid} <span class="mono">{_esc(p.name or "（未命名）")}</span>')
            out.append(f'<span class="tag">iid {p.iid}</span></h3>')
            out.append(_piano_roll(project, p, colors))
            out.append("</article>")
    else:
        out.append('<p class="empty">没有带音符的 Pattern。</p>')
    out.append("</section>")

    # Mixer routing
    out.append('<section class="panel"><h2>混音器路由 <span class="hint">Mixer routing</span></h2>')
    if routed:
        dests = sorted({d for i in routed for d in i.routes})
        out.append(_routing_svg(project, routed, dests))
        out.append(f'<p class="meta">共 {len(routed)} 个源 Insert、{len(dests)} 个目标 Insert（矩阵可滚动）。'
                   "行 = 源 Insert，列 = 目标 Insert。只有事件 235 标记为激活的目标才出现在矩阵里；"
                   "格内为原始发送电平 0..12800，「默认」表示文件未存该目标的电平参数。</p>")
    else:
        out.append('<p class="empty">没有激活的发送路由（事件 235 全为 0）。</p>')
    if named_slots:
        out.append('<h3>具名效果器槽位</h3><div class="table-wrap"><table><thead><tr>'
                   "<th>Insert</th><th>槽位</th><th>名称</th><th>内部名</th><th>enabled</th><th>mix</th>"
                   "</tr></thead><tbody>")
        for insert, slot in named_slots:
            out.append(
                f"<tr><td>[{insert.index}] {_esc(insert.name or '')}</td><td>{slot.index}</td>"
                f"<td>{_esc(slot.name or '')}</td><td>{_esc(slot.internal_name or '')}</td>"
                f"<td>{_esc('—' if slot.enabled is None else ('是' if slot.enabled else '否'))}</td>"
                f"<td>{_esc(_fmt_num(slot.mix))}</td></tr>"
            )
        out.append("</tbody></table></div>")
    out.append("</section>")

    # Automation
    out.append('<section class="panel"><h2>自动化曲线 <span class="hint">Automation clips</span></h2>')
    if auto_channels:
        out.append('<div class="curves">')
        for c in auto_channels:
            out.append('<article class="pattern">')
            out.append(
                f'<h3>{_esc(c.name or f"Channel {c.iid}")} '
                f'<span class="tag">channel {c.iid}</span>'
                f'<span class="tag">lfo {c.lfo_amount}</span></h3>'
            )
            out.append(_automation_svg(c.automation, _PALETTE[c.iid % len(_PALETTE)]))
            out.append('<details><summary>点列表</summary><div class="table-wrap"><table>'
                       "<thead><tr><th>#</th><th>position（原始单位）</th><th>value</th><th>tension</th></tr></thead><tbody>")
            for index, point in enumerate(c.automation):
                out.append(
                    f"<tr><td>{index}</td><td>{_esc(_fmt_num(point.position, 4))}</td>"
                    f"<td>{_esc(_fmt_num(point.value, 6))}</td>"
                    f"<td>{_esc(_fmt_num(point.tension, 4))}</td></tr>"
                )
            out.append("</tbody></table></div></details></article>")
            out.append('<p class="meta">X 为文件中的原始位置单位（由 delta_x 累加），未换算为秒或拍；'
                       "Y 为自动化值原始浮点数。</p>")
        out.append("</div>")
    else:
        out.append('<p class="empty">没有自动化 clip。</p>')
    out.append("</section>")

    out.append(
        '<footer class="foot">由 miniflp 生成 · 纯静态 HTML，无外部脚本/字体/图片 · '
        f"区间数据来自逆向解析，请以 FL Studio 实际工程为准 · 共 {project.event_count} 个原始事件，"
        f"{used_channels} 个通道有混音器路由。</footer>"
    )
    out.append("</main>\n</body>\n</html>\n")
    return "\n".join(out)


CSS = """
:root {
  --bg: #f5f3ee; --panel: #ffffff; --ink: #1f2937; --muted: #64748b;
  --line: #e2e8f0; --accent: #0f766e; --warn-bg: #fff7ed; --warn-line: #fdba74;
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink);
  font-family: "Segoe UI", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
  line-height: 1.55; }
.page { max-width: 1080px; margin: 0 auto; padding: 28px 18px 48px; }
.hero { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px;
  padding: 10px 4px 18px; border-bottom: 2px solid var(--ink); }
.eyebrow { margin: 0 0 4px; font-size: 12px; letter-spacing: .12em; text-transform: uppercase;
  color: var(--accent); font-weight: 700; }
h1 { margin: 0; font-size: 30px; line-height: 1.2; overflow-wrap: anywhere; }
.sub { margin: 6px 0 0; color: var(--muted); font-size: 13px; overflow-wrap: anywhere; }
.badge { flex: none; border: 1.5px solid var(--ink); border-radius: 999px; padding: 5px 12px;
  font-size: 12px; font-weight: 700; }
.cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin: 18px 0; }
.card { background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; }
.card-label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 2px; }
.card strong { font-size: 20px; }
.warnings { background: var(--warn-bg); border: 1px solid var(--warn-line); border-radius: 10px;
  padding: 10px 16px; margin: 14px 0; font-size: 13px; }
.warnings h2 { font-size: 14px; margin: 0 0 4px; color: #9a3412; }
.warnings ul { margin: 0; padding-left: 20px; }
.panel { background: var(--panel); border: 1px solid var(--line); border-radius: 12px;
  padding: 16px 18px; margin: 16px 0; }
h2 { font-size: 17px; margin: 0 0 12px; }
h3 { font-size: 14px; margin: 14px 0 6px; display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.pattern { margin: 0 0 18px; }
.pattern:last-child { margin-bottom: 0; }
.hint { color: var(--muted); font-weight: 400; font-size: 12px; margin-left: 6px; letter-spacing: .04em; }
.tag { font-size: 11px; font-weight: 600; color: var(--accent); background: #ccfbf1;
  border-radius: 999px; padding: 1px 8px; }
.mono { font-family: Consolas, "Cascadia Mono", monospace; font-weight: 500; font-size: 13px; }
.meta { color: var(--muted); font-size: 12px; margin: 6px 0 0; }
.empty { color: var(--muted); font-size: 13px; margin: 4px 0; }
.roll-wrap { overflow-x: auto; border: 1px solid var(--line); border-radius: 8px; background: #fbfcfe; }
svg.roll { display: block; width: 100%; height: auto; min-width: 720px; }
svg.matrix { display: block; height: auto; }
svg.curve { display: block; width: 100%; max-width: 560px; height: auto; background: #fbfcfe;
  border: 1px solid var(--line); border-radius: 8px; }
.axis { font-family: Consolas, "Cascadia Mono", monospace; font-size: 10px; fill: #64748b; }
.axis.small { font-size: 9px; }
.celltext { font-family: Consolas, "Cascadia Mono", monospace; font-size: 9.5px;
  fill: #ffffff; font-weight: 700; pointer-events: none; }
.note:hover { stroke: #0f172a; stroke-width: 1.5; }
.legend { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 8px; font-size: 12px; }
.legend-item { display: inline-flex; align-items: center; gap: 5px; }
.legend-item i { width: 10px; height: 10px; border-radius: 2px; display: inline-block; }
.legend-item small { color: var(--muted); }
.table-wrap, .scroll { overflow-x: auto; }
.matrix-wrap { max-height: 640px; overflow: auto; border: 1px solid var(--line); border-radius: 8px; }
table { border-collapse: collapse; width: 100%; font-size: 12.5px; }
th, td { text-align: left; padding: 6px 9px; border-bottom: 1px solid var(--line); vertical-align: top; }
th { font-size: 11.5px; color: var(--muted); font-weight: 600; white-space: nowrap; }
tr.muted td { color: #94a3b8; }
.curves { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 0 18px; }
details { margin-top: 8px; font-size: 12px; }
summary { cursor: pointer; color: var(--accent); }
.foot { color: var(--muted); font-size: 11.5px; text-align: center; margin-top: 22px; }
@media (max-width: 720px) {
  .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  h1 { font-size: 23px; }
  .hero { flex-direction: column; align-items: flex-start; }
}
"""
