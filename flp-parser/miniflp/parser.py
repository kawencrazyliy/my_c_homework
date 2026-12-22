"""Semantic layer: turn the raw FLP event stream into notes/channels/mixer/automation.

The event IDs and struct layouts here are reverse-engineered knowledge collected
from the PyFLP project (upstream + community fork) and the community reference
at fileformats.org.  Treat every field as best-effort: FL Studio never published
a specification.
"""

from __future__ import annotations

import struct
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from .eventstream import Event, Header, iter_events, parse_header

# --------------------------------------------------------------------------
# Event IDs (decimal) -- keep names next to numbers so the table doubles as docs
# --------------------------------------------------------------------------
ID_CHANNEL_ENABLED = 0
ID_CHANNEL_TYPE = 21           # u8
ID_CHANNEL_ROUTED_TO = 22      # i8, mixer insert index; 0xFF/negative -> none
ID_CHANNEL_NEW = 64            # u16, channel IID; starts a channel block
ID_PATTERN_LOOPED = 26
ID_TEMPO_COARSE = 66
ID_PATTERN_NEW = 65            # u16, pattern IID; starts a pattern block (twice)
ID_TEMPO_FINE = 93
ID_INSERT_ICON = 95
ID_SLOT_INDEX = 98
ID_PLUGIN_COLOR = 128
ID_INSERT_OUTPUT = 147
ID_INSERT_COLOR = 149
ID_PATTERN_COLOR = 150
ID_INSERT_INPUT = 154
ID_PLUGIN_ICON = 155
ID_TEMPO = 156                 # u32, BPM * 1000
ID_PATTERN_LENGTH = 164        # u32, steps * PPQ
ID_FL_VERSION = 199            # ASCII, e.g. "20.8.4.2576"
ID_CHANNEL_LEVELS = 219        # DATA+11: pan, volume, pitch, filter cutoff/reso/type
ID_CHANNEL_LEVEL_ADJUSTS = 229 # DATA+21: pan, volume, mod_x, mod_y
ID_INSERT_NAME = 204
ID_PATTERN_NAME = 193
ID_PLUGIN_INTERNAL_NAME = 201
ID_PLUGIN_NAME = 203
ID_TITLE = 194                 # project title
ID_CONTROLLERS = 223           # DATA+15, 12-byte controller records
ID_NOTES = 224                 # DATA+16, 24-byte note records
ID_MIXER_PARAMS = 225          # DATA+17, 12-byte mixer parameter records
ID_CHANNEL_AUTOMATION = 234    # DATA+26, automation clip payload
ID_PLAYLIST_FLAGS = 169        # 0xA9, selects playlist item record size
ID_CHANNEL_NAME = 231          # TEXT+39 (newer channel name)
ID_INSERT_ROUTING = 235        # DATA+27, 1 flag byte per target insert, in insert order
ID_INSERT_FLAGS = 236          # DATA+28, 12 bytes, u32 flags at offset 4

NOTE_STRUCT = struct.Struct("<IHHIHHBBBBBBBB")
CONTROLLER_STRUCT = struct.Struct("<IBBBBf")
MIXER_PARAM_STRUCT = struct.Struct("<4sBBHi")

# 0 = inbuilt Sampler, 2 = native/plugin instrument, 3 = Layer, 4 = instrument, 5 = Automation.
# (PyFLP's enum calls 2 "Native" and 4 "Instrument"; both are handled as instruments here.)
CHANNEL_TYPES = {0: "Sampler", 2: "Instrument", 3: "Layer", 4: "Instrument", 5: "Automation"}

# Every event id that may legitimately appear inside a channel block (ChannelID,
# PluginID and DisplayGroupID namespaces from PyFLP's reverse-engineered tables).
_CHANNEL_LOCAL_IDS = {
    0, 2, 3, 15, 20, 21, 22, 32, 64, 69, 70, 71, 72, 73, 74, 75, 76, 83, 85,
    86, 89, 94, 97, 131, 132, 135, 138, 139, 140, 142, 143, 144, 145, 153,
    192, 196, 209, 215, 218, 219, 221, 228, 229, 234,
    128, 155, 201, 203, 212, 213, 231,
}


