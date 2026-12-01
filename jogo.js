const canvas = document.getElementById("telaHugo");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

const visorTelefone = document.getElementById("visorTelefone");
const statusModo = document.getElementById("statusModo");
const btnDelay = document.getElementById("btnDelay");

// Som retrô Web Audio API (tons DTMF de telefone + apito de trem + batida no vidro)
let audioCtx = null;
let somAtivo = true;

function garantirAudio() {
  if (!somAtivo) return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) audioCtx = new AudioCtx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tocarTom(f1, f2, duracao, tipo = "square", volume = 0.06) {
  const ac = garantirAudio();
  if (!ac) return;
  const agora = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();

  osc.type = tipo;
  osc.frequency.setValueAtTime(f1, agora);
  if (f2 !== f1) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, f2), agora + duracao);
  }

  gain.gain.setValueAtTime(volume, agora);
  gain.gain.exponentialRampToValueAtTime(0.001, agora + duracao);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(agora);
  osc.stop(agora + duracao);
}

function tocarTomTelefone(tecla) {
  const frequencias = {
    "1": 697,
    "4": 770,
    "5": 852,
    "6": 941,
    "9": 1209
  };
  const f = frequencias[tecla] || 800;
  tocarTom(f, f, 0.06, "sine", 0.05);
}

function tocarApitoTrem() {
  tocarTom(520, 490, 0.14, "sawtooth", 0.05);
  setTimeout(() => tocarTom(440, 410, 0.2, "sawtooth", 0.05), 140);
}

function tocarBatidaVidro() {
  tocarTom(150, 48, 0.24, "square", 0.1);
  setTimeout(() => tocarTom(920, 620, 0.09, "triangle", 0.06), 70);
}

// Estado do jogo
const LARGURA = 240;
const ALTURA = 180;
const HORIZONTE_Y = 66;
const CHAO_Y = 176;

let trilhoAtual = 1; // 0 = esquerda, 1 = centro, 2 = direita
let trilhoVisual = 1;
let puloY = 0;
let velPulo = 0;

let vidas = 3;
let pontos = 0;
let sacosOuro = 0;
let distancia = 0;
let velocidade = 0.36;
let frame = 0;
let gameOver = false;
let vitoria = false;

// Modo atraso de telefone dos anos 90 (opcional na tecla 9)
let modoAtrasoTelefone = false;

// Cena clássica de batida no vidro da TV
let timerVidro = 0;
let fraseVidro = "";
const frasesHugo = [
  "EI! PRESTA ATENCAO!",
  "ESSA DOEU NO VIDRO!",
  "OLHA O TREM VINDO!",
  "NAO DESISTA AGORA!"
];

// Trens, obstáculos baixos e sacos de ouro
const entidades = [];
let timerSpawn = 78;

function reiniciarJogo() {
  trilhoAtual = 1;
  trilhoVisual = 1;
  puloY = 0;
  velPulo = 0;
  vidas = 3;
  pontos = 0;
  sacosOuro = 0;
  distancia = 0;
  velocidade = 0.36;
  gameOver = false;
  vitoria = false;
  timerVidro = 0;
  entidades.length = 0;
  timerSpawn = 78;
  visorTelefone.textContent = "TECLA 4: ESQ | 5: PULA | 6: DIR";
}

function aplicarComando(tecla) {
  garantirAudio();
  tocarTomTelefone(tecla);

  if (tecla === "1") {
    somAtivo = !somAtivo;
    visorTelefone.textContent = somAtivo ? "SOM LIGADO" : "SOM MUDO";
    return;
  }

  if (tecla === "9") {
    modoAtrasoTelefone = !modoAtrasoTelefone;
    btnDelay.classList.toggle("ligado", modoAtrasoTelefone);
    statusModo.textContent = modoAtrasoTelefone ? "MODO: TEL 95 (DELAY)" : "MODO: DIRETO";
    visorTelefone.textContent = modoAtrasoTelefone
      ? "ATRASO DE TELEFONE ATIVADO!"
      : "RESPOSTA DIRETA ATIVADA!";
    return;
  }

  if (gameOver || vitoria) {
    if (tecla === "5" || tecla === "4" || tecla === "6") {
      reiniciarJogo();
    }
    return;
  }

  if (timerVidro > 0) return;

  const executar = () => {
    if (gameOver || vitoria || timerVidro > 0) return;

    if (tecla === "4") {
      if (trilhoAtual > 0) {
        trilhoAtual--;
        tocarTom(240, 320, 0.05, "square", 0.03);
      }
    } else if (tecla === "6") {
      if (trilhoAtual < 2) {
        trilhoAtual++;
        tocarTom(240, 320, 0.05, "square", 0.03);
      }
    } else if (tecla === "5") {
      if (puloY === 0) {
        velPulo = 6.8;
        tocarTom(300, 620, 0.1, "triangle", 0.05);
      }
    }
  };

  if (modoAtrasoTelefone && (tecla === "4" || tecla === "5" || tecla === "6")) {
    visorTelefone.textContent = `SINAL TELEFONE: [${tecla}]...`;
    setTimeout(executar, 230);
  } else {
    executar();
  }
}

