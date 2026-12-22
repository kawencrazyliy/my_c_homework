#include <stdio.h>

void get_longest_word(const char *s, char *out);

int main(void)
{
    char s[100];
    char out[100];
    int i;

    fgets(s, (int)sizeof(s), stdin);

    
    for (i = 0; s[i] != '\0'; i++) {
        if (s[i] == '\n' || s[i] == '\r') {/* 去掉换行*/
            s[i] = '\0';
            break;
        }
    }

    get_longest_word(s, out);
    printf("%s\n", out);
    return 0;
}

void get_longest_word(const char *s, char *out)
{
    int i = 0;
    int best_start = 0;
    int best_len = 0;
    int k;

    while (s[i] != '\0') {
        int start;
        int len;

        
        while (s[i] == ' ') {                /* 跳过空格 */
            i++;
        }
        start = i;
        while (s[i] != '\0' && s[i] != ' ') {/* 走到末尾 */
            i++;
        }

        len = i - start;

       
        if (len > best_len) {
            best_len = len;
            best_start = start;
        }
    }

    for (k = 0; k < best_len; k++) {
        out[k] = s[best_start + k];
    }
    out[best_len] = '\0';
}

