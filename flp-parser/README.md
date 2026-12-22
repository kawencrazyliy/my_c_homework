# miniflp — FL Studio `.flp` 解析器（Python 3.11+，零依赖）

`miniflp` 把 FL Studio 工程文件解析成结构化数据：通道、Pattern 与 MIDI 音符、混音器路由/发送/效果器槽位、自动化 clip 曲线，并能把音符导出成 Standard MIDI File。核心与测试只依赖 Python 标准库。

- 目标运行环境：Python 3.11+ / Windows（本仓库在 Python 3.15 上实际运行并通过全部测试）
- 实测样例：FL Studio 20.8.4 保存的两个工程（19 通道 / 48 音符；2 通道 / 2 音符），以及 6 个损坏文件
- 未验证：FL Studio 2024/2025 的新事件布局、macOS/Linux 实机、其他 FL 小版本
- `.flp` 没有公开规范；下面的格式与常量来自公开逆向资料和逐字节对照，属于“当前最佳解释”，不是官方保证

---

## 快速开始

```powershell
# 不需要安装任何第三方包；在仓库根目录执行
python -m miniflp info "song.flp"                 # 人类可读摘要
python -m miniflp info --json "song.flp"          # 等价于 dump
python -m miniflp events "song.flp" --id 0xE0 --limit 20
python -m miniflp dump "song.flp" -o out.json --include-raw
python -m miniflp midi "song.flp" -o out.mid --layout sequence
python -m miniflp midi "song.flp" -o out.mid --layout overlay
python -m miniflp report "song.flp" -o report.html

# 或者安装成命令（可选）
pip install -e .
miniflp info "song.flp"

# 测试
python -m unittest discover -s tests -v
```

CLI 子命令：

| 命令 | 作用 | 主要参数 |
| --- | --- | --- |
| `info` | 项目摘要（通道 / Pattern / 自动化 / 路由 / 具名效果器） | `--json` |
| `events` | 列出原始事件：序号、文件偏移、ID、payload 预览 | `--id 0xE0`（十进制或 `0x` 十六进制）、`--start`、`--limit` |
| `dump` | 导出 JSON | `-o FILE`、`--include-raw` |
| `midi` | 导出 SMF（format 1），每个有音符的 rack 通道一条轨 | `-o FILE`、`--layout sequence\|overlay`、`--patterns IID...`（只导出指定 Pattern） |
| `report` | 生成单文件 HTML 报告（钢琴卷帘、路由、自动化曲线） | `-o FILE` |

`--layout sequence`（默认）：按 Pattern 在工程中的出现顺序首尾相接；`overlay`：所有 Pattern 从 tick 0 叠放。两者都适合当“把工程里的音符原样搬到 MIDI”的原材料，不是编曲还原。`--patterns 1` 只导出 Pattern IID 1（IID 见 `report` 标题旁的 `iid` 或 `info` 的 Pattern 表），适合一个工程里既有成品 Pattern 又有草稿副本的情况。

作为库使用：

```python
from miniflp import parse_flp, export_midi

project = parse_flp("song.flp")
print(project.tempo, len(project.channels), len(project.inserts))
for pat in project.patterns:
    print(pat.name, len(pat.notes))

result = export_midi(project, layout="sequence")
print(result.tracks, result.notes_exported, result.skipped_silent)
open("out.mid", "wb").write(result.data)
```

目录结构：

```text
flp-parser/
├─ miniflp/
│  ├─ eventstream.py   # 22 字节容器头 + 事件流解码（纯字节层）
│  ├─ parser.py        # 事件流 → Project/Channel/Pattern/Note/Insert/Slot/AutomationPoint
│  ├─ midi.py          # Project → Standard MIDI File（纯字节写出）
│  ├─ report.py        # Project → 自包含 HTML 报告（内联 SVG，零依赖）
│  └─ __main__.py      # 命令行入口
├─ tests/
│  └─ test_miniflp.py  # 合成 FLP 构建器 + 32 个 unittest（含 HTML 报告）
├─ _ref/               # 参考实现/样例/差分脚本，仅本地参考，不是交付运行所需
├─ README.md
└─ pyproject.toml
```

---

## 1. `.flp` 的二进制结构（逆向所得）

### 1.1 文件容器

每个文件由两段组成，没有压缩、没有校验和：

```text
偏移  大小  字段
0x00  4     "FLhd"（magic）
0x04  4     header_size，u32 小端，实际固定为 6
0x08  2     format，i16；实测/资料只有 0 和 1
0x0A  2     channel_count，u16（工程里的通道数量，不是混音器轨数）
0x0C  2     ppq，u16（每四分音符 tick 数；常见 96，saw 24/48/72/96/120/144/168/192/384/768/960）
0x0E  4     "FLdt"（数据块 magic）
0x12  4     data_size，u32（其后的全部字节数）
0x16  ...   事件流，恰好 data_size 字节
```

