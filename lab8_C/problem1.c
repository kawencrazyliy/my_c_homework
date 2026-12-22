#include <stdio.h>

void remove_stars(char *s)
{
    int i;
    int dst = 0;
    /*开头不管*/
    while (s[dst] == '*') {
        dst++;
    }

    for (i = dst; s[i] != '\0'; i++) {
        if (s[i] != '*') {/*是*就不管，不是就复制*/
            s[dst] = s[i];
            dst++;
        }
    }


    s[dst] = '\0';
}

int main(void)
{
    char s[1000];
    int i;

    printf("input: ");
    fgets(s, (int)sizeof(s), stdin);

  
    for (i = 0; s[i] != '\0'; i++) {
        if (s[i] == '\n' || s[i] == '\r') { /*去换行*/
            s[i] = '\0';
            break;
        }
    }

    remove_stars(s);

    printf("output: %s\n", s);
    return 0;
}
