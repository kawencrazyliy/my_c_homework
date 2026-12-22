#include <stdio.h>

int main()
{
    float C, F;
    printf("输入华氏温度: ");
    if (scanf("%f", &F) != 1) {
        printf("输入无效，请输入数字\n");
        return 1;
    }
    C = (F - 32) * 5.0 / 9.0;
    printf("摄氏温度是: %.2f\n", C);
    return 0;
}
