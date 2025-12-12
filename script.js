// ----- Game state -----
const boardEl = document.getElementById("board");
const cells = Array.from(document.querySelectorAll(".cell"));
const statusEl = document.getElementById("status");
const modeSelect = document.getElementById("mode");
const difficultySelect = document.getElementById("difficulty");
const resetBtn = document.getElementById("resetBtn");

const clickSound = document.getElementById("clickSound");
const winSound = document.getElementById("winSound");
const drawSound = document.getElementById("drawSound");

let board = Array(9).fill(null); // 'X' | 'O' | null
let currentPlayer = "X";
let gameOver = false;
let aiThinking = false;

const winPatterns = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

// ----- Helpers -----
function playSound(audio) {
  if (!audio) return;
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

function resetBoard() {
  board = Array(9).fill(null);
  currentPlayer = "X";
  gameOver = false;
  aiThinking = false;
  cells.forEach((cell) => {
    cell.textContent = "";
    cell.classList.remove("taken", "win");
  });
  statusEl.classList.remove("game-over");
  updateStatusText();

  // If AI vs AI and X is AI, start immediately
  if (modeSelect.value === "aivai") {
    setTimeout(aiMove, 500);
  }
}

function updateStatusText(textOverride) {
  if (textOverride) {
    statusEl.textContent = textOverride;
    return;
  }
  if (gameOver) return;
  const mode = modeSelect.value;
  if (mode === "pvp") {
    statusEl.textContent = `${currentPlayer} turn`;
  } else if (mode === "pvai") {
    statusEl.textContent =
      currentPlayer === "X" ? "Your turn (X)" : "AI thinking...";
  } else {
    statusEl.textContent = `${currentPlayer} (AI) turn`;
  }
}

// ----- Game logic -----
function getWinner(b = board) {
  for (const [a, bIdx, c] of winPatterns) {
    if (b[a] && b[a] === b[bIdx] && b[a] === b[c]) {
      return { player: b[a], line: [a, bIdx, c] };
    }
  }
  if (b.every((x) => x !== null)) {
    return { player: "draw", line: [] };
  }
  return null;
}

function handleCellClick(e) {
  const index = Number(e.target.dataset.index);
  const mode = modeSelect.value;

  if (gameOver || aiThinking) return;
  if (board[index] !== null) return;

  // In PvAI mode, human is X, AI is O
  if (mode === "pvai" && currentPlayer === "O") return;

  makeMove(index, currentPlayer, true);

  const result = getWinner();
  if (result) {
    endGame(result);
    return;
  }

  // Switch player and trigger AI if needed
  currentPlayer = currentPlayer === "X" ? "O" : "X";
  updateStatusText();

  if (mode === "pvai" && currentPlayer === "O" && !gameOver) {
    aiMove();
  } else if (mode === "aivai" && !gameOver) {
    aiMove();
  }
}

function makeMove(index, player, withSound = false) {
  board[index] = player;
  const cell = cells[index];
  cell.classList.add("taken");
  const mark = document.createElement("span");
  mark.textContent = player;
  cell.appendChild(mark);
  if (withSound) playSound(clickSound);
}

// ----- AI logic -----
function aiMove() {
  const difficulty = difficultySelect.value;
  aiThinking = true;
  updateStatusText();

  setTimeout(() => {
    let moveIndex;
    if (difficulty === "easy") {
      moveIndex = randomMove();
    } else {
      moveIndex = bestMoveMinimax();
    }
    if (moveIndex == null) {
      aiThinking = false;
      return;
    }

    makeMove(moveIndex, currentPlayer, true);

    const result = getWinner();
    if (result) {
      endGame(result);
    } else {
      currentPlayer = currentPlayer === "X" ? "O" : "X";
      aiThinking = false;
      updateStatusText();

      // Continue AI vs AI loop
      if (modeSelect.value === "aivai" && !gameOver) {
        aiMove();
      }
    }
  }, 400); // small delay to look like “thinking”
}

function randomMove() {
  const available = board
    .map((val, idx) => (val === null ? idx : null))
    .filter((v) => v !== null);
  if (!available.length) return null;
  return available[Math.floor(Math.random() * available.length)];
}

// Minimax for unbeatable AI (O is AI in PvAI, AI for both in AIVAI)
function bestMoveMinimax() {
  let bestScore = -Infinity;
  let move = null;
  for (let i = 0; i < 9; i++) {
    if (board[i] == null) {
      board[i] = currentPlayer;
      const score = minimax(board, 0, false);
      board[i] = null;
      if (score > bestScore) {
        bestScore = score;
        move = i;
      }
    }
  }
  return move;
}

function minimax(b, depth, isMaximizing) {
  const result = getWinner(b);
  if (result) {
    if (result.player === "draw") return 0;
    // Score from perspective of currentPlayer (AI)
    return result.player === currentPlayer ? 10 - depth : depth - 10;
  }

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (b[i] == null) {
        b[i] = currentPlayer;
        const score = minimax(b, depth + 1, false);
        b[i] = null;
        if (score > bestScore) bestScore = score;
      }
    }
    return bestScore;
  } else {
    // Opponent
    const opponent = currentPlayer === "X" ? "O" : "X";
    let bestScore = Infinity;
    for (let i = 0; i < 9; i++) {
      if (b[i] == null) {
        b[i] = opponent;
        const score = minimax(b, depth + 1, true);
        b[i] = null;
        if (score < bestScore) bestScore = score;
      }
    }
    return bestScore;
  }
}

// ----- End game -----
function endGame(result) {
  gameOver = true;
  aiThinking = false;

  if (result.player === "draw") {
    statusEl.textContent = "Draw!";
    statusEl.classList.add("game-over");
    playSound(drawSound);
  } else {
    statusEl.textContent = `${result.player} wins!`;
    statusEl.classList.add("game-over");
    playSound(winSound);
    // Highlight winning line
    result.line.forEach((idx) => {
      cells[idx].classList.add("win");
    });
  }
}

// ----- Event listeners -----
cells.forEach((cell) => {
  cell.addEventListener("click", handleCellClick);
});

resetBtn.addEventListener("click", resetBoard);

modeSelect.addEventListener("change", () => {
  resetBoard();
});

difficultySelect.addEventListener("change", () => {
  // Only matters for AI modes
  if (modeSelect.value !== "pvp") resetBoard();
});

// Start
resetBoard();
