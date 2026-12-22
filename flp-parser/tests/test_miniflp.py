"""Tests for miniflp.

The synthetic project is assembled byte-by-byte from the documented event
layout, so the tests run without any FL Studio file or third-party package.
Tests against the downloaded PyFLP fixture projects are skipped automatically
when ``_ref/`` is absent (it is reference-only and not needed to use miniflp).
"""

from __future__ import annotations

import json
import os
import struct
import subprocess
import sys
import tempfile
import unittest
import copy
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from miniflp import (  # noqa: E402
    FlpFormatError,
    export_midi,
    iter_events,
    parse_flp,
    parse_flp_bytes,
    parse_header,
)
from miniflp.parser import MIXER_PARAM_STRUCT, NOTE_STRUCT  # noqa: E402
from miniflp.report import render_report  # noqa: E402

ASSETS = ROOT / "_ref" / "pyflp_community-2.3.0" / "tests" / "assets"
FL20_PATH = ASSETS / "FL 20.8.4.flp"
MULTI_PATH = ASSETS / "patterns" / "multi-channel.flp"
CORRUPTED = ASSETS / "corrupted"

VERSION = "20.8.4.2576"


# ---------------------------------------------------------------------------
# FLP byte builder
# ---------------------------------------------------------------------------
def _varint(n: int) -> bytes:
    out = bytearray()
    while True:
        b = n & 0x7F
        n >>= 7
        if n:
            out.append(b | 0x80)
        else:
            out.append(b)
            return bytes(out)


def _ev(eid: int, payload: bytes = b"") -> bytes:
    """Encode one event; payload length is implied by the ID range."""
    if eid < 0x40:
        assert len(payload) == 1
        return bytes([eid]) + payload
    if eid < 0x80:
        assert len(payload) == 2
        return bytes([eid]) + payload
    if eid < 0xC0:
        assert len(payload) == 4
        return bytes([eid]) + payload
    return bytes([eid]) + _varint(len(payload)) + payload


def _text(s: str) -> bytes:
    return s.encode("utf-16-le") + b"\x00\x00"


def _rgba(r: int, g: int, b: int, a: int = 255) -> bytes:
    return bytes([r, g, b, a])


def _flp(events: list[bytes], *, fmt: int = 0, channels: int = 4, ppq: int = 96) -> bytes:
    data = b"".join(events)
    header = struct.pack("<4sIh2H", b"FLhd", 6, fmt, channels, ppq)
    chunk = struct.pack("<4sI", b"FLdt", len(data))
    return header + chunk + data


def _mixer_param(insert: int, pid: int, msg: int, slot: int = 0) -> bytes:
    location = ((insert & 0xFF) << 6) | (slot & 0x3F)
    return MIXER_PARAM_STRUCT.pack(b"\x00" * 4, pid, 0x1F, location, msg)


def _note(pos: int, flags: int, rack: int, length: int, key: int, group: int,
          release: int, midi_ch: int, pan: int, vel: int, mod_x: int = 128,
          mod_y: int = 128, fine: int = 120) -> bytes:
    return NOTE_STRUCT.pack(pos, flags, rack, length, key, group, fine, 0,
                            release, midi_ch, pan, vel, mod_x, mod_y)


def _automation(lfo: int, points: list[tuple[float, float, float]]) -> bytes:
    buf = bytearray(21)
    buf[0:4] = b"\x01\x00\x00\x00"
    struct.pack_into("<i", buf, 4, lfo)
    struct.pack_into("<I", buf, 17, len(points))
    for dx, value, tension in points:
        buf += struct.pack("<ddf", dx, value, tension) + b"\x00" * 4
    return bytes(buf)


def _insert(name: str, *, insert_idx: int, flags: int = 0x4C, latency: float = 0.0,
            color: tuple[int, int, int] | None = None, slots: dict[int, dict] | None = None,
            routing: bytes | None = None, input_idx: int = -1, output_idx: int = -1) -> bytes:
    """Build one insert block ending with Insert.Output (147)."""
    slots = slots or {}
    evs: list[bytes] = []
    if color is not None:
        evs.append(_ev(149, _rgba(*color)))
    evs.append(_ev(204, _text(name)))
    evs.append(_ev(236, struct.pack("<fII", latency, flags, 0)))
    for slot_idx in range(10):
        meta = slots.get(slot_idx)
        if meta:
            if meta.get("color") is not None:
                evs.append(_ev(128, _rgba(*meta["color"])))
            if meta.get("icon") is not None:
                # ID 155 is in the 4-byte payload range; the icon uses the low u16.
                evs.append(_ev(155, struct.pack("<H", meta["icon"]) + b"\x00\x00"))
            if meta.get("internal"):
                evs.append(_ev(201, _text(meta["internal"])))
            if meta.get("name"):
                evs.append(_ev(203, _text(meta["name"])))
            evs.append(_ev(212, struct.pack("<H", meta.get("wrapper_slot", 0))))
        marker = (meta or {}).get("raw", slot_idx)
        evs.append(_ev(98, struct.pack("<H", marker)))
    route_bytes = routing if routing is not None else bytes(127)
    assert len(route_bytes) == 127
    evs.append(_ev(235, route_bytes))
    evs.append(_ev(154, struct.pack("<i", input_idx)))
    evs.append(_ev(147, struct.pack("<i", output_idx)))
    return b"".join(evs)