@dataclass
class Note:
    position: int
    length: int
    key: int
    rack_channel: int
    velocity: int
    pan: int
    release: int
    fine_pitch: int
    midi_channel: int
    group: int
    flags: int
    mod_x: int
    mod_y: int

    @property
    def slide(self) -> bool:
        return bool(self.flags & 0x08)

    @property
    def key_name(self) -> str:
        names = ("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")
        return f"{names[self.key % 12]}{self.key // 12}"


@dataclass
class Controller:
    position: int
    channel: int
    value: float
    flags: int


@dataclass
class Pattern:
    iid: int
    name: str | None = None
    color: str | None = None
    length: int | None = None
    looped: bool = False
    notes: list[Note] = field(default_factory=list)
    controllers: list[Controller] = field(default_factory=list)


@dataclass
class AutomationPoint:
    position: float
    value: float
    tension: float


@dataclass
class Channel:
    iid: int
    type: int = 0
    name: str | None = None
    internal_name: str | None = None
    plugin_name: str | None = None
    display_name: str | None = None
    legacy_name: str | None = None
    insert: int | None = None
    enabled: bool = True
    volume: int | None = None      # 0..12800 (default 10000); nonlinear
    pan: int | None = None         # 0..12800 (default 6400, center); linear
    pitch_shift: int | None = None # semitones * 100? raw value from Levels
    automation: list[AutomationPoint] = field(default_factory=list)
    lfo_amount: int = 0

    @property
    def type_name(self) -> str:
        return CHANNEL_TYPES.get(self.type, f"Unknown({self.type})")


@dataclass
class Slot:
    index: int
    internal_name: str | None = None
    name: str | None = None
    color: str | None = None
    icon: int | None = None
    enabled: bool | None = None
    mix: int | None = None


@dataclass
class Insert:
    index: int                  # 0 = Master, 1.. = mixer inserts as shown in FL
    name: str | None = None
    color: str | None = None
    input: int | None = None
    output: int | None = None
    flags: int = 0
    # Active send connections: destination insert -> send level (0..12800).
    # The value is None when the file omits the level parameter (FL default).
    routes: list[int] = field(default_factory=list)
    sends: dict[int, int | None] = field(default_factory=dict)
    # Every non-slot mixer parameter stored for this insert, keyed by raw ID
    # (192 volume, 193 pan, 194 stereo separation, 208..210 EQ gain, ...).
    params: dict[int, int] = field(default_factory=dict)
    slots: list[Slot] = field(default_factory=list)


@dataclass
class Project:
    header: Header
    version: str | None = None
    tempo: float | None = None
    title: str | None = None
    channels: list[Channel] = field(default_factory=list)
    patterns: list[Pattern] = field(default_factory=list)
    inserts: list[Insert] = field(default_factory=list)
    event_count: int = 0
    warnings: list[str] = field(default_factory=list)
    raw_events: list[Event] = field(default_factory=list, repr=False)

    def to_dict(self, include_raw: bool = False) -> dict[str, Any]:
        """JSON-friendly view; omits raw events by default."""
        data: dict[str, Any] = {
            "header": {
                "format": self.header.format,
                "channel_count": self.header.channel_count,
                "ppq": self.header.ppq,
                "data_size": self.header.data_size,
            },
            "version": self.version,
            "tempo": self.tempo,
            "title": self.title,
            "event_count": self.event_count,
            "warnings": self.warnings,
            "channels": [
                {
                    "iid": c.iid,
                    "type": c.type,
                    "type_name": c.type_name,
                    "name": c.name,
                    "internal_name": c.internal_name,
                    "insert": c.insert,
                    "enabled": c.enabled,
                    "volume": c.volume,
                    "pan": c.pan,
                    "pitch_shift": c.pitch_shift,
                    "lfo_amount": c.lfo_amount,
                    "automation": [
                        {"position": p.position, "value": p.value, "tension": p.tension}
                        for p in c.automation
                    ],
                }
                for c in self.channels
            ],
            "patterns": [
                {
                    "iid": p.iid,
                    "name": p.name,
                    "color": p.color,
                    "length": p.length,
                    "looped": p.looped,
                    "notes": [
                        {
                            "position": n.position,
                            "length": n.length,
                            "key": n.key,
                            "key_name": n.key_name,
                            "rack_channel": n.rack_channel,
                            "velocity": n.velocity,
                            "pan": n.pan,
                            "release": n.release,
                            "fine_pitch": n.fine_pitch,
                            "midi_channel": n.midi_channel,
                            "group": n.group,
                            "slide": n.slide,
                            "flags": n.flags,
                            "mod_x": n.mod_x,
                            "mod_y": n.mod_y,
                        }
                        for n in p.notes
                    ],
                    "controllers": [
                        {
                            "position": c.position,
                            "channel": c.channel,
                            "value": c.value,
                            "flags": c.flags,
                        }
                        for c in p.controllers
                    ],
                }
                for p in self.patterns
            ],
            "mixer": [
                {
                    "index": i.index,
                    "name": i.name,
                    "color": i.color,
                    "input": i.input,
                    "output": i.output,
                    "flags": i.flags,
                    "routes": i.routes,
                    "sends": {str(k): v for k, v in i.sends.items()},
                    "params": {str(k): v for k, v in i.params.items()},
                    "slots": [
                        {
                            "index": s.index,
                            "internal_name": s.internal_name,
                            "name": s.name,
                            "color": s.color,
                            "icon": s.icon,
                            "enabled": s.enabled,
                            "mix": s.mix,
                        }
                        for s in i.slots
                    ],
                }
                for i in self.inserts
            ],
        }
        if include_raw:
            data["raw_events"] = [
                {
                    "index": e.index,
                    "offset": e.offset,
                    "id": e.id,
                    "hex": e.payload.hex(),
                }
                for e in self.raw_events
            ]
        return data


