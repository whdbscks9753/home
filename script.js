const canvas = document.getElementById('game-board');
const ctx = canvas.getContext('2d');

const CELL_COUNT = 10;
const CELL_SIZE = canvas.width / CELL_COUNT;
const board = Array.from({ length: CELL_COUNT }, () => Array(CELL_COUNT).fill(0));
const queueContainer = document.getElementById('block-queue');

const BLOCK_TYPES = [
  {
    id: 'square1',
    color: '#38bdf8',
    cells: [[0, 0]],
  },
  {
    id: 'square2',
    color: '#a78bfa',
    cells: [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  },
  {
    id: 'square3',
    color: '#fb7185',
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 1],
      [1, 2],
      [2, 0],
      [2, 1],
      [2, 2],
    ],
  },
  {
    id: 'line5',
    color: '#fbbf24',
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ],
  },
  {
    id: 'lshape',
    color: '#34d399',
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
    ],
  },
  {
    id: 'lshape-rotated',
    color: '#f97316',
    cells: [
      [0, 1],
      [1, 1],
      [2, 1],
      [2, 0],
    ],
  },
];

let blockQueue = [];

function drawGrid() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0c1728';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;

  for (let i = 0; i <= CELL_COUNT; i++) {
    const position = i * CELL_SIZE;
    ctx.beginPath();
    ctx.moveTo(position, 0);
    ctx.lineTo(position, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, position);
    ctx.lineTo(canvas.width, position);
    ctx.stroke();
  }
}

function renderBoard() {
  drawGrid();

  for (let row = 0; row < CELL_COUNT; row++) {
    for (let col = 0; col < CELL_COUNT; col++) {
      if (board[row][col] !== 0) {
        ctx.fillStyle = board[row][col];
        ctx.fillRect(col * CELL_SIZE + 2, row * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
      }
    }
  }
}

function getRandomBlock() {
  const randomIndex = Math.floor(Math.random() * BLOCK_TYPES.length);
  const block = BLOCK_TYPES[randomIndex];
  return {
    id: block.id,
    color: block.color,
    cells: block.cells.map(([r, c]) => [r, c]),
  };
}

function fillBlockQueue() {
  blockQueue = Array.from({ length: 3 }, () => getRandomBlock());
}

function renderBlockPreview(block) {
  const previewCanvas = document.createElement('canvas');
  previewCanvas.className = 'block-preview-canvas';
  previewCanvas.width = 100;
  previewCanvas.height = 100;
  const previewCtx = previewCanvas.getContext('2d');

  previewCtx.clearRect(0, 0, 100, 100);
  previewCtx.fillStyle = '#0f172a';
  previewCtx.fillRect(0, 0, 100, 100);

  previewCtx.strokeStyle = '#334155';
  previewCtx.lineWidth = 2;
  previewCtx.strokeRect(0, 0, 100, 100);

  const previewCellSize = 18;
  const offset = 18;

  previewCtx.fillStyle = block.color;
  block.cells.forEach(([row, col]) => {
    previewCtx.fillRect(offset + col * previewCellSize, offset + row * previewCellSize, previewCellSize - 3, previewCellSize - 3);
  });

  return previewCanvas;
}

let dragState = null;

function renderQueue() {
  queueContainer.innerHTML = '';

  blockQueue.forEach((block, index) => {
    const preview = document.createElement('div');
    preview.className = 'block-preview';
    preview.dataset.queueIndex = index;
    preview.appendChild(renderBlockPreview(block));
    queueContainer.appendChild(preview);
  });
}

function getCanvasMousePosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
}

function isPlacementValid(block, row, col) {
  return block.cells.every(([cellRow, cellCol]) => {
    const targetRow = row + cellRow;
    const targetCol = col + cellCol;

    if (targetRow < 0 || targetRow >= CELL_COUNT || targetCol < 0 || targetCol >= CELL_COUNT) {
      return false;
    }

    return board[targetRow][targetCol] === 0;
  });
}

function drawPlacementPreview() {
  if (!dragState || !dragState.previewCell) return;

  const { block, previewCell, valid } = dragState;
  const [row, col] = previewCell;

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = valid ? block.color : '#f87171';

  block.cells.forEach(([cellRow, cellCol]) => {
    const targetRow = row + cellRow;
    const targetCol = col + cellCol;
    if (targetRow >= 0 && targetRow < CELL_COUNT && targetCol >= 0 && targetCol < CELL_COUNT) {
      ctx.fillRect(
        targetCol * CELL_SIZE + 2,
        targetRow * CELL_SIZE + 2,
        CELL_SIZE - 4,
        CELL_SIZE - 4
      );
    }
  });

  ctx.restore();
}

function updateDragPreviewPosition(event) {
  if (!dragState) return;

  const position = getCanvasMousePosition(event);
  const row = Math.floor(position.y / CELL_SIZE);
  const col = Math.floor(position.x / CELL_SIZE);
  const valid = isPlacementValid(dragState.block, row, col);

  dragState.previewCell = [row, col];
  dragState.valid = valid;
  renderBoard();
  drawPlacementPreview();
}

