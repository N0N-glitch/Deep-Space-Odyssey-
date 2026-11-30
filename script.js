/* ===== NAVE ESPACIAL v1.0 — motor do jogo ===== */
const $ = id => document.getElementById(id);

/* ---------- Estado global ---------- */
const S = { faccao: null, pontos: 0, rec: 50, ciclo: 0, pausado: true, sel: null, cont: {}, diretiva: null };

/* ---------- Dados dos planetas ---------- */
const DADOS = [
  { nome: "Kharos", r: 1.0, d: 9,  v: .30, bioma: "Vulcânico",   atm: "Dióxido de enxofre, tóxica", comp: "Basalto, enxofre, ferro",     cor: ["#3a0c05", "#ff5a1f"] },
  { nome: "Aquaria", r: 1.4, d: 14, v: .22, bioma: "Oceânico",    atm: "Nitrogênio-oxigênio, respirável", comp: "Água, sais, silicatos",    cor: ["#0b3d91", "#4fd1ff"] },
  { nome: "Verdália", r: 1.2, d: 19, v: .17, bioma: "Selvagem",   atm: "Rica em oxigênio, úmida",     comp: "Carbono orgânico, silicatos",  cor: ["#0e4d1f", "#8be86b"] },
  { nome: "Ferrus", r: 1.0, d: 24, v: .13, bioma: "Desértico",    atm: "Fina, poeirenta",             comp: "Óxido de ferro, cobre",        cor: ["#7a3b12", "#e0a060"] },
  { nome: "Gigante Zeph", r: 2.6, d: 32, v: .08, bioma: "Gasoso", atm: "Hidrogênio-hélio, tempestades", comp: "Hidrogênio, amônia, metano", cor: ["#6b4a8f", "#e9c9ff"] },
  { nome: "Glacia", r: 1.1, d: 40, v: .05, bioma: "Congelado",    atm: "Metano rarefeito",            comp: "Gelo de água, amônia",         cor: ["#8fb6c9", "#f2fbff"] }
];

/* ---------- Facções e ações ---------- */
function msg(t, tipo = "") { const p = document.createElement("p"); p.className = tipo; p.textContent = t; const l = $("log"); l.prepend(p); }
function ganhar(pts, rec) { S.pontos += pts; S.rec = Math.max(0, S.rec + (rec || 0)); hud(); }
function conta(k) { S.cont[k] = (S.cont[k] || 0) + 1; }
function custo(c) { if (S.rec < c) { msg("Recursos insuficientes.", "ruim"); return false; } return true; }
function controlar(p, tipo) { p.controle = tipo; p.cor = tipo; atualizarPainel(); }

const FACCOES = {
  federacao: { nome: "Federação Unificada", acoes: [
    { t: "Escanear (ciência)", f: p => { conta("scan"); ganhar(15, 0); msg(`Estudo científico de ${p.nome} concluído.`, "bom"); } },
    { t: "Propor Tratado (-10)", f: p => { if (!custo(10)) return; ganhar(30, -10); controlar(p, "aliado"); msg(`${p.nome} assinou um tratado de cooperação.`, "bom"); } },
    { t: "Ajuda Humanitária (-15)", f: p => { if (!custo(15)) return; ganhar(25, -15); msg(`Ajuda enviada a ${p.nome}.`, "bom"); } } ] },
  coletivo: { nome: "O Coletivo Cibernético", acoes: [
    { t: "Assimilar planeta (-20)", f: p => { if (p.controle === "assimilado") return msg("Já assimilado."); if (!custo(20)) return; conta("assimilar"); ganhar(40, -20); controlar(p, "assimilado"); msg(`${p.nome} foi assimilado. Resistência é inútil.`, "bom"); } },
    { t: "Otimizar extração", f: p => { conta("extrair"); ganhar(5, 20); msg(`Extração eficiente em ${p.nome}.`, "bom"); } } ] },
  imperio: { nome: "Império Sideral", acoes: [
    { t: "Invadir e subjugar (-25)", f: p => { if (p.controle === "conquistado") return msg("Já conquistado."); if (!custo(25)) return; ganhar(50, -25); controlar(p, "conquistado"); msg(`${p.nome} foi subjugado pela força.`, "bom"); } },
    { t: "Saquear recursos", f: p => { ganhar(10, 30); msg(`${p.nome} foi saqueado.`, "ruim"); } },
    { t: "Diplomacia (proibida)", off: true, f: () => {} } ] },
  vagantes: { nome: "Os Desgarrados", acoes: [
    { t: "Comércio intergaláctico", f: p => { ganhar(10, 25); msg(`Negócio lucrativo em ${p.nome}.`, "bom"); } },
    { t: "Contrato de transporte (-5)", f: p => { if (!custo(5)) return; ganhar(20, 20); msg(`Carga entregue em ${p.nome}.`, "bom"); } },
    { t: "Diplomacia (-10)", f: p => { if (!custo(10)) return; ganhar(25, -10); controlar(p, "aliado"); msg(`${p.nome} aceitou uma aliança.`, "bom"); } },
    { t: "Conquistar (-25)", f: p => { if (!custo(25)) return; ganhar(40, -25); controlar(p, "conquistado"); msg(`${p.nome} foi tomado por conta própria.`, "ruim"); } } ] }
};

