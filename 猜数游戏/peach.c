#include<stdio.h>
int main()
{
    int i ;
    int sum = 1 ;
    for( i = 1 ; i <= 9 ; i++ )
    {
        sum = ( sum + 1 ) * 2 ;
    }
    printf("第一天桃子总数是%ld\n" , sum ) ;
    return 0 ;
}