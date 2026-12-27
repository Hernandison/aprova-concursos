# Aprova — banco de questões e simulados

Portal estático (HTML, CSS e JavaScript puro, sem build) com banco de questões comentadas, simulados no formato da banca, caderno de erros, anotações e acompanhamento de evolução por cadastro.

Concursos atuais: **ANPD** (Cebraspe, 4 cargos) e **BNB** (FGV, 7 cargos), com 572 questões inéditas e 8 cadernos de provas anteriores do BNB com gabarito definitivo.

## Arquivos
- `data/anpd.js`, `data/bnb.js`: conhecimentos básicos e dados do concurso
- `data/anpd-especificos.js`, `data/bnb-especificos.js`: cargos e conhecimentos específicos
- `data/porques-bnb.js`: por que cada alternativa errada está errada (A a E, vazio na correta)
- `data/provas-bnb.js`: gabaritos oficiais das provas anteriores (os cadernos abrem no PDF original)
- `data/bancas.js`: bancas e regra de pontuação
- `assets/sistema.css`: sistema visual (cores, letras, espaços e componentes)
- `assets/marca.js`: símbolo, ícones e emblemas dos concursos
- `assets/app.js`: telas
- `guia.html`: catálogo visual, com logos e todos os componentes

## Publicar no GitHub Pages
1. Envie todos os arquivos para a raiz do repositório (branch `main`).
2. Em **Settings → Pages**, escolha *Deploy from a branch*, branch `main`, pasta `/ (root)`.
3. O endereço será `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

Ao alterar arquivos, troque o número `?v=4` no `index.html` para todos receberem a versão nova na hora.

## Adicionar um concurso
1. Copie `data/bnb.js` (múltipla escolha) ou `data/anpd.js` (certo/errado) para `data/novo.js`.
2. Troque `id`, `sigla`, `nome`, `cargo`, `banca`, `disciplinas` e as questões.
3. Inclua `<script src="data/novo.js"></script>` no `index.html`, junto dos outros.

Campos da questão: `e` enunciado · `a` alternativas (só múltipla escolha) · `g` gabarito (`"C"`/`"E"` ou índice 0–4) · `t` tópico · `ref` legislação · `c` explicação · `m` macete · `fonte` (ex.: `"Cesgranrio 2024 · Analista Bancário"`; sem ele aparece “Inédita”).

**Sempre acrescente questões no fim da lista da disciplina**: o progresso dos usuários é guardado pela posição.

## Adicionar um cargo
Em `*-especificos.js`, inclua o cargo em `cargos`, com a lista de disciplinas em `disc`. Disciplina específica leva `p: 2`.

## Adicionar uma prova anterior
Copie um bloco de `data/provas-bnb.js`. `gab` tem uma letra por questão (`X` = anulada) e `ini` é o número da primeira questão. Pelo site, cada pessoa também pode cadastrar provas em *Provas*.

## Emblema do concurso
No arquivo do concurso, `cor` (ex.: `"#0a6672"`) e `icone` (nome de um ícone do `guia.html`) definem o emblema. Sem eles, usa-se o padrão. Não use logotipos oficiais.

## Adicionar uma banca
Inclua um bloco em `data/bancas.js` com `id`, `nome`, `formato` (`"ce"` ou `"me"`), `penalidade` (pontos descontados por erro) e `estilo`.

## Reportar erro
O botão “Reportar” abre uma issue no repositório definido em `assets/core.js` (`repo`).

## Comentários
Cada questão respondida tem comentários. Há dois tipos:
- **neste aparelho**: ficam no navegador, visíveis aos cadastros daquele aparelho;
- **públicos**: são issues abertas neste repositório com o título `Comentário [código da questão]`. O site lê essas issues e mostra a todos. Para ocultar um comentário, feche a issue.

## Cadastros e dados
Cada cadastro pode ter vários cargos, de concursos diferentes, com um simulado em andamento por cargo.

Cada cadastro guarda respostas, anotações, favoritas e simulados no navegador (localStorage). Não há servidor: para trocar de aparelho, use *seu nome, no topo → Baixar backup*. Login com sincronização entre aparelhos exige um backend (por exemplo Django, Supabase ou Firebase).

## Sobre o conteúdo
As questões são inéditas, escritas com IA no estilo de cada banca a partir dos editais e da legislação, e ainda sem revisão de professor. Provas oficiais anteriores estão nos links de cada concurso.
