# Guia técnico do Agenda Pro

[Voltar ao README](../README.md)

## Arquitetura

O Laravel renderiza as páginas com Blade. As rotas web recebem os formulários e os controllers coordenam as requisições, entregando views ou redirecionamentos. Form Requests validam os dados de entrada, Actions executam os casos de uso e o Eloquent persiste os dados no PostgreSQL. Tailwind CSS e JavaScript complementam as interações.

```text
Blade + HTML/CSS/JavaScript
        ↓
Rotas web e controllers
        ↓
Form Requests e Actions
        ↓
Eloquent e PostgreSQL
```

O monólito organiza o domínio em quatro áreas.

| Área | Responsabilidade |
| --- | --- |
| Identity | Autenticação e usuários internos |
| Clients | Cadastro de clientes atendidos |
| Catalog | Profissionais, serviços e suas associações |
| Scheduling | Disponibilidades, bloqueios, agendamentos e conflitos |

A stack usa Laravel 13, PHP 8.5 no ambiente de desenvolvimento, Tailwind CSS 4, Vite 8 e PostgreSQL 18 via Docker Compose. Pest e Laravel Pint apoiam testes e formatação. O requisito do PHP em `composer.json` é `^8.3`. Use PHP 8.5 para reproduzir o ambiente com as dependências de desenvolvimento do [composer.lock](../composer.lock).

### Onde encontrar o código

| Área | Arquivos |
| --- | --- |
| Rotas e autenticação | [Rotas web](../routes/web.php) e [AuthController](../app/Http/Controllers/Auth/AuthController.php) |
| Visualização da agenda | [CalendarController](../app/Http/Controllers/CalendarController.php), [views Blade](../resources/views/) e [JS da agenda](../resources/js/app.js) |
| Dados e persistência | [Models](../app/Models/) e [migrations](../database/migrations/) |
| Agendamentos | [Actions](../app/Actions/Scheduling/) e [verificação de conflitos](../app/Domain/Scheduling/AppointmentConflictChecker.php) |
| Testes | [Feature](../tests/Feature/) e [unitários](../tests/Unit/) |

## Domínio e regras da agenda

- **User** tem acesso à aplicação. **Professional** presta serviços, com ou sem uma conta. **Client** recebe o atendimento. No MVP, a agenda é operada pela equipe interna.
- Um agendamento tem uma cliente e um ou mais itens. Cada item guarda serviço, profissional, início e término próprios. A cópia do nome, da duração e do preço no item preserva o histórico quando o catálogo muda.
- O profissional precisa estar habilitado para o serviço e disponível no horário. A agenda considera a disponibilidade semanal e os bloqueios pontuais.
- Horários podem coincidir quando as clientes e os profissionais são diferentes. Para a mesma cliente ou o mesmo profissional, a agenda aceita intervalos adjacentes como `14:00–15:00` e `15:00–16:00`.
- Os estados são `scheduled`, `confirmed`, `completed`, `cancelled` e `no_show`. Cancelamento e não comparecimento liberam o horário. A confirmação representa a presença da cliente.

### Concorrência e integridade

