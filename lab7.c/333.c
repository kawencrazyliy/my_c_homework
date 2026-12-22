#include <stdio.h>

int wordscore(const char *s)
{
    int sum = 0;
    for(int i=0; s[i]!='\0';i++)
    {
        if(s[i]>='a'&&s[i]<='z'){
            sum += s[i]-'a'+1;
        }else if(s[i]>='A'&&s[i]<='Z'){
            sum += s[i]-'A'+1;
        }
    }
    return sum;
}

int main()
{
    char s[100];
    printf("enter a word:");
    scanf("%s",s);
    printf("the score is: %d\n",wordscore(s));
    return 0;
}



