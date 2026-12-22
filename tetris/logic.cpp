#include"game.h"

bool canPlace(Block b)// 函数功能：碰撞检测——位置合法返回 true，越界或撞到已有方块返回 false
{
	for (int i = 0;i < SHAPE_SIZE;i++)
	{
		for (int j = 0;j < SHAPE_SIZE;j++)
		{
			if (g_shapes[b.type][b.rot][i][j] == 1)//对有方块的格子进行判断
			{
				if (b.x + j < 0 || b.x + j >= WIDTH || b.y + i < -4 || b.y + i >= HEIGHT)
				{
					return false;//出界返回false
				}
				if (b.y + i >= 0 && g_board[b.y + i][b.x + j] != 0)
				{
					return false;//已被占用返回false
				}
			}
		}
	}

	return true;

}

void mergeBlock()//函数功能：落地固定——把当前方块写进棋盘 g_board
{
	for (int i = 0;i < SHAPE_SIZE;i++)
	{
		for (int j = 0;j < SHAPE_SIZE;j++)
		{
			if (g_shapes[g_cur.type][g_cur.rot][i][j] == 1)//对有方块的格子进行判断
			{
				g_board[g_cur.y + i][g_cur.x + j] = g_cur.type + 1;//写入 g_board，值为类型号 +1（0 留给空格）
			}
		}
	}
}

int  clearLines()//函数功能：消除所有满行，返回本次消除的行数
{
	int count = 0;
	for (int i = HEIGHT - 1;i >= 0;i--)
	{
		bool valid = true;
		//检查当前行是否已满
		for (int j = 0;j < WIDTH;j++)
		{
			if (g_board[i][j] == 0)
			{
				valid = false;
				break;
			}
		}
		if (valid)
		{
			//将已满行上方的所有行下移一行
			for (int k = i;k > 0;k--)
			{
				for (int m = 0;m < WIDTH;m++)
				{
					g_board[k][m] = g_board[k - 1][m];
				}
			}
			//将最顶行清空
			for (int n = 0;n < WIDTH;n++)
			{
				g_board[0][n] = 0;
			}
			count++;
			i++;//使i的值不变，重新扫描新的最底行
		}
	}

	return count;

}

void addScore(int lines)//函数功能：按消除行数加分并更新等级（每 2 行升一级）
{
	if (lines == 0)
	{
		return;
	}
	int addScore_basic = g_level * 100;//初始加分单位为等级*100

	//计算还需消掉多少行才能升级
	int g_lines_0 = g_lines % 2;
	int upgrade_need = 2 - g_lines_0;

	int extralines = 0;//升级后剩余的行数
	int addlevel = (g_lines + lines) / 2 - g_lines / 2;//计算升级数

	if (addlevel == 0)
	{
		//消行数未能触发升级，则按照初始加分单位进行加分
		g_score += addScore_basic * lines;
	}
	else if (addlevel == 1)
	{
		//升一级，分两个部分加分

		//第一部分，达到升级条件的消行数按照初始加分单位加分
		g_score += addScore_basic * upgrade_need;
		g_level++;

		//第二部分，升级后剩余消行数按初始加分单位加80加分
		addScore_basic = g_level * 100 + 80;
		extralines = lines - upgrade_need;
		g_score += addScore_basic * extralines;
	}
	else
	{
		//连升两级，触发奖励机制，所消行数均按照升级后的加分单位加分
		g_level += 2;
		addScore_basic = g_level * 100;
		g_score += addScore_basic * lines;
	}
	g_lines += lines;

}

bool tryMoveDown() //函数功能：尝试下移一格：成功返回 true，到底返回 false
{
	//创建虚拟方块，其位置为原方块下移一格
	Block fake_block = g_cur;
	fake_block.y++;

	if (canPlace(fake_block))
	{
		g_cur = fake_block;
		return true;
	}
	else
	{
		return false;
	}
}

Block getGhostBlock()//函数功能：算出方块直线最终落点
{
	Block current_place = g_cur;//定义当前幽灵方块

	for (int i = g_cur.y;i < HEIGHT;i++)
	{
		//定义nextPlace:下移一次后的方块
		Block next_place = current_place;
		next_place.y = i + 1;

		if (canPlace(next_place))
		{
			current_place.y = i + 1;//若下移后能放置，更新当前幽灵方块
		}
		else
		{
			break;
		}
	}

	return current_place;

}

bool isGameOver(Block b)// 结束判定：新方块出生就放不下时返回 true
{
	for (int i = 0;i < SHAPE_SIZE;i++)
	{
		for (int j = 0;j < SHAPE_SIZE;j++)
		{
			if (g_shapes[b.type][b.rot][i][j] == 1)//对有方块的格子进行判断
			{
				if (b.x + j < 0 || b.x + j >= WIDTH || b.y + i < 0 || b.y + i >= HEIGHT)
				{
					return true;//出界返回true
				}
				if (g_board[b.y + i][b.x + j] != 0)
				{
					return true;//已被占用返回true
				}
			}
		}
	}

	return false;

}

int  getDropInterval()// 按开始界面设定算出当前下落间隔，下限 50ms
{
	int interval = g_startDelay - g_speedStep * (g_level - 1);//当前下落间隔=初始间隔-每升一级减少的间隔*升级数
	if (interval < 50)//计算得到的间隔低于50ms时，令间隔为50ms
	{
		interval = 50;
	}

	return interval;

}