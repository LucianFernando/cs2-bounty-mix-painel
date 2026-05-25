# CS2 Bounty Web

## 🇧🇷 Português

### Sobre o projeto

O **CS2 Bounty Web** é um sistema competitivo de sorteio automático para partidas MIX/PUG de Counter-Strike 2, focado em:

- sorteio inteligente de times
- roleta visual em tempo real
- sistema de ranking
- pontuação bounty
- histórico de rodadas
- HUD externa para OBS
- gerenciamento de estatísticas
- controle competitivo de campeonatos

O sistema foi desenvolvido para funcionar em:

- campeonatos presenciais
- mix competitivos
- arenas LAN
- streamings ao vivo
- eventos de CS2
- plataformas bounty/custom

---

# Principais funcionalidades

## 🎯 Sistema de Roleta Inteligente

A aplicação utiliza uma lógica dinâmica de resorteio:

### Primeira rodada

- Todos os players cadastrados entram no sorteio.
- O sistema sorteia:
  - TEAM 1
  - TEAM 2
  - FILA

---

### Rodadas seguintes

Após finalizar uma partida:

- O time vencedor permanece ativo.
- O time derrotado vai para a fila.
- O novo sorteio é feito usando:
  - Time vencedor
  - Players da fila

O sistema então:

- desmonta os times antigos
- resorteia todos novamente
- cria novos times automaticamente

Isso mantém:

- equilíbrio competitivo
- rotatividade
- diversidade de confrontos
- dinâmica de MIX real

---

# 🏆 Sistema de Ranking

Cada player possui:

- moedas
- vitórias
- derrotas
- kills especiais
- estatísticas individuais
- histórico de pontuação

---

## Eventos configuráveis

O admin pode alterar a pontuação de:


| Evento      | Descrição       |
| ----------- | --------------- |
| Win         | Vitória         |
| Loss        | Derrota         |
| Knife Kill  | Kill de faca    |
| Knife Death | Morte por faca  |
| Zeus Kill   | Kill de Zeus    |
| Zeus Death  | Morte por Zeus  |
| ACE         | Fazer ACE       |
| ACE Victim  | Morrer para ACE |


---

# 📊 Estatísticas Avançadas

A aplicação possui:

## Modo:

- Mostrar todos os players
- Mostrar apenas players em partida

---

## Controle individual:

Cada player possui:

- moedas
- vitórias
- derrotas
- faca
- zeus
- ACE
- ajustes manuais

---

# 🧠 Sistema Anti-Duplicação

O sistema bloqueia:

- nomes repetidos
- números repetidos
- players duplicados

Isso evita:

- fraude
- duplicidade
- inconsistência no ranking

---

# 📜 Histórico de Rodadas

Cada rodada salva automaticamente:

- times sorteados
- fila da rodada
- vencedor
- perdedor
- pontuação aplicada
- players participantes

---

# 👑 Sistema de Campeão

A aplicação possui:

## Box de Campeão Atual

Mostra:

- líder do ranking
- moedas
- vitórias
- derrotas

---

## Popup do Campeão

Exibe:

- nick do vencedor
- pontuação total
- pontuação detalhada por evento
- estatísticas completas

---

# 🎥 HUD Externa para OBS

O sistema possui:

- HUD transparente
- atualização em tempo real
- overlay para stream
- ranking ao vivo
- sincronização via API local (`/api/hud`) para o OBS não depender da mesma aba do Chrome

---

## Como usar no OBS (recomendado)

1. Inicie o app com `npm run dev` (ou `npm run preview` após o build).
2. No painel principal, clique em **Copiar link OBS**.
3. No OBS, adicione uma **Fonte de Navegador** com a URL:

```txt
http://localhost:5173/?hud=1

```

4. Mantenha o painel principal aberto em qualquer aba do navegador (pode ficar em segundo plano ou minimizado).
5. O ranking no OBS atualiza sozinho a cada ~1,5s via API local.

### Transparência (overlay)

