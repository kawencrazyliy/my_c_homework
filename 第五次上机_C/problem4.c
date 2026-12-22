/*
 * 第五次上机  第 4 题
 *
 * 插入排序，要求输出每一轮排序的结果。
 * 测试数据：6 5 3 1 8 7 2 4
 *
 * 插入排序思想：把数组看成“已排序的前半部分”和“未排序的后半部分”。
 * 每一轮取出未排序部分的第一个元素 key，在已排序部分从后往前找位置，
 * 比 key 大的元素依次后移，腾出位置后把 key 插进去。
 *
 * 编译：gcc problem4.c -o problem4
 */

#include <stdio.h>

#define MAXN 100

/* 打印数组 */
void print_array(const int a[], int n)
{
    int i;
    for (i = 0; i < n; i++) {
        printf("%d ", a[i]);
    }
    printf("\n");
}

/* 插入排序，每轮输出一次结果 */
void insertion_sort(int a[], int n)
{
    int i, j, key;

    printf("初始：");
    print_array(a, n);

    for (i = 1; i < n; i++) {
        key = a[i];                 /* 取出这一轮要插入的元素 */
        j = i - 1;

        /* 比 key 大的元素逐个后移一位 */
        while (j >= 0 && a[j] > key) {
            a[j + 1] = a[j];
            j--;
        }
        a[j + 1] = key;             /* 插入到空出来的位置 */

        printf("第 %d 轮：", i);
        print_array(a, n);
    }
}

int main(void)
{
    int a[MAXN];
    int n, i;

    printf("请输入整数个数 n：");
    scanf("%d", &n);

    printf("请输入 %d 个整数：", n);
    for (i = 0; i < n; i++) {
        scanf("%d", &a[i]);
    }

    printf("\n插入排序过程：\n");
    insertion_sort(a, n);

    return 0;
}
