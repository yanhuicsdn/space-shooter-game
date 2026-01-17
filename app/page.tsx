'use client';

import { useEffect, useRef, useState } from 'react';

interface Enemy {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  color: string;
  lastMissileTime: number;
  health: number;
  maxHealth: number;
}

interface Planet {
  x: number;
  y: number;
  radius: number;
  speed: number;
  color: string;
  isSilverUpgrade?: boolean; // 是否为银色导弹升级行星
}

interface PowerUp {
  x: number;
  y: number;
  radius: number;
  speed: number;
  type: 'health' | 'speed' | 'multishot';
  color: string;
}

interface Missile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isEnemy: boolean;
}

export default function SpaceShooter() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | undefined>(undefined);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerHealth, setPlayerHealth] = useState(3);
  const [missileCount, setMissileCount] = useState(100);
  const [speedBoost, setSpeedBoost] = useState(false);
  const [silverMissile, setSilverMissile] = useState(false);

  // 游戏状态
  const gameState = useRef({
    rocket: { x: 400, y: 500, width: 40, height: 50, angle: 0 },
    enemies: [] as Enemy[],
    planets: [] as Planet[],
    powerUps: [] as PowerUp[],
    missiles: [] as Missile[],
    mouseX: 400,
    mouseY: 500,
    lastMissileTime: 0,
    lastEnemySpawn: 0,
    lastPlanetSpawn: 0,
    lastPowerUpSpawn: 0,
    enemiesInWave: 0,
    totalEnemiesInWave: 3,
  });

  // 初始化游戏
  const initGame = () => {
    gameState.current.enemies = [];
    gameState.current.planets = [];
    gameState.current.powerUps = [];
    gameState.current.missiles = [];
    gameState.current.rocket = { x: 400, y: 500, width: 40, height: 50, angle: 0 };
    gameState.current.lastEnemySpawn = 0;
    gameState.current.lastPlanetSpawn = 0;
    gameState.current.lastPowerUpSpawn = 0;
    gameState.current.enemiesInWave = 0;
    gameState.current.totalEnemiesInWave = 3;
    setScore(0);
    setWave(1);
    setPlayerHealth(3);
    setMissileCount(100);
    setSpeedBoost(false);
    setSilverMissile(false);
    setGameOver(false);
    setIsPlaying(true);
  };

  // 生成敌人
  const spawnEnemy = () => {
    const enemy: Enemy = {
      x: Math.random() * 700 + 50,
      y: -50,
      width: 35,
      height: 40,
      speed: Math.random() * 1.5 + 0.5,
      color: '#ff4444',
      lastMissileTime: Date.now(),
      health: 10,
      maxHealth: 10,
    };
    gameState.current.enemies.push(enemy);
    gameState.current.enemiesInWave++;
  };

  // 生成星球
  const spawnPlanet = () => {
    // 99.9%概率生成绿色银色导弹升级行星
    const isSilverUpgrade = Math.random() < 0.999;

    let color;
    if (isSilverUpgrade) {
      color = '#00ff00'; // 绿色
    } else {
      const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dfe6e9', '#fd79a8', '#a29bfe'];
      color = colors[Math.floor(Math.random() * colors.length)];
    }

    const radius = Math.random() * 30 + 20;

    const planet: Planet = {
      x: Math.random() * 700 + 50,
      y: -100,
      radius,
      speed: Math.random() * 1 + 0.5,
      color,
      isSilverUpgrade,
    };
    gameState.current.planets.push(planet);
  };

  // 生成功能星星
  const spawnPowerUp = () => {
    // 分层概率：
    // 99% 黄色
    // 剩下1%中，80% 青色
    // 最后剩下 紫色
    const rand = Math.random();
    let type: 'health' | 'speed' | 'multishot';

    if (rand < 0.99) {
      type = 'multishot'; // 黄色 99%
    } else if (rand < 0.998) { // 0.99 + 0.008
      type = 'speed'; // 青色 0.8%
    } else {
      type = 'health'; // 紫色 0.2%
    }

    let color = '';
    switch (type) {
      case 'health':
        color = '#9b59b6'; // 紫色
        break;
      case 'speed':
        color = '#00bcd4'; // 青色
        break;
      case 'multishot':
        color = '#ffd700'; // 黄色
        break;
    }

    const powerUp: PowerUp = {
      x: Math.random() * 700 + 50,
      y: -50,
      radius: 15,
      speed: 1,
      type,
      color,
    };
    gameState.current.powerUps.push(powerUp);
  };

  // 敌人发射导弹（垂直向下）
  const enemyFireMissile = (enemy: Enemy) => {
    const now = Date.now();
    if (now - enemy.lastMissileTime < 2000) return; // 敌人每2秒发射一次

    gameState.current.missiles.push({
      x: enemy.x,
      y: enemy.y,
      vx: 0, // 水平方向不动
      vy: 4, // 垂直向下
      isEnemy: true,
    });
    enemy.lastMissileTime = now;
  };

  // 发射导弹（每次发射一枚）
  const fireMissile = () => {
    const rocket = gameState.current.rocket;
    // 计算导弹发射方向（向上）
    const angle = rocket.angle - Math.PI / 2;

    gameState.current.missiles.push({
      x: rocket.x,
      y: rocket.y,
      vx: Math.cos(angle) * 10,
      vy: Math.sin(angle) * 10,
      isEnemy: false, // 玩家导弹
    });
  };

  // 绘制火箭
  const drawRocket = (ctx: CanvasRenderingContext2D) => {
    const { x, y, width, height, angle } = gameState.current.rocket;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // 火箭身体
    ctx.fillStyle = '#e0e0e0';
    ctx.beginPath();
    ctx.ellipse(0, 0, width / 2, height / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 火箭窗口
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath();
    ctx.arc(0, -5, 8, 0, Math.PI * 2);
    ctx.fill();

    // 火箭翼
    ctx.fillStyle = '#ff5722';
    ctx.beginPath();
    ctx.moveTo(-width / 2, 10);
    ctx.lineTo(-width / 2 - 10, 25);
    ctx.lineTo(-width / 2, 20);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(width / 2, 10);
    ctx.lineTo(width / 2 + 10, 25);
    ctx.lineTo(width / 2, 20);
    ctx.fill();

    // 火箭顶部
    ctx.fillStyle = '#ff5722';
    ctx.beginPath();
    ctx.moveTo(-width / 3, -height / 2);
    ctx.lineTo(0, -height / 2 - 15);
    ctx.lineTo(width / 3, -height / 2);
    ctx.fill();

    ctx.restore();
  };

  // 绘制功能星星
  const drawPowerUp = (ctx: CanvasRenderingContext2D, powerUp: PowerUp) => {
    ctx.save();

    // 星星发光效果
    ctx.shadowColor = powerUp.color;
    ctx.shadowBlur = 15;

    // 绘制五角星
    ctx.fillStyle = powerUp.color;
    ctx.beginPath();
    const spikes = 5;
    const outerRadius = powerUp.radius;
    const innerRadius = powerUp.radius / 2;

    for (let i = 0; i < spikes * 2; i++) {
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const x = powerUp.x + Math.cos(angle) * radius;
      const y = powerUp.y + Math.sin(angle) * radius;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }

    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };

  // 绘制星球
  const drawPlanet = (ctx: CanvasRenderingContext2D, planet: Planet) => {
    ctx.save();

    // 星球主体
    const gradient = ctx.createRadialGradient(
      planet.x - planet.radius * 0.3,
      planet.y - planet.radius * 0.3,
      planet.radius * 0.1,
      planet.x,
      planet.y,
      planet.radius
    );
    gradient.addColorStop(0, planet.color);
    gradient.addColorStop(1, '#1a1a1a');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    ctx.fill();

    // 星球光环（可选）
    if (planet.radius > 35) {
      ctx.strokeStyle = planet.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(planet.x, planet.y, planet.radius * 1.5, planet.radius * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  };

  // 绘制敌人
  const drawEnemy = (ctx: CanvasRenderingContext2D, enemy: Enemy) => {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);

    // 敌人身体（三角形飞船）
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    ctx.moveTo(0, -enemy.height / 2);
    ctx.lineTo(-enemy.width / 2, enemy.height / 2);
    ctx.lineTo(0, enemy.height / 3);
    ctx.lineTo(enemy.width / 2, enemy.height / 2);
    ctx.closePath();
    ctx.fill();

    // 敌人窗户
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(0, -5, 6, 0, Math.PI * 2);
    ctx.fill();

    // 敌人武器
    ctx.fillStyle = '#8b0000';
    ctx.fillRect(-enemy.width / 2 - 5, -5, 5, 15);
    ctx.fillRect(enemy.width / 2, -5, 5, 15);

    // 敌人血条
    const healthBarWidth = 40;
    const healthBarHeight = 4;
    const healthPercent = enemy.health / enemy.maxHealth;

    // 血条背景
    ctx.fillStyle = '#333';
    ctx.fillRect(-healthBarWidth / 2, -enemy.height / 2 - 10, healthBarWidth, healthBarHeight);

    // 血条前景
    ctx.fillStyle = healthPercent > 0.3 ? '#00ff00' : '#ff0000';
    ctx.fillRect(-healthBarWidth / 2, -enemy.height / 2 - 10, healthBarWidth * healthPercent, healthBarHeight);

    ctx.restore();
  };

  // 绘制导弹
  const drawMissile = (ctx: CanvasRenderingContext2D, missile: Missile) => {
    ctx.save();
    ctx.translate(missile.x, missile.y);

    // 计算导弹旋转角度
    const angle = Math.atan2(missile.vy, missile.vx);
    ctx.rotate(angle);

    // 敌人导弹用红色，玩家普通导弹用黄色，银色导弹用银色
    const isEnemy = missile.isEnemy;
    let bodyColor, finColor, flameColor;

    if (isEnemy) {
      bodyColor = '#ff0000';
      finColor = '#8b0000';
      flameColor = '#ff4444';
    } else if (silverMissile) {
      bodyColor = '#c0c0c0'; // 银色
      finColor = '#808080';
      flameColor = '#a0a0a0';
    } else {
      bodyColor = '#ffeb3b'; // 黄色
      finColor = '#ff9800';
      flameColor = '#ff5722';
    }

    // 导弹身体
    ctx.fillStyle = bodyColor;
    ctx.fillRect(-3, -15, 6, 30);

    // 银色导弹发光效果
    if (!isEnemy && silverMissile) {
      ctx.shadowColor = '#c0c0c0';
      ctx.shadowBlur = 10;
    }

    // 导弹尾翼
    ctx.fillStyle = finColor;
    ctx.beginPath();
    ctx.moveTo(-3, 10);
    ctx.lineTo(-8, 20);
    ctx.lineTo(3, 10);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(3, 10);
    ctx.lineTo(8, 20);
    ctx.lineTo(-3, 10);
    ctx.fill();

    // 火焰效果
    ctx.fillStyle = flameColor;
    ctx.beginPath();
    ctx.moveTo(-3, 15);
    ctx.lineTo(0, 25);
    ctx.lineTo(3, 15);
    ctx.fill();

    ctx.restore();
  };

  // 碰撞检测
  const checkCollision = (obj1: any, obj2: any, radius1: number, radius2: number) => {
    const dx = obj1.x - obj2.x;
    const dy = obj1.y - obj2.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < radius1 + radius2;
  };

  // 游戏主循环
  const gameLoop = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 清空画布
    ctx.fillStyle = '#000011';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制星星背景
    for (let i = 0; i < 50; i++) {
      const x = (i * 123) % canvas.width;
      const y = (i * 456) % canvas.height;
      const size = (i % 3) + 1;
      ctx.fillStyle = `rgba(255, 255, 255, ${(i % 5) / 10 + 0.1})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!isPlaying || gameOver) {
      // 显示开始/结束画面
      ctx.fillStyle = 'white';
      ctx.font = 'bold 48px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(gameOver ? '游戏结束！' : '太空射击', canvas.width / 2, canvas.height / 2 - 50);

      ctx.font = '24px Arial';
      if (gameOver) {
        ctx.fillText(`最终得分: ${score}`, canvas.width / 2, canvas.height / 2 + 10);
        ctx.fillText(`到达波数: ${wave}`, canvas.width / 2, canvas.height / 2 + 40);
        ctx.fillText('点击重新开始', canvas.width / 2, canvas.height / 2 + 80);
      } else {
        ctx.fillText('点击屏幕开始游戏', canvas.width / 2, canvas.height / 2 + 10);
        ctx.fillText('鼠标移动火箭，按 F 发射导弹', canvas.width / 2, canvas.height / 2 + 60);
      }

      animationRef.current = requestAnimationFrame(gameLoop);
      return;
    }

    // 更新火箭位置（跟随鼠标）
    const targetX = Math.max(30, Math.min(canvas.width - 30, gameState.current.mouseX));
    const targetY = Math.max(30, Math.min(canvas.height - 30, gameState.current.mouseY));

    // 平滑移动火箭（速度buff影响移动速度）
    const speedFactor = speedBoost ? 0.15 : 0.08;
    gameState.current.rocket.x += (targetX - gameState.current.rocket.x) * speedFactor;
    gameState.current.rocket.y += (targetY - gameState.current.rocket.y) * speedFactor;

    // 计算火箭朝向（指向鼠标）
    const dx = targetX - gameState.current.rocket.x;
    const dy = targetY - gameState.current.rocket.y;
    gameState.current.rocket.angle = Math.atan2(dy, dx) + Math.PI / 2;

    // 更新导弹位置
    gameState.current.missiles = gameState.current.missiles.filter(missile => {
      missile.x += missile.vx;
      missile.y += missile.vy;
      return missile.x > -20 && missile.x < canvas.width + 20 &&
              missile.y > -20 && missile.y < canvas.height + 20;
    });

    // 生成敌人（波浪式）
    const now = Date.now();
    if (gameState.current.enemiesInWave < gameState.current.totalEnemiesInWave &&
        now - gameState.current.lastEnemySpawn > 1500) {
      spawnEnemy();
      gameState.current.lastEnemySpawn = now;
    }

    // 检查是否完成一波
    if (gameState.current.enemiesInWave >= gameState.current.totalEnemiesInWave &&
        gameState.current.enemies.length === 0) {
      // 下一波，增加敌人数量
      setWave(prev => prev + 1);
      gameState.current.totalEnemiesInWave = 3 + Math.floor(gameState.current.totalEnemiesInWave * 1.5);
      gameState.current.enemiesInWave = 0;
    }

    // 生成星球（持续生成）
    if (now - gameState.current.lastPlanetSpawn > 2000) {
      spawnPlanet();
      gameState.current.lastPlanetSpawn = now;
    }

    // 生成功能星星（每8秒生成一个）
    if (now - gameState.current.lastPowerUpSpawn > 8000) {
      spawnPowerUp();
      gameState.current.lastPowerUpSpawn = now;
    }

    // 更新敌人位置和发射导弹
    gameState.current.enemies = gameState.current.enemies.filter(enemy => {
      enemy.y += enemy.speed;

      // 敌人发射导弹
      enemyFireMissile(enemy);

      // 移除超出屏幕的敌人
      if (enemy.y > canvas.height + 50) {
        return false;
      }
      return true;
    });

    // 更新星球位置
    gameState.current.planets = gameState.current.planets.filter(planet => {
      planet.y += planet.speed;

      // 移除超出屏幕的星球
      if (planet.y > canvas.height + 100) {
        return false;
      }
      return true;
    });

    // 更新功能星星位置
    gameState.current.powerUps = gameState.current.powerUps.filter(powerUp => {
      powerUp.y += powerUp.speed;

      // 移除超出屏幕的星星
      if (powerUp.y > canvas.height + 50) {
        return false;
      }
      return true;
    });

    // 碰撞检测：火箭 vs 敌人（火箭撞击敌人摧毁敌人并得分）
    for (let i = gameState.current.enemies.length - 1; i >= 0; i--) {
      const enemy = gameState.current.enemies[i];
      if (checkCollision(gameState.current.rocket, enemy, 20, enemy.width / 2)) {
        gameState.current.enemies.splice(i, 1);
        setScore(prev => prev + 10);
        break;
      }
    }

    // 碰撞检测：火箭 vs 星球
    for (let i = gameState.current.planets.length - 1; i >= 0; i--) {
      const planet = gameState.current.planets[i];
      if (checkCollision(gameState.current.rocket, planet, 20, planet.radius)) {
        // 绿色行星激活银色导弹
        if (planet.isSilverUpgrade) {
          setSilverMissile(true);
          gameState.current.planets.splice(i, 1);
        } else {
          // 其他行星导致游戏结束
          setGameOver(true);
          setIsPlaying(false);
          break;
        }
      }
    }

    // 碰撞检测：火箭 vs 功能星星
    for (let i = gameState.current.powerUps.length - 1; i >= 0; i--) {
      const powerUp = gameState.current.powerUps[i];
      if (checkCollision(gameState.current.rocket, powerUp, 20, powerUp.radius)) {
        // 根据星星类型应用效果
        switch (powerUp.type) {
          case 'health':
            setPlayerHealth(prev => Math.min(prev + 1, 5)); // 恢复1点，最多5点
            break;
          case 'speed':
            setSpeedBoost(true);
            // 10秒后速度buff失效
            setTimeout(() => setSpeedBoost(false), 10000);
            break;
          case 'multishot':
            setMissileCount(200);
            break;
        }
        gameState.current.powerUps.splice(i, 1);
      }
    }

    // 碰撞检测：玩家导弹 vs 敌人和星球
    gameState.current.missiles = gameState.current.missiles.filter(missile => {
      // 敌人导弹击中玩家（减少生命值）
      if (missile.isEnemy) {
        if (checkCollision(missile, gameState.current.rocket, 5, 20)) {
          setPlayerHealth(prev => {
            const newHealth = prev - 1;
            if (newHealth <= 0) {
              setGameOver(true);
              setIsPlaying(false);
            }
            return newHealth;
          });
          return false;
        }
        return true;
      }

      // 玩家导弹击中敌人（减少敌人生命值）
      for (let i = gameState.current.enemies.length - 1; i >= 0; i--) {
        const enemy = gameState.current.enemies[i];
        if (checkCollision(missile, enemy, 5, enemy.width / 2)) {
          // 银色导弹一击必杀
          if (silverMissile) {
            gameState.current.enemies.splice(i, 1);
            setScore(prev => prev + 10);
          } else {
            enemy.health--;
            if (enemy.health <= 0) {
              gameState.current.enemies.splice(i, 1);
              setScore(prev => prev + 10);
            }
          }
          return false;
        }
      }

      // 玩家导弹击中星球（摧毁星球并得分）
      for (let i = gameState.current.planets.length - 1; i >= 0; i--) {
        const planet = gameState.current.planets[i];
        if (checkCollision(missile, planet, 5, planet.radius)) {
          // 绿色行星（银色升级）被摧毁时给银色导弹buff
          if (planet.isSilverUpgrade) {
            setSilverMissile(true);
          }
          gameState.current.planets.splice(i, 1);
          setScore(prev => prev + 5);
          return false;
        }
      }

      return true;
    });

    // 绘制功能星星
    gameState.current.powerUps.forEach(powerUp => {
      drawPowerUp(ctx, powerUp);
    });

    // 绘制星球
    gameState.current.planets.forEach(planet => {
      drawPlanet(ctx, planet);
    });

    // 绘制敌人
    gameState.current.enemies.forEach(enemy => {
      drawEnemy(ctx, enemy);
    });

    // 绘制导弹
    gameState.current.missiles.forEach(missile => {
      drawMissile(ctx, missile);
    });

    // 绘制火箭
    drawRocket(ctx);

    // 显示分数和波数
    ctx.fillStyle = 'white';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`得分: ${score}`, 20, 40);
    ctx.fillText(`波数: ${wave}`, 20, 70);

    // 绘制玩家血条
    const healthBarWidth = 200;
    const healthBarHeight = 20;
    const healthBarX = canvas.width - healthBarWidth - 20;
    const healthBarY = 30;
    const maxHealth = 3; // 初始最大生命值改为3（但可以通过紫色星星恢复到5）

    // 血条标签
    ctx.font = 'bold 18px Arial';
    ctx.fillText('生命值:', healthBarX - 80, healthBarY + 15);

    // 血条背景
    ctx.fillStyle = '#333';
    ctx.fillRect(healthBarX, healthBarY, healthBarWidth, healthBarHeight);

    // 血条前景（根据生命值变色）
    const healthPercent = playerHealth / maxHealth;
    let healthColor = '#00ff00';
    if (healthPercent <= 0.2) {
      healthColor = '#ff0000';
    } else if (healthPercent <= 0.5) {
      healthColor = '#ffff00';
    }

    ctx.fillStyle = healthColor;
    ctx.fillRect(healthBarX, healthBarY, healthBarWidth * healthPercent, healthBarHeight);

    // 血条边框
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(healthBarX, healthBarY, healthBarWidth, healthBarHeight);

    // 显示剩余生命值数字
    ctx.fillStyle = 'white';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${playerHealth}/${maxHealth}`, healthBarX + healthBarWidth / 2, healthBarY + 15);

    // 显示当前buff状态
    const buffTextY = healthBarY + 50;
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';

    if (speedBoost) {
      ctx.fillStyle = '#00bcd4';
      ctx.fillText('⚡ 速度提升', healthBarX, buffTextY);
    }

    if (missileCount === 200) {
      ctx.fillStyle = '#ffffff';
      ctx.fillText('💥 超级散弹 (200发)', healthBarX, buffTextY + 25);
    } else if (missileCount === 100) {
      ctx.fillStyle = '#ffeb3b';
      ctx.fillText('💥 散弹 (100发)', healthBarX, buffTextY + 25);
    }

    if (silverMissile) {
      ctx.fillStyle = '#c0c0c0';
      ctx.fillText('⚔️ 银色导弹 (一击必杀)', healthBarX, buffTextY + 50);
    }

    animationRef.current = requestAnimationFrame(gameLoop);
  };

  // 处理鼠标移动
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        gameState.current.mouseX = e.clientX - rect.left;
        gameState.current.mouseY = e.clientY - rect.top;
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // 处理键盘事件
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        if (isPlaying && !gameOver) {
          fireMissile();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, gameOver]);

  // 处理点击开始
  const handleClick = () => {
    if (!isPlaying || gameOver) {
      initGame();
    }
  };

  // 启动游戏循环
  useEffect(() => {
    animationRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [gameOver, isPlaying, score, wave, playerHealth, missileCount, speedBoost, silverMissile]);

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-8">
      <h1 className="text-4xl font-bold text-white mb-4">🚀 太空射击</h1>

      <div className="mb-4 text-white text-center">
        <p className="text-lg">🎮 操作说明：</p>
        <p>• 移动鼠标控制火箭</p>
        <p>• 按 <kbd className="px-2 py-1 bg-gray-700 rounded">F</kbd> 键发射导弹</p>
        <p>• 击毁敌人得分，避免被敌人导弹击中！</p>
        <p className="mt-2 text-sm">⭐ 功能星星（火箭碰撞收集）：</p>
        <p className="text-sm">💜 紫色 - 恢复1点生命 | 💙 青色 - 速度提升10秒 | 💛 黄色 - 超级散弹200发</p>
        <p className="mt-2 text-sm">🌍 特殊行星：</p>
        <p className="text-sm">💚 绿色行星 - 银色导弹升级（一发击杀敌人）</p>
      </div>

      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        onClick={handleClick}
        className="border-4 border-blue-500 rounded-lg cursor-crosshair"
        style={{ maxWidth: '100%', height: 'auto' }}
      />

      {isPlaying && !gameOver && (
        <div className="mt-4 text-2xl font-bold text-yellow-400 flex gap-8">
          <div>得分: {score}</div>
          <div>波数: {wave}</div>
        </div>
      )}
    </div>
  );
}
