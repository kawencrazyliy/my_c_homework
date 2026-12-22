/*
 * 2026 第 6 次作业    第三章  二、编程题
 *
 * 第 12 题：输入一个整数，求它含有多少个 2 的因子。
 *    例如: 8 含有 3 个 2 的因子，10 含有 1 个，15 不含 2 的因子。
 *
 * 算法: 只要还能被 2 整除，就除以 2 并计一次数，直到除不尽为止。
 *       因子个数与正负号无关，负数先取绝对值；0 含有无穷多个 2 的因子。
 *
 * 编译：gcc problem12.c -o problem12
 * 运行：problem12
 */

#include <stdio.h>

int main(void)
{
    int num;            /* 原始输入          */
    int n;              /* 取绝对值后的副本  */
    int count = 0;      /* 2 的因子个数      */

    printf("请输入一个整数: ");
    scanf("%d", &num);

    /* 0 = 0 * 2^k 对任意 k 成立，因子个数没有上界，要单独说明 */
    if (num == 0) {
        printf("0 含有无穷多个 2 的因子。\n");
        return 0;
    }

    n = (num < 0) ? -num : num;     /* 只与绝对值有关 */

    while (n % 2 == 0) {
        n /= 2;
        count++;
    }

    printf("%d 含有 %d 个 2 的因子。\n", num, count);

    return 0;
}
