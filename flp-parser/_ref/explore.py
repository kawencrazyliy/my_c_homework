import struct, sys, collections

def varint_le(buf, p):
    val = 0; shift = 0
    while True:
        b = buf[p]; p += 1
        val |= (b & 0x7F) << shift
        if not (b & 0x80): return val, p
        shift += 7

def varint_be(buf, p):
    val = 0
    while True:
        b = buf[p]; p += 1
        val = (val << 7) | (b & 0x7F)
        if not (b & 0x80): return val, p

for path in sys.argv[1:]:
    with open(path, 'rb') as f: data = f.read()
    print('==', path, len(data), data[:4], struct.unpack_from('<IhHH', data, 4))
    total = struct.unpack_from('<I', data, 18)[0]
    print('FLdt at', data[14:18], 'data size', total, 'file-22', len(data)-22)
    for name, vi in [('le', varint_le), ('be', varint_be)]:
        p = 22; ok = True; ids = collections.Counter(); n = 0
        try:
            while p < len(data):
                raw = data[p]; p += 1
                if raw == 0xAC:
                    ext = struct.unpack_from('<I', data, p)[0]; p += 4
                    kind = ext >> 28
                    if kind == 0xC:
                        sz, p = vi(data, p); val = data[p:p+sz]; p += sz
                    elif kind == 8:
                        val = data[p:p+4]; p += 4
                    elif kind == 4:
                        val = data[p:p+2]; p += 2
                    else:
                        val = data[p:p+1]; p += 1
                    eid = ext
                else:
                    eid = raw
                    if raw < 64: sz = 1
                    elif raw < 128: sz = 2
                    elif raw < 192: sz = 4
                    else: sz, p = vi(data, p)
                    val = data[p:p+sz]; p += sz
                    if len(val) != sz: raise EOFError
                ids[eid] += 1; n += 1
            print(' ', name, 'OK events', n, 'top', ids.most_common(15))
        except Exception as e:
            print(' ', name, 'FAIL at', p, 'events', n, repr(e))