22 字节之后就是一条接一条的事件，没有“块头”也没有长度字段。解析时用 `struct.unpack_from("<4sIh2H", data, 0)` 读 FLhd，再用 `"<4sI"` 读 FLdt。

```text
[FLhd][6][format][channels][ppq][FLdt][data_size][event 0][event 1]...
```

注意点：

- `format` 为 0 或 1；其他值按损坏文件处理。
- `ppq` 会直接影响 Note 的 position/length 含义（单位都是 tick），必须保留。
- 本解析器要求“文件真实长度 == 22 + data_size”，多一个字节或少一个字节都会报 `FlpFormatError`。实测两个 FL 20 工程严格满足；若将来遇到 FL 新版附加 trailer，需要放宽这条校验。

### 1.2 事件流：ID 自己决定 payload 长度

事件不是 `[length][id][payload]`，而是“先看 ID，再决定长度”：

| 原始 ID 范围 | payload 长度 | 编码 |
| --- | --- | --- |
| `0x00 .. 0x3F`（0–63） | 1 字节 | `ID + payload` |
| `0x40 .. 0x7F`（64–127） | 2 字节 | `ID + payload` |
| `0x80 .. 0xBF`（128–191） | 4 字节 | `ID + payload` |
| `0xC0 .. 0xFF`（192–255） | 可变 | `ID + varint(len) + payload` |

其中 varint 是**无符号 LEB128**：每字节取低 7 位，最高位为 1 表示还有后续字节，低位组在前。

特殊事件 `0xAC`（十进制 172，落在 `0xC0+` 区间）是 FL 2024+ 的扩展 ID 转义：紧接着读 4 字节无符号整数 `ext_id`，用其高 4 位决定 payload 长度规则：`0x8` → 固定 4 字节，`0x4` → 固定 2 字节，`0xC` → 再来一个 varint 长度，其他 → 1 字节。该转义规则只见于社区资料，两个 FL 20 样例文件中没有出现，`miniflp` 已按此实现并有单元测试；如果你在 FL 2025 工程里发现某条扩展事件长度读错，先检查这里。

文本事件（如 199 版本号是 ASCII；其余如项目名、插件名、音符来源名等）在 FL 11.5 及以后使用 **UTF-16LE + NUL 终止**。早期版本的文本用 ASCII + NUL。版本号事件 `199` 本身总是 ASCII，例如 `"20.8.4.2576\0"`；先用它建立 `(major, minor, patch)` 来决定文本编码。

### 1.3 逻辑分组：没有“块长度”，靠事件序列

| 逻辑结构 | 起止标记 | 说明 |
| --- | --- | --- |
| 通道块 | 从 `64`（`Channel.New`，u16 IID）开始 | 属性事件紧随其后；通道块与 Pattern 事件可能交错，遇到非通道事件即跳过 |
| Pattern 块 | 从 `65`（`Pattern.New`，u16 IID）开始 | FL 20.8.4 实测：文件开头先出现 `65 → 223 控制器 → 224 音符` 的“数据块”；通道块之后再次出现同一 IID 的 `65`，后面才是名称 `193`、颜色 `150`、长度 `164` 等元数据。没有改过名称/颜色的 Pattern 可能只有第一个块。解析器按 IID 合并这两个块，不能假设名称和音符在同一个块里 |
| 混音器 Insert 块 | 以 `147`（`Insert.Output`，i32）结束 | `147` 属于它前面的那个 Insert，不是下一个；Insert 0（Master）没有前置 `147` |
| 混音器参数 | `225`（`MixerParams`）的 payload 是一串 12 字节记录 | 全局按 `location` 字段归到对应插入/槽位，不依赖 Insert 分组 |
| 自动化 clip | 通道块内的 `234` | 挂在类型为 5（Automation）的通道上 |

本仓库解析器里的关键去重/容错规则：

- 通道块里插件名/显示名/内部名/音量等**重复出现时以第一次为准**（实测 FL 会在同一通道后部写第二次插件名）。
- 通道名优先级：`231`（显示名，非空时） > `203`（插件名） > `192`（旧版名）。
- `3`（Layer）和 `5`（Automation）不参与混音器路由（即使出现 `22` 路由事件也忽略）。
- Master 的组前面混着大量通道/Pattern 事件；解析器从第一个 Insert 级事件（`204/236/149/95`）开始截取 —— 这是实测后的启发式规则，见“局限”。

**真实工程校准（FL 20.8.4，`cyrene.flp`）**：用你桌面那个工程实测时，开头依次是 `65(IID=1) → 223(12 字节) → 224(4347 个音符)`、`65(IID=2) → 223(260 条) → 224(4392 个音符)`，随后才是通道块（`21 Kontakt`、`21 Orchestral`）；通道块之后才出现 `65(IID=1)` 和它的名称 `193 "output"`、颜色、长度。Pattern 2 没有第二个块，属性保持默认。解析器按 IID 合并且忽略重复的 `65`，所以这条真实工程能直接解析，并在与 PyFLP 的全字段差分中 0 差异。注意 Pattern 2 的 4347 个 Kontakt 音符与 Pattern 1 位置/音高/时值/力度完全相同，只是 `midi_channel` 字节为 32（Pattern 1 是 0），另外多了 45 个 Orchestral 音符——这是工程里的真实数据，不是解析重复。