# --------------------------------------------------------------------------
# Helpers
# --------------------------------------------------------------------------
def _u8(b: bytes) -> int:
    return b[0] if b else 0


def _u16(b: bytes) -> int:
    return int.from_bytes(b[:2], "little")


def _i16(b: bytes) -> int:
    return int.from_bytes(b[:2], "little", signed=True)


def _u32(b: bytes) -> int:
    return int.from_bytes(b[:4], "little")


def _i32(b: bytes) -> int:
    return int.from_bytes(b[:4], "little", signed=True)


def _rgba(b: bytes) -> str:
    if len(b) < 4:
        return b.hex()
    return "#" + bytes(b[:4]).hex()


def _decode_text(payload: bytes, encoding: str) -> str:
    return payload.decode(encoding, errors="replace").rstrip("\x00")


def _version_tuple(version: str | None) -> tuple[int, ...]:
    if not version:
        return ()
    try:
        return tuple(int(part) for part in version.split(".") if part.isdigit())
    except ValueError:
        return ()


def _max_inserts(version: tuple[int, ...]) -> int:
    table = [
        ((12, 9, 0), 127),
        ((9, 0, 0), 105),
        ((4, 0, 0), 64),
        ((3, 3, 0), 20),
        ((3, 0, 0), 18),
        ((2, 0, 1), 8),
        ((1, 6, 5), 5),
    ]
    for threshold, count in table:
        if version >= threshold:
            return count
    return 5


def _parse_automation(payload: bytes) -> tuple[int, list[AutomationPoint]]:
    if len(payload) < 21:
        return 0, []
    lfo_amount = _i32(payload[4:8])
    count = _u32(payload[17:21])
    points: list[AutomationPoint] = []
    pos = 0.0
    offset = 21
    for _ in range(count):
        if offset + 24 > len(payload):
            break
        delta_x, value, tension = struct.unpack_from("<ddf", payload, offset)
        offset += 24
        pos += delta_x
        points.append(AutomationPoint(pos, value, tension))
    return lfo_amount, points


# --------------------------------------------------------------------------
# Parsing passes
# --------------------------------------------------------------------------
def _decode_version(events: list[Event]) -> str | None:
    for ev in events:
        if ev.id == ID_FL_VERSION:
            return ev.payload.decode("ascii", errors="replace").rstrip("\x00")
    return None


