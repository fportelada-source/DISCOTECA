/* ================================================================
   EM TRANSPORTE — Hilla (v2.0, 01/01/2027)
   ================================================================
   Disco que a pessoa já comprou e ainda não chegou.
   - Wishlist: "Comprei" pergunta se já chegou ou se está a caminho.
     A caminho: formulário (formato, preço, entrega até, loja, edição).
   - Prateleira: seção compacta "Em transporte N" logo abaixo do título,
     só para a própria pessoa. Atrasado em laranja e primeiro.
     Ações no ⋯: Chegou, pôr na prateleira / Voltar pra wishlist / Editar.
     Recolher pela setinha (fica lembrado por conta).
   - Avisos (sino e push) abrem colecao.html?transporte=ID&acao=...
   Servidor: /transporte, /recomendacao/<id>/transporte,
             /transporte/<id> (PUT), /transporte/<id>/chegou, /transporte/<id>/voltar
   ================================================================ */
(function () {
  const ICO = {
    van: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 6h13v10H1zM14 10h5l3 3v3h-8z"/><circle cx="5" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
    lock: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="11" width="16" height="10"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    x: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    grade: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#F2F1EE" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',
    caminhao: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FF2F3D" stroke-width="1.8" aria-hidden="true"><path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>'
  };
  const caret = aberto => `<svg class="t5-car" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="${aberto ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/></svg>`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const pad = n => String(n).padStart(2, '0');
  const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const dm = iso => { const [a, m, d] = String(iso || '').split('-'); return d ? `${d}/${m}` : ''; };
  const api = (caminho, opcoes) => apiFetch(API_URL + caminho + (caminho.includes('?') ? '&' : '?') + 'hoje=' + hoje(), opcoes || {}).then(r => r.json().then(d => ({ ok: r.ok, d })));
  const avisar = t => (window.HillaNav && HillaNav.aviso ? HillaNav.aviso(t) : alert(t));
  const capa = url => url ? `<img src="${esc(url)}" alt="" loading="lazy">` : '<span class="t5-semcapa" aria-hidden="true"></span>';
  const precoTxt = v => (v == null || v === '') ? '' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function quando(it) {
    if (it.atrasado_dias) return `Atrasado ${it.atrasado_dias} ${it.atrasado_dias === 1 ? 'dia' : 'dias'}`;
    if (it.previsao === hoje()) return 'Chega hoje';
    return it.previsao ? `Chega até ${dm(it.previsao)}` : 'Sem data de entrega';
  }

  // ---------- Modal (Comprei / formulário / editar) ----------
  function fecharModal() { const o = document.querySelector('.tr-ov'); if (o) o.remove(); document.removeEventListener('keydown', escModal); }
  function escModal(e) { if (e.key === 'Escape') fecharModal(); }
  function abrirModal(topo, corpo, rodape) {
    fecharModal();
    const o = document.createElement('div');
    o.className = 'tr-ov';
    o.innerHTML = `<div class="tr-m" role="dialog" aria-modal="true" aria-label="${esc(topo.eb)}">
      <div class="tp">${capa(topo.capa)}<div><div class="eb">${esc(topo.eb)}</div><h3>${esc(topo.album)}</h3><p>${esc(topo.artista)}</p></div>
      <button type="button" class="x" aria-label="Fechar">${ICO.x}</button></div>
      <div class="bd">${corpo}</div><div class="rd">${rodape}</div></div>`;
    o.addEventListener('click', e => { if (e.target === o || e.target.closest('.x')) fecharModal(); });
    document.addEventListener('keydown', escModal);
    document.body.appendChild(o);
    return o;
  }

  function formulario(it, destacarData) {
    const f = it.formato || 'LP';
    const fmt = ['LP', 'CD', 'Fita', 'Outro'].map(n => {
      const on = (n === 'Fita' ? f === 'Cassete' || f === 'Fita' : f === n);
      return `<button type="button" data-f="${n}" class="${on ? 'on' : ''}" aria-pressed="${on}">${n}</button>`;
    }).join('');
    return `<div class="tr-f">
      <div class="full"><label>Formato</label><div class="tr-seg" role="group" aria-label="Formato">${fmt}</div></div>
      <div><label for="trPreco">Preço pago</label><input id="trPreco" inputmode="decimal" placeholder="R$ 0,00" value="${it.preco != null ? esc(precoTxt(it.preco)) : ''}"></div>
      <div${destacarData ? ' class="tr-destaque"' : ''}><label for="trData">Entrega até</label><input id="trData" type="date" lang="pt-BR" value="${esc(it.previsao || '')}"></div>
      <div class="full"><label for="trLoja">Loja</label><input id="trLoja" maxlength="120" placeholder="Onde você comprou" value="${esc(it.loja || '')}"></div>
      <div class="full"><label for="trEdicao">Edição (opcional)</label><input id="trEdicao" maxlength="160" placeholder="Ex.: vinil vermelho, 180 g, prensagem 2016" value="${esc(it.edicao || '')}"></div>
    </div>
    <div class="tr-nota">Quando chegar, é só tocar em Chegou: o disco entra na prateleira com esses dados e a data de chegada. Se a compra der errado, Voltar pra wishlist apaga os dados da compra.</div>`;
  }
  function lerFormulario(o) {
    const on = o.querySelector('.tr-seg .on');
    return { formato: on ? on.dataset.f : 'LP', preco: o.querySelector('#trPreco').value.trim(), previsao: o.querySelector('#trData').value,
             loja: o.querySelector('#trLoja').value.trim(), edicao: o.querySelector('#trEdicao').value.trim() };
  }
  function ligarSegmento(o) {
    o.querySelectorAll('.tr-seg button').forEach(b => b.addEventListener('click', () => {
      o.querySelectorAll('.tr-seg button').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
    }));
  }

  // Wishlist: "Comprei" -> já chegou ou está a caminho?
  function comprei(it, aoChegou, aoTransporte) {
    const topo = { eb: 'COMPREI', album: it.album, artista: it.artista, capa: it.capa_url };
    const corpo = `<div class="tr-op" role="radiogroup" aria-label="O disco já chegou?">
      <button type="button" role="radio" aria-checked="false" data-op="chegou">${ICO.grade}<b>Já chegou</b><p>Vai direto pra prateleira, com a data de hoje.</p></button>
      <button type="button" role="radio" aria-checked="true" class="on" data-op="caminho">${ICO.caminhao}<b>Está a caminho</b><p>Fica em Em transporte até chegar. Sai da wishlist pública.</p></button>
    </div>`;
    const o = abrirModal(topo, corpo, '<button type="button" data-a="cancelar">Cancelar</button><button type="button" class="s" data-a="continuar">Continuar</button>');
    o.querySelectorAll('.tr-op button').forEach(b => b.addEventListener('click', () => {
      o.querySelectorAll('.tr-op button').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); });
      b.classList.add('on'); b.setAttribute('aria-checked', 'true');
    }));
    o.querySelector('[data-a="cancelar"]').onclick = fecharModal;
    o.querySelector('[data-a="continuar"]').onclick = () => {
      const op = o.querySelector('.tr-op .on').dataset.op;
      if (op === 'chegou') { fecharModal(); aoChegou(); return; }
      const f = abrirModal({ eb: 'EM TRANSPORTE', album: it.album, artista: it.artista, capa: it.capa_url }, formulario({}),
        '<button type="button" data-a="voltar">Voltar</button><button type="button" class="s" data-a="salvar">Salvar em transporte</button>');
      ligarSegmento(f);
      f.querySelector('[data-a="voltar"]').onclick = () => comprei(it, aoChegou, aoTransporte);
      f.querySelector('[data-a="salvar"]').onclick = async e => {
        e.target.disabled = true;
        const r = await api(`/recomendacao/${it.id}/transporte`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lerFormulario(f)) }).catch(() => null);
        if (r && r.ok) { fecharModal(); avisar(`${it.album} está em transporte`); aoTransporte && aoTransporte(); }
        else { e.target.disabled = false; avisar((r && r.d && r.d.erro) || 'Erro de conexão.'); }
      };
    };
  }

  function editar(it, destacarData) {
    const o = abrirModal({ eb: 'EM TRANSPORTE', album: it.album, artista: it.artista, capa: it.capa_url }, formulario(it, destacarData),
      '<button type="button" data-a="cancelar">Cancelar</button><button type="button" class="s" data-a="salvar">Salvar</button>');
    ligarSegmento(o);
    if (destacarData) setTimeout(() => { const d = o.querySelector('#trData'); d && d.focus(); }, 50);
    o.querySelector('[data-a="cancelar"]').onclick = fecharModal;
    o.querySelector('[data-a="salvar"]').onclick = async e => {
      e.target.disabled = true;
      const r = await api(`/transporte/${it.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lerFormulario(o)) }).catch(() => null);
      if (r && r.ok) { fecharModal(); avisar('Salvo'); carregar(); }
      else { e.target.disabled = false; avisar((r && r.d && r.d.erro) || 'Erro de conexão.'); }
    };
  }

  async function chegou(it) {
    const r = await api(`/transporte/${it.id}/chegou`, { method: 'POST' }).catch(() => null);
    if (r && r.ok) {
      avisar(`${it.album} chegou e foi para a prateleira`);
      carregar();
      if (/colecao\.html/.test(location.pathname) && typeof window.carregarDados === 'function') window.carregarDados();   // o disco aparece na prateleira
    } else avisar((r && r.d && r.d.erro) || 'Erro de conexão.');
  }
  async function voltar(it) {
    const r = await api(`/transporte/${it.id}/voltar`, { method: 'POST' }).catch(() => null);
    if (r && r.ok) { avisar(`${it.album} voltou pra wishlist`); carregar(); }
    else avisar((r && r.d && r.d.erro) || 'Erro de conexão.');
  }

  // ---------- Seção da prateleira ----------
  let itens = [];
  const chaveRecolhido = () => 'hilla_transporte_fechado_' + (localStorage.getItem('discoteca_user_id') || '');
  const recolhido = () => localStorage.getItem(chaveRecolhido()) === '1';

  function fecharMenus() { document.querySelectorAll('.t5-menu').forEach(m => m.remove()); document.querySelectorAll('.t5-dots[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false')); }
  function abrirMenu(btn, it) {
    const ja = btn.parentElement.querySelector('.t5-menu');
    fecharMenus();
    if (ja) return;
    const m = document.createElement('div');
    m.className = 't5-menu'; m.setAttribute('role', 'menu');
    m.innerHTML = '<button type="button" role="menuitem" class="s" data-a="chegou">Chegou, pôr na prateleira</button><button type="button" role="menuitem" data-a="voltar">Voltar pra wishlist</button><button type="button" role="menuitem" data-a="editar">Editar</button>';
    m.addEventListener('click', e => {
      const a = e.target.closest('button'); if (!a) return;
      fecharMenus();
      if (a.dataset.a === 'chegou') chegou(it);
      else if (a.dataset.a === 'voltar') voltar(it);
      else editar(it);
    });
    btn.parentElement.appendChild(m);
    btn.setAttribute('aria-expanded', 'true');
    m.querySelector('button').focus();
  }
  document.addEventListener('click', e => { if (!e.target.closest('.t5-menu') && !e.target.closest('.t5-dots')) fecharMenus(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharMenus(); });

  function render() {
    const alvo = document.querySelector('.col-hero');
    let s = document.getElementById('emTransporte');
    if (!alvo) return;
    if (!itens.length) { if (s) s.remove(); return; }
    if (!s) { s = document.createElement('section'); s.id = 'emTransporte'; s.setAttribute('aria-label', 'Em transporte'); alvo.after(s); }
    const fechado = recolhido();
    s.className = 't5' + (fechado ? ' t5-fech' : '');
    const visiveisCel = 3;
    s.innerHTML = `<div class="t5-hd"><button type="button" class="t5-bar" aria-expanded="${!fechado}" aria-controls="t5Lista" aria-label="${fechado ? 'Mostrar' : 'Recolher'} Em transporte">
        <span class="t5-t">${ICO.van}Em transporte <b>${itens.length}</b></span>${caret(!fechado)}</button>
        <span class="t5-so" title="Só você vê">${ICO.lock}<span>Só você vê</span></span></div>
      <div class="t5-l" id="t5Lista">${itens.map((it, i) => `<div class="t5-it${i >= visiveisCel ? ' t5-x' : ''}${i >= 4 ? ' t5-xd' : ''}" data-tid="${it.id}">
        ${capa(it.capa_url)}<div class="tx"><div class="al">${esc(it.album)}</div><div class="ar">${esc(it.artista)}</div><div class="dt${it.atrasado_dias ? ' atr' : ''}">${quando(it)}</div></div>
        <button type="button" class="t5-dots" aria-label="Opções de ${esc(it.album)}" aria-haspopup="menu" aria-expanded="false">⋯</button></div>`).join('')}</div>
      ${itens.length > 4 ? `<button type="button" class="t5-mais t5-mais-d">Ver mais ${itens.length - 4}</button>` : ''}
      ${itens.length > visiveisCel ? `<button type="button" class="t5-mais t5-mais-m">Ver mais ${itens.length - visiveisCel}</button>` : ''}`;
    s.querySelector('.t5-bar').onclick = () => { localStorage.setItem(chaveRecolhido(), recolhido() ? '0' : '1'); render(); };
    s.querySelectorAll('.t5-dots').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      const it = itens.find(x => String(x.id) === b.closest('.t5-it').dataset.tid);
      if (it) abrirMenu(b, it);
    }));
    s.querySelectorAll('.t5-mais').forEach(b => b.onclick = () => { s.classList.add('t5-tudo'); });
  }

  async function carregar() {
    if (!document.querySelector('.col-hero') || typeof apiFetch !== 'function' || !localStorage.getItem('discoteca_session_token')) return;
    const r = await api('/transporte').catch(() => null);
    if (!r || !r.ok) return;
    itens = r.d.itens || [];
    render();
    // veio de um aviso: colecao.html?transporte=ID&acao=chegou|ainda_nao
    const p = new URLSearchParams(location.search), tid = p.get('transporte');
    if (tid) {
      history.replaceState(null, '', location.pathname);
      const it = itens.find(x => String(x.id) === tid);
      if (!it) return;
      const acao = p.get('acao');
      if (acao === 'chegou') chegou(it);
      else if (acao === 'ainda_nao') editar(it, true);
      else { const el = document.querySelector(`[data-tid="${tid}"]`); if (el) { el.classList.add('t5-luz'); el.scrollIntoView({ block: 'center' }); } }
    }
  }

  window.HillaTransporte = { comprei, editar, chegou, carregar };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', carregar); else carregar();
})();