/* ---------- Mente Coletiva: diretivas obrigatórias ---------- */
const DIRETIVAS = [
  { txt: "Assimile um planeta antes da próxima diretiva.", k: "assimilar" },
  { txt: "Execute a otimização de extração em qualquer planeta.", k: "extrair" },
  { txt: "Assimile um planeta. A individualidade é ineficiente.", k: "assimilar" }
];
function diretivaColetiva() {
  // Verifica a diretiva anterior
  if (S.diretiva) {
    const cumpriu = (S.cont[S.diretiva.k] || 0) > S.diretiva.base;
    if (!cumpriu) { ganhar(-40, 0); msg("Desobediência detectada: -40 pontos.", "ruim"); }
    else { ganhar(30, 0); msg("Obediência confirmada: +30 pontos.", "bom"); }
  }
  const d = DIRETIVAS[Math.floor(Math.random() * DIRETIVAS.length)];
  S.diretiva = { ...d, base: S.cont[d.k] || 0 };
  S.pausado = true;
  modal("DIRETIVA DA MENTE COLETIVA", d.txt + " Descumprir custa 40 pontos.", [{ t: "Obedecer", f: () => { S.pausado = false; } }]);
}

/* ---------- Modal e HUD ---------- */
function modal(titulo, texto, botoes) {
  $("mTitulo").textContent = titulo; $("mTexto").textContent = texto;
  const c = $("mBotoes"); c.innerHTML = "";
  botoes.forEach(b => { const e = document.createElement("button"); e.textContent = b.t; e.onclick = () => { $("modal").classList.add("oculto"); b.f(); }; c.appendChild(e); });
  $("modal").classList.remove("oculto");
}
function hud() { $("hudPontos").textContent = S.pontos; $("hudRec").textContent = S.rec; $("hudCiclo").textContent = S.ciclo; }

/* ---------- Three.js: cena e luz estelar ---------- */
const canvas = $("cena");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, .1, 1000);
const sol = new THREE.Mesh(new THREE.SphereGeometry(4, 48, 48), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
const halo = new THREE.Mesh(new THREE.SphereGeometry(5.2, 32, 32), new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: .18 }));
scene.add(sol, halo, new THREE.PointLight(0xfff0d0, 2.2, 0, 1.2), new THREE.AmbientLight(0x223355, .5));

// Campo de estrelas
const pos = new Float32Array(2400);
for (let i = 0; i < pos.length; i += 3) { const r = 200 + Math.random() * 300, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1); pos[i] = r * Math.sin(b) * Math.cos(a); pos[i + 1] = r * Math.cos(b); pos[i + 2] = r * Math.sin(b) * Math.sin(a); }
const geoE = new THREE.BufferGeometry(); geoE.setAttribute("position", new THREE.BufferAttribute(pos, 3));
scene.add(new THREE.Points(geoE, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false })));

/* ---------- Texturas procedurais por bioma ---------- */
function textura(c1, c2, bioma) {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 128; const g = cv.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, c1); gr.addColorStop(.5, c2); gr.addColorStop(1, c1);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 260; i++) { // manchas: faixas no gasoso, ruído nos demais
    g.globalAlpha = .12 + Math.random() * .18; g.fillStyle = Math.random() > .5 ? c1 : c2;
    const gas = bioma === "Gasoso";
    g.fillRect(Math.random() * 256, Math.random() * 128, gas ? 120 : 4 + Math.random() * 22, gas ? 3 + Math.random() * 6 : 4 + Math.random() * 14);
  }
  return new THREE.CanvasTexture(cv);
}

/* ---------- Planetas ---------- */
const planetas = [];
DADOS.forEach((d, i) => {
  const pivo = new THREE.Group(); pivo.rotation.y = Math.random() * 6.283; scene.add(pivo);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(d.r, 40, 40), new THREE.MeshStandardMaterial({ map: textura(d.cor[0], d.cor[1], d.bioma), roughness: .9 }));
  mesh.position.x = d.d; pivo.add(mesh);
  const anel = new THREE.Mesh(new THREE.RingGeometry(d.r * 1.35, d.r * 1.45, 48), new THREE.MeshBasicMaterial({ color: 0x5ee7ff, side: THREE.DoubleSide, transparent: true, opacity: 0 }));
  anel.rotation.x = Math.PI / 2; mesh.add(anel);
  const orbita = new THREE.Mesh(new THREE.RingGeometry(d.d - .03, d.d + .03, 128), new THREE.MeshBasicMaterial({ color: 0x4466aa, side: THREE.DoubleSide, transparent: true, opacity: .25 }));
  orbita.rotation.x = Math.PI / 2; scene.add(orbita);
  Object.assign(d, { pivo, mesh, anel, controle: "neutro" }); mesh.userData.p = d; planetas.push(d);
});