Na **Fonte de Navegador** do OBS:

| Campo | Valor sugerido |
|-------|----------------|
| Largura | `1920` |
| Altura | `120` |
| Fundo personalizado | **Ativado** (checkbox de transparência) |

CSS customizado (opcional, se ainda aparecer fundo preto):

```css
body { background-color: rgba(0,0,0,0) !important; }
html, #root { background: transparent !important; }
```

A página `?hud=1` deixa o fundo da cena **100% transparente**; só a barra do ranking fica visível.

> O OBS usa um navegador separado: `localStorage` entre Chrome e OBS não é compartilhado. Por isso o link `?hud=1` consulta a API `/api/hud`.

---

# ▲ Deploy na Vercel + OBS ao vivo

Na Vercel o site é estático: a API `/api/hud` do `npm run dev` **não existe** em produção. Para o OBS atualizar na URL publicada (ex.: `https://seu-app.vercel.app/?hud=1`), configure **Upstash Redis** (grátis):

1. [Vercel Dashboard](https://vercel.com) → seu projeto → **Storage** → **Create Database** → **Upstash Redis**
2. **Connect** ao projeto (cria `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` automaticamente)
3. **Redeploy** o projeto
4. Painel principal: `https://seu-app.vercel.app` (atualiza o ranking)
5. OBS Browser Source: `https://seu-app.vercel.app/?hud=1` (lê o ranking a cada ~1,5s)

### URLs de exemplo

| Uso | URL |
|-----|-----|
| Controle do torneio | `https://seu-app.vercel.app` |
| Overlay OBS | `https://seu-app.vercel.app/?hud=1` |

Se o Redis não estiver configurado, a HUD no OBS mostra aviso **“HUD offline”** e o painel exibe alerta amarelo.

**Local (`npm run dev`):** não precisa de Redis; o Vite usa memória em `/api/hud`.

---

# 💾 Salvamento Automático

A aplicação salva automaticamente:

- ranking
- players
- times
- fila
- rodadas
- histórico
- configurações

Utilizando:

```txt
localStorage

```

Mesmo atualizando a página:

- nada é perdido

---

# 🛠️ Tecnologias utilizadas

- React
- Vite
- TailwindCSS
- Framer Motion
- Lucide React

---

# 🚀 Instalação

## 1. Clonar projeto

```bash
git clone https://github.com/SEU-USUARIO/cs2-bounty-web.git

```

---

## 2. Entrar na pasta

```bash
cd cs2-bounty-web

```

---

## 3. Instalar dependências

```bash
npm install

```

---

## 4. Rodar projeto

```bash
npm run dev

```

---

# 🌐 Acesso

```txt
http://localhost:5173

```

---

# 📦 Build de produção

```bash
npm run build

```

---

# 📁 Estrutura do projeto

```txt
src/
 ├── App.jsx
 ├── main.jsx
 ├── index.css

```

---

# 🎮 Fluxo do campeonato

```txt
Rodada 1:
Todos os players → sorteio → TEAM 1 / TEAM 2 / FILA

Fim da rodada:
Vencedor continua
Perdedor vai para fila

Nova rodada:
Vencedor + fila → novo sorteio

Repete continuamente

```

---

# 🔥 Recursos visuais

- animações fluidas
- roleta 3D
- estilo competitivo
- visual inspirado em BLAST/Faceit
- HUD moderna
- overlays neon
- efeitos glow
- layout responsivo

---

# 🇺🇸 English

# About the project

**CS2 Bounty Web** is an advanced automatic team draft and ranking system for Counter-Strike 2 MIX/PUG matches.

The platform was designed for:

- LAN tournaments
- live streams
- CS2 arenas
- bounty events
- custom competitive matches
- live ranking systems

---

# Main Features

## 🎯 Smart Roulette Draft System

### First round

All registered players enter the draft pool.

The system automatically creates:

- TEAM 1
- TEAM 2
- WAITING QUEUE

---

### Next rounds

After the match ends:

- Winning team stays active
- Losing team goes to queue
- New draft uses:
  - Winning team
  - Waiting players

Then:

- teams are reshuffled
- players are randomized again
- new balanced teams are created

This creates:

- fair rotation
- competitive balance
- dynamic matches
- real MIX experience

---

# 🏆 Ranking System

Each player has:

- coins
- wins
- losses
- special kills
- event stats
- round history

---

# 📊 Advanced Statistics

The application supports:

## View Modes

- Show all players
- Show only players currently in match

---

## Individual Controls

Each player tracks:

- coins
- wins
- losses
- knife stats
- zeus stats
- ACE stats
- manual adjustments

---

# 🧠 Anti-Duplicate System

The application blocks:

- duplicated names
- duplicated numbers
- duplicated players

Preventing:

- fraud
- duplicate registrations
- ranking inconsistencies

---

# 📜 Match History

Every round automatically stores:

- drafted teams
- waiting queue
- winner
- loser
- applied score
- participating players

---

# 👑 Champion System

## Current Champion Box

Displays:

- current leader
- total coins
- wins
- losses

---

## Champion Popup

Shows:

- winner nickname
- total score
- detailed event score
- complete stats

---

# 🎥 OBS External HUD

Includes:

- transparent overlay
- live updates
- real-time ranking
- stream-ready HUD
- local API sync (`/api/hud`) so OBS does not share Chrome tab storage

---

## OBS setup (recommended)

1. Run `npm run dev` (or `npm run preview` after build).
2. In the main panel, click **Copiar link OBS**.
3. In OBS, add a **Browser Source** with:

```txt
http://localhost:5173/?hud=1

```

4. Keep the main panel open in any browser tab (background/minimized is fine).
5. OBS polls `/api/hud` about every 1.5s for live ranking updates.

### Transparent overlay

In OBS **Browser Source**:

| Setting | Suggested value |
|---------|-----------------|
| Width | `1920` |
| Height | `120` |
| Custom CSS / transparent background | **Enabled** |

Optional custom CSS if a black background remains:

```css
body { background-color: rgba(0,0,0,0) !important; }
html, #root { background: transparent !important; }
```

The `?hud=1` page keeps the scene background fully transparent; only the ranking bar is visible.

---

# ▲ Vercel deploy + live OBS sync

On Vercel the app is static: the dev-only `/api/hud` middleware is **not** available in production. For live OBS updates on your deployed URL, add **Upstash Redis** (free):

1. Vercel Dashboard → your project → **Storage** → **Upstash Redis** → **Connect**
2. Redeploy
3. Control panel: `https://your-app.vercel.app`
4. OBS Browser Source: `https://your-app.vercel.app/?hud=1`

Without Redis, the HUD shows an offline warning. Local `npm run dev` works without Redis.

---

# 💾 Automatic Save System

The application automatically stores:

- ranking
- players
- rounds
- teams
- history
- settings

Using:

```txt
localStorage

```

Refreshing the page does NOT reset the tournament.

---

# 🛠️ Technologies

- React
- Vite
- TailwindCSS
- Framer Motion
- Lucide React

---

# 🚀 Installation

## Clone repository

```bash
git clone https://github.com/YOUR-USER/cs2-bounty-web.git

```

---

## Install dependencies

```bash
npm install

```

---

## Run project

```bash
npm run dev

```

---

# 🌐 Access

```txt
http://localhost:5173

```

---

# 📦 Production build

```bash
npm run build

```

---

# 🎮 Tournament Flow

```txt
Round 1:
All players → TEAM 1 / TEAM 2 / QUEUE

Match ends:
Winner stays active
Loser goes to queue

Next round:
Winner + queue → reshuffle

Repeat forever

```

---

# 🔥 Visual Features

- smooth animations
- animated roulette
- neon competitive UI
- BLAST-inspired design
- responsive layout
- modern HUD
- live overlays
- glow effects

