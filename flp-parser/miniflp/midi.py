"""Standard MIDI File (SMF type 1) exporter for parsed FLP projects.

Only the Python standard library is used.  The exporter writes:

* track 0: tempo (from FL's project tempo);
* one track per rack channel that has exportable notes, named after the channel.

Two timeline layouts are available:

* ``"sequence"`` (default): patterns are laid out one after another, each using
  ``max(pattern.length, last note end)`` ticks.  This turns a FLP made of several
  patterns into one playable linear MIDI file.
* ``"overlay"``: every pattern starts at tick 0 (useful when the patterns are
  alternative variations of the same song section).

FL stores a *pattern index*, not a playlist arrangement, in the data this reader
understands, so neither layout can reconstruct the real Song timeline.
"""

from __future__ import annotations

import struct
from dataclasses import dataclass, field
from collections.abc import Iterable

from .parser import Note, Project

DEFAULT_TEMPO_US = 500_000  # 120 BPM
_MAX_TEMPO_US = 0xFFFFFF


@dataclass
class MidiExport:
    data: bytes
    layout: str
    tracks: int                 # total SMF tracks, including the tempo track
    note_tracks: int            # tracks carrying notes
    notes_exported: int
    skipped_silent: int         # velocity == 0 in FL
    skipped_out_of_range: int   # key > 127 (FL-specific high keys)
    warnings: list[str] = field(default_factory=list)


def _vlq(value: int) -> bytes:
    """MIDI delta-time variable-length quantity (big-endian 7-bit groups)."""
    if value < 0:
        raise ValueError("negative delta time")
    out = [value & 0x7F]
    value >>= 7
    while value:
        out.append((value & 0x7F) | 0x80)
        value >>= 7
    return bytes(reversed(out))


def _meta(kind: int, payload: bytes) -> bytes:
    return bytes((0xFF, kind)) + _vlq(len(payload)) + payload


def _build_track(events: list[tuple[int, int, bytes]]) -> bytes:
    """Build one MTrk chunk from ``(tick, order, raw_event_bytes)`` tuples."""
    body = bytearray()
    last_tick = 0
    for tick, _order, raw in sorted(events, key=lambda item: (item[0], item[1])):
        body += _vlq(tick - last_tick)
        body += raw
        last_tick = tick
    body += _vlq(0) + b"\xFF\x2F\x00"  # End of Track
    return b"MTrk" + struct.pack(">I", len(body)) + bytes(body)


def _note_length(note: Note, ppq: int) -> int:
    # FL step-sequencer notes carry length 0; give them one 16th note so they
    # are still audible in a MIDI player.
    if note.length > 0:
        return note.length
    return max(1, ppq // 4)


def export_midi(
    project: Project,
    layout: str = "sequence",
    pattern_ids: Iterable[int] | None = None,
) -> MidiExport:
    """Render *project* as SMF type 1 bytes.

    ``pattern_ids`` limits the export to those Pattern IIDs (default: all).

    Notes with FL velocity 0 are silent and skipped.  FL's ``midi_channel``
    byte is a note-colour index in 0..15 unless it is 128 + MIDI channel; only
    the latter is emitted as a non-zero MIDI channel, everything else goes to
    channel 1.  Keys above 127 cannot be represented in MIDI and are skipped.
    """
    if layout not in ("sequence", "overlay"):
        raise ValueError(f"unknown MIDI layout: {layout!r}")

    ppq = project.header.ppq
    default_len = max(1, ppq // 4)
    warnings: list[str] = []
    skipped_silent = 0
    skipped_range = 0

    # Time windows: (pattern, start tick).
    windows: list[tuple[object, int]] = []
    cursor = 0
    selected = None if pattern_ids is None else set(pattern_ids)
    for pattern in project.patterns:
        if selected is not None and pattern.iid not in selected:
            continue
        span = pattern.length or 0
        for note in pattern.notes:
            end = note.position + _note_length(note, ppq)
            if end > span:
                span = end
        windows.append((pattern, 0 if layout == "overlay" else cursor))
        cursor += span
    if selected is not None:
        if not windows:
            raise ValueError(f"no patterns matched --patterns {sorted(selected)}")
        missing = selected - {pattern.iid for pattern, _ in windows}
        if missing:
            warnings.append(f"pattern id(s) not found: {sorted(missing)}")

    # rack channel IID -> list of (start, end, key, velocity, midi channel)
    by_channel: dict[int, list[tuple[int, int, int, int, int]]] = {}
    for pattern, start in windows:
        for note in pattern.notes:
            if note.velocity <= 0:
                skipped_silent += 1
                continue
            if note.key > 127:
                skipped_range += 1
                continue
            if note.midi_channel >= 128:
                midi_channel = (note.midi_channel - 128) & 0x0F
            else:
                midi_channel = 0
            velocity = min(127, note.velocity)
            begin = start + note.position
            end = begin + _note_length(note, ppq)
            by_channel.setdefault(note.rack_channel, []).append(
                (begin, end, note.key, velocity, midi_channel)
            )

    # Tempo track.
    tempo = project.tempo
    if tempo is None or tempo <= 0:
        tempo_us = DEFAULT_TEMPO_US
        if tempo is not None:
            warnings.append(f"invalid tempo {tempo!r}; using 120 BPM")
        else:
            warnings.append("project has no tempo event; using 120 BPM")
    else:
        tempo_us = int(round(60_000_000 / tempo))
        if not 1 <= tempo_us <= _MAX_TEMPO_US:
            warnings.append(f"tempo {tempo!r} BPM out of MIDI range; clamped")
            tempo_us = min(_MAX_TEMPO_US, max(1, tempo_us))
    tempo_events = [
        (0, 0, _meta(0x03, b"miniflp tempo")),
        (0, 1, _meta(0x51, tempo_us.to_bytes(3, "big"))),
    ]
    chunks = [_build_track(tempo_events)]

    channel_by_iid = {c.iid: c for c in project.channels}
    notes_exported = 0
    note_tracks = 0
    for rack in sorted(by_channel):
        notes = by_channel[rack]
        if not notes:
            continue
        ch = channel_by_iid.get(rack)
        label = f"Channel {rack}"
        if ch is not None:
            label = f"{rack}: {ch.name}" if ch.name else f"Channel {rack}"
        events: list[tuple[int, int, bytes]] = [(0, 0, _meta(0x03, label.encode("utf-8")))]
        for begin, end, key, velocity, midi_channel in notes:
            events.append((begin, 1, bytes((0x90 | midi_channel, key, velocity))))
            events.append((end, 0, bytes((0x80 | midi_channel, key, 0x40))))
        chunks.append(_build_track(events))
        notes_exported += len(notes)
        note_tracks += 1

    if skipped_silent:
        warnings.append(f"skipped {skipped_silent} silent note(s) with velocity 0")
    if skipped_range:
        warnings.append(f"skipped {skipped_range} note(s) with key > 127")

    header = b"MThd" + struct.pack(">IHHH", 6, 1, len(chunks), ppq)
    return MidiExport(
        data=header + b"".join(chunks),
        layout=layout,
        tracks=len(chunks),
        note_tracks=note_tracks,
        notes_exported=notes_exported,
        skipped_silent=skipped_silent,
        skipped_out_of_range=skipped_range,
        warnings=warnings,
    )