def _group_channels(events: list[Event], enc: str, expected_count: int) -> list[Channel]:
    """Group channel events.

    Channels and patterns are interleaved in the stream, so events outside the
    channel namespace are skipped until the next ``ChannelID.New``.  Once the
    header's channel count is reached, the first non-channel event ends the
    rack: trailing mixer/playlist events must not leak into the last channel.
    """
    channels: list[Channel] = []
    cur: Channel | None = None
    for ev in events:
        eid = ev.id
        if eid == ID_CHANNEL_NEW:
            cur = Channel(iid=_u16(ev.payload))
            channels.append(cur)
            continue
        if cur is None:
            continue
        if eid not in _CHANNEL_LOCAL_IDS:
            if len(channels) >= expected_count:
                break
            continue
        if eid == ID_CHANNEL_TYPE:
            cur.type = _u8(ev.payload)
        elif eid == ID_CHANNEL_ROUTED_TO:
            val = int.from_bytes(ev.payload[:1], "little", signed=True)
            # Layers and automation clips aren't routed to a mixer insert.
            if cur.type not in (3, 5):
                cur.insert = None if val < 0 else val
        elif eid == ID_CHANNEL_ENABLED:
            cur.enabled = bool(_u8(ev.payload))
        elif eid == ID_CHANNEL_LEVELS and len(ev.payload) >= 24:
            cur.pan = _i32(ev.payload[0:4])
            cur.volume = _u32(ev.payload[4:8])
            cur.pitch_shift = _i32(ev.payload[8:12])
        elif eid == ID_CHANNEL_LEVEL_ADJUSTS and len(ev.payload) >= 20:
            if cur.volume is None:
                cur.volume = _u32(ev.payload[4:8])
            if cur.pan is None:
                cur.pan = _i32(ev.payload[0:4])
        elif eid == ID_PLUGIN_NAME:
            if cur.plugin_name is None:  # first occurrence wins
                cur.plugin_name = _decode_text(ev.payload, enc)
        elif eid == ID_CHANNEL_NAME:
            if cur.display_name is None:
                cur.display_name = _decode_text(ev.payload, enc)
        elif eid == 192:  # legacy channel name
            if cur.legacy_name is None:
                cur.legacy_name = _decode_text(ev.payload, enc)
        elif eid == ID_PLUGIN_INTERNAL_NAME:
            if cur.internal_name is None:
                cur.internal_name = _decode_text(ev.payload, enc)
        elif eid == ID_CHANNEL_AUTOMATION:
            cur.lfo_amount, cur.automation = _parse_automation(ev.payload)
    for ch in channels:
        # Display name (ChannelID 231) wins over the plugin's internal name.
        ch.name = ch.display_name or ch.plugin_name or ch.legacy_name
    return channels


def _group_patterns(events: list[Event], enc: str, warnings: list[str]) -> list[Pattern]:
    patterns: dict[int, Pattern] = {}
    cur_iid: int | None = None
    orphan_notes = 0
    for ev in events:
        eid = ev.id
        if eid == ID_PATTERN_NEW:
            cur_iid = _u16(ev.payload)
            patterns.setdefault(cur_iid, Pattern(iid=cur_iid))
            continue
        if eid == ID_NOTES:
            if cur_iid is None:
                orphan_notes += len(ev.payload) // NOTE_STRUCT.size
                continue
            pat = patterns[cur_iid]
            for off in range(0, len(ev.payload) - NOTE_STRUCT.size + 1, NOTE_STRUCT.size):
                (pos, flags, rack, length, key, group, fine, _u1, release,
                 midi_ch, pan, vel, mod_x, mod_y) = NOTE_STRUCT.unpack_from(ev.payload, off)
                pat.notes.append(Note(pos, length, key, rack, vel, pan, release, fine,
                                      midi_ch, group, flags, mod_x, mod_y))
            continue
        if eid == ID_CONTROLLERS:
            if cur_iid is None:
                continue
            pat = patterns[cur_iid]
            for off in range(0, len(ev.payload) - CONTROLLER_STRUCT.size + 1, CONTROLLER_STRUCT.size):
                pos, _u1, _u2, ch, flags, value = CONTROLLER_STRUCT.unpack_from(ev.payload, off)
                pat.controllers.append(Controller(pos, ch, value, flags))
            continue
        if cur_iid is None:
            continue
        pat = patterns[cur_iid]
        if eid == ID_PATTERN_NAME:
            pat.name = _decode_text(ev.payload, enc)
        elif eid == ID_PATTERN_COLOR:
            pat.color = _rgba(ev.payload)
        elif eid == ID_PATTERN_LENGTH:
            pat.length = _u32(ev.payload)
        elif eid == ID_PATTERN_LOOPED:
            pat.looped = bool(_u8(ev.payload))
    if orphan_notes:
        warnings.append(
            f"ignored {orphan_notes} note(s) that appeared before the first pattern header (FL 2025+ layout)"
        )
    return list(patterns.values())


