// ======= Kviz =======
const QUESTIONS = [
  { q: "Koja HTML oznaka definira naslov najvišeg nivoa?", a: "<h1>", wrong: ["<head>", "<title>", "<header>"], why: "<h1> je glavni naslov; <head> i <title> nisu vidljivi naslovi u sadržaju stranice." },
  { q: "Šta znači skraćenica CSS?", a: "Cascading Style Sheets", wrong: ["Computer Style Sheets", "Creative Style System", "Colorful Style Sheets"], why: "CSS služi za opis izgleda HTML dokumenta." },
  { q: "Koja JavaScript metoda dohvata element prema njegovom ID-u?", a: "document.getElementById()", wrong: ["document.getElement()", "document.findId()", "document.selectById()"], why: "getElementById() vraća element s traženim id atributom." },
  { q: "Koja CSS osobina mijenja boju pozadine elementa?", a: "background-color", wrong: ["color", "bgcolor-style", "font-background"], why: "color mijenja boju teksta, a background-color boju pozadine." },
  { q: "Šta omogućava localStorage?", a: "Spremanje podataka u pregledniku koji ostaju i nakon zatvaranja stranice", wrong: ["Spremanje podataka na server", "Brže učitavanje slika", "Slanje e-maila iz preglednika"], why: "Podaci ostaju u pregledniku sve dok se ne obrišu." },
  { q: "Koji atribut HTML linka (<a>) sadrži adresu odredišta?", a: "href", wrong: ["src", "link", "target"], why: "src se koristi za slike i skripte, a target određuje gdje se link otvara." },
  { q: "Kako se piše jednolinijski komentar u JavaScriptu?", a: "// komentar", wrong: ["# komentar", "<!-- komentar -->", "** komentar"], why: "<!-- --> je komentar u HTML-u, a /* */ je višelinijski komentar." },
  { q: "Koja vrijednost svojstva display uključuje Flexbox raspored?", a: "flex", wrong: ["block-flex", "flexible", "inline-box"], why: "display: flex pretvara element u flex kontejner." }
];

const qEl = document.getElementById("question");
const answersEl = document.getElementById("answers");
const feedbackEl = document.getElementById("feedback");
const nextBtn = document.getElementById("nextBtn");
const metaEl = document.getElementById("meta");
const barEl = document.getElementById("bar");
const quizEl = document.getElementById("quiz");
const resultEl = document.getElementById("result");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const BEST_KEY = "ipiKvizBest";

let order, index, score;

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function start() {
  order = shuffle(QUESTIONS.map((_, i) => i));
  index = 0;
  score = 0;
  quizEl.hidden = false;
  resultEl.hidden = true;
  showQuestion();
}

function showQuestion() {
  const item = QUESTIONS[order[index]];
  qEl.textContent = item.q;
  metaEl.textContent = "Pitanje " + (index + 1) + " od " + QUESTIONS.length + " · Bodovi: " + score;
  barEl.style.width = (index / QUESTIONS.length) * 100 + "%";
  feedbackEl.textContent = "";
  nextBtn.hidden = true;
  answersEl.innerHTML = "";

  shuffle([item.a, ...item.wrong]).forEach(text => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.addEventListener("click", () => answer(b, text === item.a, item));
    answersEl.appendChild(b);
  });
}

function answer(btn, isCorrect, item) {
  [...answersEl.children].forEach(b => {
    b.disabled = true;
    if (b.textContent === item.a) b.classList.add("correct");
  });
  if (isCorrect) {
    score++;
    feedbackEl.textContent = "Tačno! " + item.why;
  } else {
    btn.classList.add("wrong");
    feedbackEl.textContent = "Netačno. Tačan odgovor je: " + item.a + ". " + item.why;
  }
  nextBtn.textContent = index === QUESTIONS.length - 1 ? "Prikaži rezultat" : "Sljedeće pitanje";
  nextBtn.hidden = false;
  nextBtn.focus();
}

function finish() {
  quizEl.hidden = true;
  resultEl.hidden = false;
  barEl.style.width = "100%";
  scoreEl.textContent = score + " / " + QUESTIONS.length;
  const best = Math.max(score, Number(localStorage.getItem(BEST_KEY) || 0));
  localStorage.setItem(BEST_KEY, best);
  bestEl.textContent = "Vaš najbolji rezultat: " + best + " / " + QUESTIONS.length;
}

nextBtn.addEventListener("click", () => {
  index++;
  if (index >= QUESTIONS.length) finish();
  else showQuestion();
});
document.getElementById("restartBtn").addEventListener("click", start);

start();
