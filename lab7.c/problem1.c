#include <stdio.h>

#define MAXN 10


void matrix_multi(int a[][MAXN], int b[][MAXN], int c[][MAXN], int n)
{
    int i, j, k;

    for (i = 0; i < n; i++) {
        for (j = 0; j < n; j++) {
            c[i][j] = 0;
            for (k = 0; k < n; k++) {
                c[i][j] += a[i][k] * b[k][j];
            }
        }
    }
}


void matrix_copy(int a[][MAXN], int b[][MAXN], int n)
{
    int i, j;

    for (i = 0; i < n; i++) {
        for (j = 0; j < n; j++) {
            a[i][j] = b[i][j];
        }
    }
}


void matrix_power(int a[][MAXN], int n, int m, int result[][MAXN])
{
    int i, j, k;
    int temp[MAXN][MAXN];
/* A 的 0 次幂 = 单位矩阵 */
    if (m == 0) {                       
        for (i = 0; i < n; i++) {
            for (j = 0; j < n; j++) {
                result[i][j] = (i == j);
            }
        }
        return;
    }

    matrix_copy(result, a, n);
    for (k = 1; k < m; k++) {
        matrix_multi(result, a, temp, n);
        matrix_copy(result, temp, n);
    }
}

int main(void)
{
    int n, m, i, j;
    int a[MAXN][MAXN];
    int result[MAXN][MAXN];

    printf("输入矩阵阶数 n：\n");
    scanf("%d", &n);
    for (i = 0; i < n; i++) {
        for (j = 0; j < n; j++) {
            printf("矩阵元素 a[%d][%d]：\n", i, j);
            scanf("%d", &a[i][j]);
        }
    }
    printf("输入幂次 m：\n");
    scanf("%d", &m);

    matrix_power(a, n, m, result);

    printf("A的%d次幂:\n", m);
    for (i = 0; i < n; i++) {
        for (j = 0; j < n; j++) {
            printf("%d ", result[i][j]);
        }
        printf("\n");
    }

    return 0;
}
