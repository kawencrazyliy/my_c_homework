// TetrisRepro - single-file Win32 GDI reproduction of the analysed Tetris.exe
// Build: g++ -std=c++17 -O2 -municode -mwindows -static ... -lgdi32 -luser32 -lwinmm

#ifndef UNICODE
#define UNICODE
#endif
#ifndef _UNICODE
#define _UNICODE
#endif

#include <windows.h>
#include <mmsystem.h>
#include <chrono>
#include <cstdarg>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cwchar>
#include <thread>

namespace {

constexpr int kCols = 10;
constexpr int kRows = 20;
constexpr int kCell = 40;
constexpr int kWidth = 520;
constexpr int kHeight = 800;

enum GameState { kMenu = 0, kPlaying = 1, kPaused = 2, kGameOver = 3 };

const COLORREF kPieceColors[7] = {
    0x00ebdc00, 0x0000d7ff, 0x00e64baa, 0x0050c846,
    0x004141e6, 0x00e16941, 0x002d91ff,
};

int g_board[kRows][kCols];  // 0 = empty, otherwise piece index + 1
int g_shapes[7][4][4][4];

int g_piece = 0;
int g_rot = 0;
int g_x = 3;
int g_y = 0;

int g_level = 1;
int g_factor = 50;        // ms per level
int g_speed = 500;        // initial drop interval, ms
int g_lines = 0;
int g_score = 0;
int g_state = kMenu;

bool g_running = true;
HWND g_hwnd = nullptr;
HDC g_memdc = nullptr;
HBITMAP g_bitmap = nullptr;
HFONT g_fonts[16] = {};
int g_fontHeights[16] = {};
int g_fontCount = 0;

std::chrono::steady_clock::time_point g_lastDrop;

void initShapes() {
    std::memset(g_shapes, 0, sizeof(g_shapes));
    // I
    for (int c = 0; c < 4; ++c) g_shapes[0][0][1][c] = 1;
    // O
    for (int r = 0; r < 2; ++r)
        for (int c = 1; c <= 2; ++c) g_shapes[1][0][r][c] = 1;
    // T
    g_shapes[2][0][0][1] = 1;
    for (int c = 0; c < 3; ++c) g_shapes[2][0][1][c] = 1;
    // S
    g_shapes[3][0][0][1] = g_shapes[3][0][0][2] = 1;
    g_shapes[3][0][1][0] = g_shapes[3][0][1][1] = 1;
    // Z
    g_shapes[4][0][0][0] = g_shapes[4][0][0][1] = 1;
    g_shapes[4][0][1][1] = g_shapes[4][0][1][2] = 1;
    // J
    g_shapes[5][0][0][0] = 1;
    for (int c = 0; c < 3; ++c) g_shapes[5][0][1][c] = 1;
    // L
    g_shapes[6][0][0][2] = 1;
    for (int c = 0; c < 3; ++c) g_shapes[6][0][1][c] = 1;

    // Same rotation rule as the original: new[k][size-1-i] = prev[i][k].
    // I and O use a 4x4 box, so O shifts inside its box across rotations.
    for (int p = 0; p < 7; ++p) {
        const int size = (p <= 1) ? 4 : 3;
        for (int rot = 1; rot < 4; ++rot) {
            int next[4][4] = {};
            for (int i = 0; i < size; ++i)
                for (int k = 0; k < size; ++k)
                    if (g_shapes[p][rot - 1][i][k])
                        next[k][size - 1 - i] = 1;
            std::memcpy(g_shapes[p][rot], next, sizeof(next));
        }
    }
}

bool fits(int piece, int rot, int x, int y) {
    for (int r = 0; r < 4; ++r) {
        for (int c = 0; c < 4; ++c) {
            if (!g_shapes[piece][rot][r][c]) continue;
            const int nx = x + c;
            const int ny = y + r;
            if (nx < 0 || nx >= kCols) return false;
            if (ny >= kRows) return false;
            if (ny >= 0 && g_board[ny][nx] != 0) return false;
        }
    }
    return true;
}

bool validForGameOver() {
    for (int r = 0; r < 4; ++r) {
        for (int c = 0; c < 4; ++c) {
            if (!g_shapes[g_piece][g_rot][r][c]) continue;
            const int nx = g_x + c;
            const int ny = g_y + r;
            if (nx < 0 || nx >= kCols) return false;
            if (static_cast<unsigned>(ny) >= static_cast<unsigned>(kRows))
                return false;  // also catches negative y, as in the original
            if (g_board[ny][nx] != 0) return false;
        }
    }
    return true;
}

bool tryMoveDown() {
    if (!fits(g_piece, g_rot, g_x, g_y + 1)) return false;
    ++g_y;
    return true;
}

void stampPiece() {
    for (int r = 0; r < 4; ++r)
        for (int c = 0; c < 4; ++c)
            if (g_shapes[g_piece][g_rot][r][c]) {
                const int nx = g_x + c, ny = g_y + r;
                if (nx >= 0 && nx < kCols && ny >= 0 && ny < kRows)
                    g_board[ny][nx] = g_piece + 1;
            }
}

int clearLines() {
    int cleared = 0;
    for (int r = kRows - 1; r >= 0; --r) {
        bool full = true;
        for (int c = 0; c < kCols; ++c)
            if (g_board[r][c] == 0) { full = false; break; }
        if (!full) continue;
        for (int rr = r; rr > 0; --rr)
            std::memcpy(g_board[rr], g_board[rr - 1], sizeof(g_board[0]));
        std::memset(g_board[0], 0, sizeof(g_board[0]));
        ++cleared;
        ++r;  // re-check the same row index, now holding shifted rows
    }
    return cleared;
}

void addScore(int n) {
    if (n <= 0) return;
    const int oldLines = g_lines;
    const int oldLevel = g_level;
    const int newLines = oldLines + n;
    const int delta = (newLines / 2) - (oldLines / 2);
    if (delta == 0) {
        g_score += oldLevel * 100 * n;
    } else if (delta == 1) {
        g_level = oldLevel + 1;
        const int linesToLevel = 2 - (oldLines % 2);
        const int remaining = n - linesToLevel;
        g_score += oldLevel * 100 * linesToLevel + g_level * 100 * remaining;
    } else {
        g_level = oldLevel + 2;
        g_score += g_level * 100 * n;
    }
    g_lines = newLines;
}

void spawnPiece() {
    g_piece = std::rand() % 7;
    g_rot = 0;
    g_x = 3;
    g_y = -2;
}

void startGame() {
    std::memset(g_board, 0, sizeof(g_board));
    g_score = 0;
    g_lines = 0;
    g_level = 1;
    g_state = kPlaying;
    spawnPiece();
    g_lastDrop = std::chrono::steady_clock::now();
}

void lockPiece() {
    if (!validForGameOver()) {
        g_state = kGameOver;
        return;
    }
    stampPiece();
    spawnPiece();
    addScore(clearLines());
    g_lastDrop = std::chrono::steady_clock::now();
}

void moveHorizontal(int dx) {
    if (fits(g_piece, g_rot, g_x + dx, g_y)) g_x += dx;
}

void rotateCW() {
    const int nextRot = (g_rot + 1) & 3;
    // Wall-kick offsets: no shift, then left/right up to two cells.
    static const int kOffsets[] = {0, -1, 1, -2, 2};
    for (int dx : kOffsets) {
        if (fits(g_piece, nextRot, g_x + dx, g_y)) {
            g_rot = nextRot;
            g_x += dx;
            return;
        }
    }
}

void hardDrop() {
    while (fits(g_piece, g_rot, g_x, g_y + 1)) ++g_y;
    lockPiece();
}

HFONT getFont(int height) {
    for (int i = 0; i < g_fontCount; ++i)
        if (g_fontHeights[i] == height) return g_fonts[i];
    if (g_fontCount >= 16) return g_fonts[0];
    HFONT font = CreateFontW(
        -height, 0, 0, 0, FW_NORMAL, FALSE, FALSE, FALSE,
        DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS,
        CLEARTYPE_QUALITY, DEFAULT_PITCH | FF_DONTCARE, L"Microsoft YaHei");
    g_fonts[g_fontCount] = font;
    g_fontHeights[g_fontCount] = height;
    ++g_fontCount;
    return font;
}

void drawText(HDC dc, int x, int y, int height, COLORREF color,
              const wchar_t* fmt, ...) {
    wchar_t buffer[256];
    va_list args;
    va_start(args, fmt);
    _vsnwprintf_s(buffer, _countof(buffer), _TRUNCATE, fmt, args);
    va_end(args);
    HFONT font = getFont(height);
    HGDIOBJ oldFont = SelectObject(dc, font);
    SetTextColor(dc, color);
    SetBkMode(dc, TRANSPARENT);
    TextOutW(dc, x, y, buffer, static_cast<int>(std::wcslen(buffer)));
    SelectObject(dc, oldFont);
}

void fillBox(HDC dc, int x, int y, int w, int h, COLORREF fill, COLORREF border) {
    HBRUSH brush = CreateSolidBrush(fill);
    HPEN pen = CreatePen(PS_SOLID, 1, border);
    HGDIOBJ oldBrush = SelectObject(dc, brush);
    HGDIOBJ oldPen = SelectObject(dc, pen);
    Rectangle(dc, x, y, x + w, y + h);
    SelectObject(dc, oldBrush);
    SelectObject(dc, oldPen);
    DeleteObject(brush);
    DeleteObject(pen);
}

void drawBoard(HDC dc) {
    HPEN gridPen = CreatePen(PS_SOLID, 1, RGB(0x28, 0x28, 0x28));
    HGDIOBJ oldPen = SelectObject(dc, gridPen);
    for (int x = 0; x <= kCols * kCell; x += kCell) {
        MoveToEx(dc, x, 0, nullptr);
        LineTo(dc, x, kRows * kCell);
    }
    for (int y = 0; y <= kRows * kCell; y += kCell) {
        MoveToEx(dc, 0, y, nullptr);
        LineTo(dc, kCols * kCell, y);
    }
    SelectObject(dc, oldPen);
    DeleteObject(gridPen);

    for (int r = 0; r < kRows; ++r) {
        for (int c = 0; c < kCols; ++c) {
            const int v = g_board[r][c];
            if (v == 0) continue;
            fillBox(dc, c * kCell, r * kCell, kCell, kCell,
                    kPieceColors[v - 1], 0x00323232);
        }
    }
}

void drawPieceCells(HDC dc, int piece, int rot, int px, int py,
                    COLORREF border) {
    for (int r = 0; r < 4; ++r)
        for (int c = 0; c < 4; ++c)
            if (g_shapes[piece][rot][r][c])
                fillBox(dc, (px + c) * kCell, (py + r) * kCell, kCell, kCell,
                        kPieceColors[piece], border);
}

// 投影只画空心轮廓，颜色取方块色的 45%，和实心方块区分开。
void drawGhostCells(HDC dc, int piece, int rot, int px, int py) {
    const COLORREF base = kPieceColors[piece];
    const COLORREF dim = RGB(GetRValue(base) * 45 / 100,
                             GetGValue(base) * 45 / 100,
                             GetBValue(base) * 45 / 100);
    HPEN pen = CreatePen(PS_SOLID, 3, dim);
    HGDIOBJ oldPen = SelectObject(dc, pen);
    HGDIOBJ oldBrush = SelectObject(dc, GetStockObject(NULL_BRUSH));
    for (int r = 0; r < 4; ++r) {
        for (int c = 0; c < 4; ++c) {
            if (!g_shapes[piece][rot][r][c]) continue;
            const int x = (px + c) * kCell;
            const int y = (py + r) * kCell;
            Rectangle(dc, x + 2, y + 2, x + kCell - 2, y + kCell - 2);
        }
    }
    SelectObject(dc, oldBrush);
    SelectObject(dc, oldPen);
    DeleteObject(pen);
}

void drawHud(HDC dc) {
    drawText(dc, 420, 50, 20, 0x00ffffff, L"分数: %d", g_score);
    drawText(dc, 420, 100, 20, 0x00ffffff, L"等级: %d", g_level);
    drawText(dc, 420, 150, 20, 0x00ffffff, L"消行: %d", g_lines);
    drawText(dc, 420, 250, 18, 0x00b4b4b4, L"操作提示:");
    drawText(dc, 420, 280, 18, 0x00b4b4b4, L"← → : 左右移动");
    drawText(dc, 420, 310, 18, 0x00b4b4b4, L"↑    : 旋转方块");
    drawText(dc, 420, 340, 18, 0x00b4b4b4, L"↓    : 加速下落");
    drawText(dc, 420, 370, 18, 0x00b4b4b4, L"空格 : 直接落下");
    drawText(dc, 420, 400, 18, 0x00b4b4b4, L"P/Esc: 暂停游戏");
}

void drawMenu(HDC dc) {
    drawText(dc, 50, 100, 50, 0x00ffffff, L"俄罗斯方块");
    drawText(dc, 50, 250, 24, 0x00ffffff, L"初始速度 (↑↓ 调整): %d ms", g_speed);
    drawText(dc, 50, 300, 24, 0x00ffffff, L"加速因子 (←→ 调整): %d ms/级", g_factor);
    drawText(dc, 50, 450, 50, 0x00d7ff, L"按 回车键 开始游戏");
}

void drawGameOver(HDC dc) {
    drawText(dc, 50, 320, 60, 0x003232ff, L"游戏结束");
    drawText(dc, 120, 400, 30, 0x00ffffff, L"最终得分: %d", g_score);
    drawText(dc, 80, 480, 25, 0x00d7ff, L"按 R 键 重新开始");
}

void render() {
    HDC dc = g_memdc;
    RECT full = {0, 0, kWidth, kHeight};
    HBRUSH black = static_cast<HBRUSH>(GetStockObject(BLACK_BRUSH));
    FillRect(dc, &full, black);

    if (g_state == kMenu) {
        drawMenu(dc);
        return;
    }
    if (g_state == kGameOver) {
        drawGameOver(dc);
        return;
    }

    drawBoard(dc);

    int ghostY = g_y;
    while (fits(g_piece, g_rot, g_x, ghostY + 1)) ++ghostY;
    drawGhostCells(dc, g_piece, g_rot, g_x, ghostY);
    drawPieceCells(dc, g_piece, g_rot, g_x, g_y, 0x00323232);
    drawHud(dc);

    if (g_state == kPaused) {
        HBRUSH box = CreateSolidBrush(0x00323232);
        RECT rect = {100, 350, 300, 450};
        FillRect(dc, &rect, box);
        DeleteObject(box);
        drawText(dc, 140, 380, 40, 0x00ffffff, L"已暂停");
        drawText(dc, 130, 430, 20, 0x00ffffff, L"按回车键继续...");
    }
}

void update() {
    if (g_state != kPlaying) return;
    const auto now = std::chrono::steady_clock::now();
    const double elapsed =
        std::chrono::duration<double, std::milli>(now - g_lastDrop).count();
    int delay = g_speed - (g_level - 1) * g_factor;
    if (delay < 50) delay = 50;
    if (elapsed < delay) return;
    g_lastDrop = now;
    if (!tryMoveDown()) lockPiece();
}

void onKeyDown(WPARAM key) {
    if (g_state == kMenu) {
        if (key == VK_RETURN) {
            startGame();
        } else if (key == VK_ESCAPE) {
            g_running = false;
        } else if (key == VK_UP) {
            g_speed += 50;
            if (g_speed > 1000) g_speed = 1000;
        } else if (key == VK_DOWN) {
            g_speed -= 50;
            if (g_speed < 100) g_speed = 100;
        } else if (key == VK_LEFT) {
            g_factor -= 5;
            if (g_factor < 0) g_factor = 0;
        } else if (key == VK_RIGHT) {
            g_factor += 5;
            if (g_factor > 100) g_factor = 100;
        }
        return;
    }
    if (g_state == kGameOver) {
        if (key == 'R') g_state = kMenu;
        return;
    }
    if (g_state == kPaused) {
        if (key == VK_RETURN) {
            g_state = kPlaying;
            g_lastDrop = std::chrono::steady_clock::now();
        }
        return;
    }
    // Playing
    switch (key) {
        case VK_LEFT: moveHorizontal(-1); break;
        case VK_RIGHT: moveHorizontal(1); break;
        case VK_UP: rotateCW(); break;
        case VK_DOWN:
            if (!tryMoveDown()) lockPiece();
            g_lastDrop = std::chrono::steady_clock::now();
            break;
        case VK_SPACE: hardDrop(); break;
        case 'P': g_state = kPaused; break;
        case VK_ESCAPE: g_state = kGameOver; break;
        default: break;
    }
}

LRESULT CALLBACK wndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch (msg) {
        case WM_PAINT: {
            PAINTSTRUCT ps;
            HDC dc = BeginPaint(hwnd, &ps);
            BitBlt(dc, 0, 0, kWidth, kHeight, g_memdc, 0, 0, SRCCOPY);
            EndPaint(hwnd, &ps);
            return 0;
        }
        case WM_ERASEBKGND:
            return 1;
        case WM_KEYDOWN:
            // Ignore OS auto-repeat for one-shot keys (space would otherwise
            // hard-drop several pieces in a row while held).
            if ((lParam & (1LL << 30)) &&
                (wParam == VK_SPACE || wParam == VK_UP ||
                 wParam == VK_RETURN || wParam == VK_ESCAPE ||
                 wParam == 'P' || wParam == 'R')) {
                return 0;
            }
            onKeyDown(wParam);
            return 0;
        case WM_CLOSE:
            g_running = false;
            DestroyWindow(hwnd);
            return 0;
        case WM_DESTROY:
            PostQuitMessage(0);
            return 0;
        default:
            return DefWindowProcW(hwnd, msg, wParam, lParam);
    }
}