### 1.4 你需要的核心事件 ID 表

十进制（括号内十六进制）。空 payload 未注明的均为小端。

**全局 / 工程**

| ID | 含义 | payload |
| --- | --- | --- |
| 199 (`0xC7`) | FL 版本号 | ASCII + NUL |
| 194 (`0xC2`) | 工程标题 | 文本 |
| 156 (`0x9C`) | BPM × 1000 | u32，例如 69420 → 69.420 |
| 66 (`0x42`) / 93 (`0x5D`) | 旧式粗/细 BPM | u16 / u16；在 156 缺失时回退为 `coarse + fine/1000` |
| 225 (`0xE1`) | 混音器参数表 | 12 字节 × N 条，见 1.5 |

**通道（Channel）**

| ID | 含义 | payload |
| --- | --- | --- |
| 64 (`0x40`) | 新通道，IID | u16 |
| 21 (`0x15`) | 通道类型 | u8：0=Sampler，2=乐器/插件，3=Layer，4=乐器，5=Automation；其他值保留原数 |
| 22 (`0x16`) | 路由到混音器 Insert | i8：`-1` 表示无路由，`0..` 是 Insert 索引 |
| 0 (`0x00`) | 通道启用 | u8，0=禁用 |
| 219 (`0xDB`) | Levels | ≥24 字节：`pan` i32@0，`volume` u32@4，`pitch_shift` i32@8，之后是滤波器等（未解析） |
| 229 (`0xE5`) | LevelAdjusts | ≥20 字节：`pan` i32@0，`volume` u32@4（仅在 219 未给出时回退使用） |
| 203 (`0xCB`) / 201 (`0xC9`) | 插件名 / 插件内部名 | 文本 |
| 231 (`0xE7`) / 192 (`0xC0`) | 显示名 / 旧版通道名 | 文本 |
| 234 (`0xEA`) | 自动化 clip | 见 1.5 |

音量/声像的原始值范围是 `0..12800`：音量 12800 = 100%，但 FL 推子曲线是非线性的；声像 6400 = 居中，0/12800 = 最左/最右。解析器保留原始整数，不做曲线换算。

**Pattern 与 MIDI 音符**

| ID | 含义 | payload |
| --- | --- | --- |
| 65 (`0x41`) | 新 Pattern，IID | u16（FL 写两次） |
| 193 (`0xC1`) / 150 (`0x96`) | Pattern 名 / 颜色 | 文本 / 4 字节 RGBA |
| 26 (`0x1A`) | Pattern 是否循环 | u8 |
| 164 (`0xA4`) | Pattern 长度 | u32，单位 tick（steps × PPQ） |
| 224 (`0xE0`) | 音符 | 24 字节 × N，见下 |
| 223 (`0xDF`) | 控制器（MIDI CC 类自动化） | 12 字节 × N：`pos` u32@0，2 字节保留，`channel` u8@6，`flags` u8@7，`value` f32@8（布局来自 PyFLP；真实工程里末 4 字节读作 f32 会出现 1e-42 量级的非规格化数，语义存疑，见 1.7） |

音符 24 字节布局（`struct.Struct("<IHHIHHBBBBBBBB")`）：

| 偏移 | 字段 | 类型 | 说明 |
| --- | --- | --- | --- |
| 0 | position | u32 | tick |
| 4 | flags | u16 | bit 3（0x08）= slide；其他位保留 |
| 6 | rack_channel | u16 | 所属通道 IID |
| 8 | length | u32 | tick；0 表示 step/one-shot 音符，播放在 MIDI 导出时补成 1/16 音符 |
| 12 | key | u16 | MIDI 音高 0..131（可超 127） |
| 14 | group | u16 | 分组（note group） |
| 16 | fine_pitch | u8 | 0..240，默认 120 |
| 17 | _u1 | u8 | 未用 |
| 18 | release | u8 | 0..128，默认 64 |
| 19 | midi_channel | u8 | 0..15 = 音符颜色；`>=128` 时 `raw-128` 才是真实 MIDI 通道 |
| 20 | pan | u8 | 0..128，默认 64 |
| 21 | velocity | u8 | 0..128，默认 100；**0 表示静音**，128 是满力度 |
| 22 | mod_x | u8 | 0..128，默认 128 |
| 23 | mod_y | u8 | 0..128，默认 128 |

实测注意：velocity 不是 0..127，也不是 12800 这种缩放值，而是 0..128；导出 MIDI 时 128 要钳到 127。`rack_channel` 指向通道 IID，不是数组下标；MIDI 通道号在 FL 里优先编码在 `midi_channel` 的低值区。

