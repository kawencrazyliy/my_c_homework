#include <stdio.h>

int main() {
    int a1=10,a2=3,a3,i;
    printf("%d\n%d\n",a1,a2);
    for(i=3;i<10;i++)
    {
        a3=a1+3*a2;
        printf("%d\n",a3);
        a1=a2;
        a2=a3;
    }
    return 0;  
}