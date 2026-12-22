"""miniflp: a small, dependency-free FL Studio project (.flp) reader."""

from .eventstream import Event, FlpFormatError, Header, iter_events, parse_header
from .midi import MidiExport, export_midi
from .parser import Project, parse_flp, parse_flp_bytes

__version__ = "0.1.0"

__all__ = [
    "Event",
    "FlpFormatError",
    "Header",
    "MidiExport",
    "Project",
    "export_midi",
    "iter_events",
    "parse_header",
    "parse_flp",
    "parse_flp_bytes",
]
