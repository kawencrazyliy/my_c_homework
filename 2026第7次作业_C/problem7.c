/*
 * 第 7 题：分段函数求值
 *
 *           x          , x < 1
 *     y =   2x - 1     , 1 <= x <= 10
 *           3x - 11    , x > 10
 *
 * 输入：一个整数 x
 * 输出：Y=<y>
 *
 * 编译：gcc problem7.c -o problem7
 */

#include <stdio.h>

int main(void)
{
    int x, y;

    scanf("%d", &x);

    if (x < 1)
    {
        y = x;
    }
    else if (x >= 1 && x <= 10)
    {
        y = 2 * x - 1;
    }
    else
    {
        y = 3 * x - 11;
    }

    printf("Y=%d", y);

    return 0;
}
