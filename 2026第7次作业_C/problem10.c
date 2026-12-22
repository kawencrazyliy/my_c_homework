#include <stdio.h>

/* 判断整数 n 的十进制表示中是否含有数字 d */
int has_digit(int n, int d)
{
    while (n > 0) {
        if (n % 10 == d) {
            return 1;
        }
        n /= 10;
    }
    return 0;
}

int main(void)
{
    int i;
    int count = 0;      /* 满足条件的个数 */
    long sum = 0;       /* 满足条件的数的和 */

    printf("1~999 中能被 3 整除、且至少有一位数字是 5 的整数：\n\n");

    for (i = 1; i <= 999; i++) {
        if (i % 3 == 0 && has_digit(i, 5)) {
            printf("%4d", i);
            count++;
            sum += i;
            if (count % 10 == 0) {
                printf("\n");       /* 每行打印 10 个 */
            }
        }
    }

    if (count % 10 != 0) {
        printf("\n");
    }

    printf("\n共 %d 个，它们的和 = %ld\n", count, sum);
    return 0;
}
