/*
 * 2026 第 6 次作业    第三章  二、编程题
 *
 * 第 8 题：给一个不多于 5 位的正整数，要求：
 *    ① 求出它是几位数；
 *    ② 分别打印出每一位数字；
 *    ③ 最后按逆序打印各位数字（如原数为 321，应输出 123）。
 *
 * 编译：gcc problem8.c -o problem8
 * 运行：problem8
 */

#include <stdio.h>

int main(void)
{
    int num;            /* 原始输入的数               */
    int n;              /* 用来逐位拆分的临时变量     */
    int digits[5];      /* 依次存放各位数字，[0] 为最高位 */
    int count = 0;      /* 位数                       */
    int i;

    printf("请输入一个不多于5位的正整数: ");
    scanf("%d", &num);

    /* 1. 求它是几位数 */
    if (num >= 10000)
        count = 5;
    else if (num >= 1000)
        count = 4;
    else if (num >= 100)
        count = 3;
    else if (num >= 10)
        count = 2;
    else
        count = 1;

    /* 2. 拆出每一位数字
     *    反复 % 10 取末位、/ 10 去掉末位，得到的是从低位到高位，
     *    所以先填到数组末尾，再往前挪，使 digits[0] 为最高位。 */
    n = num;
    for (i = count - 1; i >= 0; i--) {
        digits[i] = n % 10;
        n /= 10;
    }

    /* 3. 输出结果 */
    printf("%d 是 %d 位数\n", num, count);

    printf("每一位数字(从高位到低位): ");
    for (i = 0; i < count; i++) {
        printf("%d", digits[i]);
        if (i < count - 1)
            printf(" ");            /* 各位之间用空格隔开 */
    }
    printf("\n");

    /* 逆序打印: 从个位开始往回输出。
     * 注意这是"数字串"的逆序: 321 -> 123，而 120 -> 021（不是数值 21）。 */
    printf("逆序打印: ");
    for (i = count - 1; i >= 0; i--) {
        printf("%d", digits[i]);
    }
    printf("\n");

    return 0;
}