A criação roda dentro de `DB::transaction()`. A ação usa `lockForUpdate()` para bloquear a linha da cliente e as dos profissionais envolvidos antes de consultar a disponibilidade e os conflitos. As linhas dos profissionais são bloqueadas por ordem de ID. A validação dos itens precede o salvamento do agendamento, e a gravação do registro e dos seus itens acontece na mesma transação. O teste de conflito no segundo item verifica que as tabelas de agendamentos e itens ficam vazias. [Ação de criação](../app/Actions/Scheduling/CreateAppointment.php) · [Teste de integridade](../tests/Feature/CreateAppointmentTest.php#L51)

## Interface e PWA

A agenda em `/calendar` usa os agendamentos persistidos. No desktop, exibe a semana, com dias em colunas e horários na vertical. Os cartões exibem cliente, serviço, profissional e intervalo. Cores identificam profissionais, e o usuário pode filtrar a agenda e navegar entre semanas. No celular, a agenda mostra um dia por vez.

Para testar a instalação da PWA, execute `npm run build`, mantenha o servidor Laravel em execução e use localhost ou HTTPS em um navegador compatível. O manifesto define a abertura em janela própria. O service worker guarda arquivos estáticos versionados e exibe uma página de indisponibilidade em caso de queda de conexão. Consultas e alterações na agenda dependem da rede. Quando uma atualização está disponível, a aplicação exibe um aviso. [Manifesto](../public/manifest.webmanifest) · [Service worker](../public/service-worker.js)

A rota `/prototipo` é uma prévia visual com formulários simulados e dados fictícios. Inclui login, recuperação de senha, agenda, agendamentos, clientes, profissionais e serviços. A agenda autenticada, os cadastros e o salvamento ficam no fluxo principal da aplicação. [Dados do protótipo](../resources/prototype/data.json)

## Ambiente local

No Ubuntu ou WSL com PHP 8.5 disponível no APT, instale as extensões abaixo. `php8.5-xml` fornece DOM, SimpleXML, XML e XMLWriter. `php8.5-sqlite3` habilita `pdo_sqlite` para os testes. Confira a versão de Node.js disponível com `apt-cache policy nodejs`.

```bash
sudo apt install php8.5-xml php8.5-pgsql php8.5-sqlite3
```

O [`.env.example`](../.env.example) fornece valores compatíveis com o Laravel e o serviço `postgres` do [Docker Compose](../compose.yaml). O banco usa `127.0.0.1:5432` por padrão. O fuso do estabelecimento é definido por `BUSINESS_TIMEZONE`, com padrão `America/Sao_Paulo`. Os instantes são armazenados em UTC e as disponibilidades semanais representam horários locais recorrentes.

Depois da primeira configuração, inicie o PostgreSQL e o servidor Laravel com os comandos abaixo. Para desenvolver com atualização automática de CSS e JavaScript, execute `npm run dev` em outro terminal. Use `npm run build` e o servidor Laravel para testar a PWA.

```bash
docker compose up -d --wait postgres
php artisan serve --no-interaction
```

### Banco de dados

```bash
docker compose ps
docker compose logs postgres
docker compose stop postgres
php artisan migrate:status --no-interaction
```

Se a porta 5432 estiver ocupada, ajuste `DB_PORT` no `.env`, rode `docker compose up -d --wait postgres` e limpe a configuração com `php artisan config:clear --no-interaction`.

O PostgreSQL 18 guarda os dados no volume `postgres_data`, montado em `/var/lib/postgresql`. `docker compose down` preserva esse volume. `docker compose down -v` remove o volume e seus dados. As credenciais do `.env` inicializam o banco na primeira criação do volume. Para trocar a senha depois, atualize também o usuário no PostgreSQL.

## Testes e formatação

```bash
composer test
vendor/bin/pest --compact tests/Feature/CreateAppointmentTest.php
vendor/bin/pint
```

A suíte usa SQLite em memória, conforme o [phpunit.xml](../phpunit.xml). Os testes de criação cobrem persistência, conflitos e a integridade do agendamento. Para verificar o comportamento dos bloqueios sob concorrência, use PostgreSQL com conexões separadas.

## Planejamento inicial

O projeto foi planejado em etapas que cobrem autenticação, cadastros, catálogo, disponibilidade, bloqueios, agendamentos, agenda responsiva e instalação como PWA. Financeiro, estoque, comissões, notificações, autoagendamento público, operações offline da agenda, gestão de recursos físicos e múltiplas unidades ficaram fora do escopo do MVP.

- [Design do MVP](superpowers/specs/2026-08-28-agenda-pro-multissetorial-design.md)
- [Plano de autenticação interna com Blade](superpowers/plans/2026-08-28-internal-authentication.md)
