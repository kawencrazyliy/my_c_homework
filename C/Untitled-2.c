#include <stdio.h>

int main(){
    int a,b=1;
    for(a=1; a<=10; a++){
        b*=a;
        printf("%d!=%d\n",a,b);
    }
    return 0;
}