**混音器（Mixer）**

| ID | 含义 | payload |
| --- | --- | --- |
| 98 (`0x62`) | 槽位标记 | u16；低字节是槽位号 0..9 |
| 201 / 203 | 槽位内插件的内部名 / 显示名 | 文本 |
| 128 (`0x80`) / 155 (`0x9B`) | 插件/槽位颜色 / 图标 | 4 字节 / 4 字节（图标取低 u16） |
| 212 (`0xD4`) / 213 (`0xD5`) | 包装器标记 / 插件数据 | 出现即表示“下一段是槽位元数据” |
| 204 (`0xCC`) | Insert 名 | 文本 |
| 236 (`0xEC`) | Insert flags | 12 字节：`latency` f32@0（ms），`flags` u32@4，4 字节保留 |
| 149 (`0x95`) / 95 (`0x5F`) | Insert 颜色 / 图标 | 4 字节 RGBA / 4 字节 |
| 235 (`0xEB`) | Insert 路由表 | 127 个字节，每个非零字节代表“发送到该索引 Insert” |
| 154 (`0x9A`) | 输入来源 | i32，`-1` 表示无 |
| 147 (`0x93`) | 输出去向 | i32，`-1` 表示无；**结束当前 Insert 组** |

### 1.5 关键复合结构

**MixerParams（事件 225）**：payload 是 12 字节记录的数组，`struct.Struct("<4sBBHi")`：

| 偏移 | 字段 | 类型 | 说明 |
| --- | --- | --- | --- |
| 0 | reserved | 4 字节 | 通常 0 |
| 4 | id | u8 | 参数 ID |
| 5 | control | u8 | 控制类型，常为 0x1F，不参与本解析 |
| 6 | location | u16 | `insert = (location >> 6) & 0x7F`，`slot = location & 0x3F` |
| 8 | msg | i32 | 参数值 |

常用参数 ID：

| id | 含义 |
| --- | --- |
| 0 | 当前槽位 enabled（0/1） |
| 1 | 当前槽位 mix（0..12800） |
| 64..191 | 发送到目标 `id-64` 的电平（0..12800） |
| 192 / 193 / 194 | Insert 音量 / 声像 / 立体声分离 |
| 208..210 | EQ 增益等 |
| 216..218 等 | 其他混音器默认值/开关，原样保存在 `params` |

**路由与发送的判定（容易踩坑）**：

- `235` 的第 `d` 个字节非零，才表示“本 Insert 正在发送到目标 d”。这才是发送连接的**存在性**依据。
- 发送电平存在 `225` 的 `id = 64 + d` 记录里。记录可能对**未激活**的目标也存在（实测值常为 0），不能因为看到 `id=64+d` 就认为路由存在。
- 如果 `235` 标记了目标 d，但 `225` 里没有 `64+d`，说明使用 FL 默认电平；本解析器记为 `None`，不替 FL 编造数值。
- 所有 `225` 里的非槽位参数（包括未激活目标的电平）仍完整保留在 `insert.params` 里，方便你自行研究。

**自动化 clip（事件 234）**：

```text
offset  size  field
0       4     固定/保留（实测 01 00 00 00）
4       4     lfo_amount，i32（样例为 64）
8       9     保留
17      4     点数 count，u32
21+24*i 24    第 i 个点：
   +0  f64     delta_x（相对前一点的 X 增量；首点相对 0）
   +8  f64     value（自动化值）
   +16 f32     tension
   +20 4 字节  与 tension 关联的保留字段
```

解析时对 `delta_x` 做**累加**得到 `position`。注意：position 是文件里的原始 X 单位，本解析器**没有**把它换算成秒或拍；样例中 4 个点的 position 为 `0, 8, 8, 16`，直接当作图形坐标或后续自行乘系数更安全。

### 1.6 Insert / Slot 的分组规则（实测最绕的一段）

1. 每个 Insert 以 `147` 结束，包括大量没有名字、只有一条 `147 = -1` 的空 Insert。FL 20.8.4 共有 **127** 个 Insert（0 = Master，1..126 为混音器轨道）。旧版 FL 的数量不同（PyFLP 的表：FL 12.9+ 为 127，9.0+ 为 105，4.0+ 为 64，3.3+ 为 20，3.0+ 为 18，2.0.1+ 为 8，1.6.5+ 为 5）。
2. Insert 0（Master）前面没有 `147`，于是它的“组”在流中会吞进前面的通道/Pattern 事件。实测 Master 自己的块从 `204 "Master"` 开始，解析器对第 0 组从第一个 `204/236/149/95` 事件开始截取。
3. 一个槽位块的结构是：**元数据事件在前，`98` 槽位标记在后**。例如“内部名 201 → 颜色 128 → 图标 155 → 名称 203 → 包装器 212 → 98 标记 `0x0100`”。没有元数据的空槽位只有一条 `98` 标记。
4. 槽位号取 `98` 的**低字节**：实测同一工程里出现过 `0x0000`、`0x0100`（槽位 0）和 `0x0103`（槽位 3）。直接拿整个 u16 当槽位号会错位；`& 0xFF` 才稳定。
5. 槽位的 `enabled/mix` 不在 Insert 块里，而要从之前/全局的 `225` 记录按 `(insert, slot)` 关联。

