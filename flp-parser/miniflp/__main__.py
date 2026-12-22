"""Command line interface: ``python -m miniflp <command> ...``."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from .eventstream import FlpFormatError, iter_events, parse_header
from .midi import export_midi
from .parser import Project, parse_flp
from .report import render_report


def _parse_int(text: str) -> int:
    return int(text, 0)


def _print_warnings(project: Project) -> None:
    if project.warnings:
        print("Warnings:")
        for warning in project.warnings:
            print(f"  - {warning}")


def _info(project: Project, path: Path) -> None:
    h = project.header
    note_count = sum(len(p.notes) for p in project.patterns)
    ctrl_count = sum(len(p.controllers) for p in project.patterns)
    auto_channels = [c for c in project.channels if c.automation]
    print(f"File: {path}")
    print(f"FL version: {project.version or '?'} | title: {project.title!r}")
    print(f"Format: {h.format} | PPQ: {h.ppq} | channels: {h.channel_count} | "
          f"events: {project.event_count} | data bytes: {h.data_size}")
    print(f"Tempo: {project.tempo} BPM | patterns: {len(project.patterns)} | "
          f"notes: {note_count} | controllers: {ctrl_count} | inserts: {len(project.inserts)}")
    _print_warnings(project)

    print(f"\nChannels ({len(project.channels)}):")
    print("  iid  type        insert  enabled  vol    pan    auto  name")
    for c in project.channels:
        vol = "" if c.volume is None else str(c.volume)
        pan = "" if c.pan is None else str(c.pan)
        ins = "" if c.insert is None else str(c.insert)
        print(f"  {c.iid:<4} {c.type_name:<11} {ins:<7} {str(c.enabled):<8} "
              f"{vol:<6} {pan:<6} {len(c.automation):<5} {c.name or ''}")

    print(f"\nPatterns ({len(project.patterns)}):")
    print("  iid  notes  ctrl  length  looped  name")
    for p in project.patterns:
        length = "" if p.length is None else str(p.length)
        print(f"  {p.iid:<4} {len(p.notes):<6} {len(p.controllers):<5} "
              f"{length:<7} {str(p.looped):<7} {p.name or ''}")

    if auto_channels:
        print("\nAutomation clips:")
        for c in auto_channels:
            print(f"  channel {c.iid} {c.name or ''!r}: lfo={c.lfo_amount}, "
                  f"{len(c.automation)} point(s)")
            for i, point in enumerate(c.automation):
                print(f"    {i:>2}  pos={point.position:<10.4f} "
                      f"value={point.value:<10.6f} tension={point.tension:<8.4f}")

    routed = [i for i in project.inserts if i.routes]
    print(f"\nMixer routing ({len(routed)} insert(s) with active sends):")
    for i in routed[:20]:
        sends = ", ".join(
            f"{dest}={('default' if level is None else level)}"
            for dest, level in sorted(i.sends.items())
        )
        print(f"  [{i.index}] {i.name or ''} -> {sends}")
    if len(routed) > 20:
        print(f"  ... and {len(routed) - 20} more")
    if not routed:
        print("  (none)")

    used_slots = [(i, s) for i in project.inserts for s in i.slots if s.name]
    if used_slots:
        print(f"\nNamed effect slots ({len(used_slots)}):")
        for i, s in used_slots:
            print(f"  insert {i.index} {i.name or ''!s} slot {s.index}: "
                  f"{s.name} ({s.internal_name or '?'})")


def _events_cmd(path: Path, args: argparse.Namespace) -> None:
    data = path.read_bytes()
    parse_header(data)
    matched = 0
    shown = 0
    for ev in iter_events(data, end=len(data)):
        if args.id is not None and ev.id != args.id:
            continue
        if matched < args.start:
            matched += 1
            continue
        if args.limit is not None and shown >= args.limit:
            break
        payload = ev.payload
        if ev.id in (199, 192, 193, 194, 201, 203, 204, 231, 239, 241):
            preview = repr(payload.decode("utf-16-le" if ev.id != 199 else "ascii", "replace")
                           .rstrip("\x00"))
        elif len(payload) <= 16:
            preview = payload.hex()
        else:
            preview = payload[:16].hex() + f"... ({len(payload)} bytes)"
        mark = " ext" if ev.extended else ""
        print(f"{ev.index:>6}  0x{ev.offset:06X}  id={ev.id:<4} (0x{ev.id:04X}){mark:<4}  {preview}")
        matched += 1
        shown += 1
    print(f"# shown {shown} event(s)")


def _dump_cmd(project: Project, path: Path, output: str | None, include_raw: bool) -> None:
    text = json.dumps(project.to_dict(include_raw=include_raw), ensure_ascii=False, indent=2)
    if output:
        Path(output).write_text(text + "\n", encoding="utf-8")
        print(f"Wrote {output}")
    else:
        print(text)


def _midi_cmd(project: Project, path: Path, output: str | None, layout: str,
              pattern_ids: list[int] | None) -> int:
    result = export_midi(project, layout=layout, pattern_ids=pattern_ids)
    destination = Path(output) if output else path.with_suffix(".mid")
    destination.write_bytes(result.data)
    print(f"Wrote {destination}: {result.tracks} MIDI track(s) "
          f"({result.note_tracks} with notes), {result.notes_exported} note(s), "
          f"layout={result.layout}")
    if result.skipped_silent:
        print(f"  skipped silent notes (velocity 0): {result.skipped_silent}")
    if result.skipped_out_of_range:
        print(f"  skipped notes with key > 127: {result.skipped_out_of_range}")
    for warning in result.warnings:
        print(f"  warning: {warning}")
    return 0


def _report_cmd(project: Project, path: Path, output: str | None) -> int:
    destination = Path(output) if output else path.with_suffix(".html")
    destination.write_text(render_report(project, source=str(path)), encoding="utf-8")
    print(f"Wrote {destination}")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="miniflp",
        description="Inspect FL Studio .flp projects and export notes to MIDI (stdlib only).",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_info = sub.add_parser("info", help="human-readable project summary")
    p_info.add_argument("file")
    p_info.add_argument("--json", action="store_true", help="print the dump JSON instead")

    p_events = sub.add_parser("events", help="list raw events (id, offset, payload preview)")
    p_events.add_argument("file")
    p_events.add_argument("--id", type=_parse_int, help="only events with this ID (decimal or 0x..)")
    p_events.add_argument("--start", type=int, default=0, help="skip this many matching events")
    p_events.add_argument("--limit", type=int, default=None, help="show at most N events")

    p_dump = sub.add_parser("dump", help="dump the parsed project as JSON")
    p_dump.add_argument("file")
    p_dump.add_argument("-o", "--output", help="write JSON to this file (default: stdout)")
    p_dump.add_argument("--include-raw", action="store_true", help="include every raw event as hex")

    p_midi = sub.add_parser("midi", help="export notes as a Standard MIDI File")
    p_midi.add_argument("file")
    p_midi.add_argument("-o", "--output", help="output .mid path (default: next to the input)")
    p_midi.add_argument("--layout", choices=("sequence", "overlay"), default="sequence",
                        help="sequence: patterns one after another; overlay: all at tick 0")
    p_midi.add_argument("--patterns", nargs="+", type=_parse_int, default=None, metavar="IID",
                        help="only export these Pattern IIDs (decimal or 0x..)")

    p_report = sub.add_parser(
        "report", help="write a self-contained HTML report (piano rolls, routing, automation)"
    )
    p_report.add_argument("file")
    p_report.add_argument("-o", "--output", help="output .html path (default: next to the input)")
    return parser


def main(argv: list[str] | None = None) -> int:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(errors="replace")
        except (AttributeError, ValueError):
            pass
    args = build_parser().parse_args(argv)
    path = Path(args.file)
    try:
        if args.command == "events":
            _events_cmd(path, args)
            return 0
        project = parse_flp(path)
        if args.command == "info":
            if args.json:
                _dump_cmd(project, path, None, False)
            else:
                _info(project, path)
        elif args.command == "dump":
            _dump_cmd(project, path, args.output, args.include_raw)
        elif args.command == "midi":
            return _midi_cmd(project, path, args.output, args.layout, args.patterns)
        elif args.command == "report":
            return _report_cmd(project, path, args.output)
        return 0
    except FlpFormatError as exc:
        print(f"error: invalid FLP: {exc}", file=sys.stderr)
        return 1
    except (OSError, ValueError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
