// Service Worker da Hilla — Fase 1 do PWA (app instalável).
//
// O que isso faz: guarda uma cópia do "esqueleto" do site (páginas,
// CSS, ícones) no dispositivo, pra abrir mais rápido e não ficar em
// branco numa queda de internet rápida.
//
// O que isso NUNCA faz: cachear resposta da API (prateleira, wishlist,
// preço, login). Esses dados são dinâmicos, dependem de quem está
// logado, e sempre precisam vir frescos do servidor. Cachear isso por
// engano seria mostrar dado velho ou, pior, de outra pessoa.
//
// BUG REAL JÁ ACONTECIDO E CORRIGIDO AQUI: a versão anterior deste
// arquivo tratava TUDO (incluindo as páginas .html) como "cache
// primeiro, rede depois" — isso significa que, uma vez que uma página
// entrava no cache, ela NUNCA MAIS era atualizada sozinha, mesmo que
// o arquivo no servidor mudasse (e mesmo com Ctrl+Shift+R, porque
// isso ignora o cache do NAVEGADOR, mas não o cache do SERVICE
// WORKER, que é outra camada). Página HTML muda com frequência
// durante desenvolvimento ativo — precisa ser "rede primeiro, cache
// só se a rede falhar de verdade" (offline). Só ícone/manifest, que
// quase nunca mudam, continuam cache-primeiro.
//
// CACHE_NAME tem número de versão — se algum dia mudar o que entra
// no "esqueleto" (nova página, etc.), sobe esse número, igual já
// fazemos com style.css?v=N.
const CACHE_NAME = 'discoteca-shell-v25';

const PAGINAS_HTML = [
  './index.html',
  './wishlist.html',
  './colecao.html',
  './estatisticas.html',
  './radar-musical.html',
  './audicoes.html',
  './importar.html',
  './perfil.html',
  './perfil-publico.html',
  './amigos.html',
  './seguidores.html',
  './aniversario.html',
  './academy.html'
];

const ARQUIVOS_ESTATICOS = [
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png',
  './apple-touch-icon.png',
  './favicon.ico',
  './favicon-32.png',
  './favicon-16.png',
  './simbolo.svg',
  './simbolo-mini.svg'
];

self.addEventListener('install', (evento) => {
  // NÃO usa cache.addAll() — é tudo-ou-nada: um único arquivo com 404
  // (aconteceu de verdade: os ícones do PWA nunca tinham sido gerados)
  // derruba a instalação INTEIRA do Service Worker, deixando a wishlist
  // e a prateleira sem carregar mesmo depois de reinstalar o app. Cada
  // arquivo agora é tentado individualmente — um que falhar não afeta
  // os outros nem impede a instalação de completar.
  evento.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        [...PAGINAS_HTML, ...ARQUIVOS_ESTATICOS].map((url) =>
          cache.add(url).catch((erro) => {
            console.warn('[sw.js] Não consegui cachear (ignorado, não derruba o resto):', url, erro);
          })
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
  // Limpa cache de versões antigas do próprio service worker — é
  // isso que resolve o problema de página velha travada: subir o
  // CACHE_NAME já invalida tudo que tinha sido guardado antes.
  evento.waitUntil(
    caches.keys().then((nomes) =>
      Promise.all(
        nomes
          .filter((nome) => nome.startsWith('discoteca-shell-') && nome !== CACHE_NAME)
          .map((nome) => caches.delete(nome))
      )
    )
  );
  self.clients.claim();
});

function ehPaginaHtml(request) {
  // "navigate" cobre digitar a URL / clicar em link / recarregar.
  // Também cobre qualquer .html explícito, e o CSS (que já tem seu
  // próprio cache-busting via ?v=N, então tratar como rede-primeiro
  // aqui também não tem custo real — só reforça que não fica preso).
  if (request.mode === 'navigate') return true;
  const url = new URL(request.url);
  // .js também: o app instalado ficava com o compartilhar.js antigo
  return url.pathname.endsWith('.html') || url.pathname.endsWith('.css') || url.pathname.endsWith('.js');
}

self.addEventListener('fetch', (evento) => {
  const url = new URL(evento.request.url);

  // Regra mais importante deste arquivo: qualquer coisa que não seja
  // do MESMO domínio do site (ou seja, qualquer chamada pra API no
  // PythonAnywhere) passa direto pro servidor, sem cache nenhum aqui.
  if (url.origin !== self.location.origin) {
    return;
  }

  // Só intercepta GET — POST/PUT/DELETE (login, salvar, editar, etc.)
  // sempre vão direto pro servidor, nunca fazem sentido em cache.
  if (evento.request.method !== 'GET') {
    return;
  }

  if (ehPaginaHtml(evento.request)) {
    // REDE PRIMEIRO: tenta buscar a versão atual; só cai pro cache
    // se a rede genuinamente falhar (offline de verdade).
    evento.respondWith(
      // cache: 'no-cache' = sempre pergunta ao servidor se mudou (não usa a cópia de 10 min do navegador)
      fetch(evento.request, { cache: 'no-cache' })
        .then((respostaRede) => {
          if (respostaRede && respostaRede.status === 200) {
            const copia = respostaRede.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(evento.request, copia));
          }
          return respostaRede;
        })
        .catch(() => caches.match(evento.request).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  // Ícone, manifest — muda raríssimas vezes, cache primeiro é seguro
  // e deixa mais rápido.
  evento.respondWith(
    caches.match(evento.request).then((respostaCache) => {
      if (respostaCache) return respostaCache;
      return fetch(evento.request).then((respostaRede) => {
        if (respostaRede && respostaRede.status === 200) {
          const copia = respostaRede.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(evento.request, copia));
        }
        return respostaRede;
      });
    })
  );
});


// ===== Notificações push (Seu mês, lançamentos, conquistas...) =====
// O servidor manda {titulo, texto, url, tag} e, no Em transporte, acoes:
// [{action, title, url}] (Chegou / Ainda não). Tocar abre a tela certa.
self.addEventListener('push', (evento) => {
  let d = {};
  try { d = evento.data ? evento.data.json() : {}; } catch (e) { d = { texto: evento.data && evento.data.text() }; }
  evento.waitUntil(self.registration.showNotification(d.titulo || 'Hilla', {
    body: d.texto || '',
    icon: './icon-192.png',
    badge: './favicon-32.png',
    tag: d.tag || 'hilla',
    actions: Array.isArray(d.acoes) ? d.acoes.slice(0, 2).map(a => ({ action: a.action, title: a.title })) : [],
    data: { url: d.url || './index.html', acoes: Array.isArray(d.acoes) ? d.acoes : [] }
  }));
});

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  const dados = evento.notification.data || {};
  const acao = evento.action && (dados.acoes || []).find(a => a.action === evento.action);
  const alvo = (acao && acao.url) || dados.url || './index.html';
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      for (const j of janelas) {
        if (new URL(j.url).origin === self.location.origin && 'focus' in j) {
          if (new URL(alvo, self.location.href).origin === self.location.origin) j.navigate(alvo);
          else self.clients.openWindow(alvo);   // link externo (ex.: Spotify)
          return j.focus();
        }
      }
      return self.clients.openWindow(alvo);
    })
  );
});
