// Vídeo da Retrospectiva (v2, aprovado em 08/12/2026): 1080x1920, cortes na batida,
// transições soco / chicote / glitch / flare / flash, pulse quando cada número cai,
// capa do disco do ano ao fundo na tela final e efeitos sonoros gerados na hora (Web Audio).
// Desenha tudo num canvas e grava com MediaRecorder, no aparelho da pessoa.
(function () {
  const W = 1080, H = 1920, FPS = 30, BATIDA = 0.67338;
  const OURO = '#C9A24C', PAPEL = '#F3EEDF', SUAVE = '#bdb4a2', FUNDO = '#0d0c0a';
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const MES_LONGO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  // batidas por cena, e quando o "pulse" acontece (segundos depois do início da cena)
  const BATIDAS = { abertura: 4, horas: 5, artista: 4, disco: 5, mes: 4, prateleira: 4, final: 7 };
  const PULSO = { abertura: 1.33, horas: .9, artista: 1.3, disco: 1.4, prateleira: .9 };
  const TRANS = ['soco', 'chicote', 'glitch', 'flare', 'soco', 'flash'], DT = .22;
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3);
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  // desfoque barato e que funciona em qualquer navegador: reduz e amplia de novo
  function desfocada(img, w, h, passo) {
    if (!img) return null;
    const p = canvas(passo, Math.round(passo * h / w)), g = p.getContext('2d');
    const r = Math.max(p.width / img.width, p.height / img.height);
    g.drawImage(img, (p.width - img.width * r) / 2, (p.height - img.height * r) / 2, img.width * r, img.height * r);
    const c = canvas(w, h), gc = c.getContext('2d'); gc.imageSmoothingEnabled = true; gc.imageSmoothingQuality = 'high';
    gc.drawImage(p, 0, 0, w, h); return c;
  }
  function sulcosFundo() {   // sulcos dourados em volta de um centro, sumindo para fora (pintado uma vez)
    const c = canvas(W, H), g = c.getContext('2d'), cx = 540, cy = 1300;
    for (let r = 20; r < 900; r += 20) {
      const a = r < 275 ? 1 : Math.max(0, 1 - (r - 275) / 500);
      g.strokeStyle = `rgba(201,162,76,${(.14 * a).toFixed(3)})`; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    }
    return c;
  }

  function montarCenas(R) {
    const ids = ['abertura', 'horas'];
    if ((R.artistas || [])[0]) ids.push('artista');
    const d = (R.discos || [])[0]; if (d && d.audicoes >= 2) ids.push('disco');
    if (R.mes_forte) ids.push('mes');
    if (R.novos_prateleira > 0) ids.push('prateleira');
    ids.push('final');
    let s = 0;
    return ids.map(id => { const c = { id, ini: s, dur: BATIDAS[id] * BATIDA }; s += c.dur; return c; });
  }

  // ---------- desenho de uma cena (u = segundos desde o início dela) ----------
  function pintarCena(ctx, c, u, X) {
    const { R, U, imgs, arroba } = X;
    const ap = (atraso, fn) => { const a = ease((u - atraso * .55) / .35); if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * 70); fn(); ctx.restore(); };
    const conta = (n, atraso) => Math.round(n * ease((u - (atraso || .3) * .6) / .9));
    const fonte = (peso, tam, esp) => { ctx.font = `${peso} ${tam}px Inter, sans-serif`; U.espacar(ctx, esp || 0); };
    const txt = (s, x, y, peso, tam, cor, esp, alinhar) => { fonte(peso, tam, esp); ctx.fillStyle = cor; ctx.textAlign = alinhar || 'left'; ctx.fillText(s, x, y); U.espacar(ctx, 0); ctx.textAlign = 'left'; };
    const ouro = (x, y, w) => { const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#E6C877'); g.addColorStop(.5, OURO); g.addColorStop(1, '#A9843A'); return g; };
    const caber = (s, peso, tam, larg, esp) => { fonte(peso, tam, esp); while (tam > 40 && ctx.measureText(s).width > larg) { tam -= 4; fonte(peso, tam, esp); } U.espacar(ctx, 0); return tam; };
    const rotulo = s => txt(s.toUpperCase(), 80, 330, 600, 32, OURO, 7);
    const capaFundo = (img, alfa) => { if (!img) return; ctx.save(); ctx.globalAlpha = alfa; ctx.drawImage(img, -120, -120, W + 240, H + 240); ctx.restore(); };
    const escurecer = (stops) => { const g = ctx.createLinearGradient(0, 0, 0, H); stops.forEach(([p, a]) => g.addColorStop(p, `rgba(13,12,10,${a})`)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
    ctx.textBaseline = 'top';
    ctx.fillStyle = FUNDO; ctx.fillRect(0, 0, W, H);
    if (c.id !== 'artista' && c.id !== 'disco' && c.id !== 'final') ctx.drawImage(X.sulcos, 0, 0);

    if (c.id === 'abertura') {
      ap(.2, () => rotulo(arroba ? arroba + ' · retrospectiva' : 'retrospectiva'));
      ap(.4, () => { const s = String(R.ano); fonte(900, 340, -16); const w = ctx.measureText(s).width; U.espacar(ctx, 0); txt(s, 58, 410, 900, 340, ouro(58, 0, w), -16); });
      ap(.8, () => { txt('O seu ano', 80, 760, 800, 112, PAPEL, -4); txt('em discos.', 80, 872, 800, 112, PAPEL, -4); });
      const a = ease((u - .35) / .7);
      if (a > 0) {
        const cx = 540, cy = 1310 - (1 - a) * 700, r = 270;
        ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 30;
        ctx.fillStyle = '#16140f'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.save(); ctx.globalAlpha = a;
        for (let k = r - 14; k > r * .3; k -= 14) { ctx.strokeStyle = 'rgba(201,162,76,.13)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, k, 0, Math.PI * 2); ctx.stroke(); }
        const ang = u * 2.1; ctx.strokeStyle = 'rgba(243,238,223,.10)'; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(cx, cy, r * .62, ang, ang + .7); ctx.stroke();
        ctx.fillStyle = OURO; ctx.beginPath(); ctx.arc(cx, cy, r * .13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    } else if (c.id === 'horas') {
      ap(.15, () => rotulo('Neste ano a agulha ficou no disco por'));
      const emH = R.horas >= 1, n = emH ? Math.round(R.horas) : (R.minutos || 0), suf = emH ? 'h' : 'min';
      ap(.2, () => {
        const s = String(conta(n, .3)); const tam = caber(String(n) + suf, 900, 440, 940, -22);
        txt(s, 58, 440, 900, tam, PAPEL, -22 * tam / 440); fonte(900, tam, -22 * tam / 440); const w = ctx.measureText(s).width; U.espacar(ctx, 0);
        const ts = Math.round(tam * .57); txt(suf, 58 + w + 6, 440 + (tam - ts) * .78, 900, ts, ouro(58 + w, 0, ts), -8);
      });
      const dias = Math.floor((R.horas || 0) / 24);
      ap(1.6, () => {
        if (dias >= 1) {
          const meio = dias === 1 ? '1 dia inteiro' : dias + ' dias seguidos';
          fonte(700, 66, -2); const w1 = ctx.measureText('Isso dá ').width; U.espacar(ctx, 0);
          txt('Isso dá ', 80, 930, 700, 66, PAPEL, -2); fonte(700, 66, -2); const w2 = ctx.measureText(meio).width; U.espacar(ctx, 0);
          txt(meio, 80 + w1, 930, 700, 66, ouro(80 + w1, 0, w2), -2); txt('de música.', 80, 1006, 700, 66, PAPEL, -2);
        } else txt(`${R.audicoes} audições registradas.`, 80, 930, 700, 66, PAPEL, -2);
      });
      const ms = R.meses || [], mx = Math.max(...ms.map(m => m.horas), .01), gap = 14, bw = (920 - 11 * gap) / 12, base = 1514;
      ms.forEach((m, j) => {
        const e = ease((u - .5 - j * .05) / .35), h = Math.max(8, 270 * m.horas / mx) * e, x = 80 + j * (bw + gap);
        if (h > 0) { const forte = R.mes_forte && m.mes === R.mes_forte.mes; ctx.fillStyle = forte ? (() => { const g = ctx.createLinearGradient(0, base - h, 0, base); g.addColorStop(0, '#E6C877'); g.addColorStop(1, '#A9843A'); return g; })() : '#3a342a'; rr(ctx, x, base - h, bw, h, 10); ctx.fill(); }
        if (e > 0) { ctx.globalAlpha = e; txt(MES[j][0], x + bw / 2, base + 12, 500, 24, '#8d8371', 0, 'center'); ctx.globalAlpha = 1; }
      });
    } else if (c.id === 'artista') {
      const a = R.artistas[0];
      capaFundo(X.fundoArtista, .22); escurecer([[0, 1], [.45, .25], [1, .94]]);
      ap(.1, () => rotulo('Artista do ano'));
      const g0 = ease((u - .05) / .45);
      if (g0 > 0) {
        const cx = 540, cy = 730, r = 300;
        ctx.save(); ctx.globalAlpha = g0; ctx.translate(cx, cy); ctx.rotate(u * .14); ctx.scale(.6 + .4 * g0, .6 + .4 * g0); ctx.translate(-cx, -cy);
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = 80; ctx.shadowOffsetY = 40; ctx.fillStyle = '#1d1810'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
        if (imgs.artista) U.cobrir(ctx, imgs.artista, cx - r, cy - r, 2 * r, 2 * r);
        else { const g = ctx.createRadialGradient(cx - 90, cy - 120, 0, cx, cy, r); g.addColorStop(0, '#5a4a2e'); g.addColorStop(1, '#1d1810'); ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); ctx.textBaseline = 'middle'; txt((a.nome || '?').charAt(0).toUpperCase(), cx, cy, 800, 260, '#E8C87A', 0, 'center'); ctx.textBaseline = 'top'; }
        ctx.restore(); ctx.strokeStyle = OURO; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, r + 3, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      const tam = caber(a.nome, 900, 130, 920, -5);
      ap(.7, () => txt(a.nome, 540, 1110 + (130 - tam) * .6, 900, tam, PAPEL, -5 * tam / 130, 'center'));
      ap(1.1, () => {
        const p1 = 'Você ouviu ', p2 = `${conta(a.audicoes, 1.1)} ${a.audicoes === 1 ? 'vez' : 'vezes'}`;
        fonte(400, 42); const w1 = ctx.measureText(p1).width; fonte(700, 42); const w2 = ctx.measureText(p2).width; const x0 = 540 - (w1 + w2) / 2;
        txt(p1, x0, 1290, 400, 42, SUAVE); txt(p2, x0 + w1, 1290, 700, 42, PAPEL);
      });
      ap(1.4, () => txt('Mais do que qualquer outro artista.', 540, 1360, 400, 34, SUAVE, 0, 'center'));
    } else if (c.id === 'disco') {
      const d = R.discos[0];
      capaFundo(X.fundoDisco, .25); escurecer([[0, 1], [.4, .33], [1, .93]]);
      ap(.1, () => rotulo('Disco do ano'));
      const a = ease((u - .1) / .4), v = ease((u - .5) / .6);
      if (a > 0) {
        ctx.save(); ctx.globalAlpha = a;
        const vx = 420 + v * 280, vy = 750, r = 300;   // vinil saindo da capa
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 30; ctx.fillStyle = '#141210'; ctx.beginPath(); ctx.arc(vx, vy, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        for (let k = r - 14; k > r * .32; k -= 14) { ctx.strokeStyle = 'rgba(201,162,76,.12)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(vx, vy, k, 0, Math.PI * 2); ctx.stroke(); }
        const ang = u * 1.6; ctx.strokeStyle = 'rgba(243,238,223,.09)'; ctx.lineWidth = 28; ctx.beginPath(); ctx.arc(vx, vy, r * .65, ang, ang + .7); ctx.stroke();
        ctx.fillStyle = '#e9e1cf'; ctx.beginPath(); ctx.arc(vx, vy, r * .15, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.translate(390, 750 + (1 - a) * 120); ctx.rotate(-3 * a * Math.PI / 180); ctx.translate(-390, -750);
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 90; ctx.shadowOffsetY = 40; ctx.fillStyle = '#1a1712'; ctx.fillRect(80, 440, 620, 620); ctx.restore();
        if (imgs.disco) U.cobrir(ctx, imgs.disco, 80, 440, 620, 620);
        else { const g = ctx.createLinearGradient(80, 440, 700, 1060); g.addColorStop(0, '#3a3125'); g.addColorStop(1, '#141210'); ctx.fillStyle = g; ctx.fillRect(80, 440, 620, 620); fonte(800, 52, -1); const ls = U.quebrar(ctx, d.album, 540, 3); U.espacar(ctx, 0); ls.forEach((l, j) => txt(l, 120, 1020 - (ls.length - j) * 60, 800, 52, PAPEL, -1)); }
        ctx.restore(); ctx.restore();
      }
      fonte(800, 100, -3); let lt = U.quebrar(ctx, d.album, 920, 2);
      if (lt.length === 2 && !lt[1].endsWith('…')) { const p = d.album.split(/\s+/); let melhor = lt, mw = Infinity; for (let i = 1; i < p.length; i++) { const l1 = p.slice(0, i).join(' '), l2 = p.slice(i).join(' '), w = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width); if (w <= 920 && w < mw) { mw = w; melhor = [l1, l2]; } } lt = melhor; }
      U.espacar(ctx, 0);
      ap(.8, () => lt.forEach((l, j) => txt(l, 80, 1130 + j * 100, 800, 100, PAPEL, -3)));
      const y2 = 1130 + lt.length * 100 + 20;
      ap(1, () => txt(d.artista + (d.ano ? ' · ' + d.ano : ''), 80, y2, 400, 42, SUAVE));
      ap(1.3, () => {
        const p1 = 'Girou ', p2 = `${conta(d.audicoes, 1.3)} vezes`, p3 = ' na sua vitrola.';
        fonte(500, 48); const w1 = ctx.measureText(p1).width; fonte(800, 48); const w2 = ctx.measureText(p2).width;
        txt(p1, 80, y2 + 70, 500, 48, PAPEL); txt(p2, 80 + w1, y2 + 70, 800, 48, ouro(80 + w1, 0, w2)); txt(p3, 80 + w1 + w2, y2 + 70, 500, 48, PAPEL);
      });
    } else if (c.id === 'mes') {
      const mf = R.mes_forte, ms = R.meses || [], mx = Math.max(...ms.map(m => m.horas), .01), nome = cap(mf.nome || MES_LONGO[mf.mes - 1]);
      ap(.1, () => rotulo('Seu mês mais forte'));
      ap(.3, () => { const tam = caber(nome, 900, 200, 920, -8); fonte(900, tam, -8); const w = ctx.measureText(nome).width; U.espacar(ctx, 0); txt(nome, 76, 410 + (200 - tam) * .7, 900, tam, ouro(76, 0, w), -8 * tam / 200); });
      const hTxt = mf.horas >= 1 ? Math.round(mf.horas) + 'h' : Math.round(mf.horas * 60) + ' min';
      ap(.6, () => txt(`${hTxt} · ${mf.dias} ${mf.dias === 1 ? 'dia' : 'dias'} com disco`, 80, 660, 400, 42, SUAVE));
      const gap = 22, l = (920 - 3 * gap) / 4;
      ms.forEach((m, j) => {
        const e = ease((u - .4 - j * .05) / .3); if (e <= 0) return;
        const x = 80 + (j % 4) * (l + gap), y = 800 + Math.floor(j / 4) * (l + gap), forte = m.mes === mf.mes;
        ctx.save(); ctx.globalAlpha = e; ctx.translate(x + l / 2, y + l / 2); ctx.scale(.7 + .3 * e, .7 + .3 * e); ctx.translate(-x - l / 2, -y - l / 2);
        ctx.fillStyle = forte ? OURO : m.horas ? `rgba(201,162,76,${(.16 + .5 * m.horas / mx).toFixed(2)})` : '#2a2721'; rr(ctx, x, y, l, l, 24); ctx.fill();
        if (forte) { ctx.strokeStyle = PAPEL; ctx.lineWidth = 5; rr(ctx, x - 5, y - 5, l + 10, l + 10, 28); ctx.stroke(); }
        ctx.textBaseline = 'alphabetic'; txt(MES[j], x + 18, y + l - 18, 600, 30, forte ? FUNDO : '#e9dcc0'); ctx.textBaseline = 'top'; ctx.restore();
      });
    } else if (c.id === 'prateleira') {
      const tot = R.novos_prateleira;
      ap(.1, () => rotulo('A prateleira cresceu'));
      ap(.2, () => { const tam = caber('+' + tot, 900, 380, 940, -18); txt('+' + conta(tot, .3), 62, 420, 900, tam, PAPEL, -18 * tam / 380); });
      ap(.6, () => txt(`${tot === 1 ? 'disco entrou' : 'discos entraram'} na coleção em ${R.ano}`, 80, 800, 400, 42, SUAVE));
      const F = [['vinil', 'Vinil', '#E8C87A'], ['cd', 'CD', '#7AB8D8'], ['cassete', 'Fita', '#A78BFA'], ['dvd', 'DVD', '#8FBF8A'], ['outro', 'Outros', '#8a8a8a']].filter(f => (R.formatos || {})[f[0]]);
      F.forEach((f, j) => {
        const n = R.formatos[f[0]], y = 960 + j * 118, e = ease((u - .5 - j * .2) / .6);
        ap(.6, () => {
          txt(f[1], 80, y, 600, 40, PAPEL); txt(String(n), 1000, y, 600, 40, PAPEL, 0, 'right');
          ctx.fillStyle = 'rgba(255,255,255,.08)'; rr(ctx, 80, y + 60, 920, 22, 11); ctx.fill();
          const w = Math.max(22, 920 * Math.max(.03, n / tot) * e); ctx.fillStyle = f[2]; rr(ctx, 80, y + 60, w, 22, 11); ctx.fill();
        });
      });
    } else {   // final
      capaFundo(X.fundoFinal, .42); escurecer([[0, .8], [.35, .33], [.7, .13], [1, .6]]);
      ap(.1, () => txt(('Retrospectiva ' + R.ano).toUpperCase(), 80, 250, 600, 30, OURO, 6));
      const tit = R.nome ? 'O ano de ' + R.nome : 'O seu ano em discos', tt = caber(tit, 800, 96, 920, -3);
      ap(.2, () => txt(tit, 80, 300 + (96 - tt) * .6, 800, tt, PAPEL, -3 * tt / 96));
      const hTxt = r => r.horas >= 1 ? Math.round(r.horas) + 'h' : (r.minutos || 0) + ' min';
      const cx4 = [['Horas', hTxt(R), 'de disco'], ['Mês mais forte', R.mes_forte ? cap(R.mes_forte.nome) : '—', R.mes_forte ? hTxt({ horas: R.mes_forte.horas, minutos: Math.round(R.mes_forte.horas * 60) }) : ''],
        ['Audições', String(R.audicoes), 'em ' + R.ano], ['Prateleira', '+' + R.novos_prateleira, R.novos_prateleira === 1 ? 'disco novo' : 'discos novos']];
      ap(.45, () => cx4.forEach(([a, b, s], j) => {
        const x = 80 + (j % 2) * 472, y = 470 + Math.floor(j / 2) * 224;
        ctx.fillStyle = 'rgba(255,255,255,.05)'; rr(ctx, x, y, 448, 200, 28); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 2; ctx.stroke();
        txt(a.toUpperCase(), x + 34, y + 30, 600, 24, '#9d9482', 4); const tb = caber(b, 800, 64, 380, -2); txt(b, x + 34, y + 70, 800, tb, PAPEL, -2); txt(s, x + 34, y + 148, 400, 28, '#9d9482');
      }));
      ap(.8, () => [['Top artistas', (R.artistas || []).map(a => a.nome), 80, 330], ['Top discos', (R.discos || []).map(d => d.album), 470, 530]].forEach(([t, it, x, lw]) => {
        txt(t.toUpperCase(), x, 1010, 600, 26, OURO, 5);
        it.slice(0, 3).forEach((s, j) => { fonte(500, 34); const l = U.quebrar(ctx, `${j + 1} · ${s}`, lw, 1)[0] || ''; txt(l, x, 1066 + j * 54, 500, 34, PAPEL); });
      }));
      ap(1.3, () => txt('Tudo que vale guardar.', 540, 1380, 500, 40, SUAVE, 0, 'center'));
      ap(1.5, () => { ctx.save(); ctx.textBaseline = 'top'; U.logoHilla(ctx, 80, 1500, 36, 'left', PAPEL, .75, '.com.br'); ctx.restore(); if (arroba) txt(arroba, 1000, 1502, 600, 36, SUAVE, 0, 'right'); });
    }
  }

  function flare(ctx, p) {   // faixa de luz dourada atravessando a tela (p de 0 a 1)
    const x = -0.6 * W + 1.6 * W * p, w = .6 * W;
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.translate(x + w / 2, H / 2); ctx.rotate(-.17); ctx.translate(-(x + w / 2), -H / 2);
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(255,184,74,0)'); g.addColorStop(.42, 'rgba(255,215,138,.55)'); g.addColorStop(.5, 'rgba(255,246,224,.95)'); g.addColorStop(.58, 'rgba(255,215,138,.55)'); g.addColorStop(1, 'rgba(255,184,74,0)');
    ctx.fillStyle = g; ctx.fillRect(x, -400, w, H + 800); ctx.restore();
  }
  function branco(ctx, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff8e8'; ctx.fillRect(0, 0, W, H); ctx.restore(); }

  // compõe o quadro t: cena, transição, pulse, barras de progresso e cabeçalho
  function quadro(ctx, t, cenas, X, tmp) {
    const desenha = (j, transf, alfa, desf) => {
      const c = cenas[j], g = tmp[j % 2].getContext('2d');
      g.save(); pintarCena(g, c, t - c.ini, X); g.restore();
      ctx.save(); ctx.globalAlpha = alfa == null ? 1 : alfa; if (desf && 'filter' in ctx) ctx.filter = `blur(${desf}px)`;
      if (transf) transf(); ctx.drawImage(tmp[j % 2], 0, 0); ctx.restore();
    };
    ctx.fillStyle = FUNDO; ctx.fillRect(0, 0, W, H);
    let j = 0; while (j < cenas.length - 1 && t >= cenas[j + 1].ini) j++;
    let feito = false;
    for (let k = 0; k < cenas.length - 1 && !feito; k++) {
      const b = cenas[k + 1].ini; if (t <= b - DT / 2 || t >= b + DT / 2) continue;
      const p = (t - (b - DT / 2)) / DT, tipo = TRANS[k % TRANS.length], q = 1 - Math.abs(p - .5) * 2; feito = true;
      const esc = (s, dx) => () => { ctx.translate(W / 2 + (dx || 0), H / 2); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2); };
      if (tipo === 'chicote') { desenha(k, () => ctx.translate(-p * W, 0), 1, p * 12); desenha(k + 1, () => ctx.translate((1 - p) * W, 0), 1, (1 - p) * 12); }
      else if (tipo === 'soco') { desenha(k, esc(1 + .7 * p), 1 - p, p * 14); desenha(k + 1, esc(1.35 - .35 * p), p, (1 - p) * 10); }
      else if (tipo === 'glitch') {
        const f = Math.floor(t * FPS), dx = ((f * 37) % 7 - 3) * 18, q2 = p < .5 ? k : k + 1;
        desenha(q2, () => { ctx.translate(dx, 0); ctx.transform(1, 0, dx / 300, 1, 0, 0); });
        ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .35; ctx.drawImage(tmp[q2 % 2], -dx * 1.5, 0); ctx.restore();
        branco(ctx, (f % 2) * .25);
      }
      else if (tipo === 'flare') { desenha(p < .5 ? k : k + 1, esc(1 + .08 * q)); flare(ctx, p); branco(ctx, q * .35); }
      else { desenha(p < .5 ? k : k + 1, esc(1 + .06 * q)); branco(ctx, q * .95); }
    }
    if (!feito) {
      const c = cenas[j], u = t - c.ini, L = PULSO[c.id];
      if (L != null && u > L && u < L + .18) { const f = Math.floor(t * 60); desenha(j, () => { ctx.translate((f % 3 - 1) * 10, ((f + 1) % 3 - 1) * 8); ctx.translate(W / 2, H / 2); ctx.scale(1.02, 1.02); ctx.translate(-W / 2, -H / 2); }); branco(ctx, .12 * (1 - (u - L) / .18)); }
      else desenha(j);
      if (c.id === 'final' && u > .15 && u < .6) flare(ctx, (u - .15) / .45);
    }
    // barras de progresso e cabeçalho (fixos, por cima de tudo)
    const n = cenas.length, gap = 10, bw = (W - 120 - gap * (n - 1)) / n;
    for (let i = 0; i < n; i++) {
      const x = 60 + i * (bw + gap), pr = i < j ? 1 : i === j ? Math.min(1, (t - cenas[j].ini) / cenas[j].dur) : 0;
      ctx.fillStyle = 'rgba(255,255,255,.15)'; rr(ctx, x, 60, bw, 6, 3); ctx.fill();
      if (pr > 0) { ctx.fillStyle = PAPEL; rr(ctx, x, 60, bw * pr, 6, 3); ctx.fill(); }
    }
    ctx.save(); ctx.textBaseline = 'top'; X.U.logoHilla(ctx, 60, 92, 34, 'left', PAPEL);
    ctx.font = '600 26px Inter, sans-serif'; X.U.espacar(ctx, 5); ctx.fillStyle = SUAVE; ctx.textAlign = 'right'; ctx.fillText('RETROSPECTIVA', W - 60, 98); X.U.espacar(ctx, 0); ctx.restore();
  }

  // ---------- som: efeitos sintetizados na hora (sem arquivos, sem música de terceiros) ----------
  function trilha(ac, destino, cenas) {
    const sr = ac.sampleRate, saida = ac.createGain(), comp = ac.createDynamicsCompressor(); saida.gain.value = .08; comp.threshold.value = -10; comp.ratio.value = 6; saida.connect(comp).connect(destino);
    const ruido = (seg) => { const b = ac.createBuffer(1, Math.ceil(seg * sr), sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
    const t0 = ac.currentTime + .12;
    const bumbo = (t, vol) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(160, t0 + t); o.frequency.exponentialRampToValueAtTime(42, t0 + t + .12); g.gain.setValueAtTime(vol, t0 + t); g.gain.exponentialRampToValueAtTime(.001, t0 + t + .4); o.connect(g).connect(saida); o.start(t0 + t); o.stop(t0 + t + .45); };
    const prato = (t, vol) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruido(.35); f.type = 'highpass'; f.frequency.value = 1500; g.gain.setValueAtTime(vol, t0 + t); g.gain.exponentialRampToValueAtTime(.001, t0 + t + .3); s.connect(f).connect(g).connect(saida); s.start(t0 + t); };
    const vento = (t, dur, vol) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruido(dur); f.type = 'bandpass'; f.frequency.setValueAtTime(600, t0 + t); f.frequency.exponentialRampToValueAtTime(3500, t0 + t + dur); f.Q.value = .8; g.gain.setValueAtTime(.001, t0 + t); g.gain.linearRampToValueAtTime(vol, t0 + t + dur * .6); g.gain.linearRampToValueAtTime(.001, t0 + t + dur); s.connect(f).connect(g).connect(saida); s.start(t0 + t); };
    const tique = (t, vol) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 2600; g.gain.setValueAtTime(vol, t0 + t); g.gain.exponentialRampToValueAtTime(.001, t0 + t + .02); o.connect(g).connect(saida); o.start(t0 + t); o.stop(t0 + t + .03); };
    cenas.forEach((c, k) => {
      if (k > 0) { vento(c.ini - .3, .3, .25); prato(c.ini, .35); bumbo(c.ini, .9); }
      const L = PULSO[c.id]; if (L != null) { bumbo(c.ini + L, 1); prato(c.ini + L, .18); }
      const cont = { horas: [.18, 14], artista: [.66, 10], disco: [.78, 6], prateleira: [.18, 14] }[c.id];
      if (cont) for (let j = 0; j < cont[1]; j++) tique(c.ini + cont[0] + .9 * (1 - Math.pow(1 - (j + 1) / cont[1], 1 / 3)), .12);
      if (c.id === 'final') vento(c.ini + .1, .5, .3);
    });
    return t0;
  }

  const TIPOS = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  function tipoVideo() {
    if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return null;
    return TIPOS.find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || null;
  }

  // R: dados da retrospectiva; imgs: {artista, disco} (Image ou null); aoProgresso(0..99)
  async function gravar(R, imgs, arroba, aoProgresso) {
    const tipo = tipoVideo(); if (!tipo) throw new Error('sem_suporte');
    const U = window.DiscotecaCompartilhar._util; await U.fontesProntas();
    const cenas = montarCenas(R), total = cenas[cenas.length - 1].ini + cenas[cenas.length - 1].dur;
    const X = { R, U, imgs, arroba, sulcos: sulcosFundo(), fundoArtista: desfocada(imgs.artista, W + 240, H + 240, 24), fundoDisco: desfocada(imgs.disco, W + 240, H + 240, 24), fundoFinal: desfocada(imgs.disco || imgs.artista, W + 240, H + 240, 40) };
    const cv = canvas(W, H), ctx = cv.getContext('2d'), tmp = [canvas(W, H), canvas(W, H)];
    quadro(ctx, 0, cenas, X, tmp);
    const video = cv.captureStream(FPS), faixas = [...video.getVideoTracks()];
    let ac = null;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') await ac.resume(); } catch (e) { ac = null; }
    let dest = null; if (ac && ac.createMediaStreamDestination) { dest = ac.createMediaStreamDestination(); faixas.push(...dest.stream.getAudioTracks()); }
    const stream = new MediaStream(faixas), pedacos = [];
    const rec = new MediaRecorder(stream, { mimeType: tipo, videoBitsPerSecond: 8000000 });
    rec.ondataavailable = e => { if (e.data && e.data.size) pedacos.push(e.data); };
    const fim = new Promise((ok, erro) => { rec.onstop = ok; rec.onerror = e => erro(e.error || e); });
    rec.start(250);
    const ini = performance.now() + (dest ? (trilha(ac, dest, cenas) - ac.currentTime) * 1000 : 0);
    await new Promise(ok => {
      (function passo() {
        const s = Math.max(0, (performance.now() - ini) / 1000);
        quadro(ctx, Math.min(s, total), cenas, X, tmp);
        aoProgresso(Math.min(99, Math.round(100 * s / total)));
        if (s < total + .15) requestAnimationFrame(passo); else ok();
      })();
    });
    rec.stop(); await fim; stream.getTracks().forEach(t => t.stop()); if (ac) try { ac.close(); } catch (e) {}
    const mime = tipo.split(';')[0];
    let blob = new Blob(pedacos, { type: mime });
    // O MediaRecorder grava MP4 em pedaços; sem reescrever o cabeçalho, celular e Instagram leem só 3 segundos.
    if (mime === 'video/mp4' && window.HillaMp4) blob = await window.HillaMp4.corrigirBlob(blob);
    return { blob, ext: mime === 'video/mp4' ? 'mp4' : 'webm' };
  }

  window.HillaRetroVideo = { gravar, tipoVideo, _quadro: quadro, _montarCenas: montarCenas, _sulcos: sulcosFundo, _desfocada: desfocada };
})();
