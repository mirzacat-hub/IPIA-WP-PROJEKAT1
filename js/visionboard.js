// ======= Vision Board =======
const board = document.getElementById("board");
const status = document.getElementById("status");
const STORAGE_KEY = "ipiVisionBoardItems";

const colors = ["color1", "color2", "color3", "color4", "color5", "color6"];
const sampleImages = ["slika1.png", "slika2.png", "slika3.png", "slika4.png"].map(n => "slike/" + n);
const sampleQuotes = [
  "\u201CSvaka dovoljno napredna tehnologija jednaka je magiji.\u201D \u2013 Arthur C. Clarke",
  "\u201CTehnologija je riječ koja opisuje nešto što još ne funkcionira.\u201D \u2013 Douglas Adams",
  "\u201CNe osnivate zajednice. Zajednice već postoje. Pitanje koje treba postaviti je kako im možete pomoći da budu bolje.\u201D \u2013 Mark Zuckerberg"
];

let topZ = 1;

function showStatus(msg) {
  status.textContent = msg;
  setTimeout(() => { if (status.textContent === msg) status.textContent = ""; }, 3000);
}

function randomPos() {
  const maxX = Math.max(10, board.clientWidth - 220);
  const maxY = Math.max(10, board.clientHeight - 150);
  return { left: Math.random() * maxX + "px", top: Math.random() * maxY + "px" };
}

// ----- Povlacenje i brisanje -----
function makeDraggable(el) {
  const del = document.createElement("button");
  del.type = "button";
  del.className = "delete-btn";
  del.textContent = "\u2715";
  del.setAttribute("aria-label", "Ukloni");
  del.addEventListener("click", e => { e.stopPropagation(); el.remove(); });
  del.addEventListener("pointerdown", e => e.stopPropagation());
  el.appendChild(del);

  el.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    el.style.zIndex = ++topZ;
    const offsetX = e.clientX - el.offsetLeft;
    const offsetY = e.clientY - el.offsetTop;
    document.body.style.userSelect = "none";

    function move(ev) {
      const x = Math.min(Math.max(0, ev.clientX - offsetX), board.clientWidth - el.offsetWidth);
      const y = Math.min(Math.max(0, ev.clientY - offsetY), board.clientHeight - el.offsetHeight);
      el.style.left = x + "px";
      el.style.top = y + "px";
    }
    function end() {
      document.body.style.userSelect = "";
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", end);
      document.removeEventListener("pointercancel", end);
    }
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", end);
    document.addEventListener("pointercancel", end);
  });
}

// ----- Kreiranje elemenata -----
function buildItem(type, data) {
  const el = document.createElement("div");
  el.className = data.className;
  el.style.left = data.left;
  el.style.top = data.top;
  el.style.zIndex = ++topZ;

  if (type === "image") {
    const img = document.createElement("img");
    img.src = data.src;
    img.alt = "Slika na ploči";
    el.appendChild(img);
  } else {
    const txt = document.createElement("div");
    txt.className = "txt";
    txt.contentEditable = "true";
    txt.textContent = data.text;
    el.appendChild(txt);
  }
  makeDraggable(el);
  board.appendChild(el);
}

function addNote() {
  buildItem("note", { className: "note " + colors[Math.floor(Math.random() * colors.length)], text: "Napiši nešto...", ...randomPos() });
}
function addImage() {
  buildItem("image", { className: "pinned-img", src: sampleImages[Math.floor(Math.random() * sampleImages.length)], ...randomPos() });
}
function addQuote() {
  buildItem("quote", { className: "quote", text: sampleQuotes[Math.floor(Math.random() * sampleQuotes.length)], ...randomPos() });
}

document.getElementById("addNoteBtn").addEventListener("click", addNote);
document.getElementById("addImageBtn").addEventListener("click", addImage);
document.getElementById("addQuoteBtn").addEventListener("click", addQuote);

// ----- Snimanje / ucitavanje -----
function saveBoard() {
  const items = [...board.children].map(el => {
    const type = el.classList.contains("note") ? "note" : el.classList.contains("quote") ? "quote" : "image";
    return {
      type,
      className: el.className,
      left: el.style.left,
      top: el.style.top,
      text: type === "image" ? "" : el.querySelector(".txt").innerText,
      src: type === "image" ? el.querySelector("img").getAttribute("src") : ""
    };
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  showStatus("Ploča je snimljena (" + items.length + " elemenata).");
}

function loadBoard() {
  let items;
  try { items = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch (e) { items = []; }
  items.forEach(item => buildItem(item.type, item));
}

document.getElementById("saveBtn").addEventListener("click", saveBoard);

document.getElementById("clearBtn").addEventListener("click", () => {
  if (confirm("Očistiti ploču? Snimljeni sadržaj će također biti obrisan.")) {
    board.innerHTML = "";
    localStorage.removeItem(STORAGE_KEY);
    showStatus("Ploča je očišćena.");
  }
});

loadBoard();

// ======= Izvoz: ploca se crta na canvas (bez vanjskih biblioteka) =======
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function boardCanvas() {
  const c = document.createElement("canvas");
  c.width = board.clientWidth;
  c.height = board.clientHeight;
  const ctx = c.getContext("2d");

  const cork = await loadImage("slike/pluto.jpg");
  const k = Math.max(c.width / cork.width, c.height / cork.height); // "cover"
  ctx.drawImage(cork, (c.width - cork.width * k) / 2, (c.height - cork.height * k) / 2, cork.width * k, cork.height * k);

  const items = [...board.children].sort((a, b) => (a.style.zIndex || 0) - (b.style.zIndex || 0));
  for (const el of items) {
    const x = el.offsetLeft, y = el.offsetTop, w = el.offsetWidth, h = el.offsetHeight;
    const isQuote = el.classList.contains("quote");
    const isImg = el.classList.contains("pinned-img");

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = isImg ? 0 : 8;
    ctx.shadowOffsetY = isImg ? 0 : 3;
    ctx.fillStyle = getComputedStyle(el).backgroundColor;
    IPI.roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.restore();

    if (isImg) {
      const img = el.querySelector("img");
      ctx.drawImage(img, x + 6, y + 6, img.offsetWidth, img.offsetHeight);
    } else {
      ctx.fillStyle = isQuote ? "#4b382a" : "#333";
      ctx.font = isQuote ? "italic 14px Georgia, serif" : "14px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = isQuote ? "center" : "left";
      const lines = IPI.wrapText(ctx, el.querySelector(".txt").innerText, w - 20);
      lines.forEach((line, i) => ctx.fillText(line, isQuote ? x + w / 2 : x + 10, y + 24 + i * 19));
    }
  }
  return c;
}

function boardText() {
  const parts = [...board.querySelectorAll(".txt")].map(t => "- " + t.innerText.trim());
  return parts.length ? parts.join("\n") : "(ploča je prazna)";
}

document.getElementById("pdfBtn").addEventListener("click", async () => {
  try { IPI.pdf(await boardCanvas(), "vision_board.pdf", "IPI Akademija - Vision Board"); }
  catch (e) { alert("Slike nije moguće učitati. Pokrenite stranicu preko localhosta ili GitHub Pages."); }
});
document.getElementById("mailBtn").addEventListener("click", () => IPI.mail({
  subject: "Moj Vision Board",
  body: "Pozdrav,\n\nsadržaj mog Vision Boarda:\n\n" + boardText() + "\n",
  note: "Slike s ploče se ne mogu poslati mailom. Za sliku ploče koristite „Snimi kao PDF“ i priložite fajl."
}));