/* ---------- Câmera orbital simples (arrastar/zoom/pinça) ---------- */
const cam = { az: .6, el: .5, dist: 60 };
const ptrs = new Map(); let pinca = 0, moveu = 0;
canvas.addEventListener("pointerdown", e => { ptrs.set(e.pointerId, e); moveu = 0; });
canvas.addEventListener("pointermove", e => {
  if (!ptrs.has(e.pointerId)) return;
  const ant = ptrs.get(e.pointerId);
  if (ptrs.size === 1) { cam.az -= (e.clientX - ant.clientX) * .006; cam.el = Math.max(.05, Math.min(1.5, cam.el + (e.clientY - ant.clientY) * .006)); moveu += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); }
  ptrs.set(e.pointerId, e);
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinca) cam.dist = Math.max(12, Math.min(120, cam.dist - (d - pinca) * .15)); pinca = d; }
});
const solta = e => { if (ptrs.size === 1 && moveu < 6) clicar(e); ptrs.delete(e.pointerId); pinca = 0; };
canvas.addEventListener("pointerup", solta); canvas.addEventListener("pointercancel", e => { ptrs.delete(e.pointerId); pinca = 0; });
canvas.addEventListener("wheel", e => { cam.dist = Math.max(12, Math.min(120, cam.dist + e.deltaY * .05)); }, { passive: true });

/* ---------- Raycaster: seleção de planetas ---------- */
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
function clicar(e) {
  if (S.pausado) return;
  mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects(planetas.map(p => p.mesh))[0];
  if (hit) selecionar(hit.object.userData.p);
}
function selecionar(p) { if (S.sel) S.sel.anel.material.opacity = 0; S.sel = p; p.anel.material.opacity = .9; atualizarPainel(); $("telemetria").classList.remove("oculto"); }
$("fechar").onclick = () => { if (S.sel) S.sel.anel.material.opacity = 0; S.sel = null; $("telemetria").classList.add("oculto"); };

/* ---------- Painel de telemetria + botões dinâmicos ---------- */
function atualizarPainel() {
  const p = S.sel; if (!p) return;
  $("pNome").textContent = p.nome; $("pAtm").textContent = p.atm; $("pComp").textContent = p.comp; $("pBioma").textContent = p.bioma;
  $("pControle").textContent = p.controle; $("pStatus").textContent = `Raio ${p.r} • Órbita ${p.d} UA`;
  const c = $("acoes"); c.innerHTML = "";
  FACCOES[S.faccao].acoes.forEach(a => {
    const b = document.createElement("button"); b.textContent = a.t; b.disabled = !!a.off;
    b.onclick = () => { if (!S.pausado) a.f(p); }; c.appendChild(b);
  });
}

/* ---------- Início, ciclos e loop ---------- */
document.querySelectorAll(".faccao").forEach(b => b.onclick = () => {
  S.faccao = b.dataset.f; S.pausado = false;
  $("selecao").classList.add("oculto");
  ["hud", "log"].forEach(i => $(i).classList.remove("oculto"));
  $("hudFaccao").textContent = FACCOES[S.faccao].nome; hud();
  msg(`Você lidera: ${FACCOES[S.faccao].nome}.`, "bom");
  if (S.faccao === "coletivo") setTimeout(diretivaColetiva, 1500);
});

function novoCiclo() {
  S.ciclo++;
  const renda = planetas.filter(p => p.controle !== "neutro").length * 8;
  if (renda) { ganhar(0, renda); msg(`Ciclo ${S.ciclo}: +${renda} recursos de territórios.`); }
  hud();
  if (S.faccao === "coletivo" && S.ciclo % 3 === 0) diretivaColetiva(); // a cada 3 ciclos
}
let relogio = 0;
const rel = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(rel.getDelta(), .1);
  if (!S.pausado) {
    planetas.forEach(p => { p.pivo.rotation.y += p.v * dt * .5; p.mesh.rotation.y += dt * .4; });
    relogio += dt; if (relogio >= 20) { relogio = 0; novoCiclo(); }
  }
  camera.position.set(cam.dist * Math.cos(cam.el) * Math.sin(cam.az), cam.dist * Math.sin(cam.el), cam.dist * Math.cos(cam.el) * Math.cos(cam.az));
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
}
function ajustar() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener("resize", ajustar); ajustar(); loop();
