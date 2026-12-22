#pragma once
#include <easyx.h>
#include <conio.h>
#include <time.h>
#include <tchar.h>
#include <iostream>

// ===== 成员 A 负责维护：全组唯一接口文件 =====
// 规则：头文件只写"声明"——类型定义、编译期常量、extern 变量声明、函数原型。
//       函数体、全局变量实体一律写在 .cpp 源文件里。
// 接口一旦定好，任何人不得私自改函数签名；要改先组内同步。

// ---- 编译期常量 ----
// const 在 C++ 中是内部链接，每个源文件各持一份副本、不分配全局存储，
// 且可作数组维度使用，因此按惯例保留在头文件；它们不是"变量实体"。
const int WIDTH = 10;                           // 棋盘列数：一行 10 个格子
const int HEIGHT = 20;                          // 棋盘行数：一列 20 个格子
const int CELL = 40;                            // 每个格子的边长（像素），窗口尺寸由此算出
const int SHAPE_SIZE = 4;                       // 方块形状用 4x4 数组表示，边长固定为 4
const int FPS = 60;

// ---- 类型定义 ----
enum Scene {                                    // 场景枚举：用一个状态变量表示当前界面
    SCENE_START,                                // 0 开始菜单：可设置速度，回车开始
    SCENE_PLAYING,                              // 1 游戏中：方块下落、玩家操作
    SCENE_PAUSED,                               // 2 暂停：画面定格，回车继续
    SCENE_GAMEOVER                              // 3 游戏结束：显示分数，R 重新开始
};                                              // 枚举结束；每个值本质是整数 0~3

struct Block {                                  // 方块结构体：一种通用类型，七种方块共用
    int type;                                   // 方块类型 0~6，对应 I/O/T/S/Z/J/L
    int rot;                                    // 旋转状态 0~3，共四种形态
    int x, y;                                   // 方块左上角在棋盘中的列号 x、行号 y
};

// ---- 全局变量声明（实体均在 data.cpp 定义）----
// 下面的 extern 只是"声明有个变量"，不分配内存；真正定义只有 data.cpp 一处。
extern int     g_shapes[7][4][4][4];            // 形状表：[类型][旋转][行][列]，值 1 表示该格有方块
extern int     g_board[HEIGHT][WIDTH];          // 棋盘：[行][列]，0=空格，1~7=方块类型+1
extern Block   g_cur;                           // 当前正在下落的方块
extern int     g_next;                          // 下一个方块的类型（0~6），用于预览
extern int     g_score;                         // 当前得分，消行时按等级加成
extern int     g_lines;                         // 累计消除的行数，每满 2 行升一级
extern int     g_level;                         // 当前等级，等级越高下落越快
extern Scene   g_scene;                         // 当前场景，主循环 switch(g_scene) 据此分发
extern COLORREF g_colors[7];                    // 七种方块的颜色表，索引 0~6 对应 type
extern int     g_startDelay;                    // 开始界面设定：初始下落间隔(ms)，范围 100~1000
extern int     g_speedStep;                     // 开始界面设定：每升一级减少的间隔(ms)，范围 0~100
extern bool    g_running;                       // 游戏主循环是否继续
extern bool    g_resetDropTimer;                // 锁定方块后请求主循环重置下落计时

// ---- 函数原型：data.cpp（成员 B）----
void  initShapes();                             // 生成 7 种方块的 4 个旋转态，填入 g_shapes
void  initBoard();                              // 把棋盘 g_board 所有格清 0
Block makeBlock(int type);                      // 按类型造一个新方块，出生在第 3 列第 0 行
int   randType();                               // 返回 0~6 的随机整数，作为方块类型

// ---- 函数原型：logic.cpp（成员 C）----
bool canPlace(Block b);                         // 碰撞检测：位置合法返回 true，越界或撞到已有方块返回 false
void mergeBlock();                              // 落地固定：把当前方块写进棋盘 g_board
int  clearLines();                              // 消除所有满行，返回本次消除的行数
void addScore(int lines);                       // 按消除行数加分并更新等级（每 10 行升一级）
bool tryMoveDown();                             // 尝试下移一格：成功返回 true，到底返回 false
Block getGhostBlock();                          //算出方块直线最终落点
bool isGameOver(Block b);                       // 结束判定：新方块出生就放不下时返回 true
int  getDropInterval();                         // 算出当前下落间隔，下限 50ms

// ---- 函数原型：render.cpp（成员 D）----
void drawBoard();                               // 清屏、画棋盘上已固定的彩色方块
void drawBlock(Block b);                        // 画指定方块（通常用于当前正在下落的 g_cur）
void drawInfo();                                // 在右侧信息区显示分数、等级、消行数和操作提示
void drawGhost(Block b);                        // 显示预览
void drawStart();                               // 画开始菜单：标题、速度参数、调参提示
void drawPause();                               // 画暂停提示，覆盖在定格画面上
void drawGameOver();                            // 画结束画面：最终分数与重开提示

// ---- 函数原型：playinput.cpp（成员 A）----
void handleInput(ExMessage& msg);                             // 游戏中输入：方向键移动/旋转、空格直落、P 暂停
void setScene(Scene s);                         // 只切换 g_scene，不重置数据（暂停恢复保留棋盘）
void resetGame();                               // 重置棋盘、方块、分数、等级，保留速度设定

// ---- 函数原型：sceneinput.cpp（成员 D）----
void handleStartInput(ExMessage& msg);                        // 开始界面输入：↑↓ 调速、←→ 调加速、回车开始
void handlePauseInput(ExMessage& msg);                        // 暂停界面输入：回车继续游戏
void handleGameOverInput(ExMessage& msg);                     // 结束界面输入：按 R 返回开始界面
