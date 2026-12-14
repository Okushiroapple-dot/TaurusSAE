/*
 * TR-04 montado com as peças exportadas do SolidWorks (cad.json) e pintado conforme as fotos do carro.
 * Eixos: x para a frente, y para cima, z para a direita do piloto (metros).
 */
import * as THREE from "../../vendor/three.bundle.min.js";

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/* ---------- geometria: normais suaves só onde a superfície é contínua ---------- */
function geometria(P, I, limite = 0.72) {
  const nv = P.length / 3, nt = I.length / 3;
  const fn = new Float32Array(nt * 3);
  const ini = new Uint32Array(nv + 1), lista = new Uint32Array(I.length);
  for (let t = 0; t < nt; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    fn[t * 3] = uy * vz - uz * vy;
    fn[t * 3 + 1] = uz * vx - ux * vz;
    fn[t * 3 + 2] = ux * vy - uy * vx;
    for (let k = 0; k < 3; k++) ini[I[t * 3 + k] + 1]++;
  }
  for (let i = 0; i < nv; i++) ini[i + 1] += ini[i];
  const pos = ini.slice();
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) lista[pos[I[t * 3 + k]]++] = t;
  const comp = new Float32Array(nt);
  for (let t = 0; t < nt; t++) comp[t] = Math.hypot(fn[t * 3], fn[t * 3 + 1], fn[t * 3 + 2]) || 1e-12;
  const P2 = new Float32Array(nt * 9), N2 = new Float32Array(nt * 9);
  for (let t = 0; t < nt; t++)
    for (let k = 0; k < 3; k++) {
      const v = I[t * 3 + k], o = t * 9 + k * 3;
      let x = 0, y = 0, z = 0;
      for (let j = ini[v]; j < ini[v + 1]; j++) {
        const u = lista[j];
        const cos = (fn[t * 3] * fn[u * 3] + fn[t * 3 + 1] * fn[u * 3 + 1] + fn[t * 3 + 2] * fn[u * 3 + 2]) / (comp[t] * comp[u]);
        if (cos > limite) { x += fn[u * 3]; y += fn[u * 3 + 1]; z += fn[u * 3 + 2]; }
      }
      const l = Math.hypot(x, y, z) || 1;
      P2[o] = P[v * 3]; P2[o + 1] = P[v * 3 + 1]; P2[o + 2] = P[v * 3 + 2];
      N2[o] = x / l; N2[o + 1] = y / l; N2[o + 2] = z / l;
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P2, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(N2, 3));
  // UV por projeção no eixo dominante (para a camuflagem, 1 unidade = 0,8 m)
  const uv = new Float32Array(nt * 6);
  for (let t = 0; t < nt; t++) {
    const ax = Math.abs(fn[t * 3]), ay = Math.abs(fn[t * 3 + 1]), az = Math.abs(fn[t * 3 + 2]);
    for (let k = 0; k < 3; k++) {
      const o = t * 9 + k * 3, x = P2[o], y = P2[o + 1], z = P2[o + 2];
      const [u, v] = ay >= ax && ay >= az ? [x, z] : az >= ax ? [x, y] : [z, y];
      uv[t * 6 + k * 2] = u / 0.8; uv[t * 6 + k * 2 + 1] = v / 0.8;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/* ---------- texturas ---------- */
function tela(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function textura(c, repetir) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function camuflagem(densidade = 1) {
  const N = 1024, c = tela(N, N), g = c.getContext("2d");
  let s = 38;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  g.fillStyle = "#141416";
  g.fillRect(0, 0, N, N);
  const mancha = (x, y, raio, cor) => {
    const bolhas = [[0, 0, raio]];
    for (let i = 0; i < 6; i++) bolhas.push([(r() - 0.5) * raio * 3, (r() - 0.5) * raio * 2, raio * (0.3 + r() * 0.45)]);
    g.fillStyle = cor;
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N])
      for (const [dx, dy, rr] of bolhas) { g.beginPath(); g.arc(x + ox + dx, y + oy + dy, rr, 0, 7); g.fill(); }
  };
  const passo = N / 5;
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const x = (i + r()) * passo, y = (j + r()) * passo, k = r();
      if (k < 0.62 * densidade) {
        if (r() < 0.6) mancha(x + 40, y + 22, 30, "#8d9096");
        mancha(x, y, 26 + r() * 18, "#f4731c");
      } else if (k < 0.8 * densidade) mancha(x, y, 24 + r() * 14, "#7b7e84");
    }
  return textura(c, true);
}

const FONTE = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
function arte(w, h, desenhar) {
  // w, h em metros; margem transparente para o ClampToEdge não repetir a borda
  const px = 1600, c = tela(Math.round(w * px) + 4, Math.round(h * px) + 4), g = c.getContext("2d");
  g.translate(2, 2);
  g.textAlign = "center";
  g.textBaseline = "middle";
  desenhar(g, c.width - 4, c.height - 4);
  return c;
}
function letreiro(g, W, H, texto, cor, { italico = true, peso = 800, x = 0.5, y = 0.5, alt = 0.9, larg = 0.98, fonte = FONTE } = {}) {
  g.fillStyle = cor;
  g.font = `${italico ? "italic " : ""}${peso} ${Math.round(H * alt)}px ${fonte}`;
  const m = g.measureText(texto).width, k = Math.min(1, (W * larg) / m);
  g.save(); g.translate(W * x, H * y); g.scale(k, 1); g.fillText(texto, 0, 0); g.restore();
}
function bosch(g, W, H) {
  const r = H * 0.36, cx = H * 0.45, cy = H / 2;
  g.strokeStyle = "#c9ccd1"; g.lineWidth = H * 0.07;
  g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(cx - r * 0.35, cy - r * 0.7); g.lineTo(cx - r * 0.35, cy + r * 0.7); g.moveTo(cx + r * 0.35, cy - r * 0.7); g.lineTo(cx + r * 0.35, cy + r * 0.7); g.moveTo(cx - r * 0.35, cy); g.lineTo(cx + r * 0.35, cy); g.stroke();
  g.fillStyle = "#e2202a"; g.font = `900 ${Math.round(H * 0.78)}px Arial Black, Arial, sans-serif`; g.textAlign = "left";
  const x = H * 0.98, k = Math.min(1, (W - x) / g.measureText("BOSCH").width);
  g.save(); g.translate(x, cy); g.scale(k, 1); g.fillText("BOSCH", 0, 0); g.restore();
  g.textAlign = "center";
}
function imagemBranca(url, w, h, mat) {
  // logo preto em fundo transparente, pintado de branco
  const img = new Image();
  img.onload = () => {
    const c = arte(w, h, (g, W, H) => {
      const k = Math.min(W / img.width, H / img.height);
      g.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "#f4f4f2";
      g.fillRect(-2, -2, W + 4, H + 4);
    });
    mat.map.image = c;
    mat.map.dispose();
    mat.map.needsUpdate = true;
  };
  img.src = url;
}

