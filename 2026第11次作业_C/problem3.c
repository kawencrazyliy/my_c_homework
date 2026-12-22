/*
 * 第十一次作业   第 7 章   第 3 题
 *
 * 实现函数 char *strstr(char *s1, char *s2)，并在 main 函数中调用。
 *   功能：在 s1 中查找整个 s2 第一次出现的位置，返回指向该位置的指针；
 *         如果 s2 没有完整出现在 s1 中，返回 NULL；
 *         如果 s2 是空字符串，返回 s1。
 *   例如在 "Ever tried. Ever failed. No matter. Try again. Fail again.
 *            Fail better." 中查找 "again"。
 *
 * 命名说明：题目要求函数名为 strstr，但标准库 <string.h> 已经有同名的
 *   函数，直接定义会冲突（gcc 报 conflicting types）。
 *   本程序没有 include <string.h>，为了保险把函数命名为 my_strstr。
 *   若老师要求函数名必须是 strstr，把 my_strstr 改回 strstr，
 *   编译时加 -fno-builtin-strstr 即可（见文件末尾注释）。
 *
 * 编译：gcc problem3.c -o problem3
 */

#include <stdio.h>

#define MAXLEN 200

/*
 * 在 s1 中查找 s2 第一次出现的位置，返回该位置的指针；找不到返回 NULL。
 * 算法：让 s1 的指针从左到右逐格试，每到一个位置就用 s2 逐字符比对，
 *       一旦某个字符对不上就换下一个起点；能一路比到 s2 的 '\0'，
 *       说明整串匹配，返回当前起点。
 */
char *my_strstr(const char *s1, const char *s2)
{
    const char *p;      /* 在当前匹配尝试中走 s1 */
    const char *q;      /* 在当前匹配尝试中走 s2 */

    /* 空串是任何字符串的子串，规定返回 s1 本身 */
    if (*s2 == '\0') {
        return (char *)s1;
    }

    for (; *s1 != '\0'; s1++) {
        p = s1;
        q = s2;
        while (*q != '\0' && *p == *q) {
            p++;
            q++;
        }
        if (*q == '\0') {           /* s2 全部比完了 → 匹配成功 */
            return (char *)s1;
        }
    }

    return NULL;                    /* 走到 s1 末尾还没找到 */
}

int main(void)
{
    const char *text =
        "Ever tried. Ever failed. No matter. Try again. Fail again. Fail better.";
    char line[MAXLEN];
    char *found;
    char *p;
    int offset;
    int count;

    printf("原字符串：\n  %s\n\n", text);

    /* 1. 题目给的示例：查找 "again" */
    printf("查找 \"again\"：\n");
    found = my_strstr(text, "again");
    if (found != NULL) {
        offset = (int)(found - text);       /* 两个指针相减 = 相隔几个字符 */
        printf("  第一次出现在偏移 %d 处（即第 %d 个字符）\n", offset, offset + 1);
        printf("  从该位置开始的内容：\"%s\"\n", found);
        printf("  该位置之前的 5 个字符：\"%.5s\"\n", found - 5);
    } else {
        printf("  没有找到。\n");
    }

    /* 2. "again" 其实出现了两次，用循环把所有位置都找出来 */
    printf("\n所有出现的位置：\n");
    count = 0;
    p = (char *)text;
    while ((found = my_strstr(p, "again")) != NULL) {
        count++;
        printf("  第 %d 次：偏移 %d\n", count, (int)(found - text));
        p = found + 1;                      /* 从下一个字符继续找 */
    }
    printf("  共出现 %d 次\n", count);

    /* 3. 找不到的情况 */
    printf("\n查找 \"xyz\"：");
    if (my_strstr(text, "xyz") == NULL) {
        printf("返回 NULL（未找到）\n");
    }

    /* 4. 查找空串 */
    printf("查找 \"\"（空串）：");
    found = my_strstr(text, "");
    if (found == text) {
        printf("返回 s1 本身，偏移 %d\n", (int)(found - text));
    } else {
        printf("返回值不是 s1\n");
    }

    /* 5. 让用户自己输入一个子串来查 */
    printf("\n请输入要查找的子串（直接回车则跳过）：");
    if (fgets(line, sizeof(line), stdin) != NULL) {
        int i = 0;
        while (line[i] != '\0' && line[i] != '\n') {
            i++;
        }
        if (line[i] == '\n') {
            line[i] = '\0';
        }
        if (line[0] != '\0') {
            found = my_strstr(text, line);
            if (found != NULL) {
                printf("  \"%s\" 第一次出现在偏移 %d 处\n", line, (int)(found - text));
            } else {
                printf("  没有找到 \"%s\"\n", line);
            }
        }
    }

    return 0;
}

/*
 * 如果必须使用 strstr 这个函数名，做法是：
 *   1) 不要写 #include <string.h>
 *   2) 把函数名 my_strstr 改回 strstr
 *   3) 编译时加 -fno-builtin-strstr：
 *        gcc -std=c11 -Wall -Wextra -fno-builtin-strstr problem3.c -o problem3
 *   这样编译器就不会用内置的 strstr 原型来检查你的定义了。
 */
