#include <stdio.h>

#define MAXLEN 1000

void encode(const char *src, char *dst);

int main(void)
{
    int n, k;
    char s[MAXLEN];
    char out[MAXLEN * 2];

    scanf("%d", &n);

    for (k = 0; k < n; k++) {
        scanf("%s", s);
        encode(s, out);
        printf("%s\n", out);
    }

    return 0;
}



void encode(const char *source, char *dst)
{
    int i = 0;

    while (source[i] != '\0') {
        int count = 1;
  
        while (source[i + count] == source[i]) {     /*判断i到哪里连续*/
            count++;
        }

        
        if (count > 1) {
            dst += sprintf(dst, "%d", count);
        }
        *dst = source[i];
        dst++;

        i += count;
    }

    *dst = '\0';
}

