// 成员 B：数据与方块系统
// AI 使用说明：使用 ChatGPT 辅助编写代码、解释旋转公式、添加注释和测试。
#include "game.h"   // 使用组长定义的 Block、棋盘大小和函数声明
#include <cstdlib>  // 提供随机数函数 rand()

// game.h 用 extern 声明共享变量，这里给它们分配空间并设置初始值。
// 四个下标依次是 [方块类型][旋转状态][行][列]，都从 0 开始。
// 例如 g_shapes[1][0][1][2] 表示 O 型初始状态的第 2 行、第 3 列。
int g_shapes[7][4][4][4] = { 0 };
// 棋盘有 20 行、10 列。0 表示空格，1～7 表示已固定的方块。
// 访问棋盘时先写行号 y，再写列号 x，即 g_board[y][x]。
int g_board[HEIGHT][WIDTH] = {0};

Block g_cur = {0, 0, 3, 0};  // 当前方块，依次填写类型、旋转状态、x、y
int   g_next = 0;              // 下一个方块的类型编号
int   g_score = 0;             // 当前分数
int   g_lines = 0;             // 累计消除的行数
int   g_level = 1;             // 从第 1 级开始
Scene g_scene = SCENE_START;   // 启动时显示开始菜单
bool  g_running = true;
bool  g_resetDropTimer = false; // 主循环消费：重置下落计时器

// 按 I、O、T、S、Z、J、L 的顺序定义颜色，下标直接对应方块类型。
COLORREF g_colors[7] = {
    RGB(0, 220, 235),   // I：青色
    RGB(255, 215, 0),   // O：黄色
    RGB(170, 75, 230),  // T：紫色
    RGB(70, 200, 80),   // S：绿色
    RGB(230, 65, 65),   // Z：红色
    RGB(65, 105, 225),  // J：蓝色
    RGB(255, 145, 45)   // L：橙色
};
int g_startDelay = 500;  // 初始下落间隔，单位为毫秒。
int g_speedStep = 50;    // 每升一级减少的间隔，单位为毫秒。

// 1. 游戏启动时调用一次，提前算好每种方块的四个方向。
void initShapes()
{
    // 每个方块用 4 行 4 列表示。只看数字 1，就能看出方块的形状。
    // 1 表示这个格子有方块，0 表示这个格子是空的。
    int initialShapes[7][4][4] = {
        {   // 编号 0，I 型
            {0, 0, 0, 0},
            {1, 1, 1, 1},
            {0, 0, 0, 0},
            {0, 0, 0, 0}
        },
        {   // 编号 1，O 型
            {0, 1, 1, 0},
            {0, 1, 1, 0},
            {0, 0, 0, 0},
            {0, 0, 0, 0}
        },
        {   // 编号 2，T 型
            {0, 1, 0, 0},
            {1, 1, 1, 0},
            {0, 0, 0, 0},
            {0, 0, 0, 0}
        },
        {   // 编号 3，S 型
            {0, 1, 1, 0},
            {1, 1, 0, 0},
            {0, 0, 0, 0},
            {0, 0, 0, 0}
        },
        {   // 编号 4，Z 型
            {1, 1, 0, 0},
            {0, 1, 1, 0},
            {0, 0, 0, 0},
            {0, 0, 0, 0}
        },
        {   // 编号 5，J 型
            {1, 0, 0, 0},
            {1, 1, 1, 0},
            {0, 0, 0, 0},
            {0, 0, 0, 0}
        },
        {   // 编号 6，L 型
            {0, 0, 1, 0},
            {1, 1, 1, 0},
            {0, 0, 0, 0},
            {0, 0, 0, 0}
        }
    };

    // type 从 0 到 6，依次处理七种方块。
    for (int type = 0; type < 7; type++) {
        // 第一步：把上面画好的方块复制到初始方向（旋转状态 0）。
        for (int row = 0; row < 4; row++) {
            for (int col = 0; col < 4; col++) {
                g_shapes[type][0][row][col] = initialShapes[type][row][col];
            }
        }

        // 第二步：确定旋转区域的边长。
        // I 型需要 4 格宽，O 型在 4×4 的正中央，转完仍占原来的四格。
        // 其余五种在左上角的 3×3 区域内转动，中心格是 (1, 1)。
        int size = 3;
        if (type == 0 || type == 1) {
            size = 4;
        }

        // 第三步：每次把上一个方向顺时针转 90 度，依次得到状态 1、2、3。
        for (int rot = 1; rot < 4; rot++) {
            for (int row = 0; row < 4; row++) {
                for (int col = 0; col < 4; col++) {
                    // 3×3 区域外的最后一行和最后一列始终为空。
                    if (row >= size || col >= size) {
                        g_shapes[type][rot][row][col] = 0;
                        continue;
                    }

                    // 旧列号变成新行号。旧行越靠上，新列就越靠右。
                    // 例如 T 型顶部的格子 (0, 1) 转到 (1, 2)。
                    // 因为新行号是 1，新列号是 3 - 1 - 0 = 2。
                    int newRow = col;
                    int newCol = size - 1 - row;
                    int value = g_shapes[type][rot - 1][row][col];
                    g_shapes[type][rot][newRow][newCol] = value;
                }
            }
        }
    }
}

// 2. 开局或重新开始时，逐行清空棋盘。
void initBoard()
{
    for (int row = 0; row < HEIGHT; row++) {
        for (int col = 0; col < WIDTH; col++) {
            g_board[row][col] = 0;
        }
    }
}

// 3. 根据传入的类型编号（0～6）创建一个方块，交给调用者。
Block makeBlock(int type)
{
    Block block;
    block.type = type;
    block.rot = 0;  // 使用初始方向
    block.x = 3;    // 4×4 方框左上角的列号，向右增大
    block.y = -2;    // 4×4 方框左上角的行号，向下增大

    // 方框的左上角可能是空格。例如 O 型从方框的第 1 列开始占格。
    // 所以当它移动到 x = -1 时，最左边的实际占用列是 -1 + 1 = 0。
    return block;
}

// 4. 随机选一种方块。主程序启动时调用一次 srand() 设置随机种子。
int randType()
{
    // 非负整数除以 7 的余数只能是 0～6，正好对应七种方块。
    int type = std::rand() % 7;
    return type;
}
