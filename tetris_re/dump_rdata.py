import sys, string
p = r'D:\dsh-workspace\tetris.exe'
b = open(p,'rb').read()
# va -> file offset: .rdata va 0x21000 raw 0x20000
def va2off(va):
    return va - 0x21000 + 0x20000
start = int(sys.argv[1], 16)
end = int(sys.argv[2], 16)
data = b[va2off(start):va2off(end)]
print('GBK decode:')
print(data.decode('gbk', 'replace'))
print('hex:')
for i in range(0, len(data), 16):
    chunk = data[i:i+16]
    asc = ''.join(chr(c) if 32 <= c < 127 else '.' for c in chunk)
    print('%08x  %-48s %s' % (start+i, ' '.join('%02x'%c for c in chunk), asc))