def build_synthetic_project() -> bytes:
    """A small project that exercises every parser feature."""
    events: list[bytes] = []
    events.append(_ev(199, VERSION.encode("ascii") + b"\x00"))
    events.append(_ev(194, _text("Synthetic Project")))
    events.append(_ev(156, struct.pack("<I", 128000)))  # 128.000 BPM

    # MixerParams (225): enabled/mix for slots plus own params/send levels.
    params = b"".join(
        [_mixer_param(0, pid, msg, slot)
         for slot in range(10)
         for pid, msg in ((0, 1), (1, 12800))]
        + [_mixer_param(0, 192, 12800), _mixer_param(0, 193, 0)]
        + [_mixer_param(1, 0, 0, 0), _mixer_param(1, 1, 6400, 0)]
        + [
            _mixer_param(1, 192, 10000), _mixer_param(1, 193, -3200),
            _mixer_param(1, 64, 12800),   # active route -> insert 0
            _mixer_param(1, 66, 6400),    # active route -> insert 2
            _mixer_param(1, 69, 0),       # inactive route -> insert 5 (filtered)
            _mixer_param(1, 164, 777),    # send level to inactive dest 100 (kept in params)
        ]
        + [_mixer_param(2, 192, 0)]
    )
    events.append(_ev(225, params))

    # --- channels (header says 4) -----------------------------------------
    # 0: Sampler, custom display name wins over plugin name, routed to insert 2.
    events += [
        _ev(64, struct.pack("<H", 0)),
        _ev(21, b"\x00"),
        _ev(22, b"\x02"),
        _ev(0, b"\x01"),
        _ev(219, struct.pack("<iiiiii", 7000, 11000, -300, 3000, 2000, 0)),
        _ev(203, _text("SamplerPlugin")),
        _ev(201, _text("InternalSampler")),
        _ev(231, _text("My Sampler")),
        _ev(192, _text("OldName")),
        # interleaved non-channel event while channels are still incomplete: skipped
        _ev(156, struct.pack("<I", 128000)),
    ]
    # 1: Instrument, disabled, plugin name is the display name, routed to master.
    events += [
        _ev(64, struct.pack("<H", 1)),
        _ev(21, b"\x02"),
        _ev(0, b"\x00"),
        _ev(22, b"\x00"),
        _ev(229, struct.pack("<iiiii", 6400, 12500, 1, 2, 3)),
        _ev(203, _text("Synth")),
        _ev(231, b""),  # empty display name must not hide the plugin name
    ]
    # 2: Layer: never has a mixer insert even if a routing event is present.
    events += [
        _ev(64, struct.pack("<H", 2)),
        _ev(21, b"\x03"),
        _ev(22, b"\x01"),
        _ev(203, _text("Layer")),
    ]
    # 3: Automation clip with two points; lfo amount 32.
    events += [
        _ev(64, struct.pack("<H", 3)),
        _ev(21, b"\x05"),
        _ev(22, b"\x02"),
        _ev(234, _automation(32, [(8.0, 1.0, 0.0), (4.0, 0.5, -0.25)])),
        _ev(203, _text("Automation Clip")),
    ]

    # --- patterns ----------------------------------------------------------
    events += [
        _ev(65, struct.pack("<H", 1)),
        _ev(65, struct.pack("<H", 1)),  # FL writes Pattern.New twice
        _ev(193, _text("Main")),
        _ev(150, _rgba(0x11, 0x22, 0x33)),
        _ev(26, b"\x01"),
        _ev(164, struct.pack("<I", 192)),
        _ev(224, b"".join([
            _note(0, 0x08, 1, 48, 60, 0, 64, 130, 64, 100),      # rack 1, MIDI ch 2
            _note(24, 0x00, 0, 0, 64, 1, 64, 0, 64, 0),         # silent, step note
        ])),
        _ev(223, struct.pack("<IBBBBf", 48, 0, 0, 1, 0, 0.5)),
        _ev(65, struct.pack("<H", 2)),
        _ev(65, struct.pack("<H", 2)),
        _ev(193, _text("Second")),
        _ev(164, struct.pack("<I", 96)),
        _ev(224, _note(0, 0x00, 0, 24, 62, 1, 64, 130, 64, 100)),
    ]

    # --- mixer: master + 2 named inserts + 124 empty ones = 127 ------------
    events.append(_insert(
        "Master", insert_idx=0, flags=0x0C, latency=0.0, output_idx=0,
    ))
    route1 = bytearray(127)
    route1[0] = 1
    route1[2] = 1
    events.append(_insert(
        "Bus A", insert_idx=1, flags=0x204C, latency=50.0,
        color=(1, 2, 3),
        slots={0: dict(internal="Fruity Reeverb 2", name="Reverb", color=(10, 20, 30),
                       icon=7, raw=0x0100)},
        routing=bytes(route1), output_idx=-1,
    ))
    route2 = bytearray(127)
    route2[0] = 1
    events.append(_insert(
        "Drum Bus", insert_idx=2, flags=0x4C, output_idx=-1, routing=bytes(route2),
    ))
    for _ in range(124):  # inserts 3..126
        events.append(_ev(147, struct.pack("<i", -1)))

    return _flp(events, channels=4, ppq=96)