def _parse_mixer_params(events: list[Event]) -> dict[int, dict[str, Any]]:
    """Index mixer-parameter records by insert: own params + per-slot params."""
    result: dict[int, dict[str, Any]] = {}
    for ev in events:
        if ev.id != ID_MIXER_PARAMS:
            continue
        payload = ev.payload
        for off in range(0, len(payload) - MIXER_PARAM_STRUCT.size + 1, MIXER_PARAM_STRUCT.size):
            _u4, pid, _u1, channel_data, msg = MIXER_PARAM_STRUCT.unpack_from(payload, off)
            insert_idx = (channel_data >> 6) & 0x7F
            slot_idx = channel_data & 0x3F
            entry = result.setdefault(insert_idx, {"own": {}, "slots": {}})
            if pid in (0, 1):  # SlotEnabled / SlotMix
                entry["slots"].setdefault(slot_idx, {})[pid] = msg
            else:
                entry["own"][pid] = msg
    return result


_MIXER_EVENT_IDS = {
    ID_INSERT_ICON, ID_INSERT_OUTPUT, ID_INSERT_COLOR, ID_INSERT_INPUT,
    ID_INSERT_NAME, ID_INSERT_ROUTING, ID_INSERT_FLAGS,
    ID_PLUGIN_COLOR, ID_PLUGIN_ICON, ID_PLUGIN_INTERNAL_NAME, ID_PLUGIN_NAME,
    212, 213,  # PluginID.Wrapper, PluginID.Data
    ID_SLOT_INDEX,
}