/* "mecânica carrara": silhueta do carro e letreiro, coordenadas tiradas da foto (850 x 230) */
function carrara(g, W, H) {
  g.save();
  g.scale(W / 850, H / 230);
  g.translate(-40, -75);
  g.strokeStyle = g.fillStyle = "#f4f4f2";
  g.lineCap = g.lineJoin = "round";
  const traco = (largura, d) => { g.lineWidth = largura; g.stroke(new Path2D(d)); };
  traco(9, "M 105 247 C 135 215 190 205 255 190 C 330 140 430 103 560 95 C 650 90 720 100 760 108 L 785 94 L 806 118 L 868 112 L 800 138");
  traco(7, "M 360 175 C 430 135 540 118 640 123 C 700 127 740 138 768 152");
  g.fill(new Path2D("M 292 205 C 320 170 370 145 440 138 C 420 150 400 175 385 200 Z"));
  // letras geométricas inclinadas: base em y = 0, altura 56
  const c = "M 44 -46 C 32 -60 4 -56 3 -28 C 2 0 32 4 44 -10";
  const a = "M 6 -48 C 20 -58 48 -56 48 -34 L 48 0 M 48 -28 C 30 -32 4 -30 4 -14 C 4 4 36 4 48 -12";
  const r = "M 6 0 L 6 -46 M 6 -26 C 8 -42 22 -48 46 -45";
  g.save();
  g.translate(78, 292);
  g.rotate(-0.115);
  g.transform(1, 0, -0.22, 1, 0, 0);
  let x = 0;
  for (const [d, l] of [[c, 66], [a, 72], [r, 56], [r, 56], [a, 72], [r, 56], [a, 60]]) {
    g.save(); g.translate(x, 0); g.scale(1.22, 1.05); traco(14, d); g.restore();
    x += l * 1.4;
  }
  g.restore();
  g.save();
  g.translate(500, 168); g.rotate(-0.07);
  g.font = 'italic bold 34px "Arial Narrow", Arial, sans-serif'; g.textAlign = "left"; g.textBaseline = "alphabetic";
  g.fillText("mecânica", 0, 0);
  g.restore();
  g.restore();
}

