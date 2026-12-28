// O filme: cada vídeo virou uma sequência de quadros e a rolagem é a linha do tempo.
{
const parado = matchMedia('(prefers-reduced-motion:reduce)').matches;
if (parado) document.documentElement.classList.add('parado');
const pe = innerWidth / innerHeight < .9;                 // celular em pé usa recorte próprio, mais leve
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const JANELA = 14;                                        // quadros decodificados de cada lado

class Cena {
  constructor(el) {
    this.el = el; this.cv = el.querySelector('canvas'); this.cx = this.cv.getContext('2d', { alpha: false });
    this.falas = [...el.querySelectorAll('.fala')].map(f => [f, +f.dataset.de, +f.dataset.ate]);
    this.blobs = []; this.bit = new Map(); this.n = 0; this.p = null; this.ult = '';
  }
  // baixa em fluxo: os primeiros quadros já podem ser usados enquanto o resto chega
  async carregar() {
    if (this.pedido) return; this.pedido = true;
    try {
      const r = await fetch(`filme/${this.el.dataset.filme}${pe ? '-m' : ''}.bin`); if (!r.ok) throw 0;
      const le = r.body.getReader(); let buf = new Uint8Array(1 << 20), fim = 0, tam = null, pos = 0;
      for (;;) {
        const { done, value } = await le.read(); if (done) break;
        if (fim + value.length > buf.length) { const m = new Uint8Array((fim + value.length) * 2); m.set(buf.subarray(0, fim)); buf = m; }
        buf.set(value, fim); fim += value.length;
        if (!tam && fim > 4) { const d = new DataView(buf.buffer), n = d.getUint32(0, true); if (fim >= 4 + n * 4) { tam = Array.from({ length: n }, (_, i) => d.getUint32(4 + i * 4, true)); pos = 4 + n * 4; this.n = n; } }
        while (tam && this.blobs.length < tam.length && fim >= pos + tam[this.blobs.length]) { const t = tam[this.blobs.length]; this.blobs.push(new Blob([buf.slice(pos, pos + t)], { type: 'image/webp' })); pos += t; }
      }
    } catch (e) { this.falhou = true; }
  }
  quadro(i) {
    if (i < 0 || i >= this.blobs.length || this.bit.has(i)) return;
    this.bit.set(i, null);
    createImageBitmap(this.blobs[i]).then(b => { if (this.bit.has(i)) { this.bit.set(i, b); this.ult = ''; } else b.close(); }).catch(() => this.bit.delete(i));
  }
  desenhar(f) {
    const a = Math.floor(f);
    for (let k = 0; k <= JANELA; k++) { this.quadro(a + k); this.quadro(a - k); }
    for (const [i, b] of this.bit) if (Math.abs(i - a) > JANELA + 6) { b?.close(); this.bit.delete(i); }
    let i0 = a; while (i0 >= 0 && !this.bit.get(i0)) i0--;
    if (i0 < 0) return;
    const A = this.bit.get(i0), B = i0 === a ? this.bit.get(a + 1) : null, m = f - a;
    const d = Math.min(devicePixelRatio || 1, 2), W = Math.round(this.cv.clientWidth * d), H = Math.round(this.cv.clientHeight * d), ch = `${i0} ${B ? m.toFixed(2) : 0} ${W} ${H}`;
    if (ch === this.ult || !W) return; this.ult = ch;
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    const s = Math.max(W / A.width, H / A.height), w = A.width * s, h = A.height * s, x = (W - w) * (pe ? .5 : .62), y = (H - h) * (pe ? .2 : .32), c = this.cx;
    c.imageSmoothingQuality = 'high'; c.globalAlpha = 1; c.drawImage(A, x, y, w, h);
    if (B && m > .02) { c.globalAlpha = m; c.drawImage(B, x, y, w, h); }      // mistura quadros vizinhos: rolagem lenta fica contínua
    this.cv.classList.add('on');
  }
  passo(dt) {
    const r = this.el.getBoundingClientRect(), vh = innerHeight;
    if (r.top < vh * 3) this.carregar();
    if (r.bottom < -vh || r.top > vh * 1.5) { if (this.bit.size) { for (const b of this.bit.values()) b?.close(); this.bit.clear(); this.ult = ''; } return; }
    const alvo = lim(-r.top / (r.height - vh));
    this.p ??= alvo; this.p += (alvo - this.p) * (1 - Math.exp(-dt * 8)); if (Math.abs(alvo - this.p) < .0002) this.p = alvo;
    if (this.n) this.desenhar(lim(this.p / .96) * (this.n - 1));
    for (const [e, a, b] of this.falas) {
      const o = Math.min(a < 0 ? 1 : ss(a, a + .07, this.p), b > 1 ? 1 : 1 - ss(b - .07, b, this.p));
      e.style.opacity = o; e.style.visibility = o < .01 ? 'hidden' : 'visible';
    }
  }
}
const cenas = [...document.querySelectorAll('[data-filme]')].map(e => new Cena(e));
const hd = document.getElementById('hd'), ultima = cenas.at(-1).el;
let t0 = 0;
function roda(t) {
  requestAnimationFrame(roda); const dt = Math.min(.1, (t - t0) / 1000); t0 = t;
  if (!document.hidden) cenas.forEach(c => c.passo(dt));
}
if (!parado) requestAnimationFrame(roda);
const topo = () => hd.classList.toggle('solto', ultima.getBoundingClientRect().bottom < 60);
addEventListener('scroll', topo, { passive: true }); topo();
}
