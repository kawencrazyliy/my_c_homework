import re, sys, struct
base = r'D:\dsh-workspace\tetris_re'
b = open(r'D:\dsh-workspace\tetris.exe','rb').read()
lines = open(base+r'\game.dis', encoding='utf-8').read().splitlines()
insns = []
for l in lines:
    m = re.match(r'\s*([0-9a-f]+):\s*(.*)$', l)
    if m:
        t = m.group(2).strip()
        if t: insns.append((int(m.group(1),16), t))
funcs = []
for i in range(0x1b6c//12):
    beg, end, unw = struct.unpack_from('<III', b, 0x2e400 + i*12)
    funcs.append((beg, end))
def func_of(a):
    r = a - 0x140000000
    # pick largest-start range containing r
    best = None
    for beg, end in funcs:
        if beg <= r < end and (best is None or beg > best): best = beg
    return best
def funcs_end():
    return sorted(funcs)
def str_at(va):
    rva = va - 0x140000000
    off = None
    if 0x21000 <= rva < 0x21000+0xd554: off = 0x20000 + (rva-0x21000)
    elif 0x2f000 <= rva < 0x2f000+0x24a0: off = 0x2d600 + (rva-0x2f000)
    if off is None: return None
    raw = b[off:off+80]
    if len(raw)>=4 and raw[1]==0 and raw[0]!=0:
        try:
            s = raw.decode('utf-16le', errors='ignore').split('\x00')[0]
            if len(s)>=2: return repr(s)
        except: pass
    try:
        s = raw.split(b'\x00')[0].decode('gbk')
        if len(s)>=2 and all(ord(c)>=32 for c in s): return repr(s)
    except: pass
    return None
if __name__ == '__main__':
    start = int(sys.argv[1],16); end = int(sys.argv[2],16)
    full = len(sys.argv) > 3 and sys.argv[3]=='full'
    for a,t in insns:
        if start <= a < end:
            comment = ''
            m = re.search(r'#\s*0x([0-9a-f]+)', t)
            if m:
                va = int(m.group(1),16)
                s = str_at(va)
                if s: comment = '  ; '+s
            print('%x: %s%s' % (a, t, comment))