def _group_inserts(events: list[Event], version: tuple[int, ...], enc: str,
                   warnings: list[str]) -> list[Insert]:
    max_inserts = _max_inserts(version)
    params = _parse_mixer_params(events)

    # Insert.Output (147) *ends* an insert block (fileformats.org / FL 21 mixer
    # reference), so it belongs to the group being collected, not the next one.
    groups: list[list[Event]] = []
    current: list[Event] = []
    for ev in events:
        if ev.id not in _MIXER_EVENT_IDS:
            continue
        current.append(ev)
        if ev.id == ID_INSERT_OUTPUT:
            groups.append(current)
            current = []
            if len(groups) >= max_inserts:
                break
    if len(groups) < max_inserts and current:
        groups.append(current)

    inserts: list[Insert] = []
    for idx, group in enumerate(groups):
        if idx == 0:
            # Insert 0 (Master) has no preceding Insert.Output. Its group starts
            # at the beginning of the file, so drop everything before the first
            # insert-level event (otherwise channel-rack plugin names leak in).
            for pos, ev in enumerate(group):
                if ev.id in (ID_INSERT_NAME, ID_INSERT_FLAGS, ID_INSERT_COLOR, ID_INSERT_ICON):
                    group = group[pos:]
                    break
        ins = Insert(index=idx)
        slot_by_index: dict[int, Slot] = {}
        pending: Slot | None = None  # slot whose metadata was seen, marker not yet
        pending_dirty = False
        routing_bytes: bytes | None = None

        def open_pending() -> Slot:
            nonlocal pending, pending_dirty
            if pending is None:
                pending = Slot(index=-1)
                pending_dirty = False
            pending_dirty = True
            return pending

        for ev in group:
            eid = ev.id
            if eid == ID_INSERT_OUTPUT:
                ins.output = _i32(ev.payload)
            elif eid == ID_INSERT_INPUT:
                ins.input = _i32(ev.payload)
            elif eid == ID_INSERT_COLOR:
                ins.color = _rgba(ev.payload)
            elif eid == ID_INSERT_NAME:
                ins.name = _decode_text(ev.payload, enc)
            elif eid == ID_INSERT_FLAGS:
                ins.flags = _u32(ev.payload[4:8]) if len(ev.payload) >= 8 else 0
            elif eid == ID_INSERT_ROUTING:
                routing_bytes = ev.payload
            elif eid == ID_INSERT_ICON:
                pass  # icon index, not exposed yet
            elif eid == ID_SLOT_INDEX:
                # Each slot block is: metadata events (PluginID), then SlotID.Index.
                # Empty slots are a bare SlotID.Index marker.  First slot of a used
                # insert was observed writing 0x0100 instead of 0x0000, so keep the
                # low byte as the slot position.
                slot_idx = _u16(ev.payload) & 0xFF
                if pending is not None and pending_dirty:
                    slot = pending
                    slot.index = slot_idx
                    slot_by_index[slot_idx] = slot
                    pending = None
                    pending_dirty = False
                elif slot_idx not in slot_by_index:
                    slot_by_index[slot_idx] = Slot(index=slot_idx)
            elif eid == ID_PLUGIN_COLOR:
                open_pending().color = _rgba(ev.payload)
            elif eid == ID_PLUGIN_ICON:
                open_pending().icon = _u16(ev.payload)
            elif eid == ID_PLUGIN_INTERNAL_NAME:
                open_pending().internal_name = _decode_text(ev.payload, enc)
            elif eid == ID_PLUGIN_NAME:
                open_pending().name = _decode_text(ev.payload, enc)
            elif eid in (212, 213):
                open_pending()
        if pending is not None and pending_dirty:
            free = 0
            while free in slot_by_index:
                free += 1
            pending.index = free
            slot_by_index[free] = pending
            warnings.append(f"insert {idx}: slot metadata without index marker, assumed slot {free}")
        # Attach per-slot mixer parameters from the MixerParams event.
        pinfo = params.get(ins.index)
        if pinfo:
            for slot_idx, values in pinfo["slots"].items():
                slot = slot_by_index.get(slot_idx)
                if slot is None:
                    continue
                if 0 in values:
                    slot.enabled = bool(values[0])
                if 1 in values:
                    slot.mix = values[1]
            own = pinfo["own"]
            ins.params = dict(own)
            # Event 235 ("Insert routing") is one flag byte per target insert, in
            # insert order: non-zero means this insert sends audio to that one.
            # Send level parameters are IDs 64..191, keyed by target insert
            # (id - 64).  A parameter that was left out keeps FL's default, so the
            # level stays None.  Level records may exist for inactive routes; only
            # destinations flagged by event 235 become entries in ``sends``.
            if routing_bytes is not None:
                for dest, flag in enumerate(routing_bytes):
                    if flag:
                        level = own.get(64 + dest) if 64 + dest <= 191 else None
                        ins.sends[dest] = level
                ins.routes = sorted(ins.sends)
        ins.slots = [slot_by_index[i] for i in sorted(slot_by_index)]
        inserts.append(ins)

    if len(inserts) != max_inserts:
        warnings.append(
            f"found {len(inserts)} mixer insert groups, expected {max_inserts} for version {version}"
        )
    return inserts


# --------------------------------------------------------------------------
# Public entry points
# --------------------------------------------------------------------------
def parse_flp_bytes(data: bytes) -> Project:
    header = parse_header(data)
    events = list(iter_events(data, end=len(data)))
    warnings: list[str] = []
    version = _decode_version(events)
    ver = _version_tuple(version)
    enc = "utf-16-le" if ver >= (11, 5) else "ascii"

    tempo: float | None = None
    title: str | None = None
    for ev in events:
        if ev.id == ID_TEMPO and len(ev.payload) == 4:
            tempo = _u32(ev.payload) / 1000.0
        elif ev.id == ID_TITLE:
            title = _decode_text(ev.payload, enc)
    if tempo is None:
        coarse = next((_u16(e.payload) for e in events if e.id == ID_TEMPO_COARSE), None)
        fine = next((_u16(e.payload) for e in events if e.id == ID_TEMPO_FINE), 0)
        if coarse is not None:
            tempo = coarse + fine / 1000.0

    channels = _group_channels(events, enc, header.channel_count)
    patterns = _group_patterns(events, enc, warnings)
    inserts = _group_inserts(events, ver, enc, warnings)

    if len(channels) != header.channel_count:
        warnings.append(
            f"header says {header.channel_count} channels, parsed {len(channels)} channel blocks"
        )

    return Project(
        header=header,
        version=version,
        tempo=tempo,
        title=title,
        channels=channels,
        patterns=patterns,
        inserts=inserts,
        event_count=len(events),
        warnings=warnings,
        raw_events=events,
    )


def parse_flp(path: str | Path) -> Project:
    return parse_flp_bytes(Path(path).read_bytes())
