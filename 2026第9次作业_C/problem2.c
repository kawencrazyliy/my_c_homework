/*
 * 第 9 次作业  第 6 章  第 2 题
 *
 * 有 n 个整数，把前面的各数顺序向后移 m 个位置，
 * 最后 m 个数变成前面 m 个数。
 * 要求：编写函数实现处理过程，主函数负责输入和输出。
 *
 * 例：1 2 3 4 5 6，m = 3  →  4 5 6 1 2 3
 *
 * 编译：gcc problem2.c -o problem2
 */

#include <stdio.h>

#define MAXN 100

/*
 * 把数组 a 的前 n 个元素循环右移 m 位。
 * 做法：先把最后 m 个元素暂存，再把前面的元素整体后移 m 位，
 *       最后把暂存的 m 个元素放到数组最前面。
 */
void move_right(int a[], int n, int m)
{
    int temp[MAXN];
    int i;

    m = m % n;                  /* m 可能大于 n，先取余；m 是 n 的倍数时不用动 */
    if (m == 0) {
        return;
    }

    /* 第 1 步：把最后 m 个元素暂存到 temp */
    for (i = 0; i < m; i++) {
        temp[i] = a[n - m + i];
    }

    /* 第 2 步：前面 n-m 个元素整体后移 m 位
       必须从后往前搬，否则前面的元素会把后面的覆盖掉 */
    for (i = n - m - 1; i >= 0; i--) {
        a[i + m] = a[i];
    }

    /* 第 3 步：把暂存的 m 个元素放到最前面 */
    for (i = 0; i < m; i++) {
        a[i] = temp[i];
    }
}

int main(void)
{
    int a[MAXN];
    int n, m, i;

    printf("请输入整数个数 n（不超过 %d）：", MAXN);
    scanf("%d", &n);

    printf("请输入 %d 个整数：", n);
    for (i = 0; i < n; i++) {
        scanf("%d", &a[i]);
    }

    printf("请输入后移的位数 m：");
    scanf("%d", &m);

    printf("\n移动前：");
    for (i = 0; i < n; i++) {
        printf("%d ", a[i]);
    }
    printf("\n");

    move_right(a, n, m);

    printf("移动后：");
    for (i = 0; i < n; i++) {
        printf("%d ", a[i]);
    }
    printf("\n");

    return 0;
}
