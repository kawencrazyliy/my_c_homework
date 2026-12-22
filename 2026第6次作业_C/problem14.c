/*
 * 2026 第 6 次作业    第三章  二、编程题
 *
 * 第 14 题：猴子吃桃问题。
 *    第一天吃掉总数的一半多一个，第二天又吃掉剩下的一半多一个，
 *    以后每天吃掉前一天剩下的一半多一个。到第十天准备吃的时候，
 *    只剩下一个桃子。求第一天开始吃的时候一共有多少个桃子。
 *
 * 逆推思路: 设某天开始吃之前有 x 个，则当天吃掉 x/2 + 1 个，
 *    剩下 x - (x/2 + 1) = x/2 - 1 个。
 *    反过来: x = (剩下 + 1) * 2。
 *    已知第 10 天开始吃时有 1 个，往前推 9 次即得第 1 天的数量。
 *
 * 编译：gcc problem14.c -o problem14
 * 运行：problem14
 */

#include <stdio.h>

int main(void)
{
    int remain = 1;     /* 第 10 天准备吃时剩下的桃子数 */
    int total;          /* 第 1 天开始吃时的桃子总数   */
    int day;
    int eaten;

    /* 1. 逆推: 从第 9 天推到第 1 天 */
    for (day = 9; day >= 1; day--) {
        remain = (remain + 1) * 2;
    }
    total = remain;

    printf("第一天开始吃的时候共有 %d 个桃子。\n\n", total);

    /* 2. 正推验算: 从第 1 天开始逐天模拟，看第 10 天是否正好剩 1 个 */
    printf("验算过程:\n");
    remain = total;
    for (day = 1; day <= 9; day++) {
        eaten = remain / 2 + 1;         /* 吃掉一半多一个 */
        remain -= eaten;
        printf("  第 %2d 天吃掉 %4d 个，还剩 %4d 个\n", day, eaten, remain);
    }
    printf("  第 10 天准备吃时剩下 %d 个桃子。\n", remain);

    return 0;
}