这套规则在 FL 20.8.4 的两个样例里与原始字节逐条对得上；PyFLP-community 2.3.0 在“插件测试”插入上丢了一个插件并造成后续槽位错位，在本仓库的另一个插入上丢了槽位 1 的元数据——差分脚本把这 10 条差异单独归类，详见第 3 节。

### 1.7 已知局限与不确定项

- **FL 2025+ 新布局**：社区资料提到新版本会把音符写在 Pattern 头之前。本解析器遇到“第一个 Pattern.New 之前的音符”会忽略并追加 warning，不会静默算错；FL 20.8.4 的“音符块在上、元数据块在下”布局（`cyrene.flp` 即如此）是支持的。支持 2025+ 需要按新工程重新取样。
- **扩展事件（0xAC）**：规则来自资料，未在样例中实测；解析器保留扩展事件的 `extended=True` 和完整 ID。
- **未解析的结构**：播放列表/音频剪辑、时间标记（Timemarker 的具体内容）、插件内部状态、VST/AU 参数、pattern 级别的更多属性；`Controller`（223）只解析了基础字段。
- **控制器 `value` 的语义未坐实**：`cyrene.flp` 的 260 条记录末 4 字节按 u32 读是 2550、3050、3550……6800 这类平滑变化的整数，按 PyFLP 的 f32 布局读却是 `3.57e-42` 量级的非规格化数。解析器目前保持与 PyFLP 一致的 f32 解读（差分才能对上），不做单位换算；需要时用 `events` 看原始 payload 再定。
- **自动化**：只解析 clip 里的点和 tension 原始值，不解析 LFO 其它参数，不换算时间单位。
- **Master 分组**：第 0 组的起点是启发式截取，如果某个 FL 版本让 Master 以别的 ID 开头，需要调整 `_group_inserts`。
- **文件头严格校验**：出于“损坏文件尽早报错”的取舍，拒绝 `data_size` 与实际长度不一致的文件；如果未来 FL 在末尾加额外 chunk，这条校验需要放宽。

---

## 2. 从“能跑通”到“能解析 MIDI”的最小可行路径

目标不是一次写完整编辑器，而是**每一步都有一个可运行、可对照的产物**。下面的时间按熟悉 Python 的开发者估算。

### 阶段 0：让文件“能被完整走一遍”（约 15–25 分钟）

做：

1. 写 `parse_header`：22 字节头 + 4 项基本校验（magic、header_size、format、ppq、FLdt、data_size 与文件长度一致）。
2. 写 `iter_events`：四种定长规则 + LEB128 + 越界报错；暂时不管每个事件什么意思。
3. 写 `events` 命令：打印 `index / file offset / id / payload 前 16 字节`。
4. 准备一个你手头正常工程；先用 `events --limit 20` 看前 20 条。

验收（必须做到才进下一步）：

- 能从偏移 0 走到文件末尾不报错，事件序号连续。
- 把每条事件的 `offset` 和 `len(payload)` 加起来：事件头 + payload 恰好覆盖 `data_size`。
- 故意把文件砍掉 1 字节、改坏 magic、把 format 改成 2，分别报错且信息能指出原因。
- 用 `git diff` 无关；用 `_ref/explore.py`（或 PyFLP）打印同一文件前若干净事件，你的 ID/长度/offset 应对得上。

### 阶段 1：先解析出音符（约 30–45 分钟）

做：

1. 读版本事件 199 → 决定文本编码（≥ 11.5 用 UTF-16LE，否则 ASCII）。
2. 解析通道最小集合：`64`、`21`、`22`、`0`、`219/229`、`203/201/231/192`。注意通道块与 Pattern 事件会交错，非通道事件跳过。
3. 解析 Pattern 最小集合：`65`、`193`、`164`、`224`。先把音符结构体字段顺序/偏移写对，再关心 `flags`、`group` 等语义。
4. 写 `info` 或 `dump --json`，把通道与音符列出来。
5. 用 `_ref/dump_events.py` 对照原始字节确认几个关键 ID：`65`、`164`、`224`、`203`。

验收：

