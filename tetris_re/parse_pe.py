import struct, sys, re, os
p = sys.argv[1] if len(sys.argv) > 1 else r'D:\dsh-workspace\tetris.exe'
b = open(p, 'rb').read()
pe = struct.unpack_from('<I', b, 0x3c)[0]
nsec = struct.unpack_from('<H', b, pe+6)[0]
optsz = struct.unpack_from('<H', b, pe+20)[0]
opt = pe+24
magic = struct.unpack_from('<H', b, opt)[0]
print('magic', hex(magic), 'sections', nsec)
dd = opt+112
dirs = [struct.unpack_from('<II', b, dd+i*8) for i in range(16)]
names = ['export','import','resource','exception','security','reloc','debug','arch','globalptr','tls','loadcfg','boundimport','iat','delayimport','clr','reserved']
for i,(rva,sz) in enumerate(dirs):
    if sz: print(names[i], hex(rva), hex(sz))
secs = []
off = opt+optsz
for i in range(nsec):
    name = b[off:off+8].rstrip(b'\0').decode('latin1')
    vsz,va,rsz,raw = struct.unpack_from('<IIII', b, off+8)
    secs.append((name,va,vsz,raw,rsz))
    print(name, 'va', hex(va), 'vsz', hex(vsz), 'raw', hex(raw), 'rsz', hex(rsz))
    off += 40
def rva2off(rva):
    for n,va,vsz,raw,rsz in secs:
        if va <= rva < va+max(vsz,rsz):
            return raw+(rva-va)
    return None
drva,dsz = dirs[6]
do = rva2off(drva)
print('debug dir off', hex(do) if do else None)
if do:
    for i in range(dsz//28):
        ent = struct.unpack_from('<IIHHIIII', b, do+i*28)
        ch,ts,maj,minr,typ,sz,rva,ptr = ent
        print('debug ent', i, 'type', typ, 'size', sz, 'rva', hex(rva), 'ptr', hex(ptr), 'ts', hex(ts))
        if typ == 2:
            print('  PDB:', b[ptr:ptr+sz].rstrip(b'\0').decode('latin1','replace'))
lrva,lsz = dirs[10]
lo = rva2off(lrva)
if lo:
    print('loadcfg raw:', b[lo:lo+0x100].hex())
for sig in (b'Rich', b'RSDS', b'GCC:', b'Nim', b'rustc', b'PyInstaller', b'python', b'UPX'):
    idx = b.find(sig)
    print(sig, idx)
# printable strings
def strings(data, minlen=4):
    out = []
    for m in re.finditer(rb'[\x20-\x7e]{'+str(minlen).encode()+rb',}', data):
        out.append((m.start(), m.group().decode('latin1')))
    return out
if len(sys.argv) > 2 and sys.argv[2] == 'strings':
    for off_, s in strings(b, 4):
        print(hex(off_), s)
# utf-16 strings
if len(sys.argv) > 2 and sys.argv[2] == 'strings16':
    for m in re.finditer(rb'(?:[\x20-\x7e]\x00){4,}', b):
        print(hex(m.start()), m.group().decode('utf-16le'))