# ---------------------------------------------------------------------------
# Minimal SMF reader used only to check our exporter's output
# ---------------------------------------------------------------------------
def _read_vlq(buf: bytes, i: int) -> tuple[int, int]:
    value = 0
    for _ in range(4):
        b = buf[i]
        i += 1
        value = (value << 7) | (b & 0x7F)
        if not b & 0x80:
            return value, i
    raise AssertionError("bad VLQ")


def parse_smf(data: bytes) -> tuple[int, int, list[list[tuple[int, int, int, bytes]]]]:
    """Return (format, division, tracks of (abs_tick, kind, channel, raw))."""
    assert data[:4] == b"MThd", data[:4]
    hlen, fmt, ntrks, division = struct.unpack(">IHHH", data[4:14])
    assert hlen == 6
    assert len(data) == 14 + sum(8 + struct.unpack(">I", data[p + 4:p + 8])[0]
                                 for p in _track_offsets(data, ntrks))
    pos = 14
    tracks = []
    for _ in range(ntrks):
        assert data[pos:pos + 4] == b"MTrk"
        length = struct.unpack(">I", data[pos + 4:pos + 8])[0]
        body = data[pos + 8:pos + 8 + length]
        pos += 8 + length
        i = 0
        tick = 0
        running: int | None = None
        out: list[tuple[int, int, int, bytes]] = []
        while i < len(body):
            delta, i = _read_vlq(body, i)
            tick += delta
            status = body[i]
            if status < 0x80:
                assert running is not None
                status = running
            else:
                i += 1
            if status == 0xFF:
                etype = body[i]
                i += 1
                ln, i = _read_vlq(body, i)
                out.append((tick, 0xFF, etype, body[i:i + ln]))
                i += ln
                running = None
            elif status in (0xF0, 0xF7):
                ln, i = _read_vlq(body, i)
                out.append((tick, status, 0, body[i:i + ln]))
                i += ln
                running = None
            elif status & 0xF0 in (0x80, 0x90, 0xA0, 0xB0, 0xE0):
                out.append((tick, status & 0xF0, status & 0x0F, body[i:i + 2]))
                i += 2
                running = status
            elif status & 0xF0 in (0xC0, 0xD0):
                out.append((tick, status & 0xF0, status & 0x0F, body[i:i + 1]))
                i += 1
                running = status
            else:
                raise AssertionError(f"unexpected status 0x{status:02X}")
        assert i == len(body)
        tracks.append(out)
    assert pos == len(data)
    return fmt, division, tracks


def _track_offsets(data: bytes, ntrks: int) -> list[int]:
    offsets = []
    pos = 14
    for _ in range(ntrks):
        assert data[pos:pos + 4] == b"MTrk"
        offsets.append(pos)
        pos += 8 + struct.unpack(">I", data[pos + 4:pos + 8])[0]
    return offsets


def note_events(track: list[tuple[int, int, int, bytes]]) -> list[tuple[int, int, int, int, int]]:
    """Pair note-on/off into (start, duration, channel, key, velocity)."""
    active: dict[tuple[int, int], list[tuple[int, int]]] = {}
    done = []
    for tick, kind, ch, raw in track:
        if kind == 0x90 and raw[1] > 0:
            active.setdefault((ch, raw[0]), []).append((tick, raw[1]))
        elif kind == 0x80 or (kind == 0x90 and raw[1] == 0):
            starts = active.get((ch, raw[0]))
            assert starts, f"note off without note on at tick {tick}"
            start, velocity = starts.pop(0)
            done.append((start, tick - start, ch, raw[0], velocity))
    assert not any(active.values()), f"unterminated notes: {active}"
    return done


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------
class HeaderAndEventStreamTests(unittest.TestCase):
    def test_header_fields(self) -> None:
        data = build_synthetic_project()
        h = parse_header(data)
        self.assertEqual(h.format, 0)
        self.assertEqual(h.channel_count, 4)
        self.assertEqual(h.ppq, 96)
        self.assertEqual(h.data_size, len(data) - 22)
        self.assertEqual(h.magic, b"FLhd")
        self.assertEqual(h.data_magic, b"FLdt")

    def test_header_errors(self) -> None:
        good = build_synthetic_project()
        cases = {
            "too short": b"FLhd",
            "bad header magic": b"XXXX" + good[4:],
            "header size": good[:4] + struct.pack("<I", 7) + good[8:],
            "format": good[:8] + struct.pack("<h", 2) + good[10:],
            "ppq": good[:12] + struct.pack("<H", 0) + good[14:],
            "data magic": good[:14] + b"ZZZZ" + good[18:],
            "data size": good[:-1],
        }
        for label, data in cases.items():
            with self.subTest(label):
                with self.assertRaises(FlpFormatError):
                    parse_header(data)

    def test_event_encoding_and_varint(self) -> None:
        # All four size ranges plus an extended ID (0xAC escape) and a long payload.
        text = "x" * 200
        stream = (
            _ev(3, b"\x2a")                                     # 1-byte payload
            + _ev(64, struct.pack("<H", 7))                     # 2-byte payload
            + _ev(156, struct.pack("<I", 123000))               # 4-byte payload
            + _ev(203, _text(text))                             # varint length
            + b"\xac" + struct.pack("<I", 0x80000001) + b"\x01\x02\x03\x04"  # extended, 4 bytes
        )
        events = list(iter_events(stream, start=0))
        self.assertEqual([e.id for e in events], [3, 64, 156, 203, 0x80000001])
        self.assertEqual(events[0].payload, b"\x2a")
        self.assertEqual(events[1].payload, struct.pack("<H", 7))
        self.assertEqual(events[2].payload, struct.pack("<I", 123000))
        self.assertEqual(events[3].payload, _text(text))
        self.assertTrue(events[4].extended)
        self.assertEqual(events[4].payload, b"\x01\x02\x03\x04")
        self.assertEqual([e.index for e in events], [0, 1, 2, 3, 4])
        # offsets are the first byte of each event header
        self.assertEqual(events[0].offset, 0)
        self.assertEqual(events[1].offset, 2)
        self.assertEqual(events[2].offset, 5)
        self.assertEqual(events[3].offset, 10)

    def test_event_overrun_raises(self) -> None:
        bad = _ev(203, _text("hello"))[:-3]
        with self.assertRaises(FlpFormatError):
            list(iter_events(bad, start=0))
        bad_varint = b"\xe0\xff\xff\xff\xff\xff\x00"
        with self.assertRaises(FlpFormatError):
            list(iter_events(bad_varint, start=0))

    def test_data_size_must_match_file(self) -> None:
        good = build_synthetic_project()
        padded = good + b"\x00"
        with self.assertRaises(FlpFormatError):
            parse_header(padded)
        with self.assertRaises(FlpFormatError):
            parse_flp_bytes(good[:-5])


class SyntheticProjectTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.data = build_synthetic_project()
        cls.project = parse_flp_bytes(cls.data)

    def test_meta(self) -> None:
        p = self.project
        self.assertEqual(p.version, VERSION)
        self.assertEqual(p.title, "Synthetic Project")
        self.assertEqual(p.tempo, 128.0)
        self.assertEqual(p.event_count, len(p.raw_events))
        self.assertEqual(p.warnings, [])
        self.assertEqual(len(p.inserts), 127)

    def test_channels(self) -> None:
        chans = self.project.channels
        self.assertEqual([c.iid for c in chans], [0, 1, 2, 3])
        c0, c1, c2, c3 = chans
        self.assertEqual((c0.type, c0.type_name), (0, "Sampler"))
        self.assertEqual(c0.name, "My Sampler")           # display name wins
        self.assertEqual(c0.plugin_name, "SamplerPlugin")
        self.assertEqual(c0.internal_name, "InternalSampler")
        self.assertEqual(c0.legacy_name, "OldName")
        self.assertEqual((c0.insert, c0.enabled), (2, True))
        self.assertEqual((c0.volume, c0.pan, c0.pitch_shift), (11000, 7000, -300))
        self.assertEqual((c1.type, c1.name, c1.insert, c1.enabled), (2, "Synth", 0, False))
        self.assertEqual((c1.volume, c1.pan), (12500, 6400))
        self.assertIsNone(c2.insert)                      # layers are unrouted
        self.assertEqual(c2.type_name, "Layer")
        self.assertIsNone(c3.insert)                      # automation clips too
        self.assertEqual(c3.type_name, "Automation")
        self.assertEqual(c3.lfo_amount, 32)
        self.assertEqual([(pt.position, pt.value, pt.tension) for pt in c3.automation],
                         [(8.0, 1.0, 0.0), (12.0, 0.5, -0.25)])

    def test_patterns(self) -> None:
        pats = self.project.patterns
        self.assertEqual([p.iid for p in pats], [1, 2])
        p1, p2 = pats
        self.assertEqual((p1.name, p1.color, p1.length, p1.looped),
                         ("Main", "#112233ff", 192, True))
        self.assertEqual(len(p1.notes), 2)
        a, b = p1.notes
        self.assertEqual((a.position, a.length, a.key, a.rack_channel, a.velocity,
                          a.midi_channel, a.slide, a.key_name),
                         (0, 48, 60, 1, 100, 130, True, "C5"))
        self.assertEqual((a.fine_pitch, a.release, a.pan, a.group, a.flags),
                         (120, 64, 64, 0, 0x08))
        self.assertEqual((b.position, b.length, b.key, b.rack_channel, b.velocity,
                          b.midi_channel, b.slide), (24, 0, 64, 0, 0, 0, False))
        self.assertEqual(b.key_name, "E5")
        self.assertEqual(len(p1.controllers), 1)
        ctl = p1.controllers[0]
        self.assertEqual((ctl.position, ctl.channel, ctl.flags), (48, 1, 0))
        self.assertAlmostEqual(ctl.value, 0.5, places=6)
        self.assertEqual((p2.name, p2.length, p2.looped, p2.color),
                         ("Second", 96, False, None))
        self.assertEqual(len(p2.notes), 1)
        self.assertEqual((p2.notes[0].key, p2.notes[0].length, p2.notes[0].rack_channel,
                          p2.notes[0].velocity), (62, 24, 0, 100))

    def test_mixer_params_slots_routing(self) -> None:
        ins = self.project.inserts
        master, bus, drum = ins[0], ins[1], ins[2]
        self.assertEqual((master.name, master.output, master.input, master.flags),
                         ("Master", 0, -1, 0x0C))
        self.assertEqual(master.routes, [])
        self.assertEqual(master.sends, {})
        self.assertEqual(len(master.slots), 10)
        self.assertTrue(all(s.enabled and s.mix == 12800 for s in master.slots))
        self.assertEqual((master.params[192], master.params[193]), (12800, 0))

        self.assertEqual((bus.name, bus.color, bus.output, bus.input),
                         ("Bus A", "#010203ff", -1, -1))
        self.assertEqual(bus.flags, 0x204C)
        self.assertEqual(bus.routes, [0, 2])
        self.assertEqual(bus.sends, {0: 12800, 2: 6400})
        self.assertEqual(bus.params[69], 0)               # inactive route level kept in params
        self.assertEqual(bus.params[164], 777)
        self.assertEqual(bus.params[193], -3200)
        self.assertEqual(len(bus.slots), 10)
        s0 = bus.slots[0]
        self.assertEqual((s0.index, s0.internal_name, s0.name, s0.color, s0.icon,
                          s0.enabled, s0.mix),
                         (0, "Fruity Reeverb 2", "Reverb", "#0a141eff", 7, False, 6400))
        self.assertEqual(bus.slots[1].index, 1)
        self.assertIsNone(bus.slots[1].name)
        self.assertIsNone(bus.slots[1].enabled)            # no MixerParams record for this slot
        self.assertEqual([s.index for s in bus.slots], list(range(10)))

        self.assertEqual((drum.name, drum.routes, drum.sends, drum.params), ("Drum Bus", [0], {0: None}, {192: 0}))
        # empty inserts closing with a bare Output event
        for i in range(3, 127):
            self.assertEqual(ins[i].index, i)
            self.assertIsNone(ins[i].name)
            self.assertEqual(ins[i].output, -1)
            self.assertEqual(ins[i].routes, [])
            self.assertEqual(ins[i].slots, [])

    def test_routing_ignores_inactive_send_levels(self) -> None:
        # Active routes are exactly the non-zero flags of event 235; level
        # parameters of unflagged destinations never leak into sends.
        bus = self.project.inserts[1]
        self.assertEqual(set(bus.sends), {0, 2})
        self.assertNotIn(5, bus.sends)
        self.assertNotIn(100, bus.sends)

    def test_json_dump(self) -> None:
        d = self.project.to_dict()
        self.assertEqual(d["header"]["ppq"], 96)
        self.assertEqual(d["mixer"][1]["sends"], {"0": 12800, "2": 6400})
        self.assertEqual(d["mixer"][1]["output"], -1)
        text = json.dumps(d, ensure_ascii=False)
        self.assertIn("My Sampler", text)
        raw = self.project.to_dict(include_raw=True)
        self.assertEqual(len(raw["raw_events"]), self.project.event_count)
        self.assertNotIn("raw_events", d)


class MidiExportTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.project = parse_flp_bytes(build_synthetic_project())

    def test_sequence_export(self) -> None:
        result = export_midi(self.project, layout="sequence")
        self.assertEqual((result.tracks, result.note_tracks, result.notes_exported,
                          result.skipped_silent, result.skipped_out_of_range),
                         (3, 2, 2, 1, 0))
        self.assertEqual(result.warnings, ["skipped 1 silent note(s) with velocity 0"])
        fmt, division, tracks = parse_smf(result.data)
        self.assertEqual((fmt, division, len(tracks)), (1, 96, 3))

        # tempo track
        meta_names = [raw.decode("utf-8") for tick, kind, ch, raw in tracks[0] if kind == 0xFF and ch == 0x03]
        self.assertEqual(meta_names, ["miniflp tempo"])
        tempos = [int.from_bytes(raw[:3], "big") for _, kind, ch, raw in tracks[0]
                  if kind == 0xFF and ch == 0x51]
        self.assertEqual(tempos, [468750])  # 128 BPM
        self.assertEqual([(kind, ch) for _, kind, ch, _ in tracks[0]],
                         [(0xFF, 0x03), (0xFF, 0x51), (0xFF, 0x2F)])

        # track order follows channel IID; names combine IID and channel name
        names = [[raw.decode("utf-8") for _, kind, ch, raw in t if kind == 0xFF and ch == 0x03][0]
                 for t in tracks[1:]]
        self.assertEqual(names, ["0: My Sampler", "1: Synth"])

        # Pattern 1 occupies ticks 0..192, pattern 2 starts at 192.
        # Note A (rack 1, len 48, MIDI channel 2) -> track 2 at tick 0.
        # Note C (rack 0, len 24, MIDI channel 2) -> track 1 at tick 192.
        self.assertEqual([(s, d, ch, k) for s, d, ch, k, _ in note_events(tracks[2])],
                         [(0, 48, 2, 60)])
        self.assertEqual([(s, d, ch, k) for s, d, ch, k, _ in note_events(tracks[1])],
                         [(192, 24, 2, 62)])
        self.assertEqual(note_events(tracks[2])[0][4], 100)
        self.assertEqual(note_events(tracks[1])[0][4], 100)
        # velocities are 7-bit and key is unchanged
        ons = [(tick, raw) for tick, kind, ch, raw in tracks[2] if kind == 0x90]
        self.assertEqual(ons, [(0, bytes([60, 100]))])

    def test_overlay_export(self) -> None:
        result = export_midi(self.project, layout="overlay")
        _, _, tracks = parse_smf(result.data)
        self.assertEqual([s for s, *_ in note_events(tracks[2])], [0])
        self.assertEqual([s for s, *_ in note_events(tracks[1])], [0])

    def test_invalid_layout(self) -> None:
        with self.assertRaises(ValueError):
            export_midi(self.project, layout="nope")

    def test_fallback_tempo_and_empty_project(self) -> None:
        events = [
            _ev(199, VERSION.encode("ascii") + b"\x00"),
            _ev(64, struct.pack("<H", 0)),
            _ev(21, b"\x00"),
        ] + [_ev(147, struct.pack("<i", -1))] * 127
        project = parse_flp_bytes(_flp(events, channels=1, ppq=96))
        result = export_midi(project)
        _, division, tracks = parse_smf(result.data)
        self.assertEqual((division, len(tracks), result.note_tracks, result.notes_exported),
                         (96, 1, 0, 0))
        tempos = [int.from_bytes(raw[:3], "big") for _, kind, ch, raw in tracks[0]
                  if kind == 0xFF and ch == 0x51]
        self.assertEqual(tempos, [500000])
        self.assertTrue(any("tempo" in w for w in result.warnings))


class CliTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.tmp = tempfile.TemporaryDirectory()
        cls.dir = Path(cls.tmp.name)
        cls.flp_path = cls.dir / "synthetic.flp"
        cls.flp_path.write_bytes(build_synthetic_project())

    @classmethod
    def tearDownClass(cls) -> None:
        cls.tmp.cleanup()

    def run_cli(self, *args: str) -> subprocess.CompletedProcess[str]:
        env = os.environ.copy()
        env["PYTHONPATH"] = str(ROOT) + os.pathsep + env.get("PYTHONPATH", "")
        return subprocess.run(
            [sys.executable, "-m", "miniflp", *args],
            cwd=str(ROOT), env=env, capture_output=True, text=True,
            encoding="utf-8", errors="replace", timeout=60,
        )

    def test_info_and_json(self) -> None:
        r = self.run_cli("info", str(self.flp_path))
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("Synthetic Project", r.stdout)
        self.assertIn("My Sampler", r.stdout)
        self.assertIn("Automation clips", r.stdout)
        self.assertIn("Bus A -> 0=12800, 2=6400", r.stdout)
        r = self.run_cli("info", "--json", str(self.flp_path))
        self.assertEqual(r.returncode, 0, r.stderr)
        data = json.loads(r.stdout)
        self.assertEqual(data["mixer"][1]["routes"], [0, 2])

    def test_events_filter(self) -> None:
        r = self.run_cli("events", str(self.flp_path), "--id", "65", "--limit", "1")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("id=65", r.stdout)
        self.assertIn("# shown 1 event(s)", r.stdout)
        self.assertEqual(r.stdout.count("id=65"), 1)

    def test_dump_to_file_and_utf8(self) -> None:
        out = self.dir / "dump.json"
        r = self.run_cli("dump", str(self.flp_path), "-o", str(out))
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertTrue(out.exists())
        text = out.read_text(encoding="utf-8")
        self.assertIn("Synthetic Project", text)  # UTF-8, not escaped ASCII
        self.assertEqual(json.loads(text)["title"], "Synthetic Project")

    def test_midi_command(self) -> None:
        out = self.dir / "out.mid"
        r = self.run_cli("midi", str(self.flp_path), "-o", str(out))
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("Wrote", r.stdout)
        self.assertIn("2 note(s)", r.stdout)
        fmt, division, tracks = parse_smf(out.read_bytes())
        self.assertEqual((fmt, division, len(tracks)), (1, 96, 3))

    def test_corrupted_input_returns_error(self) -> None:
        bad = self.dir / "bad.flp"
        bad.write_bytes(b"not an flp file at all")
        r = self.run_cli("info", str(bad))
        self.assertEqual(r.returncode, 1)
        self.assertIn("error:", r.stderr)
        r = self.run_cli("info", str(self.dir / "missing.flp"))
        self.assertEqual(r.returncode, 1)
        self.assertIn("error:", r.stderr)

    def test_report_command(self) -> None:
        out = self.dir / "report.html"
        r = self.run_cli("report", str(self.flp_path), "-o", str(out))
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("Wrote", r.stdout)
        text = out.read_text(encoding="utf-8")
        self.assertTrue(text.startswith("<!DOCTYPE html>"))
        self.assertIn("Synthetic Project", text)
        self.assertNotIn("<script", text.lower())


