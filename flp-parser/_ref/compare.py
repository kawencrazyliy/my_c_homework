"""Differential check: miniflp (stdlib) vs pyflp-community (independent impl). Run with the venv python."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import pyflp  # noqa: E402
from miniflp import parse_flp  # noqa: E402


def pyflp_view(path: str) -> dict:
    p = pyflp.parse(path)
    channels = []
    automations = {}
    for ch in p.channels:
        typ = 5 if type(ch).__name__ == "Automation" else None
        channels.append({
            "iid": ch.iid, "name": ch.name, "insert": getattr(ch, "insert", None),
            "enabled": getattr(ch, "enabled", None), "volume": getattr(ch, "volume", None),
            "pan": getattr(ch, "pan", None),
        })
        if type(ch).__name__ == "Automation":
            automations[ch.iid] = [(round(pt.position, 9), round(pt.value, 9), round(pt.tension, 9)) for pt in ch]
    patterns = []
    for pat in p.patterns:
        patterns.append({
            "iid": pat.iid, "name": pat.name, "length": pat.length,
            "notes": [
                (
                    n.position, n.length, n["key"], n.rack_channel, n.velocity, n.pan,
                    n.release, n.fine_pitch, n.midi_channel, n.group, int(n["flags"]),
                    n.mod_x, n.mod_y, bool(n.slide),
                ) for n in pat.notes
            ],
            "controllers": [(c.position, c.channel, round(c.value, 9)) for c in pat.controllers],
        })
    inserts = []
    params_event = p.mixer.events.first(pyflp.mixer.MixerID.Params)
    all_params = params_event.items_ if params_event is not None else {}
    for ins_idx, ins in enumerate(p.mixer):
        slots = []
        raw_params = all_params[ins_idx].slots if ins_idx in all_params else {}
        for s in ins:
            # Some files store the slot number with a 0x100 flag bit set
            # (e.g. 256 for slot 0); the low byte is the slot position.
            slot_index = s.index & 0xFF
            sv = raw_params.get(slot_index, {})
            enabled = sv[0]["msg"] if 0 in sv else None
            mix = sv[1]["msg"] if 1 in sv else None
            slots.append((slot_index, s.internal_name, s.name, enabled, mix))
        inserts.append({
            "name": ins.name, "input": ins.input,
            "flags": int(ins.events.first(pyflp.mixer.InsertID.Flags).value["flags"])
            if pyflp.mixer.InsertID.Flags in ins.events.ids else None,
            "slots": slots,
        })
    return {
        "version": str(p.version), "tempo": p.tempo, "title": p.title,
        "ppq": p.ppq, "format": p.format, "channel_count": p.channel_count,
        "channels": channels, "automations": automations, "patterns": patterns,
        "inserts": inserts,
    }


def miniflp_view(path: str) -> dict:
    p = parse_flp(path)
    return {
        "version": p.version, "tempo": p.tempo, "title": p.title,
        "ppq": p.header.ppq, "format": p.header.format, "channel_count": p.header.channel_count,
        "channels": [
            {"iid": c.iid, "name": c.name, "insert": c.insert, "enabled": c.enabled,
             "volume": c.volume, "pan": c.pan} for c in p.channels
        ],
        "automations": {
            c.iid: [(round(q.position, 9), round(q.value, 9), round(q.tension, 9)) for q in c.automation]
            for c in p.channels if c.type == 5
        },
        "patterns": [
            {
                "iid": pat.iid, "name": pat.name, "length": pat.length,
                "notes": [
                    (n.position, n.length, n.key, n.rack_channel, n.velocity, n.pan,
                     n.release, n.fine_pitch, n.midi_channel, n.group, n.flags,
                     n.mod_x, n.mod_y, n.slide) for n in pat.notes
                ],
                "controllers": [(c.position, c.channel, round(c.value, 9)) for c in pat.controllers],
            } for pat in p.patterns
        ],
        "inserts": [
            {"name": i.name, "input": i.input,
             "flags": i.flags, "slots": [(s.index, s.internal_name, s.name, s.enabled, s.mix) for s in i.slots]}
            for i in p.inserts
        ],
    }


def diff(a, b, path=""):
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b)):
            yield from diff(a.get(k), b.get(k), f"{path}.{k}")
    elif isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
        if len(a) != len(b):
            yield f"{path}: length {len(a)} != {len(b)}"
        for i, (x, y) in enumerate(zip(a, b)):
            yield from diff(x, y, f"{path}[{i}]")
    elif a != b:
        yield f"{path}: pyflp={a!r} miniflp={b!r}"


def main():
    ok = True
    for path in sys.argv[1:]:
        print("=====", path)
        p = parse_flp(path)
        pv, mv = pyflp_view(path), miniflp_view(path)
        problems = list(diff(pv, mv))
        # Known pyflp-community 2.3.0 slot-grouping bugs on this fixture:
        #   insert 19 ("Plugin Test"): one plugin is dropped, so slot 1..6
        #     metadata is shifted left / missing in pyflp;
        #   insert 20 ("Effect slots"): slot 1 metadata is never attached.
        # Everything else must match exactly; any new mismatch is a failure.
        def known_pyflp_issue(line: str) -> bool:
            return (line.startswith(".inserts[19].slots[")
                    or line.startswith(".inserts[20].slots[1]["))

        known = [x for x in problems if known_pyflp_issue(x)]
        unexpected = [x for x in problems if not known_pyflp_issue(x)]
        print(f"  pyflp diffs: {len(problems)} total, {len(known)} known slot-grouping "
              f"bugs, {len(unexpected)} unexpected")
        for line in unexpected[:40]:
            print("   - UNEXPECTED", line)
        for line in known[:8]:
            print("   - known pyflp bug:", line)
        if len(known) > 8:
            print(f"   - ... {len(known) - 8} more known pyflp slot-grouping diffs")
        ok &= not unexpected

        # Independent raw-byte cross checks that do NOT rely on pyflp:
        # every Insert.Output event (147) is the output of the insert at the
        # same ordinal; every Insert.Routing event (235) lists the active
        # send destinations in byte order.
        raw_outputs = [
            int.from_bytes(e.payload[:4], "little", signed=True)
            for e in p.raw_events if e.id == 147
        ]
        raw_routes = [
            [dest for dest, flag in enumerate(e.payload) if flag]
            for e in p.raw_events if e.id == 235
        ]
        checks = {
            "127 Insert.Output events": len(raw_outputs) == 127,
            "127 Insert.Routing events": len(raw_routes) == 127,
            "outputs match raw 147 events": [i.output for i in p.inserts] == raw_outputs,
            "routes match raw 235 events": [i.routes for i in p.inserts] == raw_routes,
            "sends keys match routes": all(sorted(i.sends) == i.routes for i in p.inserts),
        }
        for label, passed in checks.items():
            print(f"  [{'ok' if passed else 'FAIL'}] raw: {label}")
        ok &= all(checks.values())
        print("  notes:", sum(len(x["notes"]) for x in mv["patterns"]),
              "controllers:", sum(len(x["controllers"]) for x in mv["patterns"]),
              "channels:", len(mv["channels"]), "inserts:", len(mv["inserts"]))
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