// Controles dos botões na tela (toque e mouse)
document.querySelectorAll(".tecla").forEach((btn) => {
  const tecla = btn.dataset.tecla;

  const acionar = (e) => {
    e.preventDefault();
    btn.classList.add("ativa");
    aplicarComando(tecla);
    setTimeout(() => btn.classList.remove("ativa"), 110);
  };

  btn.addEventListener("touchstart", acionar, { passive: false });
  btn.addEventListener("mousedown", acionar);
});

// Deslizar o dedo (swipe) direto na tela da TV também funciona
let toqueInicioX = 0;
let toqueInicioY = 0;

canvas.addEventListener(
  "touchstart",
  (e) => {
    e.preventDefault();
    garantirAudio();
    const t = e.touches[0];
    toqueInicioX = t.clientX;
    toqueInicioY = t.clientY;
  },
  { passive: false }
);

canvas.addEventListener(
  "touchend",
  (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    const dx = t.clientX - toqueInicioX;
    const dy = t.clientY - toqueInicioY;

    if (Math.abs(dx) < 15 && Math.abs(dy) < 15) {
      aplicarComando("5");
      return;
    }

    if (Math.abs(dx) > Math.abs(dy)) {
      aplicarComando(dx < 0 ? "4" : "6");
    } else if (dy < -18) {
      aplicarComando("5");
    }
  },
  { passive: false }
);

// Teclado físico (para testar rápido no PC)
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "4" || e.key === "a" || e.key === "A") {
    aplicarComando("4");
  } else if (e.key === "ArrowRight" || e.key === "6" || e.key === "d" || e.key === "D") {
    aplicarComando("6");
  } else if (e.key === "ArrowUp" || e.key === "5" || e.key === " " || e.key === "w" || e.key === "W") {
    aplicarComando("5");
  } else if (e.key === "9") {
    aplicarComando("9");
  } else if (e.key === "1" || e.key === "m" || e.key === "M") {
    aplicarComando("1");
  } else if ((e.key === "r" || e.key === "R" || e.key === "Enter") && (gameOver || vitoria)) {
    reiniciarJogo();
  }
});

function gerarOndaEntidades() {
  const trilhos = [0, 1, 2];
  trilhos.sort(() => Math.random() - 0.5);

  const trilhoLivreAbsoluto = trilhos[0];
  const outrosTrilhos = [trilhos[1], trilhos[2]];

  const qtdTrens = Math.random() < 0.45 ? 2 : 1;
  for (let i = 0; i < qtdTrens; i++) {
    entidades.push({
      tipo: "trem",
      trilho: outrosTrilhos[i],
      z: 0.02,
      apitou: false,
      checado: false
    });
  }

  if (qtdTrens === 1) {
    const trilhoExtra = outrosTrilhos[1];
    if (Math.random() < 0.55) {
      entidades.push({
        tipo: "ouro",
        trilho: trilhoExtra,
        z: 0.02,
        checado: false
      });
    } else if (Math.random() < 0.45) {
      entidades.push({
        tipo: "barreira",
        trilho: trilhoExtra,
        z: 0.02,
        checado: false
      });
    }
  }

  if (Math.random() < 0.4) {
    entidades.push({
      tipo: "ouro",
      trilho: trilhoLivreAbsoluto,
      z: 0.02,
      checado: false
    });
  }
}