class ReportTests(unittest.TestCase):
    def setUp(self) -> None:
        self.p = parse_flp_bytes(build_synthetic_project())
        self.html = render_report(self.p, source="synthetic.flp")

    def test_report_is_self_contained(self) -> None:
        self.assertTrue(self.html.startswith("<!DOCTYPE html>"))
        self.assertIn('lang="zh-CN"', self.html)
        self.assertIn("Synthetic Project", self.html)
        self.assertIn("My Sampler", self.html)
        self.assertIn("Automation Clip", self.html)
        self.assertIn("Bus A", self.html)
        self.assertIn("Fruity Reeverb 2", self.html)
        self.assertNotIn("<script", self.html.lower())
        self.assertNotIn("http://", self.html)
        self.assertNotIn("https://", self.html)
        self.assertEqual(self.html.count('<svg class="roll"'), 2)
        self.assertEqual(self.html.count('<svg class="curve"'), 1)
        self.assertEqual(self.html.count('<svg class="matrix"'), 1)

    def test_report_escapes_untrusted_text(self) -> None:
        p = copy.deepcopy(self.p)
        p.title = '<script>alert("x")</script> & friends'
        p.channels[0].name = "<b>bad</b>"
        p.patterns[0].name = '"><img src=x onerror=alert(1)>'
        p.inserts[1].name = "<svg onload=alert(1)>"
        html_text = render_report(p, source="<file>.flp")
        self.assertIn("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; friends", html_text)
        self.assertIn("&lt;b&gt;bad&lt;/b&gt;", html_text)
        self.assertIn("&lt;svg onload=alert(1)&gt;", html_text)
        self.assertNotIn("<script>alert", html_text)
        self.assertNotIn("<b>bad</b>", html_text)
        self.assertNotIn("<svg onload", html_text)

    def test_routing_matrix_only_has_active_routes(self) -> None:
        # Synthetic routes: [1] -> 0,2 ; [2] -> 0. Dest 5/100 exist only as
        # inactive level parameters and must not become columns.
        self.assertIn("→ 0", self.html)
        self.assertIn("→ 2", self.html)
        self.assertNotIn("→ 5", self.html)
        self.assertNotIn("→ 100", self.html)
        self.assertIn("默认", self.html)

    def test_empty_project_renders_without_crash(self) -> None:
        minimal = _flp([_ev(199, VERSION.encode("ascii") + b"\x00")], channels=0, ppq=96)
        p = parse_flp_bytes(minimal)
        html_text = render_report(p)
        self.assertIn("没有带音符的 Pattern", html_text)
        self.assertIn("没有激活的发送路由", html_text)
        self.assertIn("没有自动化 clip", html_text)

    def test_untitled_report_falls_back_to_source_basename(self) -> None:
        p = copy.deepcopy(self.p)
        p.title = ""
        html_text = render_report(p, source=r"C:\Users\someone\Desktop\编曲\cyrene.flp")
        self.assertIn("<title>miniflp report — cyrene.flp</title>", html_text)
        self.assertIn("<h1>cyrene.flp</h1>", html_text)
        self.assertIn(r"Desktop\编曲\cyrene.flp", html_text)


