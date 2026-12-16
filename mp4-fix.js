// Hilla: reescreve um MP4 fragmentado (o que o MediaRecorder grava) como MP4 normal,
// com a duração certa no cabeçalho. Sem isso, celular e Instagram leem só os primeiros segundos.
// Se o arquivo já for normal, ou se algo der errado, devolve o original.
(function (raiz) {
  'use strict';

  function caixas(dv, ini, fim) {
    const out = [];
    let p = ini;
    while (p + 8 <= fim) {
      let tam = dv.getUint32(p), cab = 8;
      const tipo = String.fromCharCode(dv.getUint8(p + 4), dv.getUint8(p + 5), dv.getUint8(p + 6), dv.getUint8(p + 7));
      if (tam === 1) { tam = Number(dv.getBigUint64(p + 8)); cab = 16; }
      else if (tam === 0) tam = fim - p;
      if (tam < cab || p + tam > fim) break;
      out.push({ tipo, ini: p, fim: p + tam, dados: p + cab });
      p += tam;
    }
    return out;
  }
  const filho = (dv, cx, tipo) => caixas(dv, cx.dados, cx.fim).find(c => c.tipo === tipo);
  const filhos = (dv, cx, tipo) => caixas(dv, cx.dados, cx.fim).filter(c => c.tipo === tipo);

  function ler(buf) {
    const dv = new DataView(buf);
    const topo = caixas(dv, 0, buf.byteLength);
    const moov = topo.find(c => c.tipo === 'moov');
    if (!moov || !topo.some(c => c.tipo === 'moof')) return null;   // não é fragmentado
    const trex = {};
    const mvex = filho(dv, moov, 'mvex');
    if (mvex) for (const t of filhos(dv, mvex, 'trex')) {
      const d = t.dados + 4;
      trex[dv.getUint32(d)] = { dur: dv.getUint32(d + 8), tam: dv.getUint32(d + 12), flags: dv.getUint32(d + 16) };
    }
    const faixas = {};
    for (const trak of filhos(dv, moov, 'trak')) {
      const tkhd = filho(dv, trak, 'tkhd'), v = dv.getUint8(tkhd.dados);
      const id = dv.getUint32(tkhd.dados + (v ? 20 : 12));
      const mdia = filho(dv, trak, 'mdia'), mdhd = filho(dv, mdia, 'mdhd'), mv = dv.getUint8(mdhd.dados);
      const escala = dv.getUint32(mdhd.dados + (mv ? 20 : 12));
      const hdlr = filho(dv, mdia, 'hdlr');
      const tipo = String.fromCharCode(...new Uint8Array(buf, hdlr.dados + 8, 4));
      const minf = filho(dv, mdia, 'minf'), stbl = filho(dv, minf, 'stbl');
      faixas[id] = { id, trak, tkhd, mdhd, hdlr, minf, stbl, stsd: filho(dv, stbl, 'stsd'), escala, tipo, amostras: [], blocos: [], tempo: null };
    }
    for (const moof of topo.filter(c => c.tipo === 'moof')) {
      for (const traf of filhos(dv, moof, 'traf')) {
        const tfhd = filho(dv, traf, 'tfhd'), fl = dv.getUint32(tfhd.dados) & 0xffffff;
        let q = tfhd.dados + 4;
        const id = dv.getUint32(q); q += 4;
        const f = faixas[id], tx = trex[id] || { dur: 0, tam: 0, flags: 0 };
        if (!f) continue;
        let base = moof.ini, dDur = tx.dur, dTam = tx.tam, dFlags = tx.flags;
        if (fl & 1) { base = Number(dv.getBigUint64(q)); q += 8; }
        if (fl & 2) q += 4;
        if (fl & 8) { dDur = dv.getUint32(q); q += 4; }
        if (fl & 0x10) { dTam = dv.getUint32(q); q += 4; }
        if (fl & 0x20) { dFlags = dv.getUint32(q); q += 4; }
        const tfdt = filho(dv, traf, 'tfdt');
        if (tfdt) {
          const t0 = dv.getUint8(tfdt.dados) ? Number(dv.getBigUint64(tfdt.dados + 4)) : dv.getUint32(tfdt.dados + 4);
          if (f.tempo === null) f.tempo = t0;
          else if (t0 > f.tempo && f.amostras.length) { f.amostras[f.amostras.length - 1].dur += t0 - f.tempo; f.tempo = t0; }
        }
        if (f.tempo === null) f.tempo = 0;
        let pos = null;
        for (const trun of filhos(dv, traf, 'trun')) {
          const v = dv.getUint8(trun.dados), tf = dv.getUint32(trun.dados) & 0xffffff;
          let r = trun.dados + 4;
          const n = dv.getUint32(r); r += 4;
          if (tf & 1) { pos = base + dv.getInt32(r); r += 4; } else if (pos === null) pos = base;
          let primeira = null;
          if (tf & 4) { primeira = dv.getUint32(r); r += 4; }
          const bloco = { ini: pos, tam: 0, n };
          for (let i = 0; i < n; i++) {
            const a = { dur: dDur, tam: dTam, flags: dFlags, cto: 0 };
            if (tf & 0x100) { a.dur = dv.getUint32(r); r += 4; }
            if (tf & 0x200) { a.tam = dv.getUint32(r); r += 4; }
            if (tf & 0x400) { a.flags = dv.getUint32(r); r += 4; }
            else if (i === 0 && primeira !== null) a.flags = primeira;
            if (tf & 0x800) { a.cto = v ? dv.getInt32(r) : dv.getUint32(r); r += 4; }
            a.pos = pos; pos += a.tam; bloco.tam += a.tam; f.tempo += a.dur;
            f.amostras.push(a);
          }
          if (n) f.blocos.push(bloco);
        }
      }
    }
    const ftyp = topo.find(c => c.tipo === 'ftyp');
    return { dv, buf, faixas: Object.values(faixas).filter(f => f.amostras.length), ftyp };
  }

  // ---------- escrita ----------
  function Escritor() { this.partes = []; this.tam = 0; }
  Escritor.prototype.u8 = function (x) { const b = new Uint8Array(1); b[0] = x; this.add(b); };
  Escritor.prototype.u32 = function (x) { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, x >>> 0); this.add(b); };
  Escritor.prototype.i32 = function (x) { const b = new Uint8Array(4); new DataView(b.buffer).setInt32(0, x); this.add(b); };
  Escritor.prototype.add = function (b) { this.partes.push(b); this.tam += b.byteLength; };
  Escritor.prototype.bytes = function () { const o = new Uint8Array(this.tam); let p = 0; for (const b of this.partes) { o.set(b, p); p += b.byteLength; } return o; };

  function caixa(tipo, ...conteudo) {
    const w = new Escritor();
    let tam = 8; for (const c of conteudo) tam += c.byteLength;
    w.u32(tam); w.add(new TextEncoder().encode(tipo));
    for (const c of conteudo) w.add(c);
    return w.bytes();
  }
  function cheia(tipo, versao, flags, fn) {
    const w = new Escritor(); w.u32((versao << 24) | flags); fn(w); return caixa(tipo, w.bytes());
  }
  const copia = (buf, cx) => new Uint8Array(buf.slice(cx.ini, cx.fim));

  function stbl(f, deslocs) {
    const A = f.amostras;
    const stts = []; for (const a of A) { const u = stts[stts.length - 1]; if (u && u[1] === a.dur) u[0]++; else stts.push([1, a.dur]); }
    const temCto = A.some(a => a.cto !== 0), neg = A.some(a => a.cto < 0);
    const ctts = []; if (temCto) for (const a of A) { const u = ctts[ctts.length - 1]; if (u && u[1] === a.cto) u[0]++; else ctts.push([1, a.cto]); }
    const sync = A.map((a, i) => !(a.flags & 0x10000) ? i + 1 : 0).filter(Boolean);
    const stsc = []; f.blocos.forEach((b, i) => { const u = stsc[stsc.length - 1]; if (!u || u[1] !== b.n) stsc.push([i + 1, b.n]); });
    const partes = [
      copia(f.buf, f.stsd),
      cheia('stts', 0, 0, w => { w.u32(stts.length); for (const [n, d] of stts) { w.u32(n); w.u32(d); } }),
    ];
    if (temCto) partes.push(cheia('ctts', neg ? 1 : 0, 0, w => { w.u32(ctts.length); for (const [n, d] of ctts) { w.u32(n); w.i32(d); } }));
    if (f.tipo === 'vide' && sync.length < A.length) partes.push(cheia('stss', 0, 0, w => { w.u32(sync.length); for (const s of sync) w.u32(s); }));
    partes.push(cheia('stsc', 0, 0, w => { w.u32(stsc.length); for (const [c, n] of stsc) { w.u32(c); w.u32(n); w.u32(1); } }));
    partes.push(cheia('stsz', 0, 0, w => { w.u32(0); w.u32(A.length); for (const a of A) w.u32(a.tam); }));
    partes.push(cheia('stco', 0, 0, w => { w.u32(deslocs.length); for (const d of deslocs) w.u32(d); }));
    return caixa('stbl', ...partes);
  }

  function trak(f, deslocs, durFilme) {
    const dv = f.dv, buf = f.buf;
    const durMidia = f.amostras.reduce((s, a) => s + a.dur, 0);
    // tkhd versão 0 com a duração certa (na escala do filme: 1000)
    const tv = dv.getUint8(f.tkhd.dados), td = f.tkhd.dados;
    const tkhd = cheia('tkhd', 0, 3, w => {
      w.u32(0); w.u32(0); w.u32(f.id); w.u32(0); w.u32(durFilme);
      const resto = new Uint8Array(buf, td + (tv ? 36 : 24), 60); w.add(new Uint8Array(resto));
    });
    const mv = dv.getUint8(f.mdhd.dados), md = f.mdhd.dados;
    const lang = dv.getUint16(md + (mv ? 32 : 20));
    const mdhd = cheia('mdhd', 0, 0, w => { w.u32(0); w.u32(0); w.u32(f.escala); w.u32(durMidia); const b = new Uint8Array(4); new DataView(b.buffer).setUint16(0, lang); w.add(b); });
    const minfFilhos = caixas(dv, f.minf.dados, f.minf.fim).filter(c => c.tipo !== 'stbl').map(c => copia(buf, c));
    const minf = caixa('minf', ...minfFilhos, stbl(f, deslocs));
    const mdia = caixa('mdia', mdhd, copia(buf, f.hdlr), minf);
    return caixa('trak', tkhd, mdia);
  }

  function desfragmentar(entrada) {
    const buf = entrada instanceof ArrayBuffer ? entrada : entrada.buffer.slice(entrada.byteOffset, entrada.byteOffset + entrada.byteLength);
    const L = ler(buf);
    if (!L || !L.faixas.length) return null;
    const { dv, faixas } = L;
    for (const f of faixas) { f.dv = dv; f.buf = buf; }
    // ordem dos blocos como no arquivo (intercalado)
    const todos = [];
    for (const f of faixas) f.blocos.forEach((b, i) => todos.push({ f, b, i }));
    todos.sort((x, y) => x.b.ini - y.b.ini);
    const durFilme = Math.max(...faixas.map(f => Math.round(1000 * f.amostras.reduce((s, a) => s + a.dur, 0) / f.escala)));
    const ftyp = caixa('ftyp', new TextEncoder().encode('isom'), new Uint8Array([0, 0, 2, 0]), new TextEncoder().encode('isomiso2avc1mp41'));
    const montarMoov = deslocs => {
      const mvhd = cheia('mvhd', 0, 0, w => {
        w.u32(0); w.u32(0); w.u32(1000); w.u32(durFilme); w.u32(0x00010000);
        const b = new Uint8Array(72); const d = new DataView(b.buffer); d.setUint16(0, 0x0100);
        d.setUint32(12, 0x00010000); d.setUint32(28, 0x00010000); d.setUint32(44, 0x40000000); w.add(b);
        w.u32(Math.max(...faixas.map(f => f.id)) + 1);
      });
      return caixa('moov', mvhd, ...faixas.map(f => trak(f, deslocs.get(f), durFilme)));
    };
    // 1ª passada para saber o tamanho do moov (os deslocamentos não mudam o tamanho: stco tem 4 bytes cada)
    const vazio = new Map(faixas.map(f => [f, f.blocos.map(() => 0)]));
    const tamMoov = montarMoov(vazio).byteLength;
    const totalDados = todos.reduce((s, x) => s + x.b.tam, 0);
    let pos = ftyp.byteLength + tamMoov + 8;
    if (pos + totalDados > 0xffffffff) return null;
    const deslocs = new Map(faixas.map(f => [f, new Array(f.blocos.length)]));
    for (const x of todos) { deslocs.get(x.f)[x.i] = pos; pos += x.b.tam; }
    const moov = montarMoov(deslocs);
    const saida = new Uint8Array(ftyp.byteLength + moov.byteLength + 8 + totalDados);
    let p = 0;
    saida.set(ftyp, p); p += ftyp.byteLength;
    saida.set(moov, p); p += moov.byteLength;
    new DataView(saida.buffer).setUint32(p, 8 + totalDados); saida.set(new TextEncoder().encode('mdat'), p + 4); p += 8;
    const fonte = new Uint8Array(buf);
    for (const x of todos) { saida.set(fonte.subarray(x.b.ini, x.b.ini + x.b.tam), p); p += x.b.tam; }
    return saida;
  }

  async function corrigirBlob(blob) {
    try {
      const out = desfragmentar(await blob.arrayBuffer());
      return out ? new Blob([out], { type: 'video/mp4' }) : blob;
    } catch (e) { return blob; }
  }

  raiz.HillaMp4 = { desfragmentar, corrigirBlob };
})(typeof window !== 'undefined' ? window : globalThis);