int runSelfTest() {
    initShapes();
    // I stays horizontal on row 1 (rot 0), vertical on col 2 (rot 1).
    if (!g_shapes[0][0][1][0] || !g_shapes[0][0][1][3]) return 10;
    if (!g_shapes[0][1][0][2] || !g_shapes[0][1][3][2]) return 11;
    // O shifts across rotations because it rotates in a 4x4 box.
    if (!g_shapes[1][0][0][1] || !g_shapes[1][1][1][3]) return 12;
    // T, S, Z, J, L basic shapes.
    if (!g_shapes[2][0][0][1] || !g_shapes[3][0][0][2] ||
        !g_shapes[4][0][0][0] || !g_shapes[5][0][0][0] ||
        !g_shapes[6][0][0][2]) return 13;

    std::memset(g_board, 0, sizeof(g_board));
    for (int c = 0; c < kCols; ++c) g_board[19][c] = 7;
    g_board[18][0] = 3;
    if (clearLines() != 1) return 20;
    if (g_board[19][0] != 3) return 21;
    if (g_board[18][0] != 0) return 22;

    g_lines = 0; g_level = 1; g_score = 0;
    addScore(1);
    if (g_lines != 1 || g_level != 1 || g_score != 100) return 30;
    addScore(1);
    if (g_lines != 2 || g_level != 2 || g_score != 200) return 31;
    g_lines = 1; g_level = 1; g_score = 0;
    addScore(4);
    if (g_lines != 5 || g_level != 3 || g_score != 1200) return 32;

    std::memset(g_board, 0, sizeof(g_board));
    g_piece = 2; g_rot = 0; g_x = 3; g_y = 0;
    if (!fits(g_piece, g_rot, g_x, g_y)) return 40;
    g_board[1][4] = 1;  // under one cell of T
    if (tryMoveDown()) return 41;
    // Put the piece partially above the board with y=-1: must be a game over.
    g_y = -1;
    if (validForGameOver()) return 42;
    return 0;
}

}  // namespace

