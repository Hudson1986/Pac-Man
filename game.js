(() => {
  const TILE = 24;
  const COLS = 21;
  const ROWS = 23;
  const WIDTH = COLS * TILE;
  const HEIGHT = ROWS * TILE;

  const DIRS = {
    left: { x: -1, y: 0, angle: Math.PI },
    right: { x: 1, y: 0, angle: 0 },
    up: { x: 0, y: -1, angle: -Math.PI / 2 },
    down: { x: 0, y: 1, angle: Math.PI / 2 },
  };
  const DIR_LIST = [DIRS.left, DIRS.right, DIRS.up, DIRS.down];

  const MAZE = [
    "#####################",
    "#.........#.........#",
    "#.###.###.#.###.###.#",
    "#o.................o#",
    "#.###.#.#####.#.###.#",
    "#.....#...#...#.....#",
    "#####.###.#.###.#####",
    "    #.#.......#.#    ",
    "#####.#.##-##.#.#####",
    "     ...#   #...     ",
    "#####.#.#####.#.#####",
    "    #.#.......#.#    ",
    "#####.#.#####.#.#####",
    "#.........#.........#",
    "#.###.###.#.###.###.#",
    "#o..#.....P.....#..o#",
    "###.#.#.#####.#.#.###",
    "#.....#...#...#.....#",
    "#.#######.#.#######.#",
    "#...................#",
    "#.###.#########.###.#",
    "#...................#",
    "#####################",
  ];

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const overlayText = document.getElementById("overlay-text");
  const startBtn = document.getElementById("start-btn");
  const scoreEl = document.getElementById("score");
  const highEl = document.getElementById("high-score");
  const livesEl = document.getElementById("lives");
  scoreEl.style.color = "orange";

  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const HIGH_KEY = "pacman-high-score";

  let tiles = [];
  let pelletsLeft = 0;
  let score = 0;
  let highScore = Number(localStorage.getItem(HIGH_KEY) || 0);
  let lives = 3;
  let state = "ready";
  let frightenedTimer = 0;
  let mouth = 0;
  let lastTime = 0;
  let pacman;
  let ghosts = [];
  let queuedDir = DIRS.left;

  function cloneMaze() {
    tiles = MAZE.map((row) =>
      row.split("").map((cell) => (cell === "P" ? " " : cell))
    );
    pelletsLeft = 0;
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        if (tiles[y][x] === "." || tiles[y][x] === "o") pelletsLeft += 1;
      }
    }
  }

  function wrapCol(x) {
    return ((x % COLS) + COLS) % COLS;
  }

  function tileAt(x, y) {
    if (y < 0 || y >= ROWS) return "#";
    return tiles[y][wrapCol(x)];
  }

  function isWall(x, y, actor) {
    const cell = tileAt(x, y);
    if (cell === "#") return true;
    if (cell === "-" && actor !== "ghost") return true;
    return false;
  }

  function centerOf(tileX, tileY) {
    return { x: tileX * TILE + TILE / 2, y: tileY * TILE + TILE / 2 };
  }

  function tileFromPos(pos) {
    return {
      x: wrapCol(Math.floor(pos.x / TILE)),
      y: Math.max(0, Math.min(ROWS - 1, Math.floor(pos.y / TILE))),
    };
  }

  function wrapX(x) {
    if (x < 0) return x + WIDTH;
    if (x >= WIDTH) return x - WIDTH;
    return x;
  }

  function makeActor(tileX, tileY, dir, speed) {
    const pos = centerOf(tileX, tileY);
    return {
      x: pos.x,
      y: pos.y,
      dir,
      nextDir: dir,
      speed,
    };
  }

  function resetActors() {
    pacman = makeActor(10, 15, DIRS.left, 90);
    queuedDir = DIRS.left;
    ghosts = [
      { ...makeActor(10, 7, DIRS.left, 76), name: "blinky", color: "#ff3b3b", scatter: { x: 19, y: 1 }, frightened: false, eaten: false, wait: 0 },
      { ...makeActor(10, 9, DIRS.up, 74), name: "pinky", color: "#ffb8de", scatter: { x: 1, y: 1 }, frightened: false, eaten: false, wait: 0.4 },
      { ...makeActor(9, 9, DIRS.right, 74), name: "inky", color: "#4de2ff", scatter: { x: 19, y: 21 }, frightened: false, eaten: false, wait: 2 },
      { ...makeActor(11, 9, DIRS.left, 72), name: "clyde", color: "#ffb347", scatter: { x: 1, y: 21 }, frightened: false, eaten: false, wait: 4 },
    ];
    frightenedTimer = 0;
  }

  function resetGame() {
    cloneMaze();
    score = 0;
    lives = 3;
    resetActors();
    updateHud();
  }

  function updateHud() {
    scoreEl.textContent = String(score);
    highEl.textContent = String(highScore);
    livesEl.textContent = String(lives);
  }

  function addScore(points) {
    score += points;
    if (score > highScore) {
      highScore = score;
      localStorage.setItem(HIGH_KEY, String(highScore));
    }
    updateHud();
  }

  function showOverlay(kicker, title, text, button) {
    overlay.classList.remove("hidden");
    overlay.querySelector(".kicker").textContent = kicker;
    overlay.querySelector("h1").textContent = title;
    overlayText.textContent = text;
    startBtn.textContent = button;
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  function distToCenter(actor) {
    const tile = tileFromPos(actor);
    const center = centerOf(tile.x, tile.y);
    return Math.hypot(actor.x - center.x, actor.y - center.y);
  }

  function canMove(actor, dir, kind) {
    const tile = tileFromPos(actor);
    return !isWall(tile.x + dir.x, tile.y + dir.y, kind);
  }

  function snap(actor) {
    const tile = tileFromPos(actor);
    const center = centerOf(tile.x, tile.y);
    actor.x = center.x;
    actor.y = center.y;
  }

  function inHouse(ghost) {
    const tile = tileFromPos(ghost);
    return tile.y === 9 && tile.x >= 9 && tile.x <= 11;
  }

  function chooseTurn(actor, kind) {
    if (actor.nextDir && canMove(actor, actor.nextDir, kind)) {
      actor.dir = actor.nextDir;
    }
    return canMove(actor, actor.dir, kind);
  }

  function moveActor(actor, dt, kind) {
    let remaining = actor.speed * dt;
    let guard = 0;
    while (remaining > 0.001 && guard < 8) {
      guard += 1;
      const tile = tileFromPos(actor);
      const center = centerOf(tile.x, tile.y);
      const dist = Math.hypot(actor.x - center.x, actor.y - center.y);

      if (dist <= 0.2) {
        snap(actor);
        if (!chooseTurn(actor, kind)) return;
        const step = Math.min(remaining, TILE / 2);
        actor.x = wrapX(actor.x + actor.dir.x * step);
        actor.y += actor.dir.y * step;
        remaining -= step;
        continue;
      }

      const toCenter = (center.x - actor.x) * actor.dir.x + (center.y - actor.y) * actor.dir.y;
      if (toCenter > 0 && toCenter <= remaining + 0.2) {
        remaining -= toCenter;
        snap(actor);
        continue;
      }

      actor.x = wrapX(actor.x + actor.dir.x * remaining);
      actor.y += actor.dir.y * remaining;
      remaining = 0;

      const now = tileFromPos(actor);
      if (isWall(now.x, now.y, kind)) snap(actor);
    }
  }

  function eatPellet() {
    const tile = tileFromPos(pacman);
    const cell = tileAt(tile.x, tile.y);
    if (cell === "." || cell === "o") {
      tiles[tile.y][tile.x] = " ";
      pelletsLeft -= 1;
      addScore(cell === "o" ? 50 : 10);
      if (cell === "o") {
        frightenedTimer = 7;
        ghosts.forEach((ghost) => {
          if (!ghost.eaten) ghost.frightened = true;
        });
      }
      if (pelletsLeft === 0) {
        state = "win";
        showOverlay("Cleared", "YOU WIN", `Final score ${score}.`, "Play again");
      }
    }
  }

  function chooseGhostDir(ghost, target, allowReverse) {
    const tile = tileFromPos(ghost);
    const options = DIR_LIST.filter((dir) => {
      if (!allowReverse && dir.x === -ghost.dir.x && dir.y === -ghost.dir.y) return false;
      return canMove(ghost, dir, "ghost");
    });
    const choices = options.length ? options : DIR_LIST.filter((dir) => canMove(ghost, dir, "ghost"));
    if (!choices.length) return ghost.dir;

    if (ghost.frightened && !ghost.eaten && !inHouse(ghost)) {
      return choices[Math.floor(Math.random() * choices.length)];
    }

    let best = choices[0];
    let bestScore = Infinity;
    choices.forEach((dir) => {
      const nx = wrapCol(tile.x + dir.x);
      const ny = tile.y + dir.y;
      const scoreToTarget = Math.hypot(nx - target.x, ny - target.y) + Math.random() * 0.35;
      if (scoreToTarget < bestScore) {
        bestScore = scoreToTarget;
        best = dir;
      }
    });
    return best;
  }

  function ghostTarget(ghost) {
    if (ghost.eaten) return { x: 10, y: 9 };
    if (inHouse(ghost) || ghost.wait > 0) return { x: 10, y: 7 };

    const pacTile = tileFromPos(pacman);
    if (ghost.name === "pinky") {
      return { x: pacTile.x + pacman.dir.x * 3, y: pacTile.y + pacman.dir.y * 3 };
    }
    if (ghost.name === "inky") {
      return { x: pacTile.x - pacman.dir.x * 2, y: pacTile.y - pacman.dir.y * 2 };
    }
    if (ghost.name === "clyde") {
      const tile = tileFromPos(ghost);
      const dist = Math.hypot(tile.x - pacTile.x, tile.y - pacTile.y);
      if (dist < 6) return ghost.scatter;
    }
    return pacTile;
  }

  function updateGhosts(dt) {
    ghosts.forEach((ghost) => {
      if (ghost.wait > 0) ghost.wait -= dt;
      ghost.speed = ghost.eaten ? 130 : ghost.frightened ? 50 : 74;

      if (distToCenter(ghost) <= 0.2) {
        snap(ghost);
        if (ghost.eaten) {
          const home = centerOf(10, 9);
          if (Math.hypot(ghost.x - home.x, ghost.y - home.y) < 4) {
            ghost.eaten = false;
            ghost.frightened = frightenedTimer > 0;
            ghost.wait = 0.6;
          }
        }
        const target = ghostTarget(ghost);
        ghost.nextDir = chooseGhostDir(ghost, target, ghost.eaten);
        ghost.dir = ghost.nextDir;
      }

      if (ghost.wait > 0 && inHouse(ghost) && !ghost.eaten) return;
      moveActor(ghost, dt, "ghost");
    });
  }

  function collide() {
    for (const ghost of ghosts) {
      if (ghost.eaten) continue;
      if (Math.hypot(ghost.x - pacman.x, ghost.y - pacman.y) < TILE * 0.65) {
        if (ghost.frightened) {
          ghost.eaten = true;
          ghost.frightened = false;
          addScore(200);
        } else {
          lives -= 1;
          updateHud();
          if (lives <= 0) {
            state = "gameover";
            showOverlay("Caught", "GAME OVER", `Score ${score}. Press Enter to try again.`, "Restart");
          } else {
            state = "ready";
            resetActors();
            showOverlay("Caught", "READY", `${lives} ${lives === 1 ? "life" : "lives"} left.`, "Continue");
          }
          return;
        }
      }
    }
  }

  function update(dt) {
    if (state !== "playing") return;
    mouth = (mouth + dt * 10) % (Math.PI * 2);
    pacman.nextDir = queuedDir;
    moveActor(pacman, dt, "pacman");
    eatPellet();
    if (state !== "playing") return;

    if (frightenedTimer > 0) {
      frightenedTimer -= dt;
      if (frightenedTimer <= 0) {
        frightenedTimer = 0;
        ghosts.forEach((ghost) => {
          ghost.frightened = false;
        });
      }
    }

    updateGhosts(dt);
    collide();
  }

  function drawMaze() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const cell = tiles[y][x];
        const px = x * TILE;
        const py = y * TILE;
        if (MAZE[y][x] === "#") {
          ctx.fillStyle = "#1b3cff";
          ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
          ctx.strokeStyle = "#7aa2ff";
          ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
        } else if (MAZE[y][x] === "-") {
          ctx.fillStyle = "#f7b6d2";
          ctx.fillRect(px + 4, py + TILE / 2 - 2, TILE - 8, 4);
        }
        if (cell === ".") {
          ctx.fillStyle = "#ffd7a8";
          ctx.beginPath();
          ctx.arc(px + TILE / 2, py + TILE / 2, 2.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (cell === "o") {
          ctx.fillStyle = "#ffe9c2";
          ctx.beginPath();
          ctx.arc(px + TILE / 2, py + TILE / 2, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawPacman() {
    const open = 0.25 + Math.abs(Math.sin(mouth)) * 0.35;
    ctx.fillStyle = "#ffe14a";
    ctx.beginPath();
    ctx.moveTo(pacman.x, pacman.y);
    ctx.arc(pacman.x, pacman.y, TILE * 0.42, pacman.dir.angle + open, pacman.dir.angle + Math.PI * 2 - open);
    ctx.closePath();
    ctx.fill();
  }

  function drawGhost(ghost) {
    const r = TILE * 0.42;
    if (!ghost.eaten) {
      ctx.fillStyle = ghost.frightened
        ? frightenedTimer < 2 && Math.floor(frightenedTimer * 8) % 2 === 0
          ? "#ffffff"
          : "#2436d8"
        : ghost.color;
      ctx.beginPath();
      ctx.arc(ghost.x, ghost.y - 2, r, Math.PI, 0);
      ctx.lineTo(ghost.x + r, ghost.y + r);
      ctx.lineTo(ghost.x + r * 0.5, ghost.y + r * 0.55);
      ctx.lineTo(ghost.x, ghost.y + r);
      ctx.lineTo(ghost.x - r * 0.5, ghost.y + r * 0.55);
      ctx.lineTo(ghost.x - r, ghost.y + r);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(ghost.x - 4, ghost.y - 3, 3.4, 0, Math.PI * 2);
    ctx.arc(ghost.x + 4, ghost.y - 3, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a237e";
    ctx.beginPath();
    ctx.arc(ghost.x - 4 + ghost.dir.x, ghost.y - 3 + ghost.dir.y, 1.7, 0, Math.PI * 2);
    ctx.arc(ghost.x + 4 + ghost.dir.x, ghost.y - 3 + ghost.dir.y, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw() {
    drawMaze();
    drawPacman();
    ghosts.forEach(drawGhost);
  }

  function loop(time) {
    const dt = Math.min(0.033, (time - lastTime) / 1000 || 0.016);
    lastTime = time;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function startPlaying() {
    if (state === "gameover" || state === "win") resetGame();
    state = "playing";
    hideOverlay();
  }

  function handleDir(dir) {
    queuedDir = dir;
    if (state === "ready") startPlaying();
  }

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", " ", "enter"].includes(key)) {
      event.preventDefault();
    }
    if (key === "arrowleft" || key === "a") handleDir(DIRS.left);
    if (key === "arrowright" || key === "d") handleDir(DIRS.right);
    if (key === "arrowup" || key === "w") handleDir(DIRS.up);
    if (key === "arrowdown" || key === "s") handleDir(DIRS.down);
    if (key === "enter" || key === " ") {
      if (state !== "playing") startPlaying();
    }
  });

  startBtn.addEventListener("click", startPlaying);

  cloneMaze();
  resetActors();
  updateHud();
  showOverlay("Ready", "PAC-MAN", "Eat every dot. Avoid the ghosts.", "Press Enter or click to start");
  requestAnimationFrame(loop);
})();
