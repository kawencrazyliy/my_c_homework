"""Low-level FLP container + event-stream reader.

Only the Python standard library is used, so this runs on CPython 3.11+.
"""

from __future__ import annotations

import struct
from dataclasses import dataclass
from typing import Iterator

MAGIC_HEADER = b"FLhd"
MAGIC_DATA = b"FLdt"
HEADER_SIZE = 14          # "FLhd" + u32 size + i16 format + u16 channels + u16 ppq
CHUNK_HEADER_SIZE = 8     # "FLdt" + u32 size
EVENTS_OFFSET = 22        # 14 + 8
EXTENDED_ID_ESCAPE = 0xAC  # 172; FL 2024+ "extended ID" escape byte
_UINT32_LE = struct.Struct("<I")


class FlpFormatError(ValueError):
    """Raised when the byte stream cannot be a valid FLP."""


@dataclass(frozen=True)
class Header:
    magic: bytes
    header_size: int
    format: int
    channel_count: int
    ppq: int
    data_magic: bytes
    data_size: int


@dataclass(frozen=True)
class Event:
    index: int          # ordinal in the event stream (0-based)
    offset: int         # absolute file offset of the first byte
    id: int             # event ID (may be an extended uint32 ID)
    payload: bytes
    extended: bool = False

    def __len__(self) -> int:  # payload length, convenient in tests
        return len(self.payload)


def parse_header(data: bytes) -> Header:
    if len(data) < EVENTS_OFFSET:
        raise FlpFormatError("file too short to contain an FLP header")
    magic, header_size, fmt, n_channels, ppq = struct.unpack_from("<4sIh2H", data, 0)
    if magic != MAGIC_HEADER:
        raise FlpFormatError(f"bad header magic: {magic!r}")
    if header_size != 6:
        raise FlpFormatError(f"unexpected FLhd size: {header_size} (expected 6)")
    if fmt not in (0, 1):
        raise FlpFormatError(f"unsupported FLP format: {fmt}")
    if ppq not in (24, 48, 72, 96, 120, 144, 168, 192, 384, 768, 960):
        raise FlpFormatError(f"invalid PPQ: {ppq}")
    data_magic, data_size = struct.unpack_from("<4sI", data, HEADER_SIZE)
    if data_magic != MAGIC_DATA:
        raise FlpFormatError(f"bad data chunk magic: {data_magic!r}")
    total = len(data)
    if data_size == 0:
        raise FlpFormatError("data chunk size is zero")
    if total != data_size + EVENTS_OFFSET:
        raise FlpFormatError(
            f"data size mismatch: FLdt says {data_size}, file implies {total - EVENTS_OFFSET}"
        )
    return Header(magic, header_size, fmt, n_channels, ppq, data_magic, data_size)


def read_varint(buf: bytes, pos: int) -> tuple[int, int]:
    """Read an unsigned LEB128 integer (low 7 bits first) used for lengths."""
    value = 0
    shift = 0
    for _ in range(5):  # lengths in practice are far below 2**35
        if pos >= len(buf):
            raise FlpFormatError("truncated varint at end of file")
        byte = buf[pos]
        pos += 1
        value |= (byte & 0x7F) << shift
        if not (byte & 0x80):
            return value, pos
        shift += 7
    raise FlpFormatError("varint longer than 5 bytes")


def iter_events(data: bytes, start: int = EVENTS_OFFSET, end: int | None = None) -> Iterator[Event]:
    """Decode the event stream, yielding Event objects.

    Layout:
      * raw id < 0x40            -> 1-byte payload
      * 0x40 <= raw id < 0x80    -> 2-byte payload
      * 0x80 <= raw id < 0xC0    -> 4-byte payload
      * raw id >= 0xC0           -> LEB128 length + payload
      * raw id == 0xAC (FL2024+) -> u32 extended ID, payload size from its top nibble
    """
    if end is None:
        end = len(data)
    pos = start
    index = 0
    while pos < end:
        offset = pos
        raw = data[pos]
        pos += 1
        if raw == EXTENDED_ID_ESCAPE:
            if pos + 4 > end:
                raise FlpFormatError(f"truncated extended event ID at offset {offset}")
            # Unsigned: the top nibble selects the payload-size rule, so the
            # high bit (e.g. rule 0x8 = fixed 4-byte payload) must stay 8.
            (ext_id,) = _UINT32_LE.unpack_from(data, pos)
            pos += 4
            kind = ext_id >> 28
            if kind == 0xC:
                size, pos = read_varint(data, pos)
            elif kind == 0x8:
                size = 4
            elif kind == 0x4:
                size = 2
            else:
                size = 1
            if pos + size > end:
                raise FlpFormatError(f"event 0x{ext_id:08X} at offset {offset} overruns data chunk")
            yield Event(index, offset, ext_id, data[pos:pos + size], True)
            pos += size
            index += 1
            continue

        if raw < 0x40:
            size = 1
        elif raw < 0x80:
            size = 2
        elif raw < 0xC0:
            size = 4
        else:
            size, pos = read_varint(data, pos)
        if pos + size > end:
            raise FlpFormatError(f"event id {raw} at offset {offset} overruns data chunk")
        yield Event(index, offset, raw, data[pos:pos + size])
        pos += size
        index += 1
    if pos != end:
        raise FlpFormatError(f"event stream ended at {pos}, expected {end}")