function projetarTrilhoX(trilho, t) {
  const desloc = trilho - 1;
  const espacamentoHorizonte = 16;
  const espacamentoBase = 68;
  const esp = espacamentoHorizonte + (espacamentoBase - espacamentoHorizonte) * t;
  return LARGURA / 2 + desloc * esp;
}

function atualizar() {
  frame++;

  if (gameOver || vitoria) return;

  if (timerVidro > 0) {
    timerVidro--;
    if (timerVidro === 0) {
      entidades.length = 0;
      timerSpawn = 78;
      if (vidas <= 0) {
        gameOver = true;
        visorTelefone.textContent = "FIM DE JOGO! TOQUE 5 PARA JOGAR";
      }
    }
    return;
  }

  // Troca de trilho e salto rápido e responsivo
  trilhoVisual += (trilhoAtual - trilhoVisual) * 0.42;

  if (puloY > 0 || velPulo !== 0) {
    puloY += velPulo;
    velPulo -= 0.55;
    if (puloY <= 0) {
      puloY = 0;
      velPulo = 0;
    }
  }

  // Progressão calma na mina (meta: 1000m)
  velocidade = Math.min(0.72, 0.36 + distanceFator() * 0.36);
  distancia += velocidade * 0.25;
  pontos += Math.floor(velocidade * 3);

  if (distancia >= 1000) {
    distancia = 1000;
    vitoria = true;
    tocarTom(440, 880, 0.25, "triangle", 0.08);
    visorTelefone.textContent = "SAIDA DA MINA! TOQUE 5 P/ REPETIR";
    return;
  }

  timerSpawn -= velocidade;
  if (timerSpawn <= 0) {
    gerarOndaEntidades();
    timerSpawn = Math.max(76, 104 - distanceFator() * 20);
  }

  for (let i = entidades.length - 1; i >= 0; i--) {
    const ent = entidades[i];
    const avanco = ent.tipo === "trem" ? velocidade * 0.0052 : velocidade * 0.0046;
    ent.z += avanco;

    if (ent.tipo === "trem" && !ent.apitou && ent.z > 0.25) {
      ent.apitou = true;
      tocarApitoTrem();
    }

    if (!ent.checado && ent.z >= 0.82) {
      ent.checado = true;
      const mesmoTrilho = Math.abs(trilhoVisual - ent.trilho) < 0.38;

      if (mesmoTrilho) {
        if (ent.tipo === "ouro") {
          sacosOuro++;
          pontos += 150;
          tocarTom(660, 990, 0.1, "triangle", 0.06);
          entidades.splice(i, 1);
          continue;
        }

        if (ent.tipo === "barreira" && puloY > 3) {
          pontos += 80;
          tocarTom(380, 620, 0.08, "square", 0.04);
          continue;
        }

        vidas--;
        timerVidro = 75;
        fraseVidro = frasesHugo[Math.floor(Math.random() * frasesHugo.length)];
        visorTelefone.textContent = fraseVidro;
        tocarBatidaVidro();
        return;
      }
    }

    if (ent.z > 1.15) {
      entidades.splice(i, 1);
    }
  }
}

function distanceFator() {
  return Math.min(1, distancia / 1000);
}

