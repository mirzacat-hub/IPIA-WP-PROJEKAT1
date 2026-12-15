// ======= Interaktivni Whiteboard =======
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");

const colorPicker = document.getElementById("colorPicker");
const brushSize = document.getElementById("brushSize");
const brushValue = document.getElementById("brushValue");
const clearBtn = document.getElementById("clearBtn");
const saveBtn = document.getElementById("saveBtn");
const eraserBtn = document.getElementById("eraserBtn");

let drawing = false;
let isErasing = false;

// Pozicija pokazivaca preracunata u koordinate canvasa
function getPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (canvas.width / rect.width),
    y: (e.clientY - rect.top) * (canvas.height / rect.height)
  };
}

function startDraw(e) {
  drawing = true;
  canvas.setPointerCapture(e.pointerId);
  const { x, y } = getPos(e);
  ctx.beginPath();
  ctx.moveTo(x, y);
  draw(e); // tacka pri jednom kliku
}

function draw(e) {
  if (!drawing) return;
  const { x, y } = getPos(e);

  ctx.lineWidth = brushSize.value;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Gumica brise piksele (ne boji bijelo), pa pozadina ostaje cista
  ctx.globalCompositeOperation = isErasing ? "destination-out" : "source-over";
  ctx.strokeStyle = colorPicker.value;

  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
}

function endDraw() {
  drawing = false;
  ctx.beginPath();
}

// Pointer events pokrivaju mis, dodir i olovku jednim kodom
canvas.addEventListener("pointerdown", startDraw);
canvas.addEventListener("pointermove", draw);
canvas.addEventListener("pointerup", endDraw);
canvas.addEventListener("pointercancel", endDraw);

colorPicker.addEventListener("input", () => setErasing(false));

brushSize.addEventListener("input", () => { brushValue.textContent = brushSize.value + " px"; });

function setErasing(value) {
  isErasing = value;
  eraserBtn.textContent = isErasing ? "Piši" : "Briši";
  eraserBtn.setAttribute("aria-pressed", String(isErasing));
  canvas.classList.toggle("erasing", isErasing);
}
eraserBtn.addEventListener("click", () => setErasing(!isErasing));

clearBtn.addEventListener("click", () => {
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, canvas.width, canvas.height);
});

// Canvas je providan pa za izvoz crtez stavljamo na bijelu pozadinu
function exportCanvas() {
  const out = document.createElement("canvas");
  out.width = canvas.width;
  out.height = canvas.height;
  const octx = out.getContext("2d");
  octx.fillStyle = "#ffffff";
  octx.fillRect(0, 0, out.width, out.height);
  octx.drawImage(canvas, 0, 0);
  return out;
}

saveBtn.addEventListener("click", () => IPI.png(exportCanvas(), "moj_crtez.png"));
document.getElementById("pdfBtn").addEventListener("click", () => IPI.pdf(exportCanvas(), "moj_crtez.pdf", "IPI Akademija - Interaktivni Whiteboard"));
document.getElementById("mailBtn").addEventListener("click", () => IPI.mail({
  subject: "Moj crtež s IPI Whiteboarda",
  body: "Pozdrav,\n\nnapravio sam crtež na Interaktivnom Whiteboardu IPI Akademije. Sliku možete priložiti iz fajla moj_crtez.png.\n",
  note: "Mail ne može sadržavati prilog automatski. Prvo snimite crtež, a zatim ga priložite u otvorenoj poruci."
}));
