// ======= Bingo =======
const LETTERS = ["B", "I", "N", "G", "O"];
const RANGES = [[1, 15], [16, 30], [31, 45], [46, 60], [61, 75]];

const gridEl = document.getElementById("cardGrid");
const ballEl = document.getElementById("ballNumber");
const ballLetterEl = document.getElementById("ballLetter");
const historyEl = document.getElementById("history");
const statusEl = document.getElementById("status");
const drawBtn = document.getElementById("drawBtn");
const newBtn = document.getElementById("newBtn");

let card, marked, drawn, pool, gameOver;

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function letterFor(n) { return LETTERS[RANGES.findIndex(([lo, hi]) => n >= lo && n <= hi)]; }

function newGame() {
  // card[red][kolona]; svaka kolona ima 5 jedinstvenih brojeva iz svog raspona
  const cols = RANGES.map(([lo, hi]) => {
    const nums = [];
    for (let n = lo; n <= hi; n++) nums.push(n);
    return shuffle(nums).slice(0, 5);
  });
  card = Array.from({ length: 5 }, (_, r) => cols.map(col => col[r]));
  card[2][2] = 0; // slobodno polje
  marked = Array.from({ length: 5 }, () => Array(5).fill(false));
  marked[2][2] = true;

  drawn = [];
  pool = shuffle(Array.from({ length: 75 }, (_, i) => i + 1));
  gameOver = false;

  ballEl.textContent = "?";
  ballLetterEl.textContent = "";
  historyEl.innerHTML = "";
  drawBtn.disabled = false;
  setStatus("Kliknite „Izvuci broj“ i označite brojeve na kartonu.");
  renderCard();
}

function setStatus(msg) { statusEl.textContent = msg; }

function renderCard() {
  gridEl.innerHTML = "";
  LETTERS.forEach(l => {
    const h = document.createElement("div");
    h.className = "letter";
    h.textContent = l;
    gridEl.appendChild(h);
  });
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cell";
      const free = card[r][c] === 0;
      b.textContent = free ? "SLOBODNO" : card[r][c];
      if (free) b.classList.add("free");
      if (marked[r][c]) b.classList.add("marked");
      b.setAttribute("aria-pressed", String(marked[r][c]));
      b.addEventListener("click", () => toggleCell(r, c));
      gridEl.appendChild(b);
    }
  }
}

function drawNumber() {
  if (gameOver) return;
  if (pool.length === 0) { setStatus("Svi brojevi su izvučeni."); drawBtn.disabled = true; return; }
  const n = pool.pop();
  drawn.push(n);
  ballLetterEl.textContent = letterFor(n);
  ballEl.textContent = n;
  const li = document.createElement("li");
  li.textContent = letterFor(n) + n;
  historyEl.prepend(li);
  setStatus("Izvučen broj: " + letterFor(n) + n);
}

function toggleCell(r, c) {
  if (gameOver || card[r][c] === 0) return;
  const n = card[r][c];
  if (!marked[r][c] && !drawn.includes(n)) {
    setStatus("Broj " + n + " još nije izvučen.");
    return;
  }
  marked[r][c] = !marked[r][c];
  renderCard();
  checkBingo();
}

function checkBingo() {
  const lines = [];
  for (let i = 0; i < 5; i++) {
    lines.push([0, 1, 2, 3, 4].map(k => [i, k])); // red
    lines.push([0, 1, 2, 3, 4].map(k => [k, i])); // kolona
  }
  lines.push([0, 1, 2, 3, 4].map(k => [k, k]));
  lines.push([0, 1, 2, 3, 4].map(k => [k, 4 - k]));

  const win = lines.find(line => line.every(([r, c]) => marked[r][c]));
  if (!win) return;

  gameOver = true;
  drawBtn.disabled = true;
  const cells = gridEl.querySelectorAll(".cell");
  win.forEach(([r, c]) => cells[r * 5 + c].classList.add("win"));
  setStatus("BINGO! Pobijedili ste nakon " + drawn.length + " izvučenih brojeva.");
}

drawBtn.addEventListener("click", drawNumber);
newBtn.addEventListener("click", newGame);
newGame();
