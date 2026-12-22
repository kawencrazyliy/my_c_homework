#include "game.h"

// 1. 开始界面输入：↑↓ 调速、←→ 调加速、回车开始
void handleStartInput(ExMessage& msg) {
	while (peekmessage(&msg, EX_KEY)) {
		if (msg.message == WM_KEYDOWN) {
			switch (msg.vkcode) {
			case VK_UP: // 向上方向键 (↑)
				g_startDelay += 50;
				if (g_startDelay > 1000) g_startDelay = 1000;
				break;
			case VK_DOWN: // 向下方向键 (↓)
				g_startDelay -= 50;
				if (g_startDelay < 100) g_startDelay = 100;
				break;
			case VK_LEFT: // 向左方向键 (←)
				g_speedStep -= 5;
				if (g_speedStep < 0) g_speedStep = 0;
				break;
			case VK_RIGHT: // 向右方向键 (→)
				g_speedStep += 5;
				if (g_speedStep > 100) g_speedStep = 100;
				break;
			case VK_RETURN: // 回车键
				if (msg.prevdown) break; // 忽略按住回车产生的自动重复
				resetGame(); // 调用 A 的 resetGame 函数重置数据
				setScene(SCENE_PLAYING); // 调用 A 的 setScene 函数切换场景
				break;
			case VK_ESCAPE:
				if (msg.prevdown) break;
				g_running = false;
				break;
			}
		}
	}
}

// 2. 暂停界面输入：回车继续游戏
void handlePauseInput(ExMessage& msg) {
	while (peekmessage(&msg, EX_KEY)) {
		if (msg.message == WM_KEYDOWN) {
			if (msg.vkcode == VK_RETURN && !msg.prevdown) { // 回车键，忽略自动重复
				setScene(SCENE_PLAYING);
			}
		}
	}
}

// 3. 结束界面输入：按 R 返回开始界面
void handleGameOverInput(ExMessage& msg) {
	while (peekmessage(&msg, EX_KEY)) {
		if (msg.message == WM_KEYDOWN) {
			if (msg.vkcode == 0x52 && !msg.prevdown) { // 按 R，忽略自动重复
				setScene(SCENE_START);
			}
		}
	}
}

//
void handleInput(ExMessage& msg) {
	while (peekmessage(&msg, EX_KEY)) {
		if (msg.message == WM_KEYDOWN) {
			switch (msg.vkcode) {
			case VK_UP: { // 向上方向键 (↑)
				if (msg.prevdown) break; // 忽略旋转键的自动重复
				// 原地旋转优先，放不下再左右各试两格；失败时原方块完全不变。
				static const int kickX[5] = { 0, -1, 1, -2, 2 };
				Block rotated = g_cur;
				rotated.rot = (g_cur.rot + 1) % 4;
				for (int i = 0; i < 5; i++) {
					rotated.x = g_cur.x + kickX[i];
					if (canPlace(rotated)) {
						g_cur = rotated;
						break;
					}
				}
				break;
			}
			case VK_DOWN: // 向下方向键 (↓)
				if (!tryMoveDown()) {
					mergeBlock();
					g_cur = makeBlock(randType());
					g_resetDropTimer = true;
				}
				addScore(clearLines());
				break;
			case VK_LEFT: // 向左方向键 (←)
				g_cur.x--;
				if (!canPlace(g_cur)) g_cur.x++;
				break;
			case VK_RIGHT: // 向右方向键 (→)
				g_cur.x++;
				if (!canPlace(g_cur)) g_cur.x--;
				break;
			case VK_SPACE: // 空格键
				if (msg.prevdown) break; // 忽略按住空格的自动重复
				g_cur = getGhostBlock();
				mergeBlock();
				g_cur = makeBlock(randType());
				addScore(clearLines());
				g_resetDropTimer = true;
				break;
			case 0X50: // 按 P
				if (msg.prevdown) break;
				setScene(SCENE_PAUSED);
				break;
			case VK_ESCAPE:
				if (msg.prevdown) break;
				setScene(SCENE_GAMEOVER);
				break;
			}
		}
	}
}

//
void setScene(Scene s) {
	g_scene = s;
}

//
void resetGame() {
	initBoard();
	g_next = 0;              // 下一个方块的类型编号
	g_score = 0;             // 当前分数
	g_lines = 0;             // 累计消除的行数
	g_level = 1;             // 从第 1 级开始
	g_cur = makeBlock(randType()); // 新开局重置当前方块：类型、旋转、坐标全部重来
	g_resetDropTimer = false;
}
