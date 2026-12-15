// ======= Zajednicki izvoz (PNG, PDF) i slanje mailom, bez vanjskih biblioteka =======
const IPI = (() => {
  const MAP = { "č": "c", "ć": "c", "š": "s", "ž": "z", "đ": "dj", "Č": "C", "Ć": "C", "Š": "S", "Ž": "Z", "Đ": "Dj" };
  // Standardni PDF font nema č, ć, đ pa naslov pretvaramo u ASCII
  const ascii = s => s.replace(/[čćšžđČĆŠŽĐ]/g, ch => MAP[ch]);
  const FILE_MSG = "Snimanje nije moguće jer je stranica otvorena kao fajl. Pokrenite je preko localhosta ili GitHub Pages.";

  function download(href, name) {
    const a = document.createElement("a");
    a.href = href;
    a.download = name;
    a.click();
  }

  function png(canvas, filename) {
    try { download(canvas.toDataURL("image/png"), filename); }
    catch (e) { alert(FILE_MSG); }
  }

  // Rucno sastavljen PDF: jedna A4 stranica s naslovom i JPEG slikom
  function buildPdf(jpeg, imgW, imgH, title) {
    const land = imgW >= imgH;
    const pw = land ? 842 : 595, ph = land ? 595 : 842;
    const m = 36, top = 60;
    const k = Math.min((pw - 2 * m) / imgW, (ph - top - m) / imgH);
    const w = imgW * k, h = imgH * k;
    const x = (pw - w) / 2, y = ph - top - h;

    const esc = t => ascii(t).replace(/[\\()]/g, "\\$&");
    const date = new Date().toISOString().slice(0, 10);
    const content =
      "BT /F1 16 Tf " + m + " " + (ph - 40) + " Td (" + esc(title) + ") Tj ET\n" +
      "BT /F1 9 Tf " + (pw - m - 50) + " " + (ph - 40) + " Td (" + date + ") Tj ET\n" +
      "q " + w.toFixed(2) + " 0 0 " + h.toFixed(2) + " " + x.toFixed(2) + " " + y.toFixed(2) + " cm /Im0 Do Q";

    const enc = new TextEncoder();
    const chunks = [], offsets = [];
    let len = 0;
    const push = d => { const b = typeof d === "string" ? enc.encode(d) : d; chunks.push(b); len += b.length; };
    const obj = (n, fn) => { offsets[n] = len; push(n + " 0 obj\n"); fn(); push("\nendobj\n"); };

    push("%PDF-1.4\n");
    obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
    obj(2, () => push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"));
    obj(3, () => push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pw + " " + ph + "] /Resources << /Font << /F1 6 0 R >> /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>"));
    obj(4, () => { push("<< /Length " + content.length + " >>\nstream\n"); push(content); push("\nendstream"); });
    obj(5, () => {
      push("<< /Type /XObject /Subtype /Image /Width " + imgW + " /Height " + imgH +
           " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpeg.length + " >>\nstream\n");
      push(jpeg);
      push("\nendstream");
    });
    obj(6, () => push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"));

    const xref = len;
    push("xref\n0 7\n0000000000 65535 f \n");
    for (let n = 1; n <= 6; n++) push(String(offsets[n]).padStart(10, "0") + " 00000 n \n");
    push("trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF");
    return new Blob(chunks, { type: "application/pdf" });
  }

  function pdf(canvas, filename, title) {
    try {
      const bin = atob(canvas.toDataURL("image/jpeg", 0.92).split(",")[1]);
      const jpeg = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) jpeg[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(buildPdf(jpeg, canvas.width, canvas.height, title));
      download(url, filename);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) { alert(FILE_MSG); }
  }

  // Pomocne funkcije za crtanje na canvas (koriste Kanban i Vision Board)
  function wrapText(ctx, text, maxW) {
    const lines = [];
    String(text).split("\n").forEach(par => {
      let line = "";
      par.split(" ").forEach(word => {
        const test = line ? line + " " + word : word;
        if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
        else line = test;
      });
      lines.push(line);
    });
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ----- Pop-up za slanje mailom (ista struktura i klase kao modali na Kanban stranici) -----
  let modal, current;

  function close() { modal.style.display = "none"; }

  function send() {
    const email = modal.querySelector("#mailTo").value.trim();
    const err = modal.querySelector("#mailErr");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      err.textContent = "Unesite ispravnu e-mail adresu.";
      return;
    }
    err.textContent = "";
    const body = current.body.length > 1800 ? current.body.slice(0, 1800) + "\n..." : current.body;
    const url = "mailto:" + email + "?subject=" + encodeURIComponent(current.subject) + "&body=" + encodeURIComponent(body);
    close();
    api.go(url);
  }

  function buildModal() {
    modal = document.createElement("div");
    modal.id = "mailModal";
    modal.className = "modal";
    modal.innerHTML =
      '<div class="modal-content">' +
        "<h3>Pošalji mailom</h3>" +
        '<input type="email" id="mailTo" placeholder="E-mail primaoca" autocomplete="email" />' +
        '<p class="err" id="mailErr" role="alert"></p>' +
        '<p class="modal-note" id="mailNote"></p>' +
        '<div class="modal-buttons">' +
          '<button type="button" id="mailSend">Pošalji</button>' +
          '<button type="button" id="mailCancel">Poništi</button>' +
        "</div>" +
      "</div>";
    document.body.appendChild(modal);
    modal.addEventListener("click", e => { if (e.target === modal) close(); });
    modal.querySelector("#mailCancel").addEventListener("click", close);
    modal.querySelector("#mailSend").addEventListener("click", send);
    modal.querySelector("#mailTo").addEventListener("keydown", e => {
      if (e.key === "Enter") send();
      if (e.key === "Escape") close();
    });
  }

  function mail(opts) {
    if (!modal) buildModal();
    current = opts;
    modal.querySelector("#mailTo").value = "";
    modal.querySelector("#mailErr").textContent = "";
    modal.querySelector("#mailNote").textContent = opts.note || "";
    modal.style.display = "block";
    modal.querySelector("#mailTo").focus();
  }

  const api = { png, pdf, mail, wrapText, roundRect, go: url => { window.location.href = url; } };
  return api;
})();
