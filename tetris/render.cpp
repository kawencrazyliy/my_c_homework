#include<stdio.h>
#include"game.h"
//画一个带边框的实心方块
void drawCell(int x, int y, COLORREF color) {
	setfillcolor(color);
	setlinecolor(RGB(50, 50, 50));//深灰色边框，有立体感
	fillrectangle(x * CELL, y * CELL, (x + 1) * CELL, (y + 1) * CELL);
}
//画空心方块（用于 Ghost 最终落点预览）
void drawEmptyCell(int x, int y, COLORREF color) {
	// 只画 45% 亮度的 3 像素空心边框，内部不填充，能透出网格线
	COLORREF dim = RGB(GetRValue(color) * 45 / 100,
	                   GetGValue(color) * 45 / 100,
	                   GetBValue(color) * 45 / 100);
	setlinecolor(dim);
	int left = x * CELL + 2;
	int top = y * CELL + 2;
	int right = (x + 1) * CELL - 2;
	int bottom = (y + 1) * CELL - 2;
	for (int k = 0; k < 3; k++) {
		line(left + k, top + k, right - k, top + k);
		line(right - k, top + k, right - k, bottom - k);
		line(right - k, bottom - k, left + k, bottom - k);
		line(left + k, bottom - k, left + k, top + k);
	}
}
// 清屏、画网格、画棋盘上已固定的彩色方块
void drawBoard() {
	cleardevice();//清屏
	//画背景网格线
	setlinecolor(RGB(40, 40, 40));
	for (int i = 0;i <= HEIGHT;i++) {
		line(0, i * CELL, WIDTH * CELL, i * CELL);//画水平网格线
	}
	for (int i = 0;i <= WIDTH;i++) {
		line(i * CELL, 0, i * CELL, HEIGHT*CELL );//画竖直网格线
	}
	// 遍历二维数组，画出已固定的方块
	for (int i = 0;i < HEIGHT;i++) {
		for (int j = 0;j < WIDTH;j++) {
			if (g_board[i][j] != 0) { // g_board 里为了区分空格，存的是类型+1，所以颜色索引要减 1
				drawCell(j, i, g_colors[g_board[i][j] - 1]);
			}
		}
	}
}
// 画指定方块（通常用于当前正在下落的 g_cur）
void drawBlock(Block b) {
	COLORREF color = g_colors[b.type];
	for (int i = 0;i < SHAPE_SIZE;i++) {
		for (int j = 0;j < SHAPE_SIZE;j++) {
			if (g_shapes[b.type][b.rot][i][j] == 1)
				drawCell(b.x + j, b.y + i, color);
		}
	}
}
// 在右侧信息区显示分数、等级、消行数和操作提示
void drawInfo() {
	int offsetX = WIDTH * CELL + 20;
	//右侧信息区域的X坐标偏移
	settextcolor(WHITE);
	settextstyle(20, 0, "微软雅黑");
	//打印分数等信息
	TCHAR strScore[50];
	_stprintf_s(strScore, _T("分数: %d"), g_score);
	outtextxy(offsetX, 50, strScore);
	TCHAR strLevel[50];
	_stprintf_s(strLevel, _T("等级: %d"), g_level);
	outtextxy(offsetX, 100, strLevel);
    TCHAR strLines[50];
	_stprintf_s(strLines, _T("消行: %d"), g_lines);
	outtextxy(offsetX, 150, strLines);
	// 操作提示
	settextstyle(18, 0, _T("微软雅黑"));
	settextcolor(RGB(180, 180, 180));
	outtextxy(offsetX, 250, _T("操作提示:"));
	outtextxy(offsetX, 280, _T("← → : 左右移动"));
	outtextxy(offsetX, 310, _T("↑    : 旋转方块"));
	outtextxy(offsetX, 340, _T("↓    : 加速下落"));
	outtextxy(offsetX, 370, _T("空格 : 直接落下"));
	outtextxy(offsetX, 400, _T("P/Esc: 暂停游戏"));
}
// 显示预览
void drawGhost(Block b) {
	COLORREF color = g_colors[b.type];
	for (int i = 0;i < SHAPE_SIZE;i++) {
		for (int j = 0;j < SHAPE_SIZE;j++) {
			if (g_shapes[b.type][b.rot][i][j] == 1)
				drawEmptyCell(b.x + j, b.y + i, color);
		}
	}
}
// 画开始菜单：标题、速度参数、调参提示
void drawStart() {
	cleardevice();
	settextcolor(WHITE);
	settextstyle(50, 0, _T("微软雅黑"));
	outtextxy(50, 100, _T("俄罗斯方块"));
	settextstyle(24, 0, _T("微软雅黑"));
	TCHAR strDelay[100];
	_stprintf_s(strDelay, _T("初始速度 (↑↓ 调整): %d ms"), g_startDelay);
	outtextxy(50, 250, strDelay);
	TCHAR strStep[100];
	_stprintf_s(strStep, _T("加速因子 (←→ 调整): %d ms/级"), g_speedStep);
	outtextxy(50, 300, strStep);
	settextcolor(RGB(255, 215, 0)); // 金黄色
	settextstyle(30, 0, _T("微软雅黑"));
	outtextxy(50, 450, _T("按 回车键 开始游戏"));
}
// 画暂停提示，覆盖在定格画面上
void drawPause() {
	// 画一个灰色背景框
	setfillcolor(RGB(50, 50, 50));
	fillrectangle(WIDTH * CELL / 2 - 100, HEIGHT * CELL / 2 - 50, WIDTH * CELL / 2 + 100, HEIGHT * CELL / 2 + 50);
	settextcolor(WHITE);
	settextstyle(40, 0, _T("微软雅黑"));
	outtextxy(WIDTH * CELL / 2 - 60, HEIGHT * CELL / 2 - 20, _T("已暂停"));
	settextstyle(20, 0, _T("微软雅黑"));
	outtextxy(WIDTH * CELL / 2 - 70, HEIGHT * CELL / 2 + 30, _T("按回车键继续..."));
}
// 画结束画面：最终分数与重开提示
void drawGameOver() {
	cleardevice();
	settextcolor(RGB(255, 50, 50)); // 红色
	settextstyle(60, 0, _T("微软雅黑"));
	outtextxy(WIDTH * CELL / 2 - 150, HEIGHT * CELL / 2 - 80, _T("游戏结束"));
	settextcolor(WHITE);
	settextstyle(30, 0, _T("微软雅黑"));
	TCHAR strScore[50];
	_stprintf_s(strScore, _T("最终得分: %d"), g_score);
	outtextxy(WIDTH * CELL / 2 - 80, HEIGHT * CELL / 2, strScore);
	settextcolor(RGB(255, 215, 0));
	settextstyle(25, 0, _T("微软雅黑"));
	outtextxy(WIDTH * CELL / 2 - 120, HEIGHT * CELL / 2 + 80, _T("按 R 键 重新开始"));
}
