#include <stdio.h>

int main()
{
    int a,b,c,num;
    for(a=1;a<=9;a++){
        for(b=1;b<=9;b++){
            for(c=1;c<=9;c++){
                num=a*10000+2000+b*100+30+c;
                if(num%23==0){
                    printf("%d\n",num);
                }
            }
        }
    }
    return 0;
}