function desenharMinaETrilhos() {
  ctx.fillStyle = "#1b110c";
  ctx.fillRect(0, 0, LARGURA, HORIZONTE_Y);

  ctx.fillStyle = "#3b2316";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(82, HORIZONTE_Y);
  ctx.lineTo(0, CHAO_Y);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(LARGURA, 0);
  ctx.lineTo(LARGURA - 82, HORIZONTE_Y);
  ctx.lineTo(LARGURA, CHAO_Y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#090707";
  ctx.fillRect(82, 26, 76, 40);

  ctx.fillStyle = "#2b1910";
  ctx.fillRect(0, HORIZONTE_Y, LARGURA, ALTURA - HORIZONTE_Y);

  const passos = 26;
  for (let i = 0; i < passos; i++) {
    const f1 = ((i + ((frame * velocidade * 0.14) % 1)) / passos);
    const t1 = Math.pow(f1, 1.55);
    const y = Math.floor(HORIZONTE_Y + t1 * (CHAO_Y - HORIZONTE_Y));

    const larguraDormente = Math.floor(46 + t1 * 165);
    ctx.fillStyle = i % 2 === 0 ? "#4a2c18" : "#3a2112";
    ctx.fillRect(Math.floor(LARGURA / 2 - larguraDormente / 2), y, larguraDormente, Math.max(1, Math.floor(1 + t1 * 3)));
  }

  for (let tr = 0; tr < 3; tr++) {
    const xTopo = projetarTrilhoX(tr, 0);
    const xBase = projetarTrilhoX(tr, 1);
    const bitolaTopo = 3;
    const bitolaBase = 13;

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(xTopo - bitolaTopo, HORIZONTE_Y);
    ctx.lineTo(xBase - bitolaBase, CHAO_Y);
    ctx.moveTo(xTopo + bitolaTopo, HORIZONTE_Y);
    ctx.lineTo(xBase + bitolaBase, CHAO_Y);
    ctx.stroke();
  }
}

function desenharTrem(x, y, escala) {
  const w = Math.floor(38 * escala);
  const h = Math.floor(34 * escala);
  const left = Math.floor(x - w / 2);
  const top = Math.floor(y - h);

  ctx.fillStyle = "#09090b";
  ctx.fillRect(left - 2, y - 2, w + 4, 4);

  ctx.fillStyle = "#b91c1c";
  ctx.fillRect(left, top, w, h);

  ctx.fillStyle = "#18181b";
  ctx.fillRect(left + Math.floor(w * 0.12), top - Math.floor(h * 0.22), Math.floor(w * 0.76), Math.floor(h * 0.24));
  ctx.fillRect(Math.floor(x - w * 0.1), top - Math.floor(h * 0.42), Math.floor(w * 0.2), Math.floor(h * 0.22));

  ctx.fillStyle = frame % 8 < 4 ? "#fef08a" : "#f59e0b";
  const rFarol = Math.max(2, Math.floor(w * 0.16));
  ctx.fillRect(Math.floor(x - rFarol), top + Math.floor(h * 0.24), rFarol * 2, rFarol * 2);

  ctx.fillStyle = "#eab308";
  ctx.fillRect(left + 2, y - Math.max(3, Math.floor(h * 0.22)), w - 4, Math.max(3, Math.floor(h * 0.2)));
}

function desenharSacoOuro(x, y, escala) {
  const w = Math.max(6, Math.floor(16 * escala));
  const h = Math.max(6, Math.floor(16 * escala));
  ctx.fillStyle = "#facc15";
  ctx.fillRect(Math.floor(x - w / 2), Math.floor(y - h), w, h);
  ctx.fillStyle = "#a16207";
  ctx.fillRect(Math.floor(x - w * 0.25), Math.floor(y - h - 2), Math.floor(w * 0.5), 2);
}

function desenharBarreira(x, y, escala) {
  const w = Math.max(10, Math.floor(24 * escala));
  const h = Math.max(4, Math.floor(7 * escala));
  ctx.fillStyle = "#64748b";
  ctx.fillRect(Math.floor(x - w / 2), Math.floor(y - h), w, h);
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(Math.floor(x - w / 2 + 2), Math.floor(y - h), w - 4, 2);
}

function desenharCarrinhoJogador() {
  const x = Math.floor(projetarTrilhoX(trilhoVisual, 0.92));
  const y = Math.floor(164 - puloY);

  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.fillRect(x - 16, 163, 32, 4);

  ctx.fillStyle = "#78350f";
  ctx.fillRect(x - 16, y - 10, 32, 10);
  ctx.fillStyle = "#b45309";
  ctx.fillRect(x - 14, y - 9, 28, 3);

  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(x - 14, y - 2, 5, 4);
  ctx.fillRect(x + 9, y - 2, 5, 4);

  const balanco = Math.sin(frame * 0.25) * 4;
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 10);
  ctx.lineTo(x, y - 20);
  ctx.moveTo(x - 10, y - 20 + balanco);
  ctx.lineTo(x + 10, y - 20 - balanco);
  ctx.stroke();

  ctx.fillStyle = "#2563eb";
  ctx.fillRect(x - 7, y - 24, 14, 14);

  ctx.fillStyle = "#fdba74";
  ctx.fillRect(x - 6, y - 34, 12, 10);
  ctx.fillRect(x - 9, y - 31, 3, 5);
  ctx.fillRect(x + 6, y - 31, 3, 5);

  ctx.fillStyle = "#451a03";
  ctx.fillRect(x - 6, y - 36, 12, 3);
}

