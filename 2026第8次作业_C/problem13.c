/*
 * 第 8 次作业  第 5 章  第 13 题
 *
 * 输出二维整型数组中“行上为最大、列上为最小”的元素（称为鞍点）及其位置。
 * 若不存在任何鞍点，则输出相应提示信息。
 *
 * 鞍点定义：a[i][j] 是第 i 行的最大值，同时是第 j 列的最小值。
 * 注意：一行里可能出现多个并列的最大值，只要它同时也是所在列的最小值，
 *       就算鞍点，所以程序会输出全部满足条件的元素。
 *
 * 编译：gcc problem13.c -o problem13
 */

#include <stdio.h>

#define N 4                 /* 矩阵阶数，可改成 3、5 等 */

int main(void)
{
    int a[N][N];
    int rowmax[N];          /* rowmax[i] = 第 i 行的最大值 */
    int colmin[N];          /* colmin[j] = 第 j 列的最小值 */
    int i, j;
    int found = 0;          /* 找到的鞍点个数 */

    /* ---------- 1. 输入矩阵 ---------- */
    printf("请输入 %d 行，每行 %d 个整数：\n", N, N);
    for (i = 0; i < N; i++) {
        for (j = 0; j < N; j++) {
            scanf("%d", &a[i][j]);
        }
    }

    /* ---------- 2. 预存每行的最大值 ---------- */
    for (i = 0; i < N; i++) {
        rowmax[i] = a[i][0];
        for (j = 1; j < N; j++) {
            if (a[i][j] > rowmax[i]) {
                rowmax[i] = a[i][j];
            }
        }
    }

    /* ---------- 3. 预存每列的最小值 ---------- */
    for (j = 0; j < N; j++) {
        colmin[j] = a[0][j];
        for (i = 1; i < N; i++) {
            if (a[i][j] < colmin[j]) {
                colmin[j] = a[i][j];
            }
        }
    }

    /* ---------- 4. 输出原矩阵 ---------- */
    printf("\n原矩阵：\n");
    for (i = 0; i < N; i++) {
        for (j = 0; j < N; j++) {
            printf("%4d", a[i][j]);
        }
        printf("\n");
    }

    /* ---------- 5. 逐个检查是否既是行最大又是列最小 ---------- */
    printf("\n");
    for (i = 0; i < N; i++) {
        for (j = 0; j < N; j++) {
            if (a[i][j] == rowmax[i] && a[i][j] == colmin[j]) {
                printf("找到鞍点：a[%d][%d] = %d（第 %d 行第 %d 列）\n",
                       i, j, a[i][j], i + 1, j + 1);
                found++;
            }
        }
    }

    if (found == 0) {
        printf("该数组中不存在鞍点。\n");
    } else {
        printf("\n共找到 %d 个鞍点。\n", found);
    }

    return 0;
}
