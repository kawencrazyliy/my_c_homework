import sys
from miniflp.eventstream import parse_header, iter_events

path = sys.argv[1]
want = {int(x, 0) for x in sys.argv[2].split(",")}
with open(path, "rb") as f:
    data = f.read()
iter_events.cache_clear() if hasattr(iter_events, "cache_clear") else None
print(parse_header(data))
for ev in iter_events(data):
    if ev.id in want:
        p = ev.payload
        extra = ""
        if len(p) == 1: extra = f"u8={p[0]}"
        elif len(p) == 2: extra = f"u16={int.from_bytes(p,'little')} i16={int.from_bytes(p,'little',signed=True)}"
        elif len(p) == 4:
            extra = f"u32={int.from_bytes(p,'little')} i32={int.from_bytes(p,'little',signed=True)} hex={p.hex()}"
        print(f"{ev.index:5d} @{ev.offset:7d} id={ev.id:3d} (0x{ev.id:02x}) len={len(p):4d} {extra} {p[:24].hex()}")
