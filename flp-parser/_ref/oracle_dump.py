import sys
import pyflp

for path in sys.argv[1:]:
    p = pyflp.parse(path)
    print("==", path)
    print("version", p.version, "fmt", p.format, "ppq", p.ppq, "channels", p.channel_count, "tempo", p.tempo, "title", repr(p.title))
    print("channels:")
    for ch in p.channels:
        print("  ", ch.iid, type(ch).__name__, repr(ch.name), "insert", getattr(ch, "insert", None), "enabled", getattr(ch, "enabled", None),
              "vol", getattr(ch, "volume", None), "pan", getattr(ch, "pan", None))
    print("patterns:", len(p.patterns))
    for pat in p.patterns:
        notes = list(pat.notes)
        ctrls = list(pat.controllers)
        print("  ", pat.iid, repr(pat.name), "notes", len(notes), "ctrls", len(ctrls), "length", pat.length)
        for n in notes[:3]:
            print("      ", n.key, n.position, n.length, "ch", n.rack_channel, "vel", n.velocity)
        for c in ctrls[:2]:
            print("      ctrl", c.position, c.channel, c.value)
    inserts = list(p.mixer)
    print("mixer inserts:", len(inserts))
    for i, ins in enumerate(inserts[:8]):
        print("  ", i, repr(ins.name), "out", ins.output, "in", ins.input, "routes", list(ins.routes), "flags", ins.events.first(pyflp.mixer.InsertID.Flags).value if pyflp.mixer.InsertID.Flags in ins.events.ids else None)
        for s in ins:
            if s.internal_name or s.name:
                print("       slot", s.index, repr(s.internal_name), repr(s.name), "enabled", s.enabled, "mix", s.mix)
    for ch in p.channels:
        if type(ch).__name__ == "Automation":
            print("automation", ch.iid, repr(ch.name), [(pt.position, pt.value, pt.tension) for pt in ch][:6])
