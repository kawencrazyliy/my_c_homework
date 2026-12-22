#include <stdio.h>


int word_score(const char *s)
{
    int sum = 0;

    while (*s != '\0') {
        if (*s >= 'A' && *s <= 'Z') {
            sum += *s - 'A' + 1;
        } else if (*s >= 'a' && *s <= 'z') {
            sum += *s - 'a' + 1;
        }
        s++;
    }

    return sum;
}

int main(void)
{
    char word[100];
    int len = 0;
    int i;

    /* 先把题目里的三个经典单词算出来，方便对照 */
    printf("题目中的三个例子：\n");
    printf("  Knowledge = %d\n", word_score("Knowledge"));
    printf("  Workhard  = %d\n", word_score("Workhard"));
    printf("  Attitude  = %d\n\n", word_score("Attitude"));

    /* 再让用户输入一个单词 */
    printf("请输入一个由英文字母组成的单词：");
    scanf("%99s", word);

    /* 统计长度，并在输出里显示"每个字母贡献多少分"，便于验算 */
    while (word[len] != '\0') {
        len++;
    }

    printf("\n单词 \"%s\" 的分数计算过程：\n  ", word);
    for (i = 0; i < len; i++) {
        int v = 0;
        if (word[i] >= 'A' && word[i] <= 'Z') {
            v = word[i] - 'A' + 1;
        } else if (word[i] >= 'a' && word[i] <= 'z') {
            v = word[i] - 'a' + 1;
        }
        printf("%c=%d", word[i], v);
        if (i < len - 1) {
            printf(" + ");
        }
    }
    printf("\n\n单词 \"%s\" 的分数 = %d\n", word, word_score(word));

    return 0;
}
