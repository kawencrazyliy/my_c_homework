/*
 * 第 9 次作业  第 6 章  第 8 题
 *
 * 一个班有 4 个学生，5 门课程，分别编写 3 个函数实现：
 *   a) 求第一门课的平均分；
 *   b) 找出有两门以上课程不及格的学生，输出他们的学号、
 *      全部课程成绩及平均分；
 *   c) 找出平均分在 90 分以上或全部课程成绩在 85 分以上的学生。
 *
 * 4 个学生的成绩直接初始化为：
 *   {90,41,65,59,57}, {85,97,93,95,88},
 *   {25,61,61,21,62}, {55,90,33,66,55}
 *
 * 编译：gcc problem8.c -o problem8
 */

#include <stdio.h>

#define STUDENTS 4              /* 学生人数 */
#define COURSES  5              /* 课程门数 */
#define PASS     60             /* 及格线   */

/* 计算某个学生 5 门课的平均分 */
double average_of_student(int score[][COURSES], int k)
{
    int j;
    int sum = 0;

    for (j = 0; j < COURSES; j++) {
        sum += score[k][j];
    }
    return (double)sum / COURSES;
}

/* a) 求第一门课的平均分 */
double average_of_first_course(int score[][COURSES], int n)
{
    int i;
    int sum = 0;

    for (i = 0; i < n; i++) {
        sum += score[i][0];     /* 第 0 列就是第一门课 */
    }
    return (double)sum / n;
}

/* b) 找出有两门以上课程不及格的学生，输出学号、全部成绩、平均分 */
void show_failing(int score[][COURSES], int n)
{
    int i, j;
    int fail;                   /* 不及格的门数 */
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
                   average_of_student(score, i), fail);
            found++;
        }
    }
    if (found == 0) {
        printf("   没有这样的学生。\n");
    }
}

/* c) 找出平均分在 90 分以上、或全部课程成绩在 85 分以上的学生 */
void show_excellent(int score[][COURSES], int n)
{
    int i, j;
    int all_high;               /* 是否全部课程都在 85 分以上 */
    double avg;
    int found = 0;

    printf("\nc) 平均分在 90 分以上或全部课程成绩在 85 分以上的学生：\n");
    for (i = 0; i < n; i++) {
        avg = average_of_student(score, i);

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
    int i, j;

    /* 先打印成绩表，方便对照 */
    printf("成绩表（%d 个学生，%d 门课）：\n", STUDENTS, COURSES);
    printf("        课1  课2  课3  课4  课5\n");
    for (i = 0; i < STUDENTS; i++) {
        printf("学号 %d:", i + 1);
        for (j = 0; j < COURSES; j++) {
            printf("%5d", score[i][j]);
        }
        printf("\n");
    }

    printf("\na) 第一门课的平均分：%.2f\n\n",
           average_of_first_course(score, STUDENTS));

    show_failing(score, STUDENTS);
    show_excellent(score, STUDENTS);

    return 0;
}
