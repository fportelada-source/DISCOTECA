/* ================================================================
   COMPARTILHAR — Hilla
   ================================================================
   Modal de compartilhamento (mockup do dono, 09/10) e as imagens:
   - Audição: foto da audição > capa > vinil; artista, álbum, data, marca.
   - Wishlist "Na mira da agulha": grade 3 × 3 (mockup do dono).
   Formatos Post (1080 × 1350) e Story (1080 × 1920), desenhados num
   <canvas> no próprio navegador. Instagram/Compartilhar = menu nativo
   do celular com a imagem (sem menu: baixa a imagem). Threads = texto
   + link. Copiar = link com prévia rica (página gerada pelo servidor).
   Cada clique conta pra conquista Divulgador.
   ================================================================ */
(function () {
  const API = (typeof API_URL !== 'undefined') ? API_URL : 'https://fportelada.pythonanywhere.com';
  const OURO = '#FF2F3D', FUNDO = '#0A0A09', TEXTO = '#F2F1EE';   // OURO virou o vermelho da marca nova (nome mantido)
  const FORMATOS = { post: [1080, 1350], story: [1080, 1920] };

  const SVG = (d, w) => `<svg viewBox="0 0 24 24" width="${w || 18}" height="${w || 18}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    fechar: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    post: '<rect x="4" y="2" width="16" height="20" rx="2"/>',
    story: '<rect x="6" y="2" width="12" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
    instagram: '<rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>',
    threads: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    baixar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    copiar: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    compartilhar: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
    editar: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>'
  };
  const CSS = `
    #shOverlay { position: fixed; inset: 0; z-index: 2000; background: rgba(0,0,0,0.78); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
      display: none; align-items: center; justify-content: center; padding: 16px; }
    #shOverlay.aberto { display: flex; }
    .sh-modal { width: 100%; max-width: 380px; max-height: calc(100vh - 32px); overflow-y: auto; background: #141414; border: 1px solid #2A2A2A; border-radius: 0;
      padding: 22px 22px 18px; box-shadow: 0 32px 80px rgba(0,0,0,0.9); font-family: 'Barlow', sans-serif; color: ${TEXTO}; box-sizing: border-box; }
    .sh-topo { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px; }
    .sh-titulo { font: 400 24px 'Anton', sans-serif; text-transform: uppercase; letter-spacing: .01em; }
    .sh-sub { font-size: 12px; color: #8A8A8A; margin-top: 2px; }
    .sh-fechar { background: transparent; border: 0; color: #8A8A8A; cursor: pointer; padding: 4px; border-radius: 0; display: flex; }
    .sh-fechar:hover { color: ${TEXTO}; }
    .sh-previa { background: #0f0f0f; border: 1px solid #222; border-radius: 0; overflow: hidden; margin-bottom: 14px; display: flex; justify-content: center; }
    .sh-previa img { display: block; width: 100%; height: auto; max-height: 52vh; object-fit: contain; }
    .sh-previa.carregando { min-height: 240px; align-items: center; color: #6a6a6a; font-size: 12px; }
    .sh-linha { display: flex; gap: 6px; margin-bottom: 12px; }
    .sh-opc { flex: 1; background: #0f0f0f; border: 1px solid #222; border-radius: 0; padding: 9px 10px; font: 500 12px 'Barlow', sans-serif; color: #8A8A8A;
      cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; }
    .sh-opc[aria-pressed="true"] { border-color: ${OURO}; color: ${OURO}; background: rgba(255,47,61,0.06); }
    .sh-opc:disabled { opacity: 0.35; cursor: default; }
    .sh-canais { display: flex; gap: 8px; margin-bottom: 14px; }
    .sh-canal { flex: 1; background: #0f0f0f; border: 1px solid #222; border-radius: 0; padding: 12px; display: flex; align-items: center; justify-content: center;
      color: #8A8A8A; cursor: pointer; min-height: 44px; }
    .sh-canal:hover { border-color: #3a3a3a; color: ${TEXTO}; }
    .sh-canal:disabled { opacity: 0.3; cursor: default; }
    .sh-acoes { display: flex; gap: 10px; }
    .sh-btn { flex: 1; padding: 11px; border-radius: 0; font: 600 13px 'Barlow', sans-serif; cursor: pointer; border: none; display: flex; align-items: center;
      justify-content: center; gap: 6px; min-height: 44px; }
    .sh-btn.sec { background: transparent; border: 1px solid #2a2a2a; color: #8A8A8A; flex: 0.6; }
    .sh-btn.sec:hover { color: ${TEXTO}; border-color: #3a3a3a; }
    .sh-btn.pri { background: #E01324; color: #F2F1EE; text-transform: uppercase; letter-spacing: .1em; font-weight: 700; }
    .sh-btn.pri:hover { opacity: 0.92; }
    .sh-editar { margin: 12px auto 0; background: transparent; border: 0; font: 500 11px 'Barlow', sans-serif; color: #6a6a6a; display: flex; align-items: center;
      justify-content: center; gap: 5px; cursor: pointer; padding: 6px; }
    .sh-editar:hover { color: #b0b0b0; }
    .sh-msg { font-size: 12px; text-align: center; min-height: 16px; margin-top: 8px; color: #b0b0b0; }
    .sh-aviso { font-size: 12px; line-height: 1.45; color: #F2F1EE; background: rgba(255,47,61,0.07); border: 1px solid rgba(255,47,61,0.3); border-radius: 0;
      padding: 9px 11px; margin-bottom: 12px; }
    .sh-modal button:focus-visible { outline: 2px solid ${OURO}; outline-offset: 2px; }
    .sh-botao-abrir { display: inline-flex; align-items: center; gap: 6px; }
  `;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  function dataCurta(iso) { const p = (iso || '').split('-'); return p.length === 3 ? `${p[2]} ${MESES[Number(p[1]) - 1] || ''} ${p[0]}` : ''; }
  function chamar(caminho, opcoes) {
    if (typeof apiFetch === 'function') return apiFetch(API + caminho, opcoes || {});
    return fetch(API + caminho, opcoes || {});
  }
  function limparArroba(n) {
    n = (n || '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9._]/g, '');
    return n ? '@' + n : '';
  }
  function arroba() {   // reserva: primeiro nome do login
    let n = '';
    try { n = localStorage.getItem('discoteca_user_nome') || ''; } catch (e) {}
    return limparArroba(n.trim().split(/\s+/)[0]);
  }
  async function arrobaPerfil(usuarioId) {   // nome de exibição do perfil
    try {
      const d = await (await chamar(`/perfil/${usuarioId}`)).json();
      const a = limparArroba(d && d.nome_exibicao);
      if (a) return a;
    } catch (e) {}
    return arroba();
  }

  // ---------- imagens ----------
  function carregarImagem(src) {
    return new Promise(res => {
      if (!src) return res(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => res(img);
      img.onerror = () => res(null);
      img.src = src;
      setTimeout(() => res(null), 9000);
    });
  }
  function urlCapa(capa) {
    if (!capa || !/^https:\/\//.test(capa)) return null;
    if (capa.startsWith(API)) return capa;
    return API + '/capa_proxy?url=' + encodeURIComponent(capa);
  }
  // Capa pra imagem: 1) direto do Discogs/Last.fm (eles liberam CORS na maioria das vezes),
  // 2) pelo repasse do servidor, 3) sem capa salva (ou as duas falharam): pede a capa ao
  // servidor (/buscar_capa) e tenta de novo. Só então desiste (fica o título).
  async function carregarCapa(capa, artista, album) {
    const tentar = async (u) => (u && /^https:\/\//.test(u)) ? (await carregarImagem(u)) || (await carregarImagem(urlCapa(u))) : null;
    let img = await tentar(capa);
    if (img || !artista || !album) return img;
    try {
      const d = await (await chamar(`/buscar_capa?artista=${encodeURIComponent(artista)}&album=${encodeURIComponent(album)}`)).json();
      if (d && d.capa_url && d.capa_url !== capa) img = await tentar(d.capa_url);
    } catch (e) {}
    return img;
  }
  async function fontesProntas() {
    try { await Promise.all(['400 40px Anton', '700 40px Caveat', '700 40px Barlow', '600 40px Barlow', '500 40px Barlow', '400 40px Barlow'].map(f => document.fonts.load(f))); } catch (e) {}
  }
  function cobrir(ctx, img, x, y, w, h) {   // object-fit: cover
    const r = Math.max(w / img.width, h / img.height), iw = img.width * r, ih = img.height * r;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); ctx.restore();
  }
  function quebrar(ctx, texto, larg, maxLinhas) {
    const palavras = String(texto || '').split(/\s+/), linhas = []; let atual = '';
    for (const p of palavras) {
      const t = atual ? atual + ' ' + p : p;
      if (ctx.measureText(t).width <= larg || !atual) atual = t; else { linhas.push(atual); atual = p; }
    }
    if (atual) linhas.push(atual);
    if (linhas.length > maxLinhas) {
      const corte = linhas.slice(0, maxLinhas); let u = corte[maxLinhas - 1];
      while (u.length > 1 && ctx.measureText(u + '…').width > larg) u = u.slice(0, -1);
      corte[maxLinhas - 1] = u + '…'; return corte;
    }
    return linhas;
  }
  function vinil(ctx, cx, cy, r) {
    const g = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.05, cx, cy, r);
    g.addColorStop(0, '#1f1f1f'); g.addColorStop(0.75, '#060606');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,76,0.07)'; ctx.lineWidth = 2;
    for (let k = r * 0.9; k > r * 0.28; k -= 11) { ctx.beginPath(); ctx.arc(cx, cy, k, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = 'rgba(201,162,76,0.15)'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(201,162,76,0.55)'; ctx.font = `700 ${Math.round(r * 0.13)}px Inter, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('D.', cx, cy); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
  // logotipo "hilla" com os dois ls em ouro (Inter 900). x é a borda esquerda, ou a direita/centro conforme alinhar
  function logoHilla(ctx, x, y, tamanho, alinhar, cor, alfa, sufixo) {
    ctx.save(); ctx.font = `900 ${tamanho}px Inter, sans-serif`; ctx.textAlign = 'left';
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = `${-0.06 * tamanho}px`;
    const partes = [['hi', cor || TEXTO, alfa == null ? 1 : alfa], ['ll', OURO, 1], ['a', cor || TEXTO, alfa == null ? 1 : alfa]];
    if (sufixo) partes.push([sufixo, cor || TEXTO, alfa == null ? 1 : alfa]);
    const larg = partes.reduce((t, p) => t + ctx.measureText(p[0]).width, 0);
    let cx = alinhar === 'right' ? x - larg : alinhar === 'center' ? x - larg / 2 : x;
    partes.forEach(([t, c, al]) => { ctx.globalAlpha = al; ctx.fillStyle = c; ctx.fillText(t, cx, y); cx += ctx.measureText(t).width; });
    ctx.restore();
  }
  function marca(ctx, x, y, tamanho, alinhar, cor) {
    const base = ctx.textBaseline; ctx.textBaseline = 'middle'; logoHilla(ctx, x, y, tamanho, alinhar, cor); ctx.textBaseline = base;
  }

  // Audição (mockup "imagem social": foto em cima, divisor dourado, bloco editorial)
  // Listening Card (mockup aprovado, 460 px de largura → escala k). A foto entra INTEIRA
  // (object-fit: contain): sem corte, sem zoom, sem distorcer — vertical, horizontal,
  // quadrada ou extrema, ela ocupa o maior tamanho que cabe no espaço livre.
  function espacar(ctx, px) { if (ctx.letterSpacing !== undefined) ctx.letterSpacing = px + 'px'; }
  function desenharAudicao(ctx, W, H, a, img, opc) {
    const k = W / 460, story = H / W > 1.5;
    // fundo + sulcos + vinheta + brilho (como o CSS do mockup)
    ctx.fillStyle = FUNDO; ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.45, alcance = Math.hypot(W, H) / 2;
    ctx.save();
    const sulcos = [[3, 'rgba(201,162,76,0.04)'], [7, 'rgba(240,240,240,0.04)'], [23, 'rgba(240,240,240,0.015)']];
    sulcos.forEach(([passo, cor]) => {
      for (let r = passo * k; r < alcance; r += passo * k) {
        const t = r / alcance, mascara = t < 0.6 ? 1 : t < 0.8 ? 1 - (t - 0.6) / 0.2 * 0.4 : 0.6 * (1 - (t - 0.8) / 0.2);
        ctx.globalAlpha = 0.85 * Math.max(0, mascara);
        ctx.strokeStyle = cor; ctx.lineWidth = k; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
    const vin = ctx.createRadialGradient(cx, cy, 0, cx, cy, alcance);
    vin.addColorStop(0.3, 'rgba(0,0,0,0)'); vin.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = vin; ctx.fillRect(0, 0, W, H);
    const amb = ctx.createRadialGradient(cx, H * 0.42, 0, cx, H * 0.42, alcance * 0.55);
    amb.addColorStop(0, 'rgba(201,162,76,0.06)'); amb.addColorStop(1, 'rgba(201,162,76,0)');
    ctx.fillStyle = amb; ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // áreas seguras: no Story o Instagram cobre o topo (perfil) e a base ("Diga algo…")
    const topoH = H * (story ? 0.15 : 0.08), baseH = H * (story ? 0.22 : 0.09);
    const px = W * 0.08, larg = W - px * 2;

    // logotipo no topo
    ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    logoHilla(ctx, px, story ? 250 : 28 * k, 22 * k, 'left', TEXTO, 0.7);   // Story: abaixo da faixa do perfil do Instagram

    // metadados (medidos antes, pra saber quanto sobra pra foto)
    // nome do álbum: 26 → 22 → 19 até caber inteiro em 2 linhas; no menor, até 3 linhas
    const ladoW = 90 * k, largAlbum = larg - ladoW - 16 * k, textoAlbum = (a.album || '').toUpperCase();
    let tamAlbum = 26 * k, linhasAlbum = [];
    for (const [t, max] of [[26, 2], [22, 2], [19, 3]]) {
      tamAlbum = t * k; ctx.font = `900 ${tamAlbum}px Inter, sans-serif`; espacar(ctx, -0.035 * tamAlbum);
      linhasAlbum = quebrar(ctx, textoAlbum, largAlbum, max);
      if (!linhasAlbum.some(l => l.endsWith('…'))) break;
    }
    espacar(ctx, 0);
    const metaH = linhasAlbum.length * tamAlbum + 8 * k + 13 * k * 1.2 + 4 * k;
    const metaBase = H - baseH;                 // fim do bloco de conteúdo
    const metaTopo = metaBase - metaH;

    // FOTO — ganha destaque: a caixa desce até a base dos metadados (o texto passa
    // por cima da parte de baixo dela, com um degradê escuro) e a foto pode ser
    // levemente ampliada além do "contain" pra ocupar mais largura (corte máximo controlado).
    const ZOOM = { contain: 1, leve: 1.25, cheio: 99 }[opc.layoutFoto || 'contain'];
    const fotoTopo = story ? 250 + 22 * k + 16 * k : topoH;   // Story: a foto começa abaixo do logotipo
    const caixa = { x: px, y: fotoTopo, w: larg, h: metaBase - 6 * k - fotoTopo };
    let fw, fh;
    if (img && img.width && img.height) {
      const contem = Math.min(caixa.w / img.width, caixa.h / img.height);
      const cobre = Math.max(caixa.w / img.width, caixa.h / img.height);
      const r = Math.min(cobre, contem * ZOOM);
      fw = Math.min(caixa.w, img.width * r); fh = Math.min(caixa.h, img.height * r);
      var escala = r;
    } else {                                    // sem foto/capa: o placeholder 3:4 do mockup
      fh = Math.min(caixa.h, caixa.w * 4 / 3); fw = fh * 3 / 4;
    }
    const fx = caixa.x + (caixa.w - fw) / 2, fy = caixa.y;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 40 * k; ctx.shadowOffsetY = 12 * k;
    ctx.fillStyle = '#121212'; ctx.fillRect(fx, fy, fw, fh);
    ctx.restore();
    if (img && img.width) {
      // recorte centralizado do que passar da caixa
      const sw = fw / escala, sh = fh / escala;
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, fx, fy, fw, fh);
    } else {
      const g = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
      g.addColorStop(0, '#242424'); g.addColorStop(1, '#121212');
      ctx.fillStyle = g; ctx.fillRect(fx, fy, fw, fh);
      vinil(ctx, fx + fw / 2, fy + fh / 2, fw * 0.31);
    }
    ctx.strokeStyle = 'rgba(240,240,240,0.05)'; ctx.lineWidth = Math.max(1, k); ctx.strokeRect(fx, fy, fw, fh);
    // degradê na base da foto, onde o texto encosta
    if (fy + fh > metaTopo - 40 * k) {
      const gTopo = metaTopo - 70 * k, gBase = fy + fh;
      const sombra = ctx.createLinearGradient(0, gTopo, 0, gBase);
      sombra.addColorStop(0, 'rgba(16,16,16,0)'); sombra.addColorStop(0.55, 'rgba(16,16,16,0.72)'); sombra.addColorStop(1, 'rgba(16,16,16,0.92)');
      ctx.fillStyle = sombra; ctx.fillRect(fx, gTopo, fw, gBase - gTopo);
    }

    // álbum + artista
    let y = metaTopo;
    ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillStyle = TEXTO;
    ctx.font = `900 ${tamAlbum}px Inter, sans-serif`; espacar(ctx, -0.035 * tamAlbum);
    linhasAlbum.forEach((l, i) => ctx.fillText(l, px, y + i * tamAlbum));
    y += linhasAlbum.length * tamAlbum + 8 * k;
    ctx.font = `500 ${13 * k}px Inter, sans-serif`; espacar(ctx, 0.78 * k); ctx.fillStyle = '#7a7a7a';
    ctx.fillText(quebrar(ctx, (a.artista || '').toUpperCase(), larg - ladoW - 16 * k, 1)[0] || '', px, y);
    // lado direito: fio dourado + data
    const dir = W - px, baseMeta = metaBase - 4 * k;
    if (a.first_spin) {   // selo "FIRST SPIN" acima do fio dourado
      ctx.save(); ctx.font = `700 ${10 * k}px Inter, sans-serif`; espacar(ctx, 1.4 * k);
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillStyle = OURO;
      const topoFio = (opc.data && a.data) ? baseMeta - 12 * k - 6 * k - 1.5 * k : baseMeta - 1.5 * k;
      ctx.fillText('FIRST SPIN', dir, topoFio - 8 * k); ctx.restore(); espacar(ctx, 0);
    }
    if (opc.data && a.data) {
      ctx.font = `500 ${10 * k}px Inter, sans-serif`; espacar(ctx, 1.4 * k); ctx.fillStyle = '#5a5a5a';
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(dataCurta(a.data), dir, baseMeta);
      ctx.globalAlpha = 0.85; ctx.fillStyle = OURO; ctx.fillRect(dir - 24 * k, baseMeta - 12 * k - 6 * k - 1.5 * k, 24 * k, 1.5 * k); ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 0.85; ctx.fillStyle = OURO; ctx.fillRect(dir - 24 * k, baseMeta - 1.5 * k, 24 * k, 1.5 * k); ctx.globalAlpha = 1;
    }

    // marca na base
    ctx.textBaseline = 'top';
    logoHilla(ctx, W / 2, metaBase + 24 * k, 15 * k, 'center', '#5a5a5a', null, '.com.br');
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  // Wishlist (mockup do dono: D. + @usuário, "Na mira da agulha", grade 3 × 3, rodapé)
  function desenharWishlist(ctx, W, H, w, capas) {
    const s = W / 760;                                    // o mockup foi desenhado com 760 px de largura
    ctx.fillStyle = FUNDO; ctx.fillRect(0, 0, W, H);
    const artH = W * 5 / 4, oy = (H - artH) / 2;          // Story: a arte 4:5 centralizada
    const cx = W / 2, cy = oy + artH * 0.42;
    ctx.save();                                           // sulcos de vinil, sumindo pras bordas
    for (let r = 3 * s; r < W * 0.95; r += 3 * s) {
      const alfa = Math.max(0, 1 - Math.max(0, r / (W * 0.95) - 0.55) / 0.4) * 0.55;
      ctx.strokeStyle = `rgba(201,162,76,${0.045 * alfa})`; ctx.lineWidth = 1 * s; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }
    const brilho = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.45);
    brilho.addColorStop(0, 'rgba(201,162,76,0.05)'); brilho.addColorStop(1, 'rgba(201,162,76,0)');
    ctx.fillStyle = brilho; ctx.fillRect(0, 0, W, H); ctx.restore();
    const pad = 56 * s;
    let y = oy + 44 * s;
    ctx.textBaseline = 'top';
    logoHilla(ctx, pad, y, 24 * s, 'left', TEXTO);
    ctx.font = `400 ${13 * s}px Inter, sans-serif`; ctx.fillStyle = '#7a7a7a'; ctx.textAlign = 'right'; ctx.fillText(w.usuario || '', W - pad, y + 7 * s); ctx.textAlign = 'left';
    y += 22 * s + 20 * s;
    ctx.textAlign = 'center'; ctx.font = `800 ${22 * s}px Inter, sans-serif`;
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = `${1.76 * s}px`;
    const t1 = 'NA MIRA DA ', t2 = 'AGULHA', w1 = ctx.measureText(t1).width, w2 = ctx.measureText(t2).width;
    ctx.textAlign = 'left'; ctx.fillStyle = TEXTO; ctx.fillText(t1, cx - (w1 + w2) / 2, y); ctx.fillStyle = OURO; ctx.fillText(t2, cx - (w1 + w2) / 2 + w1, y);
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px';
    y += 22 * s + 4 * s;
    ctx.textAlign = 'center'; ctx.font = `400 ${13 * s}px Inter, sans-serif`; ctx.fillStyle = '#7a7a7a'; ctx.fillText('Discos que ainda faltam na prateleira.', cx, y);
    ctx.textAlign = 'left';
    const rodapeH = (28 + 10 + 40) * s, gradeTopo = y + 18 * s + 32 * s, gradeBase = oy + artH - rodapeH, gap = 8 * s;
    const lado = Math.min((W - pad * 2 - gap * 2) / 3, (gradeBase - gradeTopo - gap * 2) / 3);
    const gx = (W - (lado * 3 + gap * 2)) / 2;
    for (let i = 0; i < 9; i++) {
      const x = gx + (i % 3) * (lado + gap), yy = gradeTopo + Math.floor(i / 3) * (lado + gap), d = w.discos[i], img = capas[i];
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 6 * s; ctx.shadowOffsetY = 2 * s;
      const g = ctx.createLinearGradient(x, yy, x + lado, yy + lado); g.addColorStop(0, '#262626'); g.addColorStop(1, '#131313');
      ctx.fillStyle = g; ctx.fillRect(x, yy, lado, lado); ctx.restore();
      if (img) cobrir(ctx, img, x, yy, lado, lado);
      else if (d) {
        ctx.fillStyle = 'rgba(240,240,240,0.62)'; ctx.font = `800 ${14 * s}px Inter, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const linhas = quebrar(ctx, (d.album || '').toUpperCase(), lado - 28 * s, 4);
        linhas.forEach((l, k) => ctx.fillText(l, x + lado / 2, yy + lado / 2 + (k - (linhas.length - 1) / 2) * 16 * s));
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      }
      const brilho2 = ctx.createLinearGradient(x, yy, x + lado, yy + lado);
      brilho2.addColorStop(0, 'rgba(255,255,255,0.06)'); brilho2.addColorStop(0.4, 'rgba(255,255,255,0)'); brilho2.addColorStop(0.65, 'rgba(0,0,0,0)'); brilho2.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = brilho2; ctx.fillRect(x, yy, lado, lado);
    }
    const ry = oy + artH - 40 * s - 5 * s;
    ctx.textBaseline = 'middle'; ctx.font = `500 ${10 * s}px Inter, sans-serif`; ctx.fillStyle = '#5a5a5a';
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = `${1.6 * s}px`;
    ctx.fillText(`${w.total} ${w.total === 1 ? 'DISCO' : 'DISCOS'}`, pad, ry);
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px';
    logoHilla(ctx, W - pad, ry, 16 * s, 'right', '#5a5a5a', null, '.com.br');
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }


  // Recap mensal (mockup A2 aprovado): "Outubro" + "18h de disco", mosaico de até 6 capas, 4 números.
  // Story respeita as áreas que o Instagram cobre: 14% em cima, 20% embaixo.
  // Calendário do mês ao fundo da story: um quadrado por dia, bem apagado, com o
  // número no canto e as iniciais da semana. Dias com audição em dourado com brilho.
  // Some para 20% atrás dos textos (título e números) e volta aos poucos.
  function desenharDiasDoMes(ctx, W, H, r, k, story) {
    const N = +r.dias_mes || 0, ouv = r.dias_ouvidos || {}, ini = +r.primeiro_dia_semana || 0;
    if (!N) return;
    const topo = story ? H * 0.155 : 80 * k, base = story ? H * 0.80 : H - 70 * k;
    const urlY = base - 44 * k, linhaH = 128 * k, numTopo = urlY - 40 * k - 2 * linhaH + 34 * k;
    const textos = [[topo - 10 * k, topo + 160 * k], [numTopo - 10 * k, urlY + 50 * k]];
    const fade = 90 * k, PISO = 0.2;
    const forca = (y0, y1) => Math.min(...textos.map(([a, b]) => {
      if (y1 > a && y0 < b) return PISO;
      const dist = y1 <= a ? a - y1 : y0 - b;
      return Math.max(PISO, Math.min(1, dist / fade));
    }));
    const cols = 7, rows = Math.ceil((N + ini) / 7);
    const mx = 30 * k, gap = 26 * k, l = (W - 2 * mx - gap * (cols - 1)) / cols;
    const y0 = story ? H * 0.07 : 72 * k, passoY = rows > 1 ? (H * (story ? 0.86 : 0.88) - l) / (rows - 1) : 0;
    ctx.save();
    ctx.font = `800 ${30 * k}px Inter, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillStyle = `rgba(240,240,240,${0.09 * forca(y0 - 44 * k, y0)})`;
    'STQQSSD'.split('').forEach((c, i) => ctx.fillText(c, mx + i * (l + gap) + l / 2, y0 - 14 * k));
    for (let d = 1; d <= N; d++) {
      const p = d - 1 + ini, x = mx + (p % 7) * (l + gap), y = y0 + Math.floor(p / 7) * passoY;
      const n = +ouv[d] || 0, f = forca(y, y + l);
      ctx.save();
      if (n > 0) {
        ctx.shadowColor = `rgba(201,162,76,${0.35 * f})`; ctx.shadowBlur = (n >= 3 ? 30 : 22) * k;
        ctx.fillStyle = `rgba(201,162,76,${(n >= 3 ? 0.13 : n === 2 ? 0.10 : 0.075) * f})`;
      } else ctx.fillStyle = `rgba(240,240,240,${0.018 * f})`;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, l, l, l * 0.2) : ctx.rect(x, y, l, l); ctx.fill();
      ctx.restore();
      ctx.font = `700 ${l * 0.2}px Inter, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = n > 0 ? `rgba(201,162,76,${0.30 * f})` : `rgba(240,240,240,${0.08 * f})`;
      ctx.fillText(String(d), x + l * 0.13, y + l * 0.11);
    }
    ctx.restore();
  }
  function desenharRecap(ctx, W, H, r, imgs) {
    const story = H / W > 1.5, k = W / 1080;
    ctx.fillStyle = FUNDO; ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.45, alcance = Math.hypot(W, H) / 2;
    desenharDiasDoMes(ctx, W, H, r, k, story);   // calendário bem apagado, por baixo dos sulcos
    ctx.save();
    for (let rr = 7 * k; rr < alcance; rr += 7 * k) {
      ctx.globalAlpha = 0.9 * Math.max(0, 1 - rr / alcance);
      ctx.strokeStyle = 'rgba(201,162,76,0.05)'; ctx.lineWidth = 1.2 * k; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const vin = ctx.createRadialGradient(cx, cy, 0, cx, cy, alcance);
    vin.addColorStop(0.3, 'rgba(0,0,0,0)'); vin.addColorStop(1, 'rgba(0,0,0,0.4)');
    ctx.fillStyle = vin; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const px = 86 * k, larg = W - px * 2;
    const topo = story ? H * 0.155 : 80 * k, base = story ? H * 0.80 : H - 70 * k;
    // cabeçalho
    ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    ctx.font = `800 ${40 * k}px Inter, sans-serif`; espacar(ctx, 7 * k); ctx.fillStyle = OURO;
    ctx.fillText((r.nome_mes || '').toUpperCase(), px, topo); espacar(ctx, 0);
    logoHilla(ctx, W - px, topo - 4 * k, 46 * k, 'right', TEXTO, 0.75);
    const horasTxt = r.horas >= 1 ? `${Math.round(r.horas)}h de disco` : `${r.minutos || 0} min de disco`;
    ctx.font = `900 ${92 * k}px Inter, sans-serif`; espacar(ctx, -3.5 * k); ctx.fillStyle = TEXTO;
    ctx.fillText(horasTxt, px, topo + 58 * k); espacar(ctx, 0);
    // números (de baixo pra cima), nas mesmas 3 colunas do mosaico:
    // linha 1 = artista (2 colunas) + first spins; linha 2 = prateleira, wishlist, dias
    const urlY = base - 44 * k;
    const colW = (larg - 2 * 16 * k) / 3, linhaH = 64 * k + 30 * k + 34 * k;
    const numTopo = urlY - 40 * k - 2 * linhaH + 34 * k;
    const nums = [
      [r.artista ? r.artista.nome : '—', 'ARTISTA DO MÊS', 0, 0, 2, true],
      [String(r.first_spins || 0), 'FIRST SPINS', 2, 0, 1],
      [String(r.novos_prateleira || 0), 'NA PRATELEIRA', 0, 1, 1],
      [String(r.novos_wishlist || 0), 'NA WISHLIST', 1, 1, 1],
      [String(r.dias || 0), r.dias === 1 ? 'DIA COM AUDIÇÃO' : 'DIAS COM AUDIÇÃO', 2, 1, 1]];
    nums.forEach(([v, rot, col, lin, span, ouro]) => {
      const x = px + col * (colW + 16 * k), y = numTopo + lin * linhaH, w = colW * span + 16 * k * (span - 1);
      ctx.font = `900 ${58 * k}px Inter, sans-serif`; espacar(ctx, -2 * k); ctx.fillStyle = ouro ? OURO : TEXTO;
      ctx.fillText(quebrar(ctx, v, w - 10 * k, 1)[0] || '', x, y);
      ctx.font = `600 ${22 * k}px Inter, sans-serif`; espacar(ctx, 2 * k); ctx.fillStyle = 'rgba(240,240,240,0.55)';
      ctx.fillText(quebrar(ctx, rot, w - 4 * k, 1)[0] || '', x, y + 70 * k); espacar(ctx, 0);
    });
    // mosaico: ocupa o espaço entre o título e os números
    const mTopo = topo + 58 * k + 92 * k + 44 * k, mBase = numTopo - 48 * k;
    const n = Math.min(imgs.length, 6);
    const lay = n >= 6 ? [3, 2] : n >= 4 ? [2, 2] : n === 3 ? [3, 1] : n === 2 ? [2, 1] : [1, 1];
    const gap = 16 * k, cols = lay[0], rows = lay[1];
    let lado = Math.min((larg - gap * (cols - 1)) / cols, (mBase - mTopo - gap * (rows - 1)) / rows);
    const totalW = cols * lado + gap * (cols - 1), totalH = rows * lado + gap * (rows - 1);
    const ox = px + (larg - totalW) / 2, oy = mTopo + (mBase - mTopo - totalH) / 2;
    for (let i = 0; i < cols * rows && i < n; i++) {
      const x = ox + (i % cols) * (lado + gap), y = oy + Math.floor(i / cols) * (lado + gap), it = imgs[i];
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 30 * k; ctx.shadowOffsetY = 10 * k;
      ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, lado, lado, 14 * k) : ctx.rect(x, y, lado, lado); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, lado, lado, 14 * k) : ctx.rect(x, y, lado, lado); ctx.clip();
      if (it.img) cobrir(ctx, it.img, x, y, lado, lado);
      else {
        const g = ctx.createLinearGradient(x, y, x + lado, y + lado); g.addColorStop(0, '#2a2620'); g.addColorStop(1, '#121212');
        ctx.fillStyle = g; ctx.fillRect(x, y, lado, lado);
        ctx.fillStyle = 'rgba(240,240,240,0.7)'; ctx.font = `800 ${Math.max(22, lado * 0.09)}px Inter, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const ls = quebrar(ctx, (it.album || '').toUpperCase(), lado - 30 * k, 4);
        ls.forEach((l, j) => ctx.fillText(l, x + lado / 2, y + lado / 2 + (j - (ls.length - 1) / 2) * lado * 0.11));
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      }
      ctx.restore();
    }
    // marca
    ctx.textBaseline = 'top';
    logoHilla(ctx, W / 2, urlY, 34 * k, 'center', '#5a5a5a', null, '.com.br');
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
  // ================================================================
  // Identidade nova (01/01/2027): as imagens seguem os modelos aprovados em 14/12
  // (preto, degradê vermelho no topo, Anton, Barlow, letra à mão Caveat,
  // tag no canto, rodapé HILLA.COM.BR) e o pôster Minha prateleira (17/12).
  // ================================================================
  const N = { fundo: '#0A0A09', texto: '#F2F1EE', suave: '#A5A39D', apagado: '#8A8984', linha: '#2A2A2A', cartao: '#141414',
              vermelho: '#FF2F3D', botao: '#E01324', creme: '#F2F1EE' };
  let drupaImg = null;
  async function drupa() {
    if (drupaImg) return drupaImg;
    drupaImg = await carregarImagem('identidade/drupa.svg');
    return drupaImg;
  }
  function fundoNovo(ctx, W, H) {
    ctx.fillStyle = N.fundo; ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.48);
    g.addColorStop(0, 'rgba(224,19,36,0.16)'); g.addColorStop(1, 'rgba(224,19,36,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.018)'; ctx.lineWidth = 2;
    const ang = Math.tan((115 - 90) * Math.PI / 180);
    for (let x = -H; x < W + H; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H * ang, H); ctx.stroke(); }
    ctx.restore();
  }
  function logoNovo(ctx, x, y, img) {   // y = centro vertical
    ctx.save();
    if (img) ctx.drawImage(img, x, y - 35, 70, 70);
    ctx.font = '400 58px Anton, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; espacar(ctx, 1);
    const tx = x + (img ? 86 : 0);
    ctx.fillStyle = N.texto; ctx.fillText('HILLA', tx, y + 2);
    ctx.fillStyle = N.vermelho; ctx.fillText('/', tx + ctx.measureText('HILLA').width, y + 2);
    ctx.restore();
  }
  function tagNovo(ctx, texto, xDir, y, vermelha) {   // y = centro vertical
    ctx.save(); ctx.font = '400 30px Anton, sans-serif'; espacar(ctx, 1.8);
    const t = texto.toUpperCase(), w = ctx.measureText(t).width + 36, h = 50;
    if (vermelha) { ctx.fillStyle = N.botao; ctx.fillRect(xDir - w, y - h / 2, w, h); }
    else { ctx.strokeStyle = N.texto; ctx.lineWidth = 2; ctx.strokeRect(xDir - w + 1, y - h / 2 + 1, w - 2, h - 2); }
    ctx.fillStyle = vermelha ? '#fff' : N.texto; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(t, xDir - w + 18, y + 2);
    ctx.restore();
  }
  function rodapeNovo(ctx, W, yBase, direita, mao) {
    ctx.save(); ctx.textBaseline = 'alphabetic';
    ctx.font = '400 40px Anton, sans-serif'; espacar(ctx, 1.2); ctx.fillStyle = N.texto; ctx.textAlign = 'left';
    ctx.fillText('HILLA.COM.BR', 80, yBase);
    if (direita) {
      ctx.textAlign = 'right'; ctx.fillStyle = N.vermelho;
      if (mao) { ctx.font = '700 46px Caveat, cursive'; espacar(ctx, 0); }
      ctx.fillText(direita, W - 80, yBase);
    }
    ctx.restore();
  }
  // título em Anton; partes com contorno: [['NA MIRA', false], ['DA AGULHA', true]]
  function tituloNovo(ctx, linhas, x, y, tam, larg, cor) {
    ctx.save(); ctx.font = `400 ${tam}px Anton, sans-serif`; ctx.textBaseline = 'top'; ctx.textAlign = 'left'; espacar(ctx, tam * 0.005);
    let yy = y;
    for (const [t, contorno] of linhas) {
      for (const l of quebrar(ctx, t.toUpperCase(), larg, 3)) {
        if (contorno) { ctx.strokeStyle = N.texto; ctx.lineWidth = Math.max(2, tam / 34); ctx.strokeText(l, x, yy); }
        else { ctx.fillStyle = cor || N.texto; ctx.fillText(l, x, yy); }
        yy += tam * 1.06;
      }
    }
    ctx.restore();
    return yy;
  }
  function maoNovo(ctx, texto, x, y, tam, cor, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate((rot == null ? -3 : rot) * Math.PI / 180);
    ctx.font = `700 ${tam}px Caveat, cursive`; ctx.fillStyle = cor || N.vermelho; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    ctx.fillText(texto, 0, 0); ctx.restore();
  }
  function linhaArt(ctx, texto, x, y, tam, larg) {
    ctx.save(); ctx.font = `600 ${tam || 34}px Barlow, sans-serif`; espacar(ctx, (tam || 34) * 0.16); ctx.fillStyle = N.suave;
    ctx.textBaseline = 'top'; ctx.fillText(quebrar(ctx, texto.toUpperCase(), larg || 920, 1)[0] || '', x, y); ctx.restore();
  }
  function capaOuNome(ctx, img, nome, x, y, w, h) {
    ctx.fillStyle = '#1c1c1b'; ctx.fillRect(x, y, w, h);
    if (img) cobrir(ctx, img, x, y, w, h);
    else {
      ctx.save(); ctx.fillStyle = N.apagado; ctx.font = `400 ${Math.max(20, w * 0.09)}px Anton, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const ls = quebrar(ctx, (nome || '').toUpperCase(), w - 24, 4);
      ls.forEach((l, j) => ctx.fillText(l, x + w / 2, y + h / 2 + (j - (ls.length - 1) / 2) * w * 0.11));
      ctx.restore();
    }
    ctx.strokeStyle = N.linha; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
  const topoY = story => story ? 260 + 35 : 64 + 35;
  const baseY = (story, H) => H - (story ? 340 : 60);

  // ---------- Audição ----------
  function desenharAudicaoNova(ctx, W, H, a, img, opc, logo) {
    const story = H / W > 1.5;
    fundoNovo(ctx, W, H);
    logoNovo(ctx, 80, topoY(story), logo); tagNovo(ctx, 'Ouvindo agora', W - 80, topoY(story), true);
    const foto = !!opc.foto;
    let iw = story ? 720 : (foto ? 520 : 640), ih = foto ? Math.round(iw * 1.25) : iw;
    if (img && img.width && foto) { ih = Math.round(iw * Math.min(1.25, Math.max(0.75, img.height / img.width))); }
    const iy = topoY(story) + 35 + (story ? 50 : 40);
    capaOuNome(ctx, img, a.album, (W - iw) / 2, iy, iw, ih);
    let y = iy + ih + (story ? 56 : 36);
    y = tituloNovo(ctx, [[a.album || '', false]], 80, y, story ? 104 : 84, W - 160);
    linhaArt(ctx, [a.artista, a.formato_txt].filter(Boolean).join(' · '), 80, y + 4);
    rodapeNovo(ctx, W, baseY(story, H), (opc.data && a.data) ? dataCurta(a.data) : '');
  }
  // ---------- Wishlist ----------
  function desenharWishlistNova(ctx, W, H, w, capas, logo) {
    const story = H / W > 1.5;
    fundoNovo(ctx, W, H);
    logoNovo(ctx, 80, topoY(story), logo); tagNovo(ctx, 'Wishlist', W - 80, topoY(story));
    let y = topoY(story) + 35 + (story ? 50 : 24);
    y = tituloNovo(ctx, [['Na mira', false], ['da agulha', true]], 80, y, story ? 130 : 92, W - 160);
    maoNovo(ctx, `o que falta na prateleira${w.usuario ? ' do ' + w.usuario : ''}.`, 86, y + 2, 64);
    const g = story ? 290 : 220, gapX = Math.floor((920 - 3 * g) / 2), gapY = story ? 40 : 22;
    const gy = y + 64 + (story ? 34 : 24);
    for (let i = 0; i < 9; i++) {
      const d = w.discos[i]; if (!d) break;
      const x = 80 + (i % 3) * (g + gapX), yy = gy + Math.floor(i / 3) * (g + gapY);
      capaOuNome(ctx, capas[i], d.album, x, yy, g, g);
      if (d.tier) {
        ctx.save(); ctx.font = '400 24px Anton, sans-serif'; const tw = ctx.measureText(d.tier).width + 24;
        ctx.fillStyle = d.tier === 'S' ? N.botao : N.fundo; ctx.fillRect(x, yy, tw, 36);
        ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(d.tier, x + 12, yy + 19); ctx.restore();
      }
    }
    rodapeNovo(ctx, W, baseY(story, H), `${Math.min(9, w.discos.length)} DE ${w.total} ${w.total === 1 ? 'DISCO' : 'DISCOS'}`);
  }
  // ---------- Aniversário ----------
  function desenharAniversarioNovo(ctx, W, H, d, img, logo) {
    const story = H / W > 1.5;
    fundoNovo(ctx, W, H);
    logoNovo(ctx, 80, topoY(story), logo); tagNovo(ctx, 'Aniversário', W - 80, topoY(story));
    const yN = topoY(story) + 60 + (story ? 40 : 20), tamN = story ? 360 : 280;
    ctx.save(); ctx.font = `400 ${tamN}px Anton, sans-serif`; ctx.textBaseline = 'top'; ctx.fillStyle = N.vermelho;
    const num = String(d.anos); ctx.fillText(num, 76, yN); const nw = ctx.measureText(num).width; ctx.restore();
    const xr = 76 + nw + 40, tamA = story ? 140 : 104, baseNum = yN + tamN * 1.02;
    maoNovo(ctx, 'faz hoje', xr, baseNum - tamA * 0.9 - 92, 78, N.vermelho, -3);
    tituloNovo(ctx, [[d.anos === 1 ? 'ano' : 'anos', true]], xr, baseNum - tamA * 0.95, tamA, W - xr - 80);
    const lado = story ? 460 : 420, cy = baseNum + (story ? 44 : 22);
    capaOuNome(ctx, img, d.album, 80, cy, lado, lado);
    let y = cy + lado + (story ? 40 : 26);
    y = tituloNovo(ctx, [[d.album || '', false]], 80, y, story ? 90 : 70, W - 160);
    linhaArt(ctx, [d.artista, d.data_extenso || (d.ano ? String(d.ano) : '')].filter(Boolean).join(' · '), 80, y + 4);
    maoNovo(ctx, 'está na minha prateleira.', 86, y + 54, 60);
    const h = new Date();
    rodapeNovo(ctx, W, baseY(story, H), `${h.getDate()} ${MESES[h.getMonth()]} ${h.getFullYear()}`);
  }
  // ---------- Seu mês (recap) ----------
  function caixaNova(ctx, x, y, w, h) {
    ctx.fillStyle = N.botao; ctx.fillRect(x + 12, y + 12, w, h);
    ctx.fillStyle = N.cartao; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = N.linha; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }
  function rotuloNovo(ctx, t, x, y, larg) {
    ctx.save(); ctx.font = '600 24px Barlow, sans-serif'; espacar(ctx, 3.8); ctx.fillStyle = N.suave; ctx.textBaseline = 'top';
    ctx.fillText(quebrar(ctx, t.toUpperCase(), larg || 500, 1)[0] || '', x, y); ctx.restore();
  }
  function desenharRecapNovo(ctx, W, H, r, imgs, logo) {
    const story = H / W > 1.5;
    fundoNovo(ctx, W, H);
    logoNovo(ctx, 80, topoY(story), logo); tagNovo(ctx, 'Meu mês', W - 80, topoY(story));
    let y = topoY(story) + 35 + (story ? 40 : 24);
    y = tituloNovo(ctx, [[r.nome_mes || '', false], ['em discos', true]], 80, y, story ? 140 : 110, W - 160);
    const n = Math.min(imgs.length, 6), g = story ? 240 : 200, cols = 3, gap = Math.floor((920 - cols * g) / (cols - 1));
    const my = y + (story ? 40 : 30) - 10;
    const gapY = story ? 40 : 20;
    for (let i = 0; i < n; i++) capaOuNome(ctx, imgs[i].img, imgs[i].album, 80 + (i % 3) * (g + gap), my + Math.floor(i / 3) * (g + gapY), g, g);
    const linhasM = Math.ceil(n / 3) || 0;
    const by = my + linhasM * g + Math.max(0, linhasM - 1) * gapY + (story ? 60 : 36);
    const bw = Math.round((920 - 40) * 1.25 / 2.25), bh = 200;
    caixaNova(ctx, 80, by, bw, bh);
    const horas = r.horas >= 1 ? `${Math.round(r.horas)}H` : `${r.minutos || 0} MIN`;
    ctx.save(); ctx.font = '400 120px Anton, sans-serif'; ctx.fillStyle = N.vermelho; ctx.textBaseline = 'top'; ctx.fillText(horas, 112, by + 22); ctx.restore();
    rotuloNovo(ctx, r.horas >= 1 ? 'de disco ouvido' : 'de disco ouvido', 112, by + 150, bw - 60);
    const rx = 80 + bw + 40, rw = 920 - bw - 40;
    ctx.save(); ctx.textBaseline = 'top'; ctx.fillStyle = N.texto;
    ctx.font = '400 64px Anton, sans-serif'; ctx.fillText(String(r.audicoes || 0), rx, by + 2);
    rotuloNovo(ctx, `${r.audicoes === 1 ? 'audição' : 'audições'} em ${r.dias || 0} ${r.dias === 1 ? 'dia' : 'dias'}`, rx, by + 72, rw);
    ctx.font = '400 52px Anton, sans-serif'; ctx.fillText(quebrar(ctx, ((r.artista && r.artista.nome) || '—').toUpperCase(), rw, 1)[0] || '', rx, by + 112);
    rotuloNovo(ctx, 'artista do mês', rx, by + 172, rw);
    ctx.restore();
    rodapeNovo(ctx, W, baseY(story, H), String(r.ano || ''));
  }

  // ---------- Minha prateleira (pôster creme, aprovado 17/12; story 19/12) ----------
  function retica(ctx, W, H) {   // retícula: pontos pretos bem leves, maiores no meio
    ctx.save(); ctx.fillStyle = 'rgba(10,10,9,0.07)';
    const passo = 9;
    for (let y = 0; y < H; y += passo) for (let x = (y / passo) % 2 ? passo / 2 : 0; x < W; x += passo) {
      const d = 1 - Math.min(1, Math.hypot(x - W * 0.55, y - H * 0.42) / (W * 0.8));
      const r = 0.6 + 2.2 * d * d;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function desenharPrateleira(ctx, W, H, p, capaTop, logo) {
    const story = H / W > 1.5;
    ctx.fillStyle = N.creme; ctx.fillRect(0, 0, W, H);
    // parede de texto: os discos da pessoa (nunca letra de música), ajustando a letra para preencher
    const lista = p.discos || [], n = lista.length;
    const fmt = n <= 120 ? (x => `${x.artista} — ${x.album}` + (x.ano ? ` (${x.ano})` : '')) : (x => `${(x.artista || '').toUpperCase()} ${x.album}`);
    const altParede = story ? 1920 * 0.80 : 1350 * 0.70, largParede = W - 70;
    let txt = lista.map(fmt).join(' · ') + ' · ';
    if (n < 60) txt = txt + txt;
    const medir = tam => {   // quantas linhas cabem com essa letra
      ctx.font = `700 ${tam}px Barlow, sans-serif`;
      return quebrar(ctx, txt, largParede, 999).length * tam * 1.04;
    };
    let lo = 11, hi = 60;
    for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (medir(m) > altParede) hi = m; else lo = m; }
    const tam = Math.min(47, Math.max(11, lo));
    ctx.save();
    ctx.font = `${tam <= 13 ? 600 : 700} ${tam}px Barlow, sans-serif`; ctx.fillStyle = 'rgba(224,19,36,0.9)'; ctx.textBaseline = 'top';
    const linhas = quebrar(ctx, txt, largParede, Math.ceil(altParede / (tam * 1.04)) + 2);
    const corte = story ? 1134 : 620, some = story ? 1361 : 710;   // a parede some antes do título (como no pôster aprovado)
    linhas.forEach((l, i) => {
      const y = -6 + i * tam * 1.04;
      if (y > some) return;
      ctx.globalAlpha = y < corte ? 0.9 : 0.9 * (1 - (y - corte) / (some - corte));
      ctx.fillText(l, 40, y);
    });
    ctx.restore();
    retica(ctx, W, H);
    // disco: capa do mais ouvido + vinil saindo, com a capa no selo
    ctx.save();
    const ox = story ? 120 : 150, oy = story ? 560 : 250, esc = story ? 1.06 : 1;
    ctx.translate(ox, oy); ctx.rotate(-7 * Math.PI / 180); ctx.scale(esc, esc);
    const vx = 250 + 260, vy = 40 + 260, vr = 260;
    ctx.fillStyle = 'rgba(10,10,9,0.85)'; ctx.beginPath(); ctx.arc(vx + 16, vy + 18, vr, 0, Math.PI * 2); ctx.fill();
    for (let r = vr; r > 0; r -= 5) { ctx.fillStyle = (r / 5) % 2 ? '#141414' : '#0A0A09'; ctx.beginPath(); ctx.arc(vx, vy, r, 0, Math.PI * 2); ctx.fill(); }
    const brilho = ctx.createLinearGradient(vx - vr, vy - vr, vx + vr, vy + vr);
    brilho.addColorStop(0.3, 'rgba(242,241,238,0)'); brilho.addColorStop(0.45, 'rgba(242,241,238,0.16)'); brilho.addColorStop(0.6, 'rgba(242,241,238,0)');
    ctx.fillStyle = brilho; ctx.beginPath(); ctx.arc(vx, vy, vr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = N.botao; ctx.beginPath(); ctx.arc(vx, vy, 96, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(vx, vy, 90, 0, Math.PI * 2); ctx.clip();
    if (capaTop) cobrir(ctx, capaTop, vx - 90, vy - 90, 180, 180); else { ctx.fillStyle = '#1c1c1b'; ctx.fillRect(vx - 90, vy - 90, 180, 180); }
    ctx.restore();
    ctx.fillStyle = N.creme; ctx.beginPath(); ctx.arc(vx, vy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = N.fundo; ctx.fillRect(16, 30 + 18, 540, 540);
    if (capaTop) cobrir(ctx, capaTop, 0, 30, 540, 540);
    else { ctx.fillStyle = '#1c1c1b'; ctx.fillRect(0, 30, 540, 540); capaOuNome(ctx, null, p.top && p.top.album, 0, 30, 540, 540); }
    ctx.restore();
    // tracklist "MEUS MAIS OUVIDOS · MÊS"
    const tx = W - 40 - 430, ty = story ? 262 : 44, faixas = (p.ouvidos || []).slice(0, 6);
    if (faixas.length) {
      const th = 18 + 26 + faixas.length * 34 + 18;
      ctx.fillStyle = N.botao; ctx.fillRect(tx + 12, ty + 12, 430, th);
      ctx.fillStyle = N.fundo; ctx.fillRect(tx, ty, 430, th);
      ctx.save(); ctx.textBaseline = 'top';
      ctx.font = '700 17px Barlow, sans-serif'; espacar(ctx, 3); ctx.fillStyle = N.vermelho;
      ctx.fillText(`MEUS MAIS OUVIDOS · ${(p.mes || '').toUpperCase()}`, tx + 20, ty + 18); espacar(ctx, 0);
      faixas.forEach((f, i) => {
        const y = ty + 18 + 30 + i * 34;
        ctx.font = '500 22px "Courier New", monospace';
        ctx.fillStyle = N.apagado; ctx.fillText(`${String(i + 1).padStart(2, '0')}.`, tx + 20, y);
        ctx.fillStyle = N.vermelho; ctx.textAlign = 'right'; ctx.fillText(`${f.audicoes}x`, tx + 410, y); const vw = ctx.measureText(`${f.audicoes}x`).width;
        ctx.textAlign = 'left'; ctx.fillStyle = N.creme;
        ctx.fillText(quebrar(ctx, f.album || '', 430 - 20 - 56 - vw - 30, 1)[0] || '', tx + 76, y);
      });
      ctx.restore();
    }
    // título
    ctx.save(); ctx.font = `400 ${story ? 200 : 190}px Anton, sans-serif`; ctx.textBaseline = 'alphabetic';
    const tamT = story ? 200 : 190, baseT = H - (story ? 360 : 58);
    ctx.fillStyle = N.botao; ctx.fillText('PRATELEIRA', 40, baseT);
    ctx.fillStyle = N.fundo; ctx.fillText('MINHA', 40, baseT - tamT * 0.86);
    ctx.restore();
    // bilhete com o total real
    const bil = `${n.toLocaleString('pt-BR')} ${n === 1 ? 'disco' : 'discos'} e contando.`;
    ctx.save(); ctx.font = '700 58px Caveat, cursive';
    const bw = ctx.measureText(bil).width + 32, bx = W - 60 - bw, byB = story ? H - 612 - 70 : H - 372 - 70;
    ctx.translate(bx + bw / 2, byB + 35); ctx.rotate(-6 * Math.PI / 180);
    ctx.fillStyle = 'rgba(10,10,9,0.85)'; ctx.fillRect(-bw / 2 + 6, -35 + 6, bw, 70);
    ctx.fillStyle = N.creme; ctx.fillRect(-bw / 2, -35, bw, 70);
    ctx.fillStyle = N.fundo; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(bil, 0, 2);
    ctx.restore();
    // @ + site + logo
    ctx.save(); ctx.textBaseline = 'alphabetic';
    const marcaTxt = `${(p.usuario || '').toUpperCase()}${p.usuario ? ' · ' : ''}HILLA.COM.BR`;
    if (story) {
      ctx.fillStyle = N.creme; ctx.fillRect(42, 266, 240, 64);
      if (logo) ctx.drawImage(logo, 50, 274, 48, 48);
      ctx.font = '400 40px Anton, sans-serif'; ctx.fillStyle = N.fundo; ctx.fillText('HILLA', 106, 313);
      ctx.fillStyle = N.botao; ctx.fillText('/', 106 + ctx.measureText('HILLA').width, 313);
      ctx.font = '700 20px Barlow, sans-serif'; espacar(ctx, 3.6); const mw = ctx.measureText(marcaTxt).width; ctx.fillStyle = N.creme; ctx.fillRect(42, 350, mw + 14, 32); ctx.fillStyle = N.fundo; ctx.fillText(marcaTxt, 49, 373);
    } else {
      ctx.font = '400 44px Anton, sans-serif';
      if (logo) ctx.drawImage(logo, W - 42 - ctx.measureText('HILLA/').width - 12 - 50, H - 62 - 50, 50, 50);
      ctx.fillStyle = N.fundo; ctx.textAlign = 'right';
      ctx.fillText('/', W - 42, H - 74); const sw = ctx.measureText('/').width; ctx.fillText('HILLA', W - 42 - sw, H - 74);
      ctx.fillStyle = N.botao; ctx.fillText('/', W - 42, H - 74);
      ctx.font = '700 20px Barlow, sans-serif'; espacar(ctx, 3.6); ctx.fillStyle = N.fundo; ctx.fillText(marcaTxt, W - 42, H - 140);
    }
    ctx.restore();
  }

  // ---------- modal ----------
  let estado = null;
  function montar() {
    if (document.getElementById('shOverlay')) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const o = document.createElement('div'); o.id = 'shOverlay';
    o.innerHTML = `
      <div class="sh-modal" role="dialog" aria-modal="true" aria-labelledby="shTitulo">
        <div class="sh-topo"><div><div class="sh-titulo" id="shTitulo"></div><div class="sh-sub" id="shSub"></div></div>
          <button type="button" class="sh-fechar" id="shFechar" aria-label="Fechar">${SVG(IC.fechar)}</button></div>
        <div class="sh-aviso" id="shAviso" hidden>Seu perfil está privado: o link não abre para outras pessoas. A imagem funciona normalmente.</div>
        <div class="sh-previa carregando" id="shPrevia">Gerando a imagem…</div>
        <div class="sh-linha" role="group" aria-label="Formato">
          <button type="button" class="sh-opc" data-formato="post" aria-pressed="true">${SVG(IC.post, 14)} Post</button>
          <button type="button" class="sh-opc" data-formato="story" aria-pressed="false">${SVG(IC.story, 14)} Story</button>
        </div>
        <div id="shEdicao" hidden>
          <div class="sh-linha" role="group" aria-label="Imagem">
            <button type="button" class="sh-opc" data-img="foto" aria-pressed="true">Foto</button>
            <button type="button" class="sh-opc" data-img="capa" aria-pressed="false">Capa</button>
          </div>
          <div class="sh-linha"><button type="button" class="sh-opc" id="shData" aria-pressed="true">Mostrar data</button></div>
        </div>
        <div class="sh-canais">
          <button type="button" class="sh-canal" id="shInstagram" aria-label="Instagram">${SVG(IC.instagram, 20)}</button>
          <button type="button" class="sh-canal" id="shThreads" aria-label="Threads">${SVG(IC.threads, 20)}</button>
          <button type="button" class="sh-canal" id="shCopiar" aria-label="Copiar link">${SVG(IC.copiar, 20)}</button>
          <button type="button" class="sh-canal" id="shBaixar" aria-label="Baixar imagem" title="Baixar imagem">${SVG(IC.baixar, 20)}</button>
        </div>
        <div class="sh-acoes">
          <button type="button" class="sh-btn sec" id="shCancelar">Cancelar</button>
          <button type="button" class="sh-btn pri" id="shCompartilhar">${SVG(IC.compartilhar, 15)} <span>Compartilhar</span></button>
        </div>
        <button type="button" class="sh-editar" id="shEditar" aria-expanded="false" aria-controls="shEdicao">${SVG(IC.editar, 12)} Editar imagem</button>
        <div class="sh-msg" id="shMsg" role="status"></div>
      </div>`;
    document.body.appendChild(o);
    const $ = id => document.getElementById(id);
    o.addEventListener('click', e => { if (e.target === o) fechar(); });
    $('shFechar').addEventListener('click', fechar); $('shCancelar').addEventListener('click', fechar);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && o.classList.contains('aberto')) fechar(); });
    o.querySelectorAll('[data-formato]').forEach(b => b.addEventListener('click', () => { estado.formato = b.dataset.formato; atualizar(); }));
    o.querySelectorAll('[data-img]').forEach(b => b.addEventListener('click', () => { if (!b.disabled) { estado.usarFoto = b.dataset.img === 'foto'; atualizar(); } }));
    $('shData').addEventListener('click', () => { estado.mostrarData = !estado.mostrarData; atualizar(); });
    $('shEditar').addEventListener('click', () => { const ed = $('shEdicao'); ed.hidden = !ed.hidden; $('shEditar').setAttribute('aria-expanded', ed.hidden ? 'false' : 'true'); });
    $('shInstagram').addEventListener('click', () => enviarImagem(true));
    $('shCompartilhar').addEventListener('click', () => enviarImagem(false));
    $('shThreads').addEventListener('click', () => {
      contar();
      window.open('https://www.threads.net/intent/post?text=' + encodeURIComponent(estado.texto + ' ' + estado.link), '_blank', 'noopener');
    });
    $('shBaixar').addEventListener('click', () => {
      if (!estado || !estado.blob) return;
      contar();
      const a = document.createElement('a'); a.href = estado.urlPrevia; a.download = estado.nomeArquivo; document.body.appendChild(a); a.click(); a.remove();
      msg('Imagem baixada.');
    });
    $('shCopiar').addEventListener('click', async () => {
      contar();
      try { await navigator.clipboard.writeText(estado.link); msg('Link copiado.'); }
      catch (e) { window.prompt('Copie o link:', estado.link); }
    });
  }
  // Aniversário do disco (mockup aprovado): sulcos de vinil a 10%, número de anos em ouro,
  // a capa no meio, o nome do disco e "Está na minha prateleira". Funciona em post e story.
  function desenharAniversario(ctx, W, H, d, img) {
    const k = W / 360;
    ctx.fillStyle = FUNDO; ctx.fillRect(0, 0, W, H);
    const brilho = ctx.createRadialGradient(W / 2, H * 0.3, 0, W / 2, H * 0.3, W * 0.9);
    brilho.addColorStop(0, '#3b2b14'); brilho.addColorStop(1, 'rgba(13,13,13,0)');
    ctx.fillStyle = brilho; ctx.fillRect(0, 0, W, H);
    const cyCapa = H * 0.56;
    ctx.save(); ctx.globalAlpha = 0.1; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = Math.max(1, k * 0.9);
    for (let r = 4 * k; r < Math.hypot(W, H); r += 4 * k) { ctx.beginPath(); ctx.arc(W / 2, cyCapa, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
    ctx.textBaseline = 'alphabetic';
    logoHilla(ctx, W / 2, H * 0.075, 22 * k, 'center');
    ctx.textAlign = 'center'; ctx.fillStyle = OURO;
    ctx.font = `900 ${120 * k}px Inter, sans-serif`; espacar(ctx, -6 * k);
    ctx.fillText(String(d.anos), W / 2, H * 0.27);
    espacar(ctx, 6 * k); ctx.fillStyle = TEXTO; ctx.font = `700 ${16 * k}px Inter, sans-serif`;
    ctx.fillText(d.anos === 1 ? 'ANO' : 'ANOS', W / 2, H * 0.27 + 32 * k);
    espacar(ctx, 0);
    const lado = Math.min(W * 0.6, H * 0.36), x = (W - lado) / 2, y = cyCapa - lado / 2;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 40 * k; ctx.shadowOffsetY = 18 * k;
    ctx.fillStyle = '#1a1a1a'; ctx.fillRect(x, y, lado, lado); ctx.restore();
    if (img) cobrir(ctx, img, x, y, lado, lado); else vinil(ctx, W / 2, cyCapa, lado * 0.46);
    ctx.textAlign = 'center';   // vinil() volta o alinhamento para a esquerda
    let ty = y + lado + 46 * k;
    ctx.fillStyle = TEXTO; ctx.font = `800 ${22 * k}px Inter, sans-serif`;
    quebrar(ctx, d.album, W * 0.84, 2).forEach(l => { ctx.fillText(l, W / 2, ty); ty += 27 * k; });
    ctx.fillStyle = '#cccccc'; ctx.font = `400 ${14 * k}px Inter, sans-serif`;
    ctx.fillText(quebrar(ctx, d.artista + (d.ano ? ' · ' + d.ano : ''), W * 0.84, 1)[0] || '', W / 2, ty + 2 * k);
    ctx.fillStyle = '#bbbbbb'; ctx.font = `400 ${13 * k}px Inter, sans-serif`;
    ctx.fillText('Está na minha prateleira', W / 2, H - 34 * k);
    ctx.textAlign = 'left';
  }
  function msg(t) { const m = document.getElementById('shMsg'); if (m) m.textContent = t || ''; }
  function fechar() {
    const o = document.getElementById('shOverlay'); if (o) o.classList.remove('aberto');
    if (estado && estado.urlPrevia) URL.revokeObjectURL(estado.urlPrevia);
    if (estado && estado.voltar) try { estado.voltar.focus(); } catch (e) {}
    estado = null;
  }
  function contar() { chamar('/compartilhamentos', { method: 'POST' }).catch(() => {}); }
  async function gerar() {
    const [W, H] = FORMATOS[estado.formato];
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    await fontesProntas();
    const logo = await drupa();
    if (estado.tipo === 'audicao') {
      const foto = !!(estado.usarFoto && estado.imgFoto), img = foto ? estado.imgFoto : estado.imgCapa;
      desenharAudicaoNova(ctx, W, H, estado.dados, img, { data: estado.mostrarData, foto }, logo);
    } else if (estado.tipo === 'recap') {
      desenharRecapNovo(ctx, W, H, estado.dados, estado.capas, logo);
    } else if (estado.tipo === 'aniversario') {
      desenharAniversarioNovo(ctx, W, H, estado.dados, estado.imgCapa, logo);
    } else if (estado.tipo === 'prateleira') {
      desenharPrateleira(ctx, W, H, estado.dados, estado.imgCapa, logo);
    } else {
      desenharWishlistNova(ctx, W, H, estado.dados, estado.capas, logo);
    }
    return new Promise(res => cv.toBlob(b => res(b), 'image/png'));
  }
  async function atualizar() {
    const o = document.getElementById('shOverlay');
    o.querySelectorAll('[data-formato]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.formato === estado.formato)));
    o.querySelectorAll('[data-img]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.img === 'foto') === estado.usarFoto)));
    document.getElementById('shData').setAttribute('aria-pressed', String(estado.mostrarData));
    document.getElementById('shData').textContent = estado.mostrarData ? 'Mostrar data' : 'Data escondida';
    const previa = document.getElementById('shPrevia'), meu = estado;
    const blob = await gerar();
    if (estado !== meu || !blob) return;
    if (estado.urlPrevia) URL.revokeObjectURL(estado.urlPrevia);
    estado.blob = blob; estado.urlPrevia = URL.createObjectURL(blob);
    previa.classList.remove('carregando');
    previa.innerHTML = `<img src="${estado.urlPrevia}" alt="${esc(estado.alt)}">`;
  }
  async function enviarImagem(instagram) {
    if (!estado || !estado.blob) return;
    contar();
    const arquivo = new File([estado.blob], estado.nomeArquivo, { type: 'image/png' });
    const dados = instagram ? { files: [arquivo] } : { files: [arquivo], text: estado.texto + (estado.publico ? ' ' + estado.link : '') };
    try {
      if (navigator.canShare && navigator.canShare({ files: [arquivo] })) { await navigator.share(dados); msg(''); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = estado.urlPrevia; a.download = estado.nomeArquivo; document.body.appendChild(a); a.click(); a.remove();
    msg(instagram ? 'Imagem baixada. Publique pelo Instagram a partir da galeria.' : 'Imagem baixada.');
  }
  async function perfilPublico() {
    try { const d = await (await chamar('/configuracoes')).json(); return !!d.privacidade_perfil_publico; } catch (e) { return true; }
  }
  async function abrir(novo) {
    montar();
    estado = Object.assign({ formato: 'post', usarFoto: true, mostrarData: true, voltar: document.activeElement }, novo);
    const o = document.getElementById('shOverlay'), $ = id => document.getElementById(id);
    $('shTitulo').textContent = estado.titulo; $('shSub').textContent = estado.sub;
    $('shPrevia').className = 'sh-previa carregando'; $('shPrevia').textContent = 'Gerando a imagem…';
    $('shEdicao').hidden = true; $('shEditar').setAttribute('aria-expanded', 'false');
    $('shEditar').style.display = estado.tipo === 'audicao' ? '' : 'none';
    msg(''); o.classList.add('aberto'); $('shFechar').focus();
    const meu = estado;
    const [publico] = await Promise.all([perfilPublico(), estado.preparar()]);
    if (estado !== meu) return;
    estado.publico = publico;
    $('shAviso').hidden = publico; $('shThreads').disabled = !publico; $('shCopiar').disabled = !publico;
    if (estado.tipo === 'audicao') o.querySelector('[data-img="foto"]').disabled = !estado.imgFoto;
    if (estado.tipo === 'audicao' && !estado.imgFoto) estado.usarFoto = false;
    await atualizar();
  }

  window.DiscotecaCompartilhar = {
    recap(r) {   // r: resposta de /recap
      if (!r || r.silencioso) return;
      const nome = (r.nome_mes || '');
      abrir({
        tipo: 'recap', dados: r, formato: 'story', titulo: `Compartilhar ${nome}`, sub: 'O seu mês em discos.',
        alt: `Recap de ${nome} na Hilla`, nomeArquivo: `hilla-recap-${r.mes}.png`,
        texto: `Meu ${nome} em discos, na Hilla.`, link: 'https://hilla.com.br',
        async preparar() {
          this.capas = await Promise.all((r.mosaico || []).slice(0, 6).map(async m => ({ album: m.album, img: await carregarCapa(m.capa_url, m.artista, m.album) })));
        }
      });
    },
    audicao(a) {   // a: { id, artista, album, data, capa_url, foto }
      if (!a || !a.id) return;
      abrir({
        tipo: 'audicao', dados: a, titulo: 'Compartilhar audição', sub: 'Mostre o que está tocando agora.',
        alt: `${a.album} — ${a.artista}`, nomeArquivo: `hilla-audicao-${a.data || ''}.png`,
        texto: `Ouvindo ${a.album} — ${a.artista} na Hilla.`, link: `${API}/compartilhar/a/${a.id}`,
        async preparar() {
          const [f, c] = await Promise.all([carregarImagem(a.foto ? `${API}/audicoes/foto/${a.foto}.jpg` : null), carregarCapa(a.capa_url, a.artista, a.album)]);
          this.imgFoto = f; this.imgCapa = c;
        }
      });
    },
    async wishlist(itens, usuarioId) {   // itens: recomendações (já em ordem de prioridade)
      if (!Array.isArray(itens) || !itens.length) {   // lista ainda não carregada: busca agora
        try { const d = await (await chamar('/recomendacoes')).json(); itens = Array.isArray(d) ? d : []; } catch (e) { itens = []; }
      }
      if (!itens.filter(i => !i.comprado).length) { alert('Sua wishlist está vazia. Adicione discos para compartilhar.'); return; }
      const ordem = { S: 1, A: 2, B: 3, C: 4 };
      const lista = (itens || []).filter(i => !i.comprado).slice().sort((x, y) => (ordem[x.tier] || 9) - (ordem[y.tier] || 9));
      const nove = lista.slice(0, 9);
      abrir({
        tipo: 'wishlist', dados: { usuario: arroba(), discos: nove, total: lista.length },
        titulo: 'Compartilhar wishlist', sub: 'Os discos que ainda faltam na prateleira.', alt: 'Na mira da agulha — wishlist',
        nomeArquivo: 'hilla-wishlist.png', texto: 'Na mira da agulha: minha wishlist na Hilla.', link: `${API}/compartilhar/w/${usuarioId}`,
        async preparar() { [this.dados.usuario, this.capas] = await Promise.all([arrobaPerfil(usuarioId), Promise.all(nove.map(d => carregarCapa(d.capa_url, d.artista, d.album)))]); }
      });
    },
    aniversario(d) {   // d: { id, artista, album, ano, anos, capa_url }
      if (!d || !d.anos) return;
      abrir({
        tipo: 'aniversario', dados: d, formato: 'story', titulo: 'Compartilhar aniversário', sub: `${d.album} faz ${d.anos} ${d.anos === 1 ? 'ano' : 'anos'} hoje.`,
        alt: `${d.anos} anos de ${d.album} — ${d.artista}`, nomeArquivo: `hilla-${d.anos}-anos.png`,
        texto: `Hoje ${d.album} — ${d.artista} faz ${d.anos} ${d.anos === 1 ? 'ano' : 'anos'}. Está na minha prateleira.`, link: 'https://hilla.com.br',
        async preparar() { this.imgCapa = await carregarCapa(d.capa_url, d.artista, d.album); }
      });
    },
    async prateleira(usuarioId) {   // Minha prateleira: pôster com a coleção inteira e os mais ouvidos do mês
      const h = new Date(), mes = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}`;
      const hoje = `${mes}-${String(h.getDate()).padStart(2, '0')}`;
      abrir({
        tipo: 'prateleira', dados: { discos: [], ouvidos: [], mes: '', usuario: arroba() },
        titulo: 'Compartilhar prateleira', sub: 'Sua coleção num pôster.', alt: 'Minha prateleira',
        nomeArquivo: 'hilla-minha-prateleira.png', texto: 'Minha prateleira na Hilla.', link: `https://hilla.com.br/perfil-publico.html?id=${usuarioId}`,
        async preparar() {
          const [col, rec, user] = await Promise.all([
            chamar('/colecao').then(r => r.json()).catch(() => []),
            chamar(`/recap?mes=${mes}&hoje=${hoje}`).then(r => r.json()).catch(() => ({})),
            arrobaPerfil(usuarioId)]);
          const lista = Array.isArray(col) ? col : (col.colecao || col.discos || []);
          // mais ouvidos e mais recentes primeiro: se a parede não couber tudo, entram esses
          const ouv = (rec && rec.mosaico || []).filter(m => m.audicoes > 0);
          const chave = d => `${(d.artista || '').toLowerCase()}|${(d.album || '').toLowerCase()}`;
          const peso = new Map(ouv.map((m, i) => [chave(m), 1000 - i]));
          const discos = lista.map(d => ({ artista: d.artista, album: d.album, ano: d.ano_original || d.ano_lancamento || d.ano, capa_url: d.capa_url, data: d.data_adicao || '' }))
            .sort((a, b) => (peso.get(chave(b)) || 0) - (peso.get(chave(a)) || 0) || String(b.data).localeCompare(String(a.data)));
          const top = ouv[0] || discos[0] || null;
          this.dados = { discos, ouvidos: ouv, mes: (rec && rec.nome_mes) || '', usuario: user, top };
          this.imgCapa = top ? await carregarCapa(top.capa_url, top.artista, top.album) : null;
        }
      });
    },
    _desenhar: { desenharAudicao, desenharWishlist, desenharAniversario, desenharAudicaoNova, desenharWishlistNova, desenharAniversarioNovo, desenharRecapNovo, desenharPrateleira },   // usado nos testes
    _util: { carregarCapa, logoHilla, espacar, quebrar, cobrir, fontesProntas, contar }   // usado pela retrospectiva
  };
})();
