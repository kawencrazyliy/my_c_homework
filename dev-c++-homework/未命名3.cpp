#include <stdio.h>

int main() 
{
    int year, month, day;
    printf("输入日期：");

    scanf("%d %d %d", &year, &month, &day);
    printf("输入的日期是：%d年%d月%d日\n", year, month, day);
    return 0;
}
