# Publicar no GitHub (público)

A pasta `likes-api/` já está pronta. Faça uma das duas opções abaixo no **seu PC**.

> Importante: o `.gitignore` já exclui `node_modules/`, `dist/` e `src/data/*.json`. Isso é o ideal — o repositório fica leve e quem clonar instala/popula sozinho.

---

## Opção A — GitHub CLI (mais rápido)

Pré-requisitos: ter o [GitHub CLI](https://cli.github.com) instalado e logado (`gh auth login`).

Abra o terminal **dentro da pasta `likes-api`** e rode:

```bash
git init -b main
git add .
git commit -m "feat: API de likes com fila, cache e Swagger"

gh repo create likes-api --public --source=. --remote=origin --push
```

Pronto — o repo público é criado e o código já sobe junto.

---

## Opção B — Manual (sem gh CLI)

1. Abra https://github.com/new
2. Repository name: `likes-api`
3. Marque **Public**
4. **Não** marque "Add a README", "Add .gitignore" nem "Choose a license" (já temos)
5. Clique em **Create repository**
6. Copie a URL que aparece (ex.: `https://github.com/SEU_USUARIO/likes-api.git`)

Depois, no terminal **dentro da pasta `likes-api`**:

```bash
git init -b main
git add .
git commit -m "feat: API de likes com fila, cache e Swagger"
git remote add origin https://github.com/SEU_USUARIO/likes-api.git
git push -u origin main
```

---

## Confirmando que ficou tudo "disponível"

Depois do push, abra o repo na web. Deve aparecer:

- `README.md` — instruções, exemplos, decisões técnicas
- `LICENSE` — MIT (permite uso/cópia)
- `package.json`, `tsconfig.json`, `.gitignore`
- `src/` com toda a aplicação

Como o repositório é **public**, qualquer pessoa com o link consegue ver, clonar, ler a documentação no Swagger (depois de `npm install && npm run dev`) e abrir issues.

## Para entregar o desafio

Cole no e-mail / formulário de entrega:

- **Repositório:** `https://github.com/SEU_USUARIO/likes-api`
- **Como rodar:** instruções no `README.md` da raiz
- **Documentação:** disponível em `http://localhost:3000/api/docs` (Swagger UI) após subir

Se quiser aproveitar e publicar com pages/deploy:
- A API tem estado em arquivo, então deploy gratuito mais simples é Render.com ou Railway com persistência. Mas para o desafio, o link do GitHub + instruções já resolve.
