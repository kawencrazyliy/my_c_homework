# 第八次上机 C 语言

| 文件 | 内容 |
|---|---|
| problem1.c | 删除字符串中非前导的 `*` 号（保留前导 `*`） |
| problem2.c | 字符串游程编码：连续 k 个相同字符 → `kX`，k=1 时省略 `1` |
| problem3.c | 输出一行字符串中最长的单词（并列取最先出现的） |

## 编译运行

```powershell
gcc -g -std=c11 -Wall -Wextra problem1.c -o problem1.exe
.\problem1.exe
```

或在该文件夹打开 VS Code 后按 `Ctrl+Shift+B` 编译、`F5` 调试（`.vscode` 已配好）。

## 测试记录

### problem1
```
IN : ****A*BC*DEF*G****   OUT: ****ABCDEFG
IN : ABC                  OUT: ABC
IN : ***                  OUT: ***
IN : *A*B*                OUT: *AB
IN : A*B*C                OUT: ABC
```

### problem2
```
2
ABC
ABBCCC
→
ABC
A2B3C
```
另测：`AABBBCCCCDDDDD` → `2A3B4C5D`；`Z` → `Z`；`AA` → `2A`。

### problem3
```
IN : constant dropping wears the stone   OUT: constant
IN : a bb cc dd                          OUT: bb
IN : hello                               OUT: hello
```
注意示例里 `constant` 和 `dropping` 长度都是 8，按“并列取最先出现”输出 `constant`。

## 第 3 题思考：有逗号和句号怎么办

把“空格分隔”改成“非字母分隔”即可，单词的判定改为：

```c
#include <ctype.h>

/* 跳过所有非字母字符（空格、逗号、句号等） */
while (s[i] != '\0' && !isalpha((unsigned char)s[i])) i++;
start = i;
/* 单词 = 连续的字母 */
while (s[i] != '\0' && isalpha((unsigned char)s[i])) i++;
```

这样 `While there is life, there is hope.` 也能正确分出 `While`、`there`、`is`、`life`、`there`、`is`、`hope`，最长单词输出最先出现的 `While`（与 `there` 并列）。
