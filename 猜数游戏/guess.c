#include <stdio.h>
#include <stdlib.h>
#include <time.h>

int main()
{
    int target, guess,max=0,attempts = 0;
    srand((unsigned int)time(NULL));
    target = rand() % max+1;

    printf("input max: \n",);
    scanf("%d", &max);
    while(attempts < max)
    {
        printf("第%d次猜数： ", attempts + 1);
        scanf("%d", &guess);
        

        if(guess < target)
    
        {
            printf("小了\n");
        }
        else if(guess > target)
        {
            printf("大了\n");
        }
        else
        {
            printf("猜对了，你用了 %d 次。\n", attempts+1, target);
            break;
        }
        attempts++;
    }

    return 0;
}