@unittest.skipUnless(FL20_PATH.exists(), "PyFLP reference assets are not present")
class RealAssetTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.p = parse_flp(FL20_PATH)

    def test_header_and_meta(self) -> None:
        p = self.p
        self.assertEqual((p.header.format, p.header.channel_count, p.header.ppq),
                         (0, 19, 96))
        self.assertEqual(p.version, "20.8.4.2576")
        self.assertEqual(p.title, "PyFLP Test FLP")
        self.assertAlmostEqual(p.tempo, 69.42, places=6)
        self.assertEqual(p.warnings, [])
        self.assertEqual(len(p.inserts), 127)
        self.assertEqual(sum(len(x.notes) for x in p.patterns), 48)

    def test_channels(self) -> None:
        chans = self.p.channels
        self.assertEqual(len(chans), 19)
        self.assertEqual(chans[0].name, "BooBass")
        self.assertEqual((chans[0].type, chans[0].insert), (2, 0))
        self.assertEqual((chans[2].name, chans[2].insert), ("Layer", None))
        self.assertEqual((chans[5].name, chans[5].insert, chans[5].lfo_amount),
                         ("Automation Clip", None, 64))
        self.assertEqual((chans[12].volume, chans[13].volume), (0, 12800))
        self.assertEqual((chans[14].pan, chans[15].pan), (0, 12800))
        self.assertEqual(chans[16].enabled, False)
        self.assertEqual(chans[16].name, "Disabled")
        self.assertEqual(chans[18].name, "Zipped")
        self.assertEqual(chans[18].insert, 0)
        self.assertEqual([(pt.position, pt.value) for pt in chans[5].automation],
                         [(0.0, 1.0), (8.0, 1.0), (8.0, 0.0),
                          (16.000000953674316, 0.0)])

    def test_patterns(self) -> None:
        pats = {x.iid: x for x in self.p.patterns}
        self.assertEqual(sorted(pats), [1, 2, 3, 4, 5])
        midi = pats[3]
        self.assertEqual((midi.name, len(midi.notes)), ("MIDI", 48))
        self.assertEqual((pats[4].name, pats[4].length), ("Timemarkers", 1824))
        self.assertEqual([n.key for n in midi.notes][:4], [60, 60, 60, 60])
        self.assertEqual(set(n.rack_channel for n in midi.notes), set(range(1, 13)))
        self.assertEqual(sum(n.length == 0 for n in midi.notes), 44)
        self.assertEqual({n.velocity for n in midi.notes}, {0, 100, 128})

    def test_mixer(self) -> None:
        ins = self.p.inserts
        self.assertEqual(ins[0].name, "Master")
        self.assertEqual(ins[0].routes, [])
        self.assertEqual([i.name for i in ins[1:5]],
                         ["Audio track", "Instrument track", "Colored", "Zero Volume"])
        self.assertEqual(ins[5].name, "No routes")
        self.assertEqual(ins[5].routes, [])
        self.assertEqual(ins[1].routes, [0, 100, 101, 102, 103])
        self.assertEqual(ins[1].sends, {0: None, 100: 0, 101: 0, 102: 0, 103: 0})
        self.assertEqual(ins[100].routes, [0])
        self.assertEqual(ins[126].routes, [])
        self.assertEqual([i.output for i in ins[:2]], [0, -1])
        s0 = ins[19].slots[0]
        self.assertEqual((s0.name, s0.internal_name), (None, "Fruity Balance"))
        self.assertEqual(ins[19].slots[1].internal_name, "Fruity Fast Dist")
        self.assertEqual(ins[19].slots[2].internal_name, "Fruity Send")
        self.assertEqual(ins[19].slots[3].internal_name, "Fruity Soft Clipper")
        self.assertEqual(ins[19].slots[4].internal_name, "Fruity Stereo Enhancer")
        self.assertEqual(ins[19].slots[5].internal_name, "Soundgoodizer")
        self.assertEqual((ins[19].slots[6].name, ins[19].slots[6].internal_name),
                         ("OTT (failed to load)", "Fruity Wrapper"))
        self.assertEqual([(s.internal_name, s.name) for s in ins[18].slots if s.name],
                         [("Fruity NoteBook 2", "IGNORE\u2006ME")])
        self.assertEqual(ins[19].slots[0].index, 0)
        self.assertEqual((ins[20].slots[1].name, ins[20].slots[1].internal_name),
                         ("Iconified", "Fruity NoteBook 2"))

    def test_midi_export(self) -> None:
        result = export_midi(self.p)
        self.assertEqual((result.tracks, result.note_tracks, result.notes_exported,
                          result.skipped_silent, result.skipped_out_of_range),
                         (13, 12, 46, 2, 0))
        _, _, tracks = parse_smf(result.data)
        self.assertEqual(len(tracks), 13)
        for track in tracks[1:]:
            notes = note_events(track)
            self.assertTrue(notes)
            for _, dur, _, _, _ in notes:
                self.assertGreater(dur, 0)

    def test_midi_pattern_filter(self) -> None:
        all_result = export_midi(self.p)
        def exportable(pat):
            return sum(1 for n in pat.notes if n.velocity > 0 and n.key <= 127)

        whole = sum(exportable(pat) for pat in self.p.patterns)
        self.assertEqual(all_result.notes_exported, whole)
        for pat in self.p.patterns:
            result = export_midi(self.p, layout="overlay", pattern_ids=[pat.iid])
            self.assertEqual(result.notes_exported, exportable(pat))
            self.assertEqual(result.skipped_silent + result.skipped_out_of_range,
                             len(pat.notes) - exportable(pat))
        missing = export_midi(self.p, pattern_ids=[self.p.patterns[0].iid, 999])
        self.assertTrue(any("999" in w for w in missing.warnings))
        with self.assertRaises(ValueError):
            export_midi(self.p, pattern_ids=[999])

    @unittest.skipUnless(MULTI_PATH.exists(), "multi-channel fixture is not present")
    def test_multi_channel_fixture(self) -> None:
        p = parse_flp(MULTI_PATH)
        self.assertEqual((p.header.channel_count, p.header.ppq, p.tempo),
                         (2, 96, 140.0))
        self.assertEqual(p.channels[0].name, None)
        self.assertEqual(len(p.patterns), 1)
        pat = p.patterns[0]
        self.assertIsNone(pat.length)
        self.assertEqual([(n.rack_channel, n.key, n.velocity, n.length, n.position)
                          for n in pat.notes],
                         [(1, 60, 100, 384, 0), (0, 60, 100, 384, 0)])
        res = export_midi(p)
        self.assertEqual((res.tracks, res.note_tracks, res.notes_exported), (3, 2, 2))
        _, _, tracks = parse_smf(res.data)
        self.assertEqual([note_events(t) for t in tracks[1:]],
                         [[(0, 384, 0, 60, 100)], [(0, 384, 0, 60, 100)]])

    @unittest.skipUnless(CORRUPTED.exists(), "corrupted fixtures are not present")
    def test_corrupted_fixtures_fail_cleanly(self) -> None:
        files = sorted(CORRUPTED.glob("*.flp"))
        self.assertTrue(files)
        for path in files:
            with self.subTest(path.name):
                with self.assertRaises(FlpFormatError):
                    parse_flp(path)


if __name__ == "__main__":
    unittest.main()
