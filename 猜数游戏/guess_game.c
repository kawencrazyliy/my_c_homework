/*
 * 猜数游戏（C 语言实现）
 *
 * 规则：
 *   1. 程序随机产生一个 1~100 之间的整数；
 *   2. 玩家从键盘反复输入整数来猜；
 *   3. 没猜中时提示"猜大了"或"猜小了"；
 *   4. 猜中时告诉玩家一共猜了几次；
 *   5. 最多允许猜 20 次，次数用完仍未猜中则公布答案。
 *
 * 编译： gcc guess_game.c -o guess_game.exe
 */

#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define LOW      1          /* 随机数下限           */
#define HIGH   100          /* 随机数上限           */
#define MAX_TRY 20          /* 最多允许猜的次数     */

int main(void)
{
    int target;             /* 计算机随机产生的数   */
    int guess;              /* 玩家猜的数           */
    int tries = 0;          /* 已经有效猜测的次数   */
    int c;

    srand((unsigned)time(NULL));                        /* 用当前时间做随机种子 */
    target = rand() % (HIGH - LOW + 1) + LOW;            /* 产生 LOW~HIGH 的整数 */

    printf("========================================\n");
    printf("              猜 数 游 戏\n");
    printf("========================================\n");
    printf("我心里想好了一个 %d~%d 之间的整数，\n", LOW, HIGH);
    printf("你有 %d 次机会把它猜出来。\n\n", MAX_TRY);

    while (tries < MAX_TRY) {
        printf("【第 %2d 次 / 共 %d 次】请输入你的猜测: ", tries + 1, MAX_TRY);

        if (scanf("%d", &guess) != 1) {                 /* 输入的不是整数 */
            if (feof(stdin)) {                          /* 输入流已结束（Ctrl+Z）*/
                printf("\n输入结束，游戏提前中止。\n");
                printf("正确答案是 %d。\n\n", target);
                return 0;
            }
            printf("  输入无效，请输入一个整数。\n\n");
            while ((c = getchar()) != '\n' && c != EOF) /* 清掉这一行剩余字符 */
                ;
            continue;                                   /* 无效输入不计次数 */
        }
        tries++;

        if (guess == target) {                          /* 猜中 */
            printf("\n★ 恭喜你，猜对啦！\n");
            printf("  答案是 %d，你一共猜了 %d 次。\n\n", target, tries);
            return 0;
        }

        if (guess > target) {
            printf("  猜大了，往小一点试试~\n\n");
        } else {
            printf("  猜小了，往大一点试试~\n\n");
        }
    }

    printf("\n%d 次机会全部用完，游戏结束。\n", MAX_TRY);
    printf("正确答案是 %d，下次一定行~\n\n", target);

    return 0;
}
