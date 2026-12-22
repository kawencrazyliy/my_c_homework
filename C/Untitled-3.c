12 23 456#include <stdio.h>

void GetMaxMin(int a, int b, int c, int *max, int *min);

int main(){
    int num1,num2,num3,max,min;
    printf("三个整数：");
    scanf("%d %d %d",&num1,&num2,&num3);
    GetMaxMin(num1,num2,num3,&max,&min);
    printf("最大值：%d\n",max);
    printf("最小值：%d\n",min);
    return 0;
}

void GetMaxMin(int a, int b, int c, int *max, int *min){
    *max=a;
    *min=a;
    if(b>*max){
        *max=b;
    }
    if(c>*max){
        *max=c;
    }
    if(b<*min){
        *min=b;
    }
    if(c<*min){
        *min=c;
    }
}


