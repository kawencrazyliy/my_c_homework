/*
 * 第 12 次作业  第 7 章  第 11 题
 *
 * 输入一行字符串，内有数字字符和非数字字符。
 * 调用函数求该字符串中数字子串里最大的数字，并在主程序中显示该数字
 * （字符串中数字子串不超过 10 个）。
 *
 * 例：a123b345.6x876.1y76t
 *     数字子串为 123、345.6、876.1、76，最大的是 876.1。
 *
 * 数字子串的取法：一段连续的数字，若后面紧跟"."且"."后还有数字，
 * 则连同小数点及其后面的数字一起算作一个数字子串（如 345.6）。
 *
 * 编译：gcc problem11.c -o problem11
 */

#include <stdio.h>
#include <string.h>
#include <stdlib.h>

#define MAXLEN 1000

/* 判断字符 c 是否为数字 */
int is_digit(char c)
{
    return c >= '0' && c <= '9';
}

/*
 * 在字符串 s 中找出数值最大的数字子串，复制到 out 中（out 以 '\0' 结尾）。
 * 比较的是数值大小，不是字符串长度：
 *   876.1 > 345.6 > 123 > 76
 */
void max_number(const char *s, char *out)
{
    int i = 0;
    int best_start = 0;
    int best_len = 0;
    double best_val = -1.0;

    while (s[i] != '\0') {
        if (is_digit(s[i])) {
            int start = i;
            int len;
            char buf[MAXLEN];
            double val;

            /* 1. 先吃掉连续的整数部分 */
            while (is_digit(s[i])) {
                i++;
            }
            /* 2. 若有小数点且小数点后有数字，把小数部分也吃掉 */
            if (s[i] == '.' && is_digit(s[i + 1])) {
                i++;
                while (is_digit(s[i])) {
                    i++;
                }
            }

            len = i - start;

            /* 3. 把这段数字子串拷出来，转成 double 比较数值 */
            memcpy(buf, s + start, (size_t)len);
            buf[len] = '\0';
            val = atof(buf);

            /* 4. 用严格大于，并列时保留先出现的 */
            if (val > best_val) {
                best_val = val;
                best_start = start;
                best_len = len;
            }
        } else {
            i++;
        }
    }

    memcpy(out, s + best_start, (size_t)best_len);
    out[best_len] = '\0';
}

int main(void)
{
    char s[MAXLEN];
    char best[MAXLEN];
    int len;

    fgets(s, MAXLEN, stdin);

    /* 去掉行末换行符 */
    len = (int)strlen(s);
    while (len > 0 && (s[len - 1] == '\n' || s[len - 1] == '\r')) {
        s[len - 1] = '\0';
        len--;
    }

    max_number(s, best);

    printf("%s\n", best);

    return 0;
}
