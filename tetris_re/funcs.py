import struct, sys
b = open(r'D:\dsh-workspace\tetris.exe','rb').read()
# pdata
pdata_raw = 0x2e400
n = 0x1b6c // 12
funcs = []
for i in range(n):
    beg, end, unw = struct.unpack_from('<III', b, pdata_raw + i*12)
    funcs.append((beg, end, unw))
print('total funcs', len(funcs))
# print functions by address sorted
for beg, end, unw in sorted(funcs):
    print('%06x-%06x size=%5d unwind=%06x' % (beg, end, end-beg, unw))