- 样例工程 FL 20.8.4：**19 通道、48 个音符**，通道名顺序为 `BooBass, Instrument track, Layer, Sampler, Colored, Automation Clip, VST2, Audio Clip, Iconified, Fruit Kick, Plucked!, 22in Kick, Zero Volume, Full Volume, 100% L, 100% R, Disabled, Locked, Zipped`。
- 用第二条样例 `patterns/multi-channel.flp`：2 通道、1 个 Pattern、2 个音符，key 都是 60、长度 384、velocity 100、`rack_channel` 分别是 1 和 0。多通道样例能防止把 `rack_channel` 当数组下标。
- 和 PyFLP 的“音符四元组”（position、length、key、rack_channel、velocity、pan、release、fine_pitch、midi_channel、group、flags、slide）逐字段对齐，全部相等。

### 阶段 2：把混音器、自动化、路由补齐（约 45–60 分钟）

做：

1. 解析 `225`（MixerParams）到字典：`insert -> {"own": {...}, "slots": {slot: {enabled, mix}}}`。注意 `location` 的位移拆分。
2. 解析每个 Insert 组：`204` 名字、`236` flags、`149` 颜色、`98` 槽位标记、槽位元数据（201/203/128/155/212）、`235` 路由、`154` 输入、`147` 输出。**记住 147 是组的结束。**
3. Master 组从第一个插入级事件截取，禁止把通道里的 `201` 插件名当作 Master 的槽位。
4. 自动化：通道类型 5 的 `234` 按 1.5 的布局解析并累加位置。
5. 导出 JSON 中同时保留：`routes`（激活的发送目标列表）、`sends`（目标→电平或 null）、`params`（全部原始参数）。

验收：

- Insert 数量 127；输出数组等于原始 127 条 `147` 事件（`[0, -1, -1, ...]`）。
- 对每个 Insert，`routes` 等于 `235` 里所有非零字节的下标；`sends.keys() == routes`。
- FL 20.8.4 样例：Master 无路由；`Audio track` 路由到 `{0, 100, 101, 102, 103}`，发送电平 `{0: 默认(None), 100: 0, 101: 0, 102: 0, 103: 0}`；名为 `No routes` 的插入路由为空。
- 自动化 clip：`Automation Clip` 通道 4 个点：`(0, 1, 0), (8, 1, 0), (8, 0, 0), (16.000000953674316, 0, 0)`，`lfo_amount=64`。
- 用 `_ref/compare.py` 对比 PyFLP 时，其余部分 0 差异；只允许出现已标明的 PyFLP 槽位分组 bug（10 条）。

### 阶段 3：MIDI 导出与硬化（约 20–30 分钟）

做：

1. 写 `midi.py`：SMF format 1；track 0 是 tempo 轨（track_name + set_tempo；BPM 未知时用 120 BPM = 500000 µs 并 warning）；之后每个“有导出音符”的 rack 通道一条轨。
2. 音符转换规则：velocity 0 跳过；velocity ≥ 127 钳到 127；key > 127 跳过并计数；`length == 0` 用 PPQ/4（十六分音符）；`midi_channel >= 128` 取 `(raw-128)&0x0F`，否则用通道 0；同一 tick 先 note-off 后 note-on。
3. 两种布局：`sequence`（按 Pattern 出现顺序首尾相接，窗口长度取 `pattern.length` 与所有音符最大终点中的较大值）与 `overlay`（全部从 tick 0 开始）。
4. 写 `midi` 命令，输出导出/跳过计数与 warning。

验收：

- 用 `mido` 或 DAW 打开导出的 `.mid`：SMF type 1、PPQ 与工程一致、所有 note_on/note_off 成对闭合、velocity 在 0..127。
- FL 20.8.4 样例：13 条轨（12 条有音符），**46 个导出音符 + 2 个 velocity=0 跳过**；tempo=128 BPM 的合成样例写出 468750 µs。
- 多通道样例：3 条轨（2 条有音符），2 个音符，每个长 384 tick。
- 对你手头任意一个真实工程：导出后在 FL Studio 里新建工程导入 MIDI，对比钢琴卷帘里的音高、起点、时值；这是唯一能发现“单位/PPQ/通道理解错”的终检。

### 建议的推进顺序（不要跳）

```text
头/事件流 → 通道/Pattern 音符 → 音符 JSON → MIDI 导出 → 混音器/路由/自动化 → 更多真实工程回归
```

先把“音符能正确导出到 FL Studio”跑通，再回头补混音器细节。混音器语义的坑（slot 标记、147 归属、225 location）比音符多，但不影响“能解析 MIDI”这个最短闭环。

---

## 3. 每个阶段怎么验证“解析对了”

