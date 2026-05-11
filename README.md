# Real-Time Agile Engine

API pra gerenciamento de projetos ageis (Kanban) com atualizacao em tempo real via WebSockets. Feita com Node.js, TypeScript, Express, Socket.io, PostgreSQL e Prisma.

## Funcionalidades

- CRUD de tarefas organizadas em colunas (TODO, DOING, DONE)
- Toda alteracao de status/edicao e transmitida instantaneamente pra quem ta no mesmo projeto
- Cada projeto tem sua propria sala no Socket.io - nada vaza entre projetos
- Ordem das tarefas preservada ao mover entre colunas
- Autenticacao via JWT (tanto HTTP quanto WebSocket)
- Tudo persiste no PostgreSQL antes do broadcast

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Runtime | Node.js |
| Linguagem | TypeScript |
| HTTP | Express |
| WebSocket | Socket.io |
| ORM | Prisma |
| Banco | PostgreSQL |
| Auth | JWT + bcryptjs |
| Testes | Jest + socket.io-client |

## Como rodar

### 1. Sobe o PostgreSQL

Via Docker:
```
docker run --name agile-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=agile_engine -p 5432:5432 -d postgres:16
```

Ou local, tanto faz. So precisa de um banco chamado `agile_engine`.

### 2. Instala as dependencias

```
npm install
```

### 3. Configura .env

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/agile_engine?schema=public"
JWT_SECRET="uma-chave-segura-aqui"
PORT=3000
```

### 4. Roda as migrations e seed

```
npx prisma migrate dev --name init
npx prisma db seed
```

### 5. Inicia

```
npm run dev
```

Servidor em `http://localhost:3000`, WebSocket em `ws://localhost:3000`.

## Endpoints

| Metodo | Rota | Faz |
|--------|------|-----|
| GET | `/api/projetos/:id/tarefas` | Lista tarefas do projeto |
| POST | `/api/projetos/:id/tarefas` | Cria tarefa |
| PUT | `/api/tarefas/:id` | Atualiza tarefa |
| PATCH | `/api/tarefas/:id/mover` | Move tarefa de coluna |
| DELETE | `/api/tarefas/:id` | Deleta tarefa |
| GET | `/health` | Health check |

## Conectando o frontend

### 1. Login

Pega o JWT (implementar endpoint de login):

```typescript
POST /api/auth/login
{ "email": "admin@agile.com", "senha": "123456" }
```

### 2. Conecta no WebSocket

```typescript
import { io } from 'socket.io-client'

const socket = io('http://localhost:3000', {
  auth: { token: 'seu-jwt-aqui' },
  transports: ['websocket'],
})

socket.emit('sala:entrar', 'id-do-projeto')
```

### 3. Escuta os eventos

```typescript
socket.on('tarefa:criada', (tarefa) => { /* atualiza o board */ })
socket.on('tarefa:atualizada', (tarefa) => { /* atualiza */ })
socket.on('tarefa:movida', (tarefa) => { /* reordena */ })
socket.on('tarefa:deletada', ({ id }) => { /* remove */ })
```

### 4. Move uma tarefa

Manda um PATCH pro servidor. Ele persiste e faz broadcast pra sala.

```typescript
await fetch(`/api/tarefas/${id}/mover`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify({ status: 'DOING', ordem: 0 }),
})
```

## Eventos WebSocket

| Evento | Quem emite | Quando |
|--------|-----------|--------|
| `sala:entrar` | Cliente | Entrar num projeto |
| `sala:sair` | Cliente | Sair do projeto |
| `tarefa:criada` | Servidor | Task criada |
| `tarefa:atualizada` | Servidor | Task editada |
| `tarefa:movida` | Servidor | Task mudou de coluna |
| `tarefa:deletada` | Servidor | Task removida |

## Testes

```
npm test
```

Testa conexao com/sem token, isolamento de salas, e saida de sala.

## Estrutura

```
src/
├── server.ts           # Sobe HTTP + WebSocket
├── app.ts              # Express config
├── config/env.ts       # .env
├── middleware/auth.ts  # JWT middleware
├── routes/             # Rotas REST
├── controllers/        # Handlers
├── services/           # Logica de negocio
├── websocket/          # Socket.io setup + salas
└── types/              # Tipos compartilhados
```

## Adicionar novos eventos

So criar o evento no handler do Socket.io e chamar `broadcastParaProjeto(projetoId, 'evento', dados)` de qualquer lugar.

Ex: `usuario:digitando` - cria no controller, usa broadcast, frontend escuta.