/* ---------- decalque projetado sobre os triângulos de uma peça ---------- */
function decalque(malhas, { c, d, cima, w, h, prof = 0.12, tela: cv, minimo = 0.3 }) {
  const C = V(c), D = V(d).normalize();
  const U = V(cima); U.addScaledVector(D, -U.dot(D)).normalize();
  const R = new THREE.Vector3().crossVectors(U, D);
  const pos = [], nor = [], uv = [];
  const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], n = new THREE.Vector3(), q = new THREE.Vector3();
  for (const m of malhas) {
    const P = m.geometry.attributes.position, N = m.geometry.attributes.normal;
    for (let i = 0; i < P.count; i += 3) {
      for (let k = 0; k < 3; k++) p[k].fromBufferAttribute(P, i + k);
      n.copy(p[1]).sub(p[0]).cross(q.copy(p[2]).sub(p[0])).normalize();
      if (n.dot(D) < minimo) continue;
      const l = p.map((v) => { q.copy(v).sub(C); return [q.dot(R) / w + 0.5, q.dot(U) / h + 0.5, q.dot(D)]; });
      const fora = (j, lo, hi) => l.every((a) => a[j] < lo) || l.every((a) => a[j] > hi);
      if (fora(0, 0, 1) || fora(1, 0, 1) || fora(2, -prof, prof)) continue;
      for (let k = 0; k < 3; k++) {
        pos.push(p[k].x, p[k].y, p[k].z);
        nor.push(N.getX(i + k), N.getY(i + k), N.getZ(i + k));
        uv.push(l[k][0], l[k][1]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const map = textura(cv);
  // sem mipmap: reduzida, a borda do adesivo se misturava à margem e pintava retângulos na carenagem
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  const mat = new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.04, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: 0.82, envMapIntensity: 0.2, side: THREE.FrontSide });
  const mesh = new THREE.Mesh(g, mat);
  mesh.renderOrder = 2;
  mesh.userData.triangulos = pos.length / 9;
  return mesh;
}

/* ---------- materiais ---------- */
const CORES = {
  chassi: ["#1a1b1e", 0.45, 0.35], susp: ["#202226", 0.4, 0.5], preto: ["#121214", 0.6, 0.15], plastico: ["#2a2c31", 0.55, 0.05],
  aco: ["#9ea3ab", 0.35, 0.85], alu: ["#b9bdc4", 0.42, 0.75], amort: ["#2b2d33", 0.35, 0.7], disco: ["#8f949c", 0.32, 0.9],
  pinca: ["#2c2d31", 0.4, 0.6], pneu: ["#151517", 0.92, 0], aro: ["#18181b", 0.35, 0.65], motor: ["#6d7078", 0.5, 0.7],
  escape: ["#a99a86", 0.34, 0.9], plenum: ["#1d1e21", 0.4, 0.4], tanque: ["#24262b", 0.35, 0.7], radiador: ["#34373d", 0.55, 0.6],
  coroa: ["#a7abb3", 0.35, 0.9], laranja: ["#fe5804", 0.45, 0.2], pedal: ["#c3c7ce", 0.4, 0.75], banco: ["#131315", 0.75, 0],
  atenuador: ["#c9ccd2", 0.5, 0.6], caixa: ["#1c1d21", 0.55, 0.1], rele: ["#2f3138", 0.4, 0.2], fusivel: ["#101113", 0.45, 0.1],
  injepro: ["#696a6e", 0.5, 0.25], cobre: ["#b8733a", 0.35, 0.9], vermelho: ["#d11f26", 0.4, 0.2], lanterna: ["#a5101a", 0.3, 0.1],
  volante: ["#151518", 0.7, 0.05], coifa: ["#101012", 0.85, 0],
  mangueira: ["#1b1c20", 0.62, 0.05],
};

export function buildCadCar(dados, logos) {
  const root = new THREE.Group();
  const camo = camuflagem(1), camoFraca = camuflagem(0.45);
  const materiais = {}, porSistema = {};
  const mat = (sistema, nome) => {
    const chave = sistema + ":" + nome;
    if (materiais[chave]) return materiais[chave];
    let m;
    if (nome.startsWith("p_")) {
      const liso = nome === "p_fire";
      m = new THREE.MeshPhysicalMaterial({ map: liso ? null : nome === "p_lateral" ? camoFraca : camo, color: liso ? "#141416" : "#ffffff", roughness: 0.78, clearcoat: 0, envMapIntensity: 0.22, side: THREE.DoubleSide });
    } else {
      const [cor, rug, met] = CORES[nome] || CORES.preto;
      m = new THREE.MeshStandardMaterial({ color: cor, roughness: rug, metalness: met, side: THREE.DoubleSide });
    }
    if (nome === "p_nariz" || nome === "p_lateral") {
      // no carro real a lateral atrás do bico é preta lisa: o corte é feito pixel a pixel
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = "varying float vFrente;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vFrente = position.x;");
        sh.fragmentShader = "varying float vFrente;\n" + sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n  if (vFrente < 0.38) diffuseColor.rgb = vec3(0.007, 0.007, 0.008);");
      };
      m.customProgramCacheKey = () => "lateral-preta";
    }
    if (nome === "p_asaT" || nome === "p_flapT") m.side = THREE.FrontSide; // sem a face interna das peças ocas
    materiais[chave] = m;
    (porSistema[sistema] ||= []).push(m);
    return m;
  };

  const moveis = []; // { mesh, papel, canto }
  const pintadas = {};
  for (const p of dados.pecas) {
    if (p.m === "injepro") continue; // peça antiga que ficou no CAD: o carro usa FuelTech FT450
    if (p.p === "volante" && (p.m === "volante" || p.m === "laranja")) continue; // trocado pelo volante esportivo
    const Q = new Int16Array(b64(p.v).buffer), P = new Float32Array(Q.length);
    for (let i = 0; i < Q.length; i++) P[i] = Q[i] / 10000;
    const mesh = new THREE.Mesh(geometria(P, new Uint32Array(b64(p.i).buffer)), mat(p.s, p.m));
    mesh.castShadow = true;
    mesh.receiveShadow = !p.m.startsWith("p_");
    mesh.userData = { sistema: p.s, material: p.m };
    root.add(mesh);
    if (p.p && p.p !== "fixo") {
      mesh.matrixAutoUpdate = false;
      mesh.geometry.computeBoundingBox();
      moveis.push({ mesh, papel: p.p, canto: p.c });
    }
    if (p.m.startsWith("p_")) (pintadas[p.m] ||= []).push(mesh);
  }

  /* ---------- peças que só existem nas fotos ou que faltam no CAD ---------- */
  const extra = (sistema, material, geo, pos) => {
    const m = new THREE.Mesh(geo, mat(sistema, material));
    if (pos) m.position.set(...pos);
    m.castShadow = true;
    m.userData = { sistema, material };
    root.add(m);
    return m;
  };
  const cilindro = (sistema, material, a, b, r, lados = 14) => {
    const A = V(a), B = V(b), d = B.clone().sub(A);
    const m = extra(sistema, material, new THREE.CylinderGeometry(r, r, d.length(), lados));
    m.position.copy(A).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };
  // apoios que ligam bandejas, amortecedores e balancins ao chassi
  // orelhas de chapa com parafuso ligando cada terminal ao tubo
  for (const [a, b] of dados.apoios) {
    const A = V(a), B = V(b), d = B.clone().sub(A), L = d.length();
    d.normalize();
    const cima = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, cima, new THREE.Vector3().crossVectors(d, cima)));
    for (const s of [-1, 1]) {
      const chapa = extra("chassi", "susp", new THREE.BoxGeometry(L + 0.012, 0.0035, 0.026));
      chapa.position.copy(A).add(B).multiplyScalar(0.5).addScaledVector(d, -0.006).addScaledVector(cima, 0.0095 * s);
      chapa.quaternion.copy(q);
    }
    const parafuso = extra("chassi", "aco", new THREE.CylinderGeometry(0.0052, 0.0052, 0.031, 10));
    parafuso.position.copy(A);
    parafuso.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cima);
  }
  // encosto de cabeça e espumas do santantônio (fotos)
  extra("cockpit", "banco", new THREE.BoxGeometry(0.06, 0.15, 0.15), [-0.17, 0.95, 0]);
  extra("cockpit", "banco", new THREE.BoxGeometry(0.05, 0.05, 0.12), [-0.18, 1.055, 0]);
  for (const s of [1, -1]) cilindro("cockpit", "plastico", [-0.21, 0.83, 0.197 * s], [-0.21, 1.05, 0.152 * s], 0.03);
  // eixo intermediário da direção: coluna do volante -> pinhão
  const col = [0.635, 0.612, 0], pin = [0.828, 0.246, 0];
  cilindro("direcao", "aco", col, pin, 0.011);
  for (const j of [col, pin]) extra("direcao", "alu", new THREE.SphereGeometry(0.021, 16, 12), j);
  // placa TR-04 e proteção da coroa com "CUIUDO"
  const placa = (sistema, w, h, pos, rotY, desenhar) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textura(arte(w, h, desenhar)), transparent: true, roughness: 0.5, side: THREE.FrontSide }));
    m.position.set(...pos);
    m.rotation.y = rotY;
    m.userData = { sistema };
    root.add(m);
    (porSistema[sistema] ||= []).push(m.material);
    return m;
  };
  placa("carroceria", 0.17, 0.06, [-0.8, 0.65, 0], -Math.PI / 2, (g, W, H) => {
    g.fillStyle = "#0b0b0c"; g.fillRect(0, 0, W, H);
    letreiro(g, W, H, "TR-04", "#f4f4f2", { italico: false, alt: 0.82, larg: 0.85 });
  });
  const coroa = { x: -0.8189, y: 0.2636, z: 0.105 };
  {
    const R = 0.138, a0 = Math.PI * 0.6, a1 = Math.PI * 1.4, N = 32, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const a = a0 + ((a1 - a0) * i) / N;
      for (const s of [-1, 1]) { pos.push(coroa.x + R * Math.cos(a), coroa.y + R * Math.sin(a), coroa.z + s * 0.022); uv.push(i / N, (s + 1) / 2); }
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const cv = tela(512, 64), c = cv.getContext("2d");
    c.fillStyle = "#101012"; c.fillRect(0, 0, 512, 64);
    c.textAlign = "center"; c.textBaseline = "middle";
    letreiro(c, 512, 64, "C U I U D O", "#f4f4f2", { italico: false, alt: 0.72, larg: 0.8 });
    const guarda = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: textura(cv), roughness: 0.55, side: THREE.DoubleSide }));
    guarda.userData = { sistema: "transmissao" };
    root.add(guarda);
    (porSistema.transmissao ||= []).push(guarda.material);
  }

  /* ---------- volante esportivo, no lugar e no tamanho do volante do CAD ---------- */
  const novo = (sistema, material, geo, grupo, pos) => {
    const m = new THREE.Mesh(geo, typeof material === "string" ? mat(sistema, material) : material);
    if (pos) m.position.set(...pos);
    m.castShadow = true;
    m.userData = { sistema };
    grupo.add(m);
    if (typeof material !== "string") (porSistema[sistema] ||= []).push(material);
    return m;
  };
  {
    const volante = new THREE.Group();
    volante.userData = { sistema: "direcao" };
    volante.matrixAutoUpdate = false;
    root.add(volante);
    moveis.push({ mesh: volante, papel: "volante", canto: "" });
    // peças desenhadas no plano do volante: u para a direita do piloto, v para cima, w para o piloto
    const plano = new THREE.Group();
    plano.position.set(0.428, 0.61, 0);
    plano.rotation.y = -Math.PI / 2;
    volante.add(plano);
    const carbono = (() => {
      const cv = tela(64, 64), g = cv.getContext("2d");
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + (j >> 0)) % 4 < 2 ? "#26282d" : "#121316"; g.fillRect(i * 8, j * 8, 8, 8); }
      const t = textura(cv, true); t.repeat.set(14, 14);
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.35 });
    })();
    const borracha = new THREE.MeshStandardMaterial({ color: "#0e0e10", roughness: 0.92 });
    const laranja = new THREE.MeshStandardMaterial({ color: "#fe5804", roughness: 0.45 });
    const s = new THREE.Shape();
    s.moveTo(-0.105, 0.052);
    s.bezierCurveTo(-0.07, 0.07, 0.07, 0.07, 0.105, 0.052);
    s.lineTo(0.112, -0.03);
    s.bezierCurveTo(0.09, -0.058, 0.05, -0.05, 0.035, -0.062);
    s.lineTo(-0.035, -0.062);
    s.bezierCurveTo(-0.05, -0.05, -0.09, -0.058, -0.112, -0.03);
    s.closePath();
    for (const lado of [-1, 1]) {
      const furo = new THREE.Path();
      furo.absellipse(0.068 * lado, 0.0, 0.022, 0.03, 0, Math.PI * 2, true);
      s.holes.push(furo);
    }
    const placaV = new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 24 });
    novo("direcao", carbono, placaV, plano, [0, 0, -0.005]);
    for (const lado of [-1, 1]) {
      const curva = new THREE.CatmullRomCurve3([[0.095, 0.058], [0.128, 0.045], [0.136, 0.005], [0.128, -0.04], [0.1, -0.062]].map(([u, v]) => new THREE.Vector3(u * lado, v, 0)));
      novo("direcao", borracha, new THREE.TubeGeometry(curva, 48, 0.0165, 18, false), plano);
      for (const t of [0, 1]) novo("direcao", borracha, new THREE.SphereGeometry(0.0165, 18, 12), plano).position.copy(curva.getPoint(t));
      // ressaltos que separam os dedos e apoio do polegar
      for (const t of [0.34, 0.5, 0.66, 0.82]) {
        const p = curva.getPoint(t), tg = curva.getTangent(t);
        const anel = novo("direcao", borracha, new THREE.TorusGeometry(0.0168, 0.0048, 10, 22), plano);
        anel.position.copy(p);
        anel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg);
      }
      const polegar = novo("direcao", borracha, new THREE.SphereGeometry(0.017, 18, 12), plano, [0.108 * lado, 0.037, 0.01]);
      polegar.scale.set(1.25, 0.75, 0.85);
      for (const t of [0.16, 0.9]) {
        const anel = novo("direcao", laranja, new THREE.TorusGeometry(0.0172, 0.0022, 8, 24), plano);
        anel.position.copy(curva.getPoint(t));
        anel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curva.getTangent(t));
      }
    }
    // botões, seletores e marca de 12 horas
    [[-0.062, 0.035, "#e11d27"], [0.062, 0.035, "#1fa64a"], [-0.032, 0.04, "#f2c511"], [0.032, 0.04, "#1c6fe0"]].forEach(([u, v, cor]) => {
      novo("direcao", "aco", new THREE.CylinderGeometry(0.0105, 0.0105, 0.006, 20), plano, [u, v, 0.01]).rotation.x = Math.PI / 2;
      novo("direcao", new THREE.MeshStandardMaterial({ color: cor, roughness: 0.35 }), new THREE.CylinderGeometry(0.0075, 0.0075, 0.007, 20), plano, [u, v, 0.014]).rotation.x = Math.PI / 2;
    });
    for (const u of [-0.036, 0.036]) {
      novo("direcao", "plastico", new THREE.CylinderGeometry(0.011, 0.012, 0.014, 10), plano, [u, -0.04, 0.012]).rotation.x = Math.PI / 2;
      novo("direcao", laranja, new THREE.BoxGeometry(0.0025, 0.009, 0.002), plano, [u, -0.035, 0.02]);
    }
    novo("direcao", laranja, new THREE.BoxGeometry(0.016, 0.012, 0.018), plano, [0, 0.062, 0]);
    // miolo: saque rápido com seis parafusos e o nome da equipe
    novo("direcao", "alu", new THREE.CylinderGeometry(0.031, 0.031, 0.008, 32), plano, [0, -0.006, 0.01]).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) novo("direcao", "preto", new THREE.CylinderGeometry(0.0035, 0.0035, 0.004, 8), plano, [0.022 * Math.cos((i * Math.PI) / 3), -0.006 + 0.022 * Math.sin((i * Math.PI) / 3), 0.015]).rotation.x = Math.PI / 2;
    novo("direcao", new THREE.MeshStandardMaterial({ map: textura(arte(0.036, 0.016, (g, W, H) => { letreiro(g, W, H, "TAURUS", "#fe5804", { alt: 0.95 }); })), transparent: true }), new THREE.PlaneGeometry(0.036, 0.016), plano, [0, -0.006, 0.0165]);
  }

  /* ---------- painel: FuelTech FT450 (146 x 92 x 54 mm) sobre a face inclinada da chapa do CAD ---------- */
  const tft = tela(512, 300), telaTft = textura(tft);
  let ultimaTela = "";
  function desenharTela(rpm) {
    const chave = String(Math.round(rpm / 50));
    if (chave === ultimaTela) return;
    ultimaTela = chave;
    const g = tft.getContext("2d"), andando = rpm > 2000;
    g.fillStyle = "#050505"; g.fillRect(0, 0, 512, 300);
    g.textBaseline = "alphabetic";
    const t = (txt, x, y, px, cor = "#f4f4f2", al = "center") => { g.fillStyle = cor; g.textAlign = al; g.font = `bold ${px}px Arial`; g.fillText(txt, x, y); };
    // barra de rotação em rampa, do amarelo ao vermelho
    const rampa = () => { g.beginPath(); g.moveTo(8, 62); g.lineTo(8, 46); g.quadraticCurveTo(300, 40, 410, 6); g.lineTo(504, 6); g.lineTo(504, 62); g.closePath(); };
    const grad = g.createLinearGradient(8, 0, 504, 0);
    grad.addColorStop(0, "#ffe53b"); grad.addColorStop(0.55, "#ff9d1c"); grad.addColorStop(1, "#d8121b");
    rampa(); g.fillStyle = "#1c1d20"; g.fill();
    g.save(); rampa(); g.clip(); g.fillStyle = grad; g.fillRect(8, 0, 496 * Math.min(1, rpm / 10000), 70); g.restore();
    for (let i = 1; i <= 10; i++) t(String(i), 8 + 49.6 * i - 18, 82, 17);
    t(String(Math.round(rpm / 10) * 10), 96, 48, 44);
    t("RPM", 180, 48, 17, "#f4f4f2");
    t("Marcha", 235, 108, 20, "#fe8a1c"); t(andando ? "3" : "N", 235, 188, 92);
    t("Diant.", 462, 108, 20, "#fe8a1c"); t(andando ? String(Math.round(rpm / 90)) : "0", 408, 188, 92); t("Kmh", 470, 198, 18);
    t("Odômetro", 70, 112, 17, "#fe8a1c"); t("Total", 70, 132, 17, "#fe8a1c"); t("1287.0", 70, 154, 22);
    t("T.Motor", 40, 214, 17, "#fe8a1c"); t("82.0", 46, 236, 23);
    t("S Geral", 292, 214, 18, "#fe8a1c"); t("0.89", 292, 244, 36);
    t("T.Ar", 466, 222, 18, "#fe8a1c"); t("31.5", 466, 244, 23);
    const caixa = (x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h); };
    caixa(12, 256, 70, 34, "#2c2e33"); caixa(12, 272, 36, 18, "#12c31f"); t("Data", 47, 270, 15, "#fe8a1c"); t("35%", 47, 287, 15);
    caixa(96, 240, 70, 50, "#12c31f"); t("P.Óleo", 131, 234, 16, "#fe8a1c"); t("3.8", 131, 273, 22, "#04210a");
    t("Bateria", 232, 262, 16, "#fe8a1c"); t("13.8 V", 232, 288, 24);
    caixa(330, 232, 76, 58, "#f07a10"); t("P.Comb", 368, 226, 16, "#fe8a1c"); t("3.0", 368, 270, 28);
    t("Motor", 462, 266, 18, "#fe8a1c"); caixa(424, 272, 76, 18, "#12c31f");
    telaTft.needsUpdate = true;
  }
  desenharTela(0);
  {
    const painel = new THREE.Group();
    painel.userData = { sistema: "eletrica" };
    const n = new THREE.Vector3(-0.65, 0.76, 0).normalize(), cimaP = new THREE.Vector3(0.76, 0.65, 0).normalize();
    painel.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), cimaP, n));
    painel.position.set(0.577, 0.684, 0).addScaledVector(n, 0.002);
    root.add(painel);
    // caixa: prisma de cantos redondos montado por anéis [largura, altura, raio do canto, profundidade]
    const prisma = (aneis, x = 0, y = 0) => {
      const P = [], I = [], N = 32;
      for (const [w, h, r, z] of aneis)
        for (let c = 0; c < 4; c++) {
          const cx = (c === 0 || c === 3 ? 1 : -1) * (w / 2 - r), cy = (c < 2 ? 1 : -1) * (h / 2 - r);
          for (let k = 0; k < 8; k++) { const a = (c + k / 7) * Math.PI / 2; P.push(x + cx + r * Math.cos(a), y + cy + r * Math.sin(a), z); }
        }
      for (let j = 0; j < aneis.length - 1; j++)
        for (let k = 0; k < N; k++) { const a = j * N + k, b = j * N + (k + 1) % N; I.push(a, b, b + N, a, b + N, a + N); }
      const fim = (aneis.length - 1) * N;
      for (let k = 1; k < N - 1; k++) { I.push(0, k + 1, k); I.push(fim, fim + k, fim + k + 1); }
      return geometria(Float32Array.from(P), Uint32Array.from(I));
    };
    const brilhante = new THREE.MeshStandardMaterial({ color: "#0b0b0d", roughness: 0.22, metalness: 0.35 });
    novo("eletrica", brilhante, prisma([[0.132, 0.08, 0.014, -0.024], [0.144, 0.09, 0.018, -0.004], [0.146, 0.092, 0.018, 0.022], [0.141, 0.087, 0.017, 0.028]]), painel);
    novo("eletrica", "vermelho", prisma([[0.1468, 0.0928, 0.0184, -0.003], [0.1468, 0.0928, 0.0184, 0.0005]]), painel);
    // abas laterais salientes e aba de cima (para-sol)
    for (const u of [-0.0645, 0.0645]) novo("eletrica", brilhante, prisma([[0.015, 0.078, 0.007, 0.026], [0.013, 0.075, 0.006, 0.034], [0.008, 0.068, 0.004, 0.0365]], u, 0), painel);
    novo("eletrica", brilhante, prisma([[0.12, 0.008, 0.004, 0.026], [0.114, 0.0055, 0.0027, 0.038]], 0, 0.0412), painel);
    const face = textura(arte(0.114, 0.082, (g, W, H) => {
      g.fillStyle = "#19191c"; g.fillRect(0, 0, W, H);
      letreiro(g, W, H, "FuelTech", "#c9ccd2", { italico: true, alt: 0.13, y: 0.09, larg: 0.45 });
      g.font = `italic 900 ${Math.round(H * 0.13)}px Arial`; g.textBaseline = "middle"; g.textAlign = "left";
      const ft = g.measureText("FT").width, num = g.measureText("450").width, x0 = (W - ft - num) / 2;
      g.fillStyle = "#e0141c"; g.fillText("FT", x0, H * 0.915);
      g.fillStyle = "#f4f4f2"; g.fillText("450", x0 + ft, H * 0.915);
    }));
    novo("eletrica", new THREE.MeshStandardMaterial({ map: face, roughness: 0.6, metalness: 0.15 }), new THREE.PlaneGeometry(0.114, 0.082), painel, [0, 0, 0.0283]);
    novo("eletrica", new THREE.MeshBasicMaterial({ map: telaTft, toneMapped: false }), new THREE.PlaneGeometry(0.098, 0.0574), painel, [0, 0, 0.0288]);
    for (const [u, cor] of [[-0.115, "#1fa64a"], [-0.092, "#e11d27"], [0.092, "#f2c511"], [0.115, "#e11d27"]]) {
      novo("eletrica", "aco", new THREE.CylinderGeometry(0.009, 0.009, 0.006, 18), painel, [u, 0.022, 0.003]).rotation.x = Math.PI / 2;
      novo("eletrica", new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.35 }), new THREE.CylinderGeometry(0.0062, 0.0062, 0.008, 18), painel, [u, 0.022, 0.006]).rotation.x = Math.PI / 2;
    }
  }

  /* ---------- corrente: pinhão do motor -> coroa do diferencial ---------- */
  const pinhao = { x: -0.596, y: 0.343, r: 0.037 }, coroaR = 0.119;
  const elos = (() => {
    const dx = pinhao.x - coroa.x, dy = pinhao.y - coroa.y, dist = Math.hypot(dx, dy);
    const base = Math.atan2(dy, dx), ab = Math.acos((coroaR - pinhao.r) / dist);
    const pt = (c, r, a) => [c.x + r * Math.cos(a), c.y + r * Math.sin(a)];
    const pts = [];
    for (let i = 0; i <= 12; i++) pts.push(pt(pinhao, pinhao.r, base - ab + (2 * ab * i) / 12));
    for (let i = 0; i <= 36; i++) pts.push(pt(coroa, coroaR, base + ab + ((2 * Math.PI - 2 * ab) * i) / 36));
    pts.push(pts[0]);
    const acum = [0];
    for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = acum[acum.length - 1], n = Math.round(total / 0.016);
    const malha = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.008, 0.014), mat("transmissao", "aco"), n);
    malha.userData = { sistema: "transmissao", lado: 0 };
    malha.frustumCulled = false;
    root.add(malha);
    const aux = new THREE.Object3D();
    return (avanco) => {
      for (let k = 0; k < n; k++) {
        let s = (((k / n) * total + avanco) % total + total) % total, i = 1;
        while (acum[i] < s) i++;
        const f = (s - acum[i - 1]) / (acum[i] - acum[i - 1] || 1), a = pts[i - 1], b = pts[i];
        aux.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, coroa.z);
        aux.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
        aux.scale.x = k % 2 ? 0.8 : 1.15;
        aux.updateMatrix();
        malha.setMatrixAt(k, aux.matrix);
      }
      malha.instanceMatrix.needsUpdate = true;
    };
  })();

  /* ---------- mangueiras do radiador (não existem no CAD) ---------- */
  const fluxos = [];
  const mangueira = (pontos, cor) => {
    const curva = new THREE.CatmullRomCurve3(pontos.map(V), false, "centripetal");
    const comp = curva.getLength();
    extra("motor", "mangueira", new THREE.TubeGeometry(curva, 64, 0.0165, 16));
    // abraçadeiras e bocais nas duas pontas
    for (const u of [0.035 / comp, 1 - 0.035 / comp]) {
      const anel = extra("motor", "aco", new THREE.CylinderGeometry(0.0188, 0.0188, 0.011, 20, 1, true));
      anel.position.copy(curva.getPointAt(u));
      anel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curva.getTangentAt(u));
    }
    for (const u of [0, 1]) {
      const bocal = extra("motor", "alu", new THREE.CylinderGeometry(0.0145, 0.0145, 0.03, 18));
      bocal.position.copy(curva.getPointAt(u));
      bocal.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curva.getTangentAt(u));
    }
    // água circulando: traços que andam do primeiro ponto para o último, só com o motor ligado
    const cv = tela(64, 4), g = cv.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 40, 0);
    grad.addColorStop(0, "rgba(255,255,255,0)"); grad.addColorStop(1, "rgba(255,255,255,1)");
    g.fillStyle = grad; g.fillRect(0, 0, 40, 4);
    const mapa = textura(cv, true);
    mapa.repeat.set(comp / 0.085, 1);
    const agua = new THREE.Mesh(new THREE.TubeGeometry(curva, 64, 0.0176, 16), new THREE.MeshBasicMaterial({ map: mapa, color: cor, transparent: true, opacity: 0.95, depthWrite: false }));
    agua.userData = { sistema: "motor" };
    agua.renderOrder = 5;
    agua.visible = false;
    root.add(agua);
    fluxos.push({ agua, mapa });
  };
  // quente: cabeçote -> encaixe redondo na face inclinada do tanque de cima (entra perpendicular a ela)
  mangueira([[-0.29, 0.568, -0.082], [-0.285, 0.576, -0.14], [-0.235, 0.587, -0.24], [-0.19, 0.572, -0.37], [-0.164, 0.535, -0.475], [-0.15, 0.5, -0.53], [-0.132, 0.4736, -0.5417], [-0.103, 0.4445, -0.5417]], "#ff5a1f");
  // frio: bocal do tanque de baixo -> bomba d'água
  mangueira([[-0.355, 0.15, -0.3], [-0.357, 0.15, -0.255], [-0.372, 0.17, -0.215], [-0.378, 0.24, -0.195], [-0.372, 0.298, -0.18], [-0.37, 0.308, -0.135]], "#2f9bff");

  /* ---------- decalques (posições das fotos) ---------- */
  const todos = (...k) => k.flatMap((n) => pintadas[n] || []);
  const cola = (nomes, op) => {
    const m = decalque(todos(...nomes), op);
    m.userData = { sistema: nomes[0].startsWith("p_asa") || nomes[0].startsWith("p_end") || nomes[0] === "p_flapT" ? "aero" : "carroceria", decalque: true, triangulos: m.userData.triangulos };
    (porSistema[m.userData.sistema] ||= []).push(m.material);
    root.add(m);
    return m;
  };
  // adesivos do bico: recortados das fotos e assentados no plano superior (inclinado) da carenagem
  const adesivo = (nomes, url, w, h, op) => {
    const m = cola(nomes, { ...op, w, h, tela: tela(4, 4) });
    const img = new Image();
    img.onload = () => {
      m.material.map.image = arte(w, h, (g, W, H) => g.drawImage(img, 0, 0, W, H));
      m.material.map.dispose();
      m.material.map.needsUpdate = true;
    };
    img.src = url;
    return m;
  };
  const nBico = [0.333, 0.943, 0], noBico = (x, z) => [x, 0.78 - (x - 0.61) * 0.353, z];
  const frenteBico = { d: nBico, cima: [-0.943, 0.333, 0], prof: 0.1, minimo: 0.8 };
  adesivo(["p_nariz"], logos.n38, 0.215, 0.155, { ...frenteBico, c: noBico(1.02, 0) });
  adesivo(["p_nariz"], logos.fsae, 0.13, 0.084, { ...frenteBico, c: noBico(0.73, 0) });
  for (const s of [1, -1]) {
    // topo das letras voltado para o centro; lê da cabine para o bico do lado direito
    const aoLongo = { d: nBico, cima: [0, 0, -s], prof: 0.1, minimo: 0.8 };
    adesivo(["p_nariz"], logos.uftm, 0.29, 0.09, { ...aoLongo, c: noBico(0.97, 0.158 * s) });
    adesivo(["p_nariz"], logos.sae, 0.17, 0.08, { ...aoLongo, c: noBico(1.27, 0.15 * s) });
  }
  for (const s of [1, -1]) {
    cola(["p_lateral", "p_nariz"], { c: [-0.07, 0.365, 0.31 * s], d: [0, 0, s], cima: [0, 1, 0], w: 0.14, h: 0.034,
      tela: arte(0.14, 0.034, bosch) });
    adesivo(["p_lateral", "p_nariz"], logos.taurus, 0.33, 0.115, { c: [0.135, 0.262, 0.3 * s], d: [0, 0, s], cima: [0, 1, 0] });
    // placas 38 nas derivas traseiras
    cola(["p_endT"], { c: [-0.79, 0.81, 0.49 * s], d: [0, 0, s], cima: [0, 1, 0], w: 0.12, h: 0.18, prof: 0.03,
      tela: arte(0.12, 0.18, (g, W, H) => {
        g.fillStyle = "#f4f4f2"; g.fillRect(0, 0, W, H);
        letreiro(g, W, H, "38", "#111113", { italico: false, alt: 0.7, larg: 0.82, y: 0.53 });
      }) });
  }
  // plaqueta lisa por fora da deriva (o decalque projetado nela saía ilegível)
  for (const s of [1, -1]) placa("aero", 0.15, 0.03, [-0.836, 1.032, 0.4968 * s], s > 0 ? 0 : Math.PI, (g, W, H) => {
    g.fillStyle = "#0b0b0c"; g.fillRect(0, 0, W, H);
    letreiro(g, W, H, "powered by BMW", "#f4f4f2", { italico: false, alt: 0.8, larg: 0.94, y: 0.54 });
  });
  // firewall
  cola(["p_fire"], { c: [-0.22, 0.62, 0], d: [1, 0.25, 0], cima: [0, 1, 0], w: 0.17, h: 0.04, prof: 0.2, tela: arte(0.17, 0.04, bosch) });
  /* asa traseira: o flap do CAD é oco e cheio de nervuras, e o decalque projetado sobre ele saía
     falhado. As faixas seguem o perfil externo do flap (x, y de baixo para cima), 1,5 mm para fora. */
  const faixa = (perfil, normalX, largura, desenhar) => {
    const pos = [], uv = [], idx = [], comp = [0];
    for (let i = 1; i < perfil.length; i++) comp.push(comp[i - 1] + Math.hypot(perfil[i][0] - perfil[i - 1][0], perfil[i][1] - perfil[i - 1][1]));
    const total = comp[comp.length - 1];
    const direita = -normalX; // lado +z à direita de quem olha por trás
    perfil.forEach(([x, y], i) => {
      for (const u of [0, 1]) {
        pos.push(x + 0.0026 * normalX, y + (normalX > 0 ? 0.002 : -0.0012), (u - 0.5) * largura * direita);
        uv.push(u, comp[i] / total);
      }
      if (i) { const a = 2 * i - 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const cv = tela(2048, Math.round((2048 * total) / largura)), c = cv.getContext("2d");
    c.textAlign = "center"; c.textBaseline = "middle";
    desenhar(c, cv.width, cv.height);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: textura(cv), transparent: true, alphaTest: 0.04, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.75, envMapIntensity: 0.2 }));
    m.renderOrder = 2;
    m.userData = { sistema: "aero", decalque: true };
    (porSistema.aero ||= []).push(m.material);
    root.add(m);
    return m;
  };
  // atrás: a frase sobre fundo preto, de ponta a ponta
  faixa([[-0.7835, 0.968], [-0.7917, 0.98], [-0.7983, 0.99], [-0.8043, 1.0], [-0.8098, 1.01], [-0.8144, 1.02], [-0.8171, 1.028]], -1, 0.968, (g, W, H) => {
    g.fillStyle = "#0b0b0c"; g.fillRect(0, 0, W, H);
    letreiro(g, W, H, "A VIDA SÓ É DURA PRA QUEM É MOLE !!", "#f4f4f2", { peso: 700, alt: 0.62, larg: 0.93, y: 0.53 });
  });
  // frente: patrocinadores. Pontos a cada 4 mm, senão a faixa afunda na pele do flap e aparece falhada
  const naBoca = [[-0.7575, 0.9585], [-0.7592, 0.961], [-0.7611, 0.964], [-0.7654, 0.968], [-0.7695, 0.972], [-0.7738, 0.976], [-0.7782, 0.98], [-0.7826, 0.984], [-0.7867, 0.988], [-0.7912, 0.992], [-0.7951, 0.996], [-0.7979, 1.0], [-0.8011, 1.004], [-0.8044, 1.008], [-0.8072, 1.012], [-0.81, 1.016], [-0.8125, 1.02], [-0.8147, 1.024], [-0.8161, 1.028], [-0.8172, 1.0315]];
  const frenteT = faixa(naBoca, 1, 0.96, (g, W, H) => {
    g.fillStyle = "#141416"; g.fillRect(0, 0, W, H);
    // manchas miúdas da camuflagem, fora das áreas dos logos
    let n = 38;
    const r = () => ((n = (n * 1664525 + 1013904223) >>> 0) / 4294967296);
    const livre = [[0.03, 0.29], [0.4, 0.6], [0.67, 0.95]];
    for (let i = 0; i < 70; i++) {
      const x = r(), y = r(), raio = H * (0.05 + 0.07 * r()), cor = r() < 0.65 ? "#e8641c" : "#7d8087";
      if (livre.some(([a, b]) => x > a - 0.02 && x < b + 0.02 && y > 0.1 && y < 0.9)) continue;
      g.fillStyle = cor;
      g.beginPath();
      for (let k = 0; k < 4; k++) g.ellipse(W * x + (r() - 0.5) * raio * 3, H * y + (r() - 0.5) * raio * 1.6, raio * (0.6 + r()), raio * (0.4 + 0.5 * r()), r() * 3, 0, 7);
      g.fill();
    }
    // Colégio Sinapse como no adesivo: S grande, "COLÉGIO" sobre "INAPSE"
    letreiro(g, W, H, "S", "#f4f4f2", { italico: false, alt: 0.9, x: 0.06, y: 0.53, larg: 0.05 });
    letreiro(g, W, H, "COLÉGIO", "#f4f4f2", { italico: false, alt: 0.31, x: 0.15, y: 0.24, larg: 0.11 });
    letreiro(g, W, H, "INAPSE", "#f4f4f2", { italico: false, alt: 0.56, x: 0.19, y: 0.67, larg: 0.18 });
    g.save(); g.translate(W * 0.405, H * 0.2); bosch(g, W * 0.19, H * 0.6); g.restore();
  });
  {
    const img = new Image();
    img.onload = () => {
      const cv = frenteT.material.map.image, W = cv.width, H = cv.height;
      const k = Math.min((W * 0.27) / img.width, (H * 0.74) / img.height), w = img.width * k, h = img.height * k;
      const branca = tela(Math.ceil(w), Math.ceil(h)), b = branca.getContext("2d");
      b.drawImage(img, 0, 0, w, h);
      b.globalCompositeOperation = "source-in";
      b.fillStyle = "#f4f4f2"; b.fillRect(0, 0, w, h);
      cv.getContext("2d").drawImage(branca, W * 0.81 - w / 2, (H - h) / 2);
      frenteT.material.map.needsUpdate = true;
    };
    img.src = logos.nanya;
  }
  // asa dianteira
  const asaD = { d: [0, 1, 0], cima: [-1, 0, 0], prof: 0.2 };
  if (logos.carrara) imagemBranca(logos.carrara, 0.22, 0.085, cola(["p_asaD"], { ...asaD, c: [1.46, 0.19, 0.43], w: 0.22, h: 0.085, tela: tela(4, 4) }).material);
  else cola(["p_asaD"], { ...asaD, c: [1.46, 0.19, 0.43], w: 0.22, h: 0.085, tela: arte(0.22, 0.085, carrara) });
  const goias = cola(["p_asaD"], { ...asaD, c: [1.46, 0.19, -0.43], w: 0.2, h: 0.095, tela: arte(0.2, 0.095, () => {}) });
  imagemBranca(logos.goias, 0.2, 0.095, goias.material);

  /* ---------- cinemática ---------- */
  const IDENT = new THREE.Matrix4();
  const giro = (centro, eixo, ang) => new THREE.Matrix4().makeTranslation(centro.x, centro.y, centro.z)
    .multiply(new THREE.Matrix4().makeRotationAxis(eixo, ang))
    .multiply(new THREE.Matrix4().makeTranslation(-centro.x, -centro.y, -centro.z));
  // leva o segmento (a0,b0) para (a1,b1), esticando só no comprimento
  const segmento = (a0, b0, a1, b1) => {
    const d0 = b0.clone().sub(a0), d1 = b1.clone().sub(a1);
    const k = d1.length() / d0.length();
    d0.normalize(); d1.normalize();
    const q0 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d0);
    const E = new THREE.Matrix4().makeRotationFromQuaternion(q0);
    const S = E.clone().multiply(new THREE.Matrix4().makeScale(1, k, 1)).multiply(E.clone().transpose());
    const Rm = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(d0, d1));
    return new THREE.Matrix4().makeTranslation(a1.x, a1.y, a1.z).multiply(Rm).multiply(S).multiply(new THREE.Matrix4().makeTranslation(-a0.x, -a0.y, -a0.z));
  };
  const resolver = (f, x0 = 0) => {
    let x = x0;
    for (let i = 0; i < 12; i++) {
      const y = f(x), dy = (f(x + 1e-4) - y) / 1e-4;
      if (Math.abs(dy) < 1e-6) break;
      x -= Math.max(-0.15, Math.min(0.15, y / dy));
      if (Math.abs(y) < 1e-6) break;
    }
    return x;
  };
  const cantos = {};
  for (const [nome, c] of Object.entries(dados.cantos)) {
    const o = {};
    for (const [k, v] of Object.entries(c)) if (Array.isArray(v)) o[k] = V(v);
    o.frente = c.frente;
    o.s = c.lado;
    o.eixoInf = o.inf_i1.clone().sub(o.inf_i2).normalize();
    if (Math.abs(o.eixoInf.x) < 0.5) o.eixoInf.set(1, 0, 0);
    o.eixoSup = o.sup_i1.clone().sub(o.sup_i2).normalize();
    if (Math.abs(o.eixoSup.x) < 0.5) o.eixoSup.set(1, 0, 0);
    if (o.eixoInf.x < 0) o.eixoInf.negate();
    if (o.eixoSup.x < 0) o.eixoSup.negate();
    o.eixoBal = o.pull_b.clone().sub(o.bal_p).cross(o.amo_b.clone().sub(o.bal_p)).normalize();
    cantos[nome] = o;
  }

  function cinematica(curso, cremalheira) {
    // curso: subida da roda por canto (m); cremalheira: deslocamento lateral da barra (m)
    const M = {};
    for (const [nome, k] of Object.entries(cantos)) {
      const h = curso[nome] || 0;
      const roda = (p, ang, pivo, eixo) => p.clone().sub(pivo).applyAxisAngle(eixo, ang).add(pivo);
      const sinalInf = -k.s; // rotação em torno de x que faz a ponta externa subir
      const braco = Math.abs(k.inf_o.z - k.inf_i1.z);
      const ai = (sinalInf * h) / braco;
      const infO = roda(k.inf_o, ai, k.inf_i1, k.eixoInf);
      const L = k.sup_o.distanceTo(k.inf_o);
      const as = resolver((a) => roda(k.sup_o, a, k.sup_i1, k.eixoSup).distanceTo(infO) - L, ai);
      const supO = roda(k.sup_o, as, k.sup_i1, k.eixoSup);
      // manga: acompanha o eixo do pino mestre e depois esterça até o tirante fechar o comprimento
      const eixo0 = k.sup_o.clone().sub(k.inf_o).normalize(), eixo1 = supO.clone().sub(infO).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(eixo0, eixo1);
      const base = new THREE.Matrix4().makeTranslation(infO.x, infO.y, infO.z)
        .multiply(new THREE.Matrix4().makeRotationFromQuaternion(q))
        .multiply(new THREE.Matrix4().makeTranslation(-k.inf_o.x, -k.inf_o.y, -k.inf_o.z));
      const tieI = k.tie_i.clone(); if (k.frente) tieI.z += cremalheira;
      const Lt = k.tie_i.distanceTo(k.tie_o);
      const term = k.tie_o.clone().applyMatrix4(base);
      const est = resolver((a) => roda(term, a, infO, eixo1).distanceTo(tieI) - Lt, 0);
      const manga = giro(infO, eixo1, est).multiply(base);
      const tieO = k.tie_o.clone().applyMatrix4(manga);
      // pullrod preso na bandeja superior -> balancim -> amortecedor
      const pullT = roda(k.pull_t, as, k.sup_i1, k.eixoSup);
      const Lp = k.pull_t.distanceTo(k.pull_b);
      const ab = resolver((a) => roda(k.pull_b, a, k.bal_p, k.eixoBal).distanceTo(pullT) - Lp, 0);
      const pullB = roda(k.pull_b, ab, k.bal_p, k.eixoBal), amoB = roda(k.amo_b, ab, k.bal_p, k.eixoBal);
      M[nome] = {
        inf: giro(k.inf_i1, k.eixoInf, ai), sup: giro(k.sup_i1, k.eixoSup, as), manga,
        tie: segmento(k.tie_i, k.tie_o, tieI, tieO), bal: giro(k.bal_p, k.eixoBal, ab),
        pull: segmento(k.pull_t, k.pull_b, pullT, pullB), amo: segmento(k.amo_c, k.amo_b, k.amo_c, amoB),
      };
    }
    return M;
  }

  const estado = { raio: 0, explodir: 0, curso: { DD: 0, DE: 0, TD: 0, TE: 0 }, cremalheira: 0, volante: 0, rodas: 0, freio: 0, acel: 0, embreagem: 0, motor: 0, rpm: 0 };
  const Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0);
  const pivoPedal = new THREE.Vector3(1.197, 0.21, 0);
  const eixoVolante = new THREE.Vector3(0.55, 0.61, 0);

  function aplicar(t) {
    desenharTela(estado.rpm);
    const M = cinematica(estado.curso, estado.cremalheira);
    for (const { mesh, papel, canto } of moveis) {
      const m = mesh.matrix;
      if (papel === "roda") {
        const k = cantos[canto];
        m.copy(M[canto].manga).multiply(giro(k.roda, Z, -estado.rodas));
      } else if (papel === "manga") m.copy(M[canto].manga);
      else if (canto && M[canto] && papel in M[canto]) m.copy(M[canto][papel]);
      else if (papel === "semiI" || papel === "semiT" || papel === "semiE") {
        // cada junta gira no próprio eixo; o tubo gira na linha que liga as duas
        const k = cantos[canto];
        if (papel === "semiI") m.copy(giro(k.semi_i, Z, -estado.rodas));
        else if (papel === "semiE") m.copy(M[canto].manga).multiply(giro(k.semi_o, Z, -estado.rodas));
        else {
          const fora = k.semi_o.clone().applyMatrix4(M[canto].manga);
          const eixo = k.semi_o.clone().sub(k.semi_i0).normalize();
          m.copy(segmento(k.semi_i0, k.semi_o, k.semi_i, fora)).multiply(giro(k.semi_i0, eixo, -estado.rodas * Math.sign(eixo.z)));
        }
      } else if (papel === "coroa") m.copy(giro(new THREE.Vector3(coroa.x, coroa.y, coroa.z), Z, -estado.rodas));
      else if (papel === "crem") m.makeTranslation(0, 0, estado.cremalheira);
      else if (papel === "pinhao") m.identity();
      else if (papel === "volante") m.copy(giro(eixoVolante, X, estado.volante));
      else if (papel === "pf") m.copy(giro(pivoPedal, Z, -0.2 * estado.freio));
      else if (papel === "pa") m.copy(giro(pivoPedal, Z, -0.24 * estado.acel));
      else if (papel === "pe") m.copy(giro(pivoPedal, Z, -0.24 * estado.embreagem));
      else if (papel === "motor") {
        const a = 0.0016 * estado.motor;
        m.makeTranslation(a * Math.sin(t * 97), a * Math.sin(t * 83 + 1), a * Math.sin(t * 71 + 2));
      } else m.copy(IDENT);
      mesh.matrixWorldNeedsUpdate = true;
    }
    elos(estado.rodas * coroaR);
    for (const f of fluxos) {
      f.agua.visible = estado.motor > 0;
      f.mapa.offset.x = -((t * 2.2) % 1);
    }
    // vista explodida: cada sistema se afasta numa direção
    root.children.forEach((o) => {
      const dir = EXPLOSAO[o.userData.sistema] || [0, 0, 0], e = estado.explodir;
      const lado = o.userData.lado ?? (o.userData.lado = (() => {
        if (!o.geometry) return 0;
        o.geometry.computeBoundingBox();
        const c = o.geometry.boundingBox.getCenter(new THREE.Vector3()).add(o.position);
        return Math.abs(c.z) > 0.3 ? Math.sign(c.z) : 0;
      })());
      const d = new THREE.Vector3(dir[0] * e, dir[1] * e, dir[2] * e + (["rodas", "suspensao", "freios", "transmissao"].includes(o.userData.sistema) ? lado * 0.42 * e : 0));
      if (o.matrixAutoUpdate) o.position.copy(o.userData.base ?? (o.userData.base = o.position.clone())).add(d);
      else o.matrix.premultiply(new THREE.Matrix4().makeTranslation(d.x, d.y, d.z));
      o.matrixWorldNeedsUpdate = true;
    });
  }
  const EXPLOSAO = { carroceria: [0, 0.75, 0], aero: [0, 0.45, 0], motor: [-0.45, 0.25, 0], transmissao: [-0.65, 0, 0], eletrica: [0.1, 0.5, 0], cockpit: [0, 0.35, 0], direcao: [0.55, 0.15, 0] };

  /* ---------- visibilidade por setor ---------- */
  function mostrar(destaque, escondidos = [], fantasmas = []) {
    // destaque: sistemas em foco (null = todos normais); fantasmas: translúcidos; escondidos: invisíveis
    root.traverse((o) => {
      if (!o.isMesh) return;
      const s = o.userData.sistema;
      o.visible = !escondidos.includes(s);
    });
    for (const [sistema, lista] of Object.entries(porSistema)) {
      const apagado = fantasmas.includes(sistema) || (destaque && !destaque.includes(sistema));
      for (const m of lista) {
        const decal = m.polygonOffset;
        const op = estado.raio > 0 || apagado ? (apagado ? 0.09 : sistema === "carroceria" ? 0.18 : 1) : 1;
        m.userData.alvo = op;
        const atual = m.userData.atual ?? 1, novo = atual + (op - atual) * 0.18;
        m.userData.atual = novo;
        const transparente = decal || novo < 0.99 || (m.map && m.map.image?.height === 64);
        if (m.transparent !== transparente) { m.transparent = transparente; m.needsUpdate = true; }
        m.opacity = Math.min(1, novo);
        m.depthWrite = !decal && novo > 0.6;
      }
    }
  }

  return { root, estado, aplicar, mostrar, materiais, cantos };
}
