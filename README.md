# Kanban de Tarefas

Frontend do Daily Task Manager, um Kanban diário que consome a API REST do Laravel. A interface usa Vue 3, Vue Router, Vite, Tailwind CSS e Axios. A API autentica o usuário com tokens do Laravel Sanctum.

## Telas

| Rota | O que você encontra |
| --- | --- |
| `/login` | Acesso à conta com opção de mostrar a senha e mensagens de erro no formulário. |
| `/dashboard` | Resumo de hoje com percentual de conclusão e contagens por status. Selecione uma contagem para filtrar a lista. |
| `/app` | Quadro diário com colunas de pendentes, em andamento e concluídas. Mova tarefas arrastando o cartão ou usando **Mover para…** com toque ou teclado. |
| `/relatorios` | Histórico com filtros por período e status atual. O resumo diário conta criações e conclusões conforme a data de cada evento. |

O Dashboard e o quadro mostram as tarefas criadas no dia atual, no fuso de São Paulo. Cada usuário tem até 10 vagas no quadro diário. Excluir uma tarefa em aberto libera uma vaga. Tarefas concluídas não retornam às colunas anteriores.

Relatórios oferece os períodos **Ontem**, **Últimos 7 dias**, **Últimos 30 dias** e **Personalizado**. Tarefas concluídas antes do registro da data de conclusão aparecem com **Data indisponível** quando a criação está no período. Tarefas excluídas saem do histórico.

## Executar localmente

Use Node.js 22 e npm. Configure o [backend Laravel](https://github.com/VitorMariano-hub/task-manager) conforme o README dele, aplique as migrations e inicie a API em `http://localhost:8000`. Com `APP_ENV=local`, o backend permite requisições do frontend na porta 5173.

No diretório do frontend, crie um arquivo `.env` com:

```dotenv
VITE_API_URL=http://localhost:8000/api
```

Instale as dependências e inicie o Vite:

```bash
npm ci
npm run dev
```

Abra [http://localhost:5173](http://localhost:5173). Para experimentar com a conta de teste, execute `php artisan db:seed` no backend local, caso ela ainda não exista, e entre com o e-mail `test@example.com` e a senha `password`.

## Build

```bash
npm run build
npm run preview
```

O Vite gera os arquivos em `dist/`. Defina `VITE_API_URL` antes do build. Na hospedagem, configure o fallback para `index.html` para permitir o acesso direto às rotas da SPA.

## Links

- [Aplicação no Render](https://task-manager-web-pxgc.onrender.com)
- [Documentação Swagger da API](https://task-manager-0wdh.onrender.com/api/documentation)
