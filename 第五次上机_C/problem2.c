/*
 * 第五次上机  第 2 题
 *
 * 输入 n 个整数（n < 10），排序后输出。
 * 排序的原则由函数的一个参数决定：
 *   参数值为 1  → 按递减（从大到小）顺序排序
 *   否则        → 按递增（从小到大）顺序排序
 *
 * 编译：gcc problem2.c -o problem2
 */

#include <stdio.h>

#define MAXN 10

/*
 * 对数组 a 的前 n 个元素排序。
 * order == 1 时递减，否则递增。
 */
void sort_array(int a[], int n, int order)
{
    int i, j, tmp;

    for (i = 0; i < n - 1; i++) {
        for (j = 0; j < n - 1 - i; j++) {
            if (order == 1) {
                if (a[j] < a[j + 1]) {          /* 递减：前小后大就交换 */
                    tmp = a[j];
                    a[j] = a[j + 1];
                    a[j + 1] = tmp;
                }
            } else {
                if (a[j] > a[j + 1]) {          /* 递增：前大后小就交换 */
                    tmp = a[j];
                    a[j] = a[j + 1];
                    a[j + 1] = tmp;
                }
            }
        }
    }
}

int main(void)
{
    int a[MAXN];
    int n, i, order;

    printf("请输入整数个数 n（n < %d）：", MAXN);
    scanf("%d", &n);

    printf("请输入 %d 个整数：", n);
    for (i = 0; i < n; i++) {
        scanf("%d", &a[i]);
    }

    printf("请输入排序原则（1 = 递减，其他值 = 递增）：");
    scanf("%d", &order);

    printf("\n排序前：");
    for (i = 0; i < n; i++) {
        printf("%d ", a[i]);
    }

    sort_array(a, n, order);

    printf("\n排序后：");
    for (i = 0; i < n; i++) {
        printf("%d ", a[i]);
    }
    printf("\n");

    return 0;
}
