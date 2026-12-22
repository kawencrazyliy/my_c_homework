/*
 * 第十一次作业   第 7 章   第 2 题
 *
 * 编写一个函数，在字符串中的指定位置插入一个子串。
 * 例如在 "abcghi" 的第 3 个字符后插入 "def"，得到 "abcdefghi"。
 * 如果插入位置不合法，原字符串不作任何处理。
 * 主函数完成字符串、插入位置、子串的输入，调用函数得到插入后的字符串并输出。
 *
 * 位置的含义：pos 表示"在第 pos 个字符之后插入"，也就是新子串
 *   从下标 pos 处开始放。所以
 *       pos = 0  → 插在最前面（0 个字符之后）
 *       pos = 3  → 插在第 3 个字符之后
 *       pos = 串长 → 追加到末尾
 *   合法范围是 0 <= pos <= 串长；越界则原串不动。
 *
 * 编译：gcc problem2.c -o problem2
 */

#include <stdio.h>

#define MAXLEN 256

/* 求字符串长度（不用 strlen，顺便复习指针遍历） */
int str_len(const char *s)
{
    int n = 0;
    while (s[n] != '\0') {
        n++;
    }
    return n;
}

/*
 * 在 s 的第 pos 个字符之后插入子串 sub。
 * 成功返回 1；位置不合法（pos < 0 或 pos > 串长）返回 0，且 s 保持不变。
 * 注意：调用者必须保证 s 所在数组足够大，能装下插入后的全部字符。
 */
int insert_str(char *s, int pos, const char *sub)
{
    int len_s   = str_len(s);
    int len_sub = str_len(sub);
    int i;

    /* 1. 位置合法性检查：不合法就什么都不做 */
    if (pos < 0 || pos > len_s) {
        return 0;
    }

    /* 2. 从后往前，把 pos 及其后面的字符（包括结尾的 '\0'）整体后移 len_sub 位。
          必须从后往前搬，否则后面的字符会被覆盖。 */
    for (i = len_s; i >= pos; i--) {
        s[i + len_sub] = s[i];
    }

    /* 3. 把子串填进腾出来的位置 */
    for (i = 0; i < len_sub; i++) {
        s[pos + i] = sub[i];
    }

    return 1;
}

/* 去掉 fgets 读进来的行末回车 */
void trim_newline(char *s)
{
    int i = 0;
    while (s[i] != '\0' && s[i] != '\n') {
        i++;
    }
    if (s[i] == '\n') {
        s[i] = '\0';
    }
}

int main(void)
{
    char s[MAXLEN];
    char sub[MAXLEN];
    char line[64];
    int pos;
    int len_s;

    printf("请输入原字符串：");
    fgets(s, sizeof(s), stdin);
    trim_newline(s);

    printf("请输入插入位置（在第 pos 个字符之后插入，0 表示插在最前面）：");
    fgets(line, sizeof(line), stdin);
    sscanf(line, "%d", &pos);

    printf("请输入要插入的子串：");
    fgets(sub, sizeof(sub), stdin);
    trim_newline(sub);

    len_s   = str_len(s);

    printf("\n插入前：\"%s\"（长度 %d）\n", s, len_s);

    if (insert_str(s, pos, sub)) {
        printf("插入后：\"%s\"（长度 %d）\n", s, str_len(s));
    } else {
        printf("插入位置 %d 不合法（应在 0 ~ %d 之间），原字符串不变。\n", pos, len_s);
        printf("原字符串：\"%s\"\n", s);
    }

    return 0;
}