const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const comboElement = document.getElementById('combo');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreElement = document.getElementById('final-score');
const restartButton = document.getElementById('restart-button');

let score = 0;
let highScore = Number(localStorage.getItem('block-blast-highscore') || '0');
let comboCount = 0;

function updateScoreDisplay() {
  scoreElement.textContent = score;
  highScoreElement.textContent = highScore;
  comboElement.textContent = comboCount;
}

function addScore(amount) {
  score += amount;
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('block-blast-highscore', String(highScore));
  }
  updateScoreDisplay();
}

function resetCombo() {
  comboCount = 0;
  updateScoreDisplay();
}

function incrementCombo() {
  comboCount += 1;
  updateScoreDisplay();
}

function getComboMultiplier(linesCleared) {
  let multiplier = 1;
  if (linesCleared > 1) {
    multiplier += (linesCleared - 1) * 0.5;
  }
  if (comboCount > 1) {
    multiplier += (comboCount - 1) * 0.25;
  }
  return multiplier;
}

function triggerClearEffect() {
  canvas.classList.add('shake');
  window.setTimeout(() => canvas.classList.remove('shake'), 180);
}

function findCompletedRows() {
  const rows = [];
  for (let row = 0; row < CELL_COUNT; row++) {
    if (board[row].every((cell) => cell !== 0)) {
      rows.push(row);
    }
  }
  return rows;
}

function findCompletedCols() {
  const cols = [];
  for (let col = 0; col < CELL_COUNT; col++) {
    let full = true;
    for (let row = 0; row < CELL_COUNT; row++) {
      if (board[row][col] === 0) {
        full = false;
        break;
      }
    }
    if (full) cols.push(col);
  }
  return cols;
}

function clearCompletedLines() {
  const completedRows = findCompletedRows();
  const completedCols = findCompletedCols();

  if (completedRows.length === 0 && completedCols.length === 0) {
    return 0;
  }

  completedRows.forEach((row) => {
    for (let col = 0; col < CELL_COUNT; col++) {
      board[row][col] = 0;
    }
  });

  completedCols.forEach((col) => {
    for (let row = 0; row < CELL_COUNT; row++) {
      board[row][col] = 0;
    }
  });

  return completedRows.length + completedCols.length;
}

function canPlaceBlockAnywhere(block) {
  for (let row = 0; row < CELL_COUNT; row++) {
    for (let col = 0; col < CELL_COUNT; col++) {
      if (isPlacementValid(block, row, col)) {
        return true;
      }
    }
  }
  return false;
}

function hasAnyValidQueuePlacement() {
  return blockQueue.some((block) => canPlaceBlockAnywhere(block));
}

function showGameOver() {
  finalScoreElement.textContent = score;
  gameOverScreen.classList.remove('hidden');
}

function hideGameOver() {
  gameOverScreen.classList.add('hidden');
}

function restartGame() {
  for (let row = 0; row < CELL_COUNT; row++) {
    board[row].fill(0);
  }
  fillBlockQueue();
  score = 0;
  comboCount = 0;
  hideGameOver();
  updateScoreDisplay();
  renderBoard();
  renderQueue();
}

restartButton.addEventListener('click', restartGame);

function placeBlock(block, row, col) {
  block.cells.forEach(([cellRow, cellCol]) => {
    board[row + cellRow][col + cellCol] = block.color;
  });

  addScore(block.cells.length * 10);
  const lineCount = clearCompletedLines();

  if (lineCount > 0) {
    incrementCombo();
    const baseLineScore = lineCount * 100;
    const multiplier = getComboMultiplier(lineCount);
    addScore(Math.round(baseLineScore * multiplier));
    triggerClearEffect();
  } else {
    resetCombo();
  }
}

function removeQueueBlock(index) {
  blockQueue.splice(index, 1);
}

function resetDragState() {
  dragState = null;
  document.body.style.cursor = 'default';
}

queueContainer.addEventListener('mousedown', (event) => {
  const previewElement = event.target.closest('.block-preview');
  if (!previewElement) return;

  const queueIndex = Number(previewElement.dataset.queueIndex);
  const block = blockQueue[queueIndex];
  if (!block) return;

  dragState = {
    block,
    queueIndex,
    previewCell: null,
    valid: false,
  };
  document.body.style.cursor = 'grabbing';
});

window.addEventListener('mousemove', (event) => {
  if (!dragState) return;
  updateDragPreviewPosition(event);
});

window.addEventListener('mouseup', (event) => {
  if (!dragState) return;

  if (dragState.previewCell && dragState.valid) {
    const [row, col] = dragState.previewCell;
    placeBlock(dragState.block, row, col);
    removeQueueBlock(dragState.queueIndex);

    if (blockQueue.length === 0) {
      fillBlockQueue();
    }

    renderBoard();
    renderQueue();

    if (!hasAnyValidQueuePlacement()) {
      showGameOver();
    }
  } else {
    renderBoard();
  }

  resetDragState();
});

function initializeGame() {
  fillBlockQueue();
  updateScoreDisplay();
  renderBoard();
  renderQueue();
}

initializeGame();