| 阶段 | 验证手段 | 本次仓库里的实测结果 |
| --- | --- | --- |
| 0 头与事件流 | 结构不变量：偏移递增、覆盖整个 data_size；坏文件必须报错 | FL 20.8.4：3829 个事件；multi-channel：2400 个事件；6 个损坏 fixture 全部抛 `FlpFormatError` |
| 0 扩展事件 | 手工构造含 `0xAC` 的字节流，确认扩展 ID 无符号解码、payload 长度规则正确 | 单元测试通过（`0x80000001` → 4 字节 payload） |
| 1 通道 | 与独立实现 PyFLP 逐字段对比；关键通道名/路由指向人工核对 | 19/19 通道全部一致（名称、insert、enabled、volume、pan） |
| 1 音符 | 与 PyFLP 逐字段对比；核对总数与多通道样例 | FL 20.8.4：48/48 音符全部一致；multi-channel：2/2 一致 |
| 1 音符 → FL 可读性 | 导出 MIDI 后用 mido 解析：轨数、PPQ、tempo、每个音符 on/off 平衡 | FL 20.8.4：13 轨、PPQ 96、46 个导出音符全部闭合；multi-channel：3 轨、2 个音符闭合 |
| 2 混音器原始对照 | 用独立扫描的原始 `147`/`235` 事件校验输出与路由 | 127 条 147 与 127 条 235 全部对齐；`sends.keys() == routes` |
| 2 插槽/参数 | 与 PyFLP 差分，人工解释每一条差异 | 仅剩 10 条已定位的 PyFLP 槽位分组 bug；multi-channel 0 差异 |
| 2 自动化 | 与 PyFLP 的 Automation 点逐值对比；人工对照 FL 截图 | 4 个点位置/值/tension 全部一致 |
| 真实工程（`cyrene.flp`） | 用 PyFLP 对通道/Pattern/音符/控制器/插入全字段差分，并检查原始 `147`/`235` | 0 条差异；127 条 `147` 与 127 条 `235` 全部对齐；2 通道、2 Pattern、8739 音符、261 控制器全部一致 |
| 全流程回归 | 合成工程（不依赖外部 fixture）+ 真实 fixture（存在时才跑）的 34 个单元测试 | 34/34 通过（约 1 秒） |
| 健壮性 | 截断、随机改字节、缺文件、坏子命令；CLI 退出码与 stderr 可读 | 损坏 fixture/缺文件返回码 1，stderr 以 `error:` 开头 |

比对时的经验：

- **不要只信一个参考实现**。PyFLP 是很好的模型级对照，但它自己在槽位分组、Insert 输出归属和 `routes` 上有 bug（见下节）；差分出现不一致时，回到原始 `events` 列表按 ID 对照字节，而不是改代码去迎合 PyFLP。
- **差分输出要分类**。本仓库 `_ref/compare.py` 把 PyFLP 已知的 10 条槽位差异标成 `known pyflp bug`，其他任何差异都让脚本失败退出；这样新增的不一致不会被“预期差异”掩盖。
- **合成工程比截图可靠**。`tests/test_miniflp.py` 里的 `build_synthetic_project()` 用已知布局手写每个事件，能精确断言某一字段（例如“235 标记了目标 2、但未激活的目标 5 的电平 0 不能进 sends”）。真实 fixture 负责发现“你想不到的写法”。
- **每加一个真实工程，就加一条回归**：保留它的期望摘要（通道数、音符数、路由表、自动化点数），或者至少用 `dump` 存一份 golden JSON；FL 小版本升级时先看这些摘要有没有变化。

---

## 4. 推荐先读的开源实现与局限

### 4.1 PyFLP / pyflp-community（首选参考）

- 上游 PyFLP：架构最清晰，事件 ID 表、结构化事件（`StructEventBase`）、`EventModel`/Model 分层值得直接照着“抄架构不抄代码”：先 `eventstream` 枚举原始事件，再按 ID 分组映射到模型。
- 本仓库 `_ref/pyflp_community-2.3.0/` 是社区分支 `pyflp-community 2.3.0` 的源码；我们用它作为差分测试的独立实现。
- 优先读这些文件/部分：
  - `pyflp/eventstream.py` / 旧版 `event.py`：事件长度规则、事件枚举；
  - `pyflp/parser.py`：各类事件如何被分发/分组；
  - `channel.py`：`ChannelID`/`PluginID`/`AutomationEvent` 的结构与注释（自动化点 24 字节布局来自这里）；
  - `pattern.py`：音符字段名称与取值范围（velocity 0..128、fine_pitch 默认 120 等）；
  - `mixer.py`：`MixerID`/`InsertID`/`SlotID`、`MixerParams` 记录；但**路由/槽位相关逻辑要带着怀疑读**。
