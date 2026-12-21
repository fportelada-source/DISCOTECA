# Hilla

Site do Hilla (hilla.com.br): a prateleira de discos de quem coleciona vinil, CD e fita.

## Onde fica cada coisa

| Parte | Onde está | Como vai ao ar |
|---|---|---|
| Site (este repositório) | GitHub Pages, branch `main`, domínio no arquivo `CNAME` | Todo push na `main` publica em poucos minutos |
| Servidor (API, `app.py`) | PythonAnywhere (`fportelada.pythonanywhere.com`) | O gerente sobe o arquivo inteiro pela aba Files e clica em Reload na aba Web |
| Banco de dados | SQLite no PythonAnywhere | Nunca é mexido daqui. Consulta só de leitura (`sqlite3 -readonly`), feita pelo gerente |

As chaves e senhas ficam só na configuração do PythonAnywhere. Nunca entram neste repositório, que é público.

## Arquivos principais

- `index.html`: entrada e login.
- `colecao.html`, `wishlist.html`, `audicoes.html`, `estatisticas.html`: as telas do app.
- `perfil.html`, `perfil-publico.html`, `amigos.html`, `seguidores.html`: perfil e amigos.
- `academy*.html` e `academy-*.js`: os cursos do Academy.
- `guias/`: os guias (páginas para o Google).
- `style.css`: estilo de todo o site. `fonts/` e `fonts.css`: fontes servidas pelo próprio site.
- `sw.js`: o service worker (app instalado). Página, CSS e JS vêm sempre da rede primeiro.
- `novidades.html`: o histórico de versões que o usuário vê.
- `googlebf87b65aae74a7d6.html`: verificação do Google Search Console. Não apagar.

## Como uma mudança chega ao ar

1. Mockup primeiro, aprovado pelo gerente.
2. Código e teste local (API de teste com banco de demonstração).
3. Toda mudança que o usuário vê ganha uma entrada com data em `novidades.html`.
4. Push na `main`.
5. Se mudou o `app.py`: o arquivo inteiro vai para o gerente subir no PythonAnywhere.

## Branches

- `main`: o site no ar.
- `identidade-2027`: a identidade nova. Entra na `main` sozinha à 00h de 1º/1/2027, só se existir o arquivo `APROVADO-VIRADA.txt` na raiz dela.
