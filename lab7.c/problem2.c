#include <stdio.h>

void count_chars(const char *s, int *letters, int *digits, int *spaces, int *others)
{
    *letters = 0;
    *digits  = 0;
    *spaces  = 0;
    *others  = 0;

    while (*s != '\0') {
        if ((*s >= 'a' && *s <= 'z') || (*s >= 'A' && *s <= 'Z')) {
            (*letters)++;
        } else if (*s >= '0' && *s <= '9') {
            (*digits)++;
        } else if (*s == ' ') {
            (*spaces)++;
        } else {
            (*others)++;
        }
        s++;tttttttttttttt
    }
}

int main(void)
{
    char s[100];
    int letters, digits, spaces, others;
    int len = 0;

    printf("请输入一行字符串：");
    fgets(s, sizeof(s), stdin);

    /* fgets 会把行末的回车 '\n' 一起读进来，要先去掉，否则它会被当成"其他字符"多算一个 */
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


    return 0;
}