function desenharCenaVidro() {
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.fillRect(0, 0, LARGURA, ALTURA);

  const cx = LARGURA / 2;
  const cy = 96;

  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - 34, cy - 26);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + 38, cy - 18);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - 26, cy + 32);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + 30, cy + 28);
  ctx.stroke();

  ctx.fillStyle = "#fdba74";
  ctx.fillRect(cx - 24, cy - 24, 48, 46);
  ctx.fillRect(cx - 33, cy - 12, 9, 18);
  ctx.fillRect(cx + 24, cy - 12, 9, 18);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(cx - 15, cy - 12, 11, 11);
  ctx.fillRect(cx + 4, cy - 12, 11, 11);
  ctx.fillStyle = "#000000";
  ctx.fillRect(cx - 11, cy - 8, 4, 4);
  ctx.fillRect(cx + 7, cy - 8, 4, 4);

  ctx.fillStyle = "#fb923c";
  ctx.fillRect(cx - 7, cy - 1, 14, 11);

  ctx.fillStyle = "#fef08a";
  ctx.fillRect(18, 22, LARGURA - 36, 22);
  ctx.strokeStyle = "#000000";
  ctx.strokeRect(18, 22, LARGURA - 36, 22);

  ctx.fillStyle = "#000000";
  ctx.font = "bold 9px monospace";
  ctx.textAlign = "center";
  ctx.fillText(fraseVidro, LARGURA / 2, 36);
  ctx.textAlign = "left";
}

function desenharHUD() {
  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, LARGURA, 16);

  ctx.fillStyle = "#facc15";
  ctx.font = "bold 9px monospace";
  ctx.fillText(`OURO:${sacosOuro}`, 6, 11);

  ctx.fillStyle = "#38bdf8";
  ctx.fillText(`${Math.floor(distancia)}/1000M`, 86, 11);

  ctx.fillStyle = "#ef4444";
  ctx.fillText(`VIDAS:${Math.max(0, vidas)}`, 178, 11);

  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  for (let y = 0; y < ALTURA; y += 2) {
    ctx.fillRect(0, y, LARGURA, 1);
  }

  if (gameOver || vitoria) {
    ctx.fillStyle = "rgba(9, 13, 22, 0.85)";
    ctx.fillRect(20, 46, LARGURA - 40, 86);
    ctx.strokeStyle = vitoria ? "#22c55e" : "#ef4444";
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 46, LARGURA - 40, 86);

    ctx.textAlign = "center";
    ctx.fillStyle = vitoria ? "#4ade80" : "#f87171";
    ctx.font = "bold 12px monospace";
    ctx.fillText(vitoria ? "SAIDA DA MINA!" : "FIM DE JOGO!", LARGURA / 2, 68);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "9px monospace";
    ctx.fillText(`PONTOS: ${pontos} | OURO: ${sacosOuro}`, LARGURA / 2, 88);

    ctx.fillStyle = "#facc15";
    ctx.fillText("TOQUE NA TECLA [5] P/ JOGAR", LARGURA / 2, 114);
    ctx.textAlign = "left";
  }
}

function desenhar() {
  desenharMinaETrilhos();

  const ordenadas = [...entidades].sort((a, b) => a.z - b.z);
  for (const ent of ordenadas) {
    const t = Math.pow(Math.max(0, ent.z), 1.55);
    const y = Math.floor(HORIZONTE_Y + t * (CHAO_Y - HORIZONTE_Y));
    const x = projetarTrilhoX(ent.trilho, t);
    const escala = 0.22 + t * 0.95;

    if (ent.tipo === "trem") desenharTrem(x, y, escala);
    else if (ent.tipo === "ouro") desenharSacoOuro(x, y, escala);
    else if (ent.tipo === "barreira") desenharBarreira(x, y, escala);
  }

  desenharCarrinhoJogador();

  if (timerVidro > 0) {
    desenharCenaVidro();
  }

  desenharHUD();
}

function loop() {
  atualizar();
  desenhar();
  requestAnimationFrame(loop);
}

loop();