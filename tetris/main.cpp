#ifdef UNICODE
#undef UNICODE
#endif // UNICODE
#include <easyx.h>
#include <chrono>
#include "game.h"

int main() {
	initShapes();
	initgraph(WIDTH * CELL + 120, HEIGHT * CELL);
	BeginBatchDraw();
	ExMessage msg = { 0 };
	auto last = std::chrono::steady_clock::now();
	while (g_running) {
		auto start_time = std::chrono::steady_clock::now();
		switch (g_scene) {
		case SCENE_START: {
			handleStartInput(msg);
			last = std::chrono::steady_clock::now();
			drawStart();
			FlushBatchDraw();
			auto end_time = std::chrono::steady_clock::now();
			auto delta = std::chrono::duration_cast<std::chrono::milliseconds>(end_time - start_time).count();
			if (delta < 1000 / FPS) {
				Sleep(1000 / FPS - delta);
			}
			break;
		}
		case SCENE_PLAYING: {
			//处理输入
			handleInput(msg);
			if (g_resetDropTimer) {
				last = std::chrono::steady_clock::now();
				g_resetDropTimer = false;
			}
			//更新数据
			auto now = std::chrono::steady_clock::now();
			auto elapsed = std::chrono::duration_cast<std::chrono::milliseconds>(now - last).count();
			if (elapsed >= getDropInterval()) {
				if (!tryMoveDown()) {
					if (isGameOver(g_cur)) {
						setScene(SCENE_GAMEOVER);
						break;
					}
					mergeBlock();
					g_cur = makeBlock(randType());
				}
				addScore(clearLines());
				last = now;
			}
			//渲染画面
			drawBoard();
			drawGhost(getGhostBlock());
			drawBlock(g_cur);
			drawInfo();
			FlushBatchDraw();
			//控制帧率
			auto end_time = std::chrono::steady_clock::now();
			auto delta = std::chrono::duration_cast<std::chrono::milliseconds>(end_time - start_time).count();
			if (delta < 1000 / FPS) {
				Sleep(1000 / FPS - delta);
			}
			break;
		}
		case SCENE_PAUSED: {
			handlePauseInput(msg);
			last = std::chrono::steady_clock::now();
			drawBoard();
			drawBlock(g_cur);
			drawInfo();
			drawGhost(getGhostBlock());
			drawPause();
			FlushBatchDraw();
			auto end_time = std::chrono::steady_clock::now();
			auto delta = std::chrono::duration_cast<std::chrono::milliseconds>(end_time - start_time).count();
			if (delta < 1000 / FPS) {
				Sleep(1000 / FPS - delta);
			}
			break;
		}
		case SCENE_GAMEOVER: {
			handleGameOverInput(msg);
			last = std::chrono::steady_clock::now();
			drawGameOver();
			FlushBatchDraw();
			auto end_time = std::chrono::steady_clock::now();
			auto delta = std::chrono::duration_cast<std::chrono::milliseconds>(end_time - start_time).count();
			if (delta < 1000 / FPS) {
				Sleep(1000 / FPS - delta);
			}
			break;
		}
		}
	}

	closegraph();

	return 0;
}
