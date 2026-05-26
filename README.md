# CS2 Bounty Web

Sistema competitivo de sorteio com roleta para partidas MIX/PUG de Counter-Strike 2.

Projetado para campeonatos presenciais, arenas LAN, streamings ao vivo e eventos de CS2.

---

## Funcionalidades

### Roleta de Sorteio

- Roleta visual animada com giro real (2.6s) ou sorteio instantâneo
- Segurança criptografica usando `crypto.getRandomValues`
- Sorteio alternado: jogadores sao distribu�dos entre Time 1 e Time 2
- Pool dinamico: jogadores podem ser adicionados ou removidos a qualquer momento
- Bloqueio de jogadores (locked) impede participacao no sorteio
- Reset de rodada sem perder dados

### Fluxo de Rodadas

```
Rodada 1: Todos os players entram no pool -> sorteio -> TIME 1 / TIME 2 / FILA

Fim da rodada:
- Time vencedor permanece ativo para a proxima rodada
- Time derrotado vai para a fila

Nova rodada:
- Vencedor + fila -> novo sorteio

O ciclo repete indefinidamente
```

### Painel Destino Atual

- Exibe as bolinhas (ProgressDots) de cada time e da fila
- Nomes dos times em branco, cores das bolinhas customizaveis
- Nomes dos times aparecem acima do card, alinhados a esquerda

### Painel Ordem do Sorteio

- Visualizacao da ordem dos sorteios por time
- Badges coloridas com cores customizadas
- Nomes dos times e jogadores em branco

### Ranking e Pontuacao

- Sistema de moedas configuravel pelo admin
- Eventos pontuaveis: vitoria, derrota, kill de faca, morte por faca, kill de Zeus, morte por Zeus, ACE clutch, morrer para ACE
- Bounty Rank com ranking ordenado por moedas
- Botao para finalizar/reabrir torneio
- Destaque do campeao quando torneio esta finalizado

### Estatisticas

- Tabela de scoreboard completa com todas as stats
- Filtro para mostrar todos os players ou apenas os em partida
- Estatisticas individuais: moedas, vitorias, derrotas, faca, zeus, ACE

### Historico e Rodadas

- Historico de acoes em tempo real
- Registro detalhado de cada rodada jogada
- Times, vencedor, perdedor e timestamp

### Configuracoes (Admin)

- Popup de administracao com edicao de:
  - Nome do torneio
  - Nomes dos times
  - Descricao do torneio
  - Banner 16:9 (URL de imagem)
  - Valores de pontuacao de cada evento
  - Cores dos times (para Destino atual e Ordem do sorteio)
- Tamanho do time: 5v5, 3v3 ou 2v2

### Jogadores

- Cadastro com nome e buy-in
- Sistema anti-duplicacao (nomes repetidos sao bloqueados)
- Travar/destravar jogadores
- Remover jogadores
- Destravamento inteligente: volta para o time original, fila ou roleta

### Persistencia

- Todo o estado e salvo automaticamente no `localStorage`
- Debounce de 500ms para evitar escritas excessivas
- Nada e perdido ao atualizar a pagina
- Export/import de backup em JSON

---

## Tecnologias

- React 18
- Vite
- TailwindCSS
- Framer Motion
- Lucide React
- Electron (desktop wrapper)

---

## Instalacao

```bash
# Clonar
git clone https://github.com/LucianFernando/cs2-bounty-web.git
cd cs2-bounty-web

# Instalar dependencias
npm install

# Rodar em desenvolvimento
npm run dev

# Build de producao
npm run build
```

Acesse: `http://localhost:5173`

---

## Estrutura

```
src/
  App.jsx          -- Aplicacao completa (componentes, logica, UI)
  main.jsx         -- Ponto de entrada React
  ErrorBoundary.jsx -- Tratamento de erros
  index.css        -- Estilos globais
electron/
  main.cjs         -- Wrapper Electron para desktop
```

---

## Recursos Visuais

- Animacoes fluidas com Framer Motion
- Roleta SVG com segmentos dinamicos
- Estilo competitivo inspirado em BLAST/Faceit
- Efeitos glow e gradientes neon
- Layout responsivo (mobile/desktop)
- Cores customizaveis para times e fila
