/*
 * 第五次上机  第 3 题
 *
 * 将一个 5×5 的矩阵中最大的元素放在中心，
 * 4 个角分别放 4 个最小的元素
 * （顺序为从左到右、从上到下，依次从小到大存放）。
 * 编写一个函数实现，并在 main 中调用。
 *
 * 4 个角的依次位置：
 *   左上 (0,0) → 右上 (0,4) → 左下 (4,0) → 右下 (4,4)
 * 它们依次存放第 1 小、第 2 小、第 3 小、第 4 小的元素。
 *
 * 编译：gcc problem3.c -o problem3
 */

#include <stdio.h>

#define N 5

/* 交换两个整数 */
void swap(int *p, int *q)
{
    int t = *p;
    *p = *q;
    *q = t;
}

/*
 * 调整矩阵：
 *   最大值 → 中心 (2,2)
 *   4 个最小值 → 4 个角，按 左上、右上、左下、右下 顺序从小到大
 */
void arrange_matrix(int a[N][N])
{
    /* 4 个角的坐标，按“从左到右、从上到下”排列 */
    int corner[4][2] = { {0, 0}, {0, N - 1}, {N - 1, 0}, {N - 1, N - 1} };
    int occupied[N][N] = {0};       /* 已放好的位置标记 */
    int i, j, k;
    int pos_r, pos_c;               /* 当前找到的元素位置 */
    int value;                      /* 当前找到的元素值 */
    int first;                      /* 本轮是否还没找到任何候选 */

    /* ---------- 第 1 步：最大值放到中心 ---------- */
    pos_r = 0;
    pos_c = 0;
    for (i = 0; i < N; i++) {
        for (j = 0; j < N; j++) {
            if (a[i][j] > a[pos_r][pos_c]) {
                pos_r = i;
                pos_c = j;
            }
        }
    }
    swap(&a[pos_r][pos_c], &a[N / 2][N / 2]);
    occupied[N / 2][N / 2] = 1;

    /* ---------- 第 2 步：4 个最小值依次放 4 个角 ---------- */
    for (k = 0; k < 4; k++) {
        /* 在还没放好的位置里找最小值 */
        first = 1;
        pos_r = 0;
        pos_c = 0;
        value = 0;
        for (i = 0; i < N; i++) {
            for (j = 0; j < N; j++) {
                if (occupied[i][j]) {
                    continue;
                }
                if (first || a[i][j] < value) {
                    value = a[i][j];
                    pos_r = i;
                    pos_c = j;
                    first = 0;
                }
            }
        }
        swap(&a[pos_r][pos_c], &a[corner[k][0]][corner[k][1]]);
        occupied[corner[k][0]][corner[k][1]] = 1;
    }
}

int main(void)
{
    int a[N][N];
    int i, j;

    printf("请输入 %d×%d 矩阵（共 %d 个整数）：\n", N, N, N * N);
    for (i = 0; i < N; i++) {
        for (j = 0; j < N; j++) {
            scanf("%d", &a[i][j]);
        }
    }

    printf("\n原矩阵：\n");
    for (i = 0; i < N; i++) {
        for (j = 0; j < N; j++) {
            printf("%5d", a[i][j]);
        }
        printf("\n");
    }

    arrange_matrix(a);

    printf("\n调整后：\n");
    for (i = 0; i < N; i++) {
        for (j = 0; j < N; j++) {
            printf("%5d", a[i][j]);
        }
        printf("\n");
    }

    return 0;
}
