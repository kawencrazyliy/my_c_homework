#include <stdio.h>

#define STUDENTS 4              
#define COURSES  5              
#define PASS     60             

double average(int score[][COURSES], int k)
{
    int j;
    int sum = 0;

    for (j = 0; j < COURSES; j++) {
        sum += score[k][j];
    }
    return (double)sum / COURSES;
}

double average_of_first_course(int score[][COURSES], int n)
{
    int i;
    int sum = 0;

    for (i = 0; i < n; i++) {
        sum += score[i][0];     
    }
    return (double)sum / n;
}


void failing(int score[][COURSES], int n)
{
    int i, j;
    int fail;                   
    int found = 0;

    printf("b) 有两门以上课程不及格的学生：\n");
    for (i = 0; i < n; i++) {
        fail = 0;
        for (j = 0; j < COURSES; j++) {
            if (score[i][j] < PASS) {
                fail++;
            }
        }
        if (fail >= 2) {
            printf("   学号 %d：", i + 1);
            for (j = 0; j < COURSES; j++) {
                printf("%4d", score[i][j]);
            }
            printf("   平均分 %.2f（不及格 %d 门）\n",
                   average(score, i), fail);
            found++;
        }
    }
    if (found == 0) {
        printf("   没有这样的学生。\n");
    }
}


void excellent(int score[][COURSES], int n)
{
    int i, j;
    int all_high;              
    double avg;
    int found = 0;

    printf("\nc) 平均分在 90 分以上或全部课程成绩在 85 分以上的学生：\n");
    for (i = 0; i < n; i++) {
        avg = average(score, i);

        all_high = 1;
        for (j = 0; j < COURSES; j++) {
            if (score[i][j] < 85) {
                all_high = 0;
                break;
            }
        }

        if (avg >= 90 || all_high) {
            printf("   学号 %d：", i + 1);
            for (j = 0; j < COURSES; j++) {
                printf("%4d", score[i][j]);
            }
            printf("   平均分 %.2f", avg);
            if (avg >= 90) {
                printf("（平均分 90 以上）");
            } else {
                printf("（全部课程 85 以上）");
            }
            printf("\n");
            found++;
        }
    }
    if (found == 0) {
        printf("   没有这样的学生。\n");
    }
}

int main(void)
{
    int score[STUDENTS][COURSES] = {
        {90, 41, 65, 59, 57},
        {85, 97, 93, 95, 88},
        {25, 61, 61, 21, 62},
        {55, 90, 33, 66, 55}
    };

    printf("\na) 第一门课的平均分：%.2f\n\n",
           average_of_first_course(score, STUDENTS));

    failing(score, STUDENTS);
    excellent(score, STUDENTS);

    return 0;
}
