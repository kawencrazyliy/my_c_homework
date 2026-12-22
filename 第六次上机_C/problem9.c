#include <stdio.h>
#include <stdlib.h>

int **make_magic(int n)
{
    int **a;
    int i, j, k;
    int ni, nj;

    a = (int **)malloc((size_t)n * sizeof(int *));
    if (a == NULL) {
        return NULL;
    }
    for (i = 0; i < n; i++) {
        a[i] = (int *)calloc((size_t)n, sizeof(int));
        if (a[i] == NULL) {
            int t;
            for (t = 0; t < i; t++) {
                free(a[t]);
            }
            free(a);
            return NULL;
        }
    }

    i = 0;
    j = n / 2;
    for (k = 1; k <= n * n; k++) {
        a[i][j] = k;

        ni = (i - 1 + n) % n;
        nj = (j + 1) % n;
        if (a[ni][nj] != 0) {

            ni = (i + 1) % n;
            nj = j;
        }
        i = ni;
        j = nj;
    }

    return a;
}

int main(void)
{
    int **a;
    int n, i, j;

    printf("请输入幻方的阶数 n（奇数）：");
    scanf("%d", &n);
    if (n % 2 == 0) {
        printf("%d 是偶数，奇阶幻方要求 n 为奇数。\n", n);
        return 1;
    }

    a = make_magic(n);
    if (a == NULL) {
        printf("内存分配失败。\n");
        return 1;
    }

    printf("\n%d 阶幻方：\n", n);
    for (i = 0; i < n; i++) {
        for (j = 0; j < n; j++) {
            printf("%5d", a[i][j]);
        }
        printf("\n");
    }

    for (i = 0; i < n; i++) {
        free(a[i]);
    }
    free(a);

    return 0;
}
