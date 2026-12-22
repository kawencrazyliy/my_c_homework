/*
 * 第 12 次作业  第 7 章  第 7 题
 *
 * 输入 10 个字符串，按字典顺序（升序）排序输出。
 * 要求：输入、输出、排序分别用函数实现，主函数只是调用这些函数。
 *
 * 编译：gcc problem7.c -o problem7
 */

#include <stdio.h>
#include <string.h>

#define N      10       /* 字符串个数 */
#define MAXLEN 100      /* 每个字符串的最大长度（含 '\0'） */

/* 输入函数：读入 n 个字符串（整行读入，可含空格） */
void input_strings(char s[][MAXLEN], int n)
{
    int i;
    int len;

    for (i = 0; i < n; i++) {
        fgets(s[i], MAXLEN, stdin);

        /* 去掉行末的换行符和可能残留的回车符 */
        len = (int)strlen(s[i]);
        while (len > 0 && (s[i][len - 1] == '\n' || s[i][len - 1] == '\r')) {
            s[i][len - 1] = '\0';
            len--;
        }
    }
}

/* 排序函数：冒泡排序，用 strcmp 比较，用 strcpy 交换 */
void sort_strings(char s[][MAXLEN], int n)
{
    int i, j;
    char temp[MAXLEN];

    for (i = 0; i < n - 1; i++) {
        for (j = 0; j < n - 1 - i; j++) {
            if (strcmp(s[j], s[j + 1]) > 0) {
                strcpy(temp, s[j]);
                strcpy(s[j], s[j + 1]);
                strcpy(s[j + 1], temp);
            }
        }
    }
}

/* 输出函数：每行输出一个字符串 */
void output_strings(char s[][MAXLEN], int n)
{
    int i;

    for (i = 0; i < n; i++) {
        printf("%s\n", s[i]);
    }
}

int main(void)
{
    char s[N][MAXLEN];

    input_strings(s, N);
    sort_strings(s, N);
    output_strings(s, N);

    return 0;
}
