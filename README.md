# API de Likes em Posts

Desafio backend Node.js. API que simula likes em posts de uma rede social, com fila assíncrona, cache em memória, persistência em arquivo `.json`, documentação Swagger e tratamento de concorrência.

## Stack

- **Node.js 18+** + **TypeScript**
- **Express** — servidor HTTP
- **fastq** — fila assíncrona em memória (concorrência configurável)
- **async-mutex** — locks para garantir consistência sob concorrência
- **node-cache** — cache em memória com TTL
- **swagger-jsdoc + swagger-ui-express** — documentação OpenAPI 3.0
- Persistência em **arquivo JSON** (`src/data/posts.json` e `src/data/likes.json`)

## Como rodar

Pré-requisitos: Node.js 18+ e npm.

```bash
# 1) instalar dependências
npm install

# 2) (opcional) gerar 4 posts iniciais
npm run seed

# 3) rodar em modo dev (hot reload)
npm run dev

# ou em modo produção
npm run build
npm start
```

Depois acesse:

- API:        `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api/docs`
- OpenAPI JSON: `http://localhost:3000/api/docs.json`
- Health:     `http://localhost:3000/health`

Variáveis de ambiente opcionais:

| Variável | Default | Descrição |
|---|---|---|
| `PORT` | `3000` | Porta HTTP |
| `LIKE_QUEUE_CONCURRENCY` | `5` | Concorrência do worker da fila de likes |

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| GET | `/posts` | Lista todos os posts (cacheado) |
| GET | `/posts/ranking?limit=10` | Posts com mais likes (cacheado) |
| GET | `/posts/:id` | Detalhe de um post (cacheado) |
| GET | `/posts/:id/likes` | Quantidade de likes do post |
| POST | `/posts/:id/likes` | Registra um like (enfileirado) |
| GET | `/health` | Status da API + estatísticas de fila e cache |
| GET | `/api/docs` | Swagger UI |

### Exemplo de uso

```bash
# listar posts
curl http://localhost:3000/posts

# pegar um post
curl http://localhost:3000/posts/<id>

# dar um like
curl -X POST http://localhost:3000/posts/<id>/likes \
  -H "Content-Type: application/json" \
  -d '{"userId": "user-123"}'

# ranking
curl http://localhost:3000/posts/ranking?limit=5
```

## Decisões técnicas

### 1. Fila assíncrona (`fastq`)

O endpoint `POST /posts/:id/likes` **não grava no disco direto** — ele enfileira um `LikeJob` em uma fila in-memory baseada em `fastq` (concorrência configurável). O worker da fila é quem:

1. confere se o post existe,
2. tenta criar o registro do like (respeitando regra de unicidade `(postId, userId)`),
3. incrementa o contador de likes do post,
4. invalida os caches afetados.

Isso desacopla o produtor (HTTP) do consumidor (gravação) e fica fácil migrar para uma fila distribuída (BullMQ + Redis, RabbitMQ, SQS) sem alterar a interface — basta substituir `queue.service.ts`.

A API ainda **aguarda o resultado do job** para responder com 201/409/404 sincronicamente. Se o caso de uso exigisse maior throughput, dá pra trocar pelo modo `fire-and-forget` já implementado em `queueService.enqueueLikeFireAndForget` e responder com `202 Accepted`.

### 2. Concorrência e consistência (`async-mutex`)

Vários usuários podem curtir o mesmo post simultaneamente. Para evitar:

- **race condition na duplicidade** (o mesmo `userId` curtindo o mesmo post 2x ao mesmo tempo)
- **lost update** (duas escritas simultâneas no `posts.json` se sobrescrevendo)

cada arquivo de persistência tem um `Mutex` próprio (`postsMutex`, `likesMutex`). As operações críticas (verificar existência + criar like; ler contador + incrementar) acontecem **dentro do mesmo lock**, o que torna read-modify-write atômico. Adicionalmente, todas as escritas em disco usam **write + rename atômico** (`*.tmp` → `*.json`).

Esses mutexes garantem a consistência **independentemente da concorrência da fila** — então é seguro aumentar `LIKE_QUEUE_CONCURRENCY` para mais throughput.

> **Observação sobre escalabilidade:** mutex em processo único só protege uma instância. Se o serviço escalar horizontalmente, o ideal é mover a persistência para PostgreSQL (com `UNIQUE (post_id, user_id)` + `UPDATE posts SET likes = likes + 1`) ou usar locking distribuído (Redis). A interface do repositório (`json.repository.ts`) foi pensada pra ser substituível.

### 3. Cache (`node-cache`)

Cache **read-through** com TTL de 60s nas leituras mais comuns:

- `posts:list` — `GET /posts`
- `posts:<id>` — `GET /posts/:id`
- `posts:ranking` — `GET /posts/ranking`

Sempre que um like é processado com sucesso, o worker invalida os 3 (ou 2 + a entrada específica do post). Isso mantém leituras consistentes com escritas e ainda absorve picos de leitura.

Mesmo padrão de troca: para múltiplas instâncias, basta substituir `cache.service.ts` por um cliente Redis sem mexer no resto.

### 4. Persistência em arquivo

Optei por arquivo `.json` para manter o projeto **zero-dependência externa** (sem precisar Postgres/Redis pra avaliar). A camada `repositories/json.repository.ts` isola toda essa lógica — a troca por Postgres exigiria reescrever apenas esse arquivo, mantendo intactos services, controllers, fila e cache.

### 5. Estrutura em camadas

```
src/
  config/        # swagger
  controllers/   # HTTP -> service
  routes/        # express router + swagger jsdoc
  services/      # regras de negócio (posts, likes, cache, queue)
  repositories/  # acesso a dados (JSON com mutex)
  middlewares/   # error handler / 404
  types/         # interfaces compartilhadas
  scripts/       # seed e load-test
  data/          # posts.json e likes.json (criados em runtime)
```

Camadas finas, dependências claras (controller → service → repository), e cada peça (cache, fila, repositório) trocável.

## Validando concorrência

Há dois scripts de validação:

### 1. `npm run concurrency-check` (sem HTTP)

Testa o `queueService` e o repositório direto, em um único processo. Valida:

- 50 usuários únicos curtindo em paralelo → contador final = 50
- mesmo usuário 20x em paralelo → 1 sucesso + 19 conflitos
- post inexistente → notFound

```bash
npm run concurrency-check
```

### 2. `npm run load-test` (HTTP, fim-a-fim)

Dispara 50 likes de usuários diferentes + 20 do mesmo usuário, todos em paralelo, contra a API rodando. Use em conjunto com `npm run dev`:

```bash
# terminal 1
npm run dev

# terminal 2
npm run seed                                       # se ainda não tem posts
npx ts-node src/scripts/load-test.ts <postId>     # cole um id de /posts
```

Saída esperada (do `load-test`):

```
[1] Disparando 50 likes simultâneos com usuários diferentes...
  -> 201 (ok)       : 50/50
  -> 409 (conflito) : 0/50

[2] Disparando 20 likes simultâneos do MESMO usuário (user-dup)...
  -> 201 (ok)       : 1/20   (esperado: 1)
  -> 409 (conflito) : 19/20 (esperado: 19)

[3] Estado final do post: { ..