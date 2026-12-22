# 第 12 次作业 C 语言（第 7 章）

| 文件 | 题目 |
|---|---|
| problem7.c | 输入 10 个字符串，按字典顺序排序输出；输入、排序、输出分别用函数实现，main 只负责调用 |
| problem11.c | 输入一行含数字与非数字字符的字符串，调用函数求数字子串中最大的数字并输出 |

## 编译运行

```powershell
gcc -g -std=c11 -Wall -Wextra problem7.c -o problem7.exe
.\problem7.exe
```

或在该文件夹打开 VS Code 后 `Ctrl+Shift+B` 编译、`F5` 调试（`.vscode` 已配好）。

## 题目与思路

### 第 7 题
- 三个函数：`input_strings` / `sort_strings` / `output_strings`，`main` 只依次调用。
- 用二维数组 `char s[N][MAXLEN]` 存字符串；整行读入（`fgets`），去掉行末换行符。
- 排序用冒泡 + `strcmp` 比较 + `strcpy` 交换，升序。
- 比较按 ASCII 码（`strcmp` 的规则），所以大写字母排在小写字母前面。

```c
if (strcmp(s[j], s[j + 1]) > 0) {
    strcpy(temp, s[j]);
    strcpy(s[j], s[j + 1]);
    strcpy(s[j + 1], temp);
}
```

### 第 11 题
- 函数 `max_number(const char *s, char *out)`：从头扫描字符串。
- 遇到数字就开始取一个数字子串：先读连续的数字；如果小数点后还有数字，就把小数部分一起读进来。
- 把子串复制到临时缓冲区，用 `atof` 转成 `double` 比较**数值**大小（而不是比长度/字典序）。
- 用 `>` 而不是 `>=`，并列时保留先出现的那个。
- 输出时原样输出子串文本（如 `876.1`），因此存的是子串起始位置和长度。

数字子串的取法示例：`a123b345.6x876.1y76t` → `123`、`345.6`、`876.1`、`76`。

## 测试记录

### problem7
输入（10 行）：
```
banana
apple
Cherry
date
apple2
10abc
2abc
zebra
Zoo
hello world
```
输出：
```
10abc
2abc
Cherry
Zoo
apple
apple2
banana
date
hello world
zebra
```
已与按字节序（ordinal、区分大小写）排序的结果逐一比对，一致。

### problem11
| 输入 | 输出 |
|---|---|
| `a123b345.6x876.1y76t` | `876.1` |
| `no numbers here` | （空行） |
| `a9b10.5c` | `10.5` |
| `v1.2.3` | `3` |
| `x007y7.0z` | `007` |
| `12345` | `12345` |
| `abc.5def12.75ghi` | `12.75` |

说明：`v1.2.3` 按规则拆成 `1.2` 和 `3`；`x007y7.0z` 中 `007` 与 `7.0` 数值相等，保留先出现的 `007`。