int WINAPI wWinMain(HINSTANCE hInstance, HINSTANCE, PWSTR lpCmdLine, int) {
    if (lpCmdLine && std::wcsstr(lpCmdLine, L"--selftest")) {
        const int rc = runSelfTest();
        FILE* log = nullptr;
        _wfopen_s(&log, L"selftest.log", L"w");
        if (log) {
            std::fwprintf(log, L"selftest result=%d\n", rc);
            std::fclose(log);
        }
        return rc;
    }

    // Keep the 520x800 client area at true pixel size on scaled displays.
    SetProcessDPIAware();
    initShapes();
    std::srand(static_cast<unsigned>(GetTickCount()));
    timeBeginPeriod(1);

    WNDCLASSW wc = {};
    wc.lpfnWndProc = wndProc;
    wc.hInstance = hInstance;
    wc.hCursor = LoadCursorW(nullptr, IDC_ARROW);
    wc.hbrBackground = static_cast<HBRUSH>(GetStockObject(BLACK_BRUSH));
    wc.lpszClassName = L"TetrisReproWindow";
    RegisterClassW(&wc);

    const DWORD style = WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_MINIMIZEBOX;
    RECT rect = {0, 0, kWidth, kHeight};
    AdjustWindowRectEx(&rect, style, FALSE, 0);
    const int winW = rect.right - rect.left;
    const int winH = rect.bottom - rect.top;
    const int screenW = GetSystemMetrics(SM_CXSCREEN);
    const int screenH = GetSystemMetrics(SM_CYSCREEN);
    const int posX = (screenW - winW) / 2;
    const int posY = (screenH - winH) / 2;
    g_hwnd = CreateWindowExW(
        0, wc.lpszClassName, L"俄罗斯方块", style,
        posX, posY, winW, winH, nullptr, nullptr, hInstance, nullptr);
    if (!g_hwnd) return 1;

    HDC screen = GetDC(g_hwnd);
    g_memdc = CreateCompatibleDC(screen);
    g_bitmap = CreateCompatibleBitmap(screen, kWidth, kHeight);
    SelectObject(g_memdc, g_bitmap);
    ReleaseDC(g_hwnd, screen);

    ShowWindow(g_hwnd, SW_SHOW);
    UpdateWindow(g_hwnd);

    while (g_running) {
        MSG msg;
        while (PeekMessageW(&msg, nullptr, 0, 0, PM_REMOVE)) {
            if (msg.message == WM_QUIT) {
                g_running = false;
                break;
            }
            TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
        if (!g_running) break;

        const auto frameStart = std::chrono::steady_clock::now();
        update();
        render();
        InvalidateRect(g_hwnd, nullptr, FALSE);
        UpdateWindow(g_hwnd);

        const double frameMs = std::chrono::duration<double, std::milli>(
                                   std::chrono::steady_clock::now() - frameStart)
                                   .count();
        if (frameMs < 16.0) std::this_thread::sleep_for(
            std::chrono::microseconds(static_cast<int>((16.0 - frameMs) * 1000)));
    }

    DeleteObject(g_bitmap);
    DeleteDC(g_memdc);
    for (int i = 0; i < g_fontCount; ++i) DeleteObject(g_fonts[i]);
    timeEndPeriod(1);
    return 0;
}
