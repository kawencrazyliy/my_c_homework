/*
 * 第 8 次作业  第 5 章  第 12 题
 *
 * 求二维整型数组 a[N][N] 中每一行元素的最大值，存入一维数组 b[N]，
 * 最后把 b[N] 中的数从小到大排序输出。
 *
 * 编译：gcc problem12.c -o problem12
 */

#include <stdio.h>

#define N 4                 /* 矩阵阶数，可改成 3、5 等 */

int main(void)
{
    int a[N][N];
    int b[N];
    int i, j, tmp;

    /* ---------- 1. 输入矩阵 ---------- */
    printf("请输入 %d 行，每行 %d 个整数：\n", N, N);
    for (i = 0; i < N; i++) {
        for (j = 0; j < N; j++) {
            scanf("%d", &a[i][j]);
        }
    }

    /* ---------- 2. 求每一行的最大值 ---------- */
    for (i = 0; i < N; i++) {
        b[i] = a[i][0];             /* 先假设第一个元素最大 */
        for (j = 1; j < N; j++) {
            if (a[i][j] > b[i]) {
                b[i] = a[i][j];
            }
        }
    }

    /* ---------- 3. 输出原矩阵和 b[] ---------- */
    printf("\n原矩阵：\n");
    for (i = 0; i < N; i++) {
        for (j = 0; j < N; j++) {
            printf("%4d", a[i][j]);
        }
        printf("\n");
    }

    printf("\n每行的最大值 b[]：");
    for (i = 0; i < N; i++) {
        printf("%4d", b[i]);
    }
    printf("\n");

    /* ---------- 4. 冒泡排序，从小到大 ---------- */
    for (i = 0; i < N - 1; i++) {
        for (j = 0; j < N - 1 - i; j++) {
            if (b[j] > b[j + 1]) {          /* 前大后小就交换 */
                tmp = b[j];
                b[j] = b[j + 1];
                b[j + 1] = tmp;
            }
        }
    }

    printf("排序后 b[]：");
    for (i = 0; i < N; i++) {
        printf("%4d", b[i]);
    }
    printf("\n");

    return 0;
}
