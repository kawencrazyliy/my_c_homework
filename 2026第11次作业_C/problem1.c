/*
 * 第十一次作业   第 7 章   第 1 题
 *
 * 编写一个函数，由实参传递一个字符串，统计此字符串中字母、数字、
 * 空格和其他字符的个数，在主函数中输入字符串及输出上述统计结果。
 *
 * 说明：一个函数只能 return 一个值，这里要带回 4 个统计结果，
 *       所以用"指针参数"把结果写回主函数的变量——指针最常用的场景之一。
 *
 * 编译：gcc problem1.c -o problem1
 */

#include <stdio.h>

#define MAXLEN 200

/*
 * 统计字符串 s 中各类字符的个数。
 * 结果通过指针参数带回：*letters、*digits、*spaces、*others
 */
void count_chars(const char *s, int *letters, int *digits, int *spaces, int *others)
{
    *letters = 0;
    *digits  = 0;
    *spaces  = 0;
    *others  = 0;

    while (*s != '\0') {
        if ((*s >= 'a' && *s <= 'z') || (*s >= 'A' && *s <= 'Z')) {
            (*letters)++;               /* 英文大小写字母 */
        } else if (*s >= '0' && *s <= '9') {
            (*digits)++;                /* 数字 */
        } else if (*s == ' ') {
            (*spaces)++;                /* 空格 */
        } else {
            (*others)++;                /* 其他字符：标点、符号等 */
        }
        s++;                            /* 指针后移一个字符 */
    }
}

int main(void)
{
    char s[MAXLEN];
    int letters, digits, spaces, others;
    int len = 0;

    printf("请输入一行字符串：");
    fgets(s, sizeof(s), stdin);

    /* fgets 会把行末的回车 '\n' 一起读进来，要先去掉，
       否则它会被当成"其他字符"多算一个 */
    while (s[len] != '\0') {
        len++;
    }
    if (len > 0 && s[len - 1] == '\n') {
        s[len - 1] = '\0';
    }

    count_chars(s, &letters, &digits, &spaces, &others);

    printf("\n字符串：\"%s\"\n", s);
    printf("  字母：%d 个\n", letters);
    printf("  数字：%d 个\n", digits);
    printf("  空格：%d 个\n", spaces);
    printf("  其他：%d 个\n", others);
    printf("  （共 %d 个字符）\n", letters + digits + spaces + others);

    return 0;
}