- 局限与已知 bug（在 FL 20.8.4 样例上实测）：
  - 槽位分组：`Plugin Test` 插入的 7 个插件在 PyFLP 里只有 6 个有名字，`Fruity Fast Dist` 丢失，后续名称错位；`Effect slots` 插入的槽位 1 元数据丢失。
  - `Insert.output` 归属：PyFLP 把 `147` 当成下一组的开始，导致输出整体错位（Master 报 `None`，后续插入偏移一格）；本解析器按“`147` 结束当前组”处理。
  - `routes` 属性：直接遍历发送电平参数（`64+d` 的值），会把电平数值本身当成列表元素，也不能区分“未激活但存了电平参数”的目标；不要把 `routes` 当路由表。
  - 槽位参数读取：部分分支在 `Slot.enabled/mix` 上会因参数表结构不一致而抛 `AttributeError: 'dict' object has no attribute 'own'`（需用 `_ref` 里的原始 `MixerParams` 单独读）。
  - FL 2025+ 新布局（音符先于 Pattern 头）不支持；对损坏文件/新版本扩展事件的鲁棒性未系统验证。
  - 许可证：`pyflp-community 2.3.0` 是 **GPL-3.0**。如果你的解析器要闭源分发，不要把它的代码复制进来；把它当格式资料，用“读行为 + 对字节 + 独立实现”的方式写自己的解析器。本仓库的 `miniflp` 是独立实现，`tests` 中的合成工程也是自己生成的。
- 如果你说的 `python-flp` / `flp` 是另外两个仓库：本轮没有逐行核对它们，建议先用 `_ref/compare.py` 的差分思路对同一个 FLP 跑三份输出，优先选活跃维护、许可证清楚、并且有原始事件级测试的那个；不要把它们和 PyFLP 同时当作“真理”。

### 4.2 fileformats.org 的 FLP 文档

- 社区整理的 “FL Studio Project (.flp)” 格式页面（FL 21 混音器部分较详细）：列出了 Insert ID、Slot ID、路由表、混音器参数 ID 的含义，是理解 `Insert.Output` 分组和 `Insert.Routing` 语义的好入口。
- 局限：覆盖不全（很多字段标未知），新旧 FL 版本混写，FL 2025+ 布局基本没有；部分结论（比如槽位标记的高字节）需要像本仓库这样用真实文件验证。

### 4.3 其他参考方向

- MIDI 写出：`mido`（读写验证用，本身很轻）或直接照 Standard MIDI File 1.0 规范手写（本仓库 `midi.py` 是后者，标准库即可）。不要用 `pretty_midi` 做核心依赖，它底层拖 numpy。
- 社区样例工程比任何文档都值钱：至少收集 FL 12、20、21、2025 各一个工程，每个带一个已知音符数/路由表；把解析结果和 FL 界面截图对照一次，再纳入回归。

---

## 5. 额外加的内容（为什么值得留）

- **内置 MIDI 导出**（`midi.py`）：SMF format 1、tempo 轨、按通道分轨、sequence/overlay 两种布局；已验证 mido 能解析且所有音符闭合。这是最直接“解析对不对”的端到端出口。
- **HTML 单文件报告**（`report.py`，`miniflp report`）：零依赖生成，内嵌钢琴卷帘 SVG（按通道分色，横轴 tick，纵轴音高）、混音器路由矩阵、自动化曲线、JSON 摘要。适合把解析结果直接发给别人，或和 FL 截图并排目检。
- **合成 FLP 构建器 + 34 个 unittest**：`tests/test_miniflp.py` 不依赖外部 FLP 就能覆盖头校验、事件编码（含 0xAC 扩展）、通道/Pattern/音符/路由/自动化/MIDI 导出、HTML 报告（含转义/自包含检查）与 CLI；`_ref/` 不存在时真实样例测试自动跳过，CI 或分发给别人也能跑。
- **差分脚本 `_ref/compare.py`**：将“参考实现对比”从口头建议变成可重复命令；已知 PyFLP bug 单独归类，不掩盖新差异；同时做不依赖 PyFLP 的原始 147/235 交叉校验。
- **`events` 命令 + `dump --include-raw`**：排查“某个字段为什么不对”时，可以直接看原始事件序号、文件偏移与十六进制，不用临时写脚本。

建议的下一步（按优先级）：

1. 用你真实工程跑 `info` / `report`，和 FL 界面对照音符数、路由、自动化；有不一致就把该 FLP 版本保存为新的回归样例。
2. 若你主要用 FL 2025+：优先补“音符在 Pattern 头之前”的布局分支和扩展事件实测。
3. 需要完整编曲还原时，再加 playlist 结构（pattern 在时间轴上的放置/循环）——当前 `sequence` 布局只是按 Pattern 顺序排，不等同于编排。
4. 需要控制器/自动化写入侧时，再实现 FLP 编码器（本仓库只读）；写之前先把“未知字段原样保留”作为硬约束。

---

## 许可与来源说明

- `miniflp/` 与 `tests/` 为独立实现，只使用 Python 标准库，没有复制 PyFLP 源码。
- `_ref/` 下是本地下载的参考实现与样例工程（`pyflp-community 2.3.0`，GPL-3.0），仅用于对照研究；分发你的解析器时不要把 `_ref/` 一起打包，除非你接受相应许可证。
- 格式知识来自 PyFLP/pyflp-community 的逆向整理与 fileformats.org 社区文档，再通过本仓库的样例逐字节验证；FL Studio 是 Image-Line 的商标，本项目与 Image-Line 无关。
