# Agenda Pro

O Agenda Pro é uma aplicação web para equipes de estabelecimentos que atendem com hora marcada, como estúdios de maquiagem, salões, barbearias e clínicas de estética. O projeto nasceu da necessidade de organizar os atendimentos de um estúdio de maquiagem. Cada instalação atende um estabelecimento e o acesso é restrito à equipe interna.

## Funcionalidades implementadas

- Login e logout da equipe.
- Cadastro e desativação de clientes, profissionais e serviços.
- Associação de serviços a profissionais, configuração de disponibilidades semanais e registro de bloqueios pontuais.
- Criação e reagendamento de atendimentos com um ou mais serviços, cada um com profissional e horário próprios.
- Prevenção de sobreposições para a cliente e para o profissional.
- Confirmação, cancelamento, conclusão e registro de não comparecimento.
- Agenda com filtro por profissional, visão semanal no desktop e visão diária no celular.
- Instalação como PWA em navegadores compatíveis.

## Print da agenda

![Agenda semanal do Agenda Pro com os atendimentos distribuídos por dia e horário](docs/agenda-semanal.png)

## Módulos da disciplina aplicados

1. **Módulo 5 — Uso de views Blade no Laravel.** A agenda usa o layout compartilhado e renderiza a grade semanal reutilizando a view de cada dia. [View da agenda](resources/views/calendar/index.blade.php)
2. **Módulo 7 — Forms e validação de requests no Laravel.** O Form Request valida os campos de cada serviço do atendimento. As regras de disponibilidade e de sobreposição são verificadas antes de gravar o agendamento. [Form Request](app/Http/Requests/StoreAppointmentRequest.php) · [Regras de horário](app/Domain/Scheduling/AppointmentConflictChecker.php)
3. **Módulo 8 — Autenticação de usuários no Laravel.** O login da equipe regenera a sessão após autenticar e o middleware `auth` protege a agenda e os cadastros. [Controller de autenticação](app/Http/Controllers/Auth/AuthController.php) · [Rotas protegidas](routes/web.php)
4. **Módulo 9 — Migrations e relacionamentos no Laravel.** Chaves estrangeiras vinculam clientes, agendamentos, serviços e profissionais. O relacionamento `hasMany` permite que um agendamento tenha vários itens. [Migration](database/migrations/2026_09_22_000004_create_appointments_tables.php) · [Model de agendamento](app/Models/Appointment.php)
5. **Módulo 10 — Integridade e integração.** Testes com factories verificam o envio do formulário, a gravação e a exibição do agendamento. Um teste de conflito confirma que o banco não guarda uma reserva parcial. [Testes de criação](tests/Feature/CreateAppointmentTest.php)

## Executar localmente

### Pré-requisitos

- PHP 8.5 com DOM, SimpleXML, XML, XMLWriter e `pdo_pgsql`. Para rodar os testes, habilite também `pdo_sqlite`.
- Composer 2.
- Node.js 22.12 ou superior e npm.
- Docker em execução, com Docker Compose v2 ou superior.

No Ubuntu ou WSL com PHP 8.5 disponível no APT, instale as extensões com:

```bash
sudo apt install php8.5-xml php8.5-pgsql php8.5-sqlite3
```

O pacote `php8.5-xml` fornece DOM, SimpleXML, XML e XMLWriter. Se precisar instalar Node.js, confira a versão disponível em `apt-cache policy nodejs` antes de usar o APT.

### Primeira execução

Em um checkout novo, execute os comandos abaixo em Bash (Linux, macOS ou WSL).

```bash
git clone https://github.com/eduardo-padilha-dev/app-agenda-pro.git
cd app-agenda-pro
cp .env.example .env
composer install --no-interaction
php artisan key:generate --no-interaction
docker compose up -d --wait postgres
php artisan migrate --seed --no-interaction
npm install --ignore-scripts
npm run build
php artisan serve --no-interaction
```

O [`.env.example`](.env.example) já fornece os valores de desenvolvimento usados pelo Laravel e pelo Docker Compose. Por padrão, o PostgreSQL usa a porta `5432`. Ajuste `BUSINESS_TIMEZONE` no `.env` se o fuso do estabelecimento for diferente de `America/Sao_Paulo`.

Abra o endereço exibido por `php artisan serve` e entre com a **conta de demonstração local** criada pelo seeder.

| Campo | Valor |
| --- | --- |
| E-mail | `test@example.com` |
| Senha | `password` |

O seeder cria clientes fictícios. Para testar o fluxo de agendamento, cadastre um serviço, associe-o a um profissional e configure a disponibilidade semanal desse profissional. Em **Agenda**, clique em **Novo agendamento** e selecione uma cliente, um serviço e um horário livre.

Nas próximas execuções, inicie o PostgreSQL com `docker compose up -d --wait postgres` e rode `php artisan serve --no-interaction`. Se alterar o CSS ou o JavaScript, recompile com `npm run build` ou execute `npm run dev` em outro terminal para receber as alterações durante o desenvolvimento.

Para testar a instalação da PWA, use os assets compilados por `npm run build` e mantenha apenas o servidor Laravel em execução.

### Comandos do banco

```bash
docker compose up -d --wait postgres  # iniciar e aguardar o banco
docker compose ps                    # consultar o estado
docker compose logs postgres         # consultar logs
docker compose stop postgres         # parar sem remover os dados
php artisan migrate:status           # consultar migrations
```

O Laravel continua rodando na máquina e acessa `127.0.0.1`. Se a porta 5432 estiver ocupada, altere `DB_PORT` no `.env`, recrie o serviço com `docker compose up -d --wait postgres` e execute `php artisan config:clear`.

Os dados persistem no volume `postgres_data`. O comando `docker compose down` preserva esse volume; `docker compose down -v` apaga os dados. Credenciais de inicialização só são aplicadas ao criar o volume: alterar a senha no `.env` depois disso exige também alterá-la no PostgreSQL.

O volume é montado em `/var/lib/postgresql`, conforme a [imagem oficial do PostgreSQL 18](https://hub.docker.com/_/postgres).

## Conceitos do domínio

O sistema diferencia três tipos de pessoa:

- **User:** pessoa autorizada a entrar no sistema;
- **Professional:** pessoa que executa serviços, com ou sem uma conta de usuário;
- **Client:** pessoa que recebe o atendimento e não possui login no MVP.

Um agendamento pertence a um cliente e contém um ou mais itens. Cada item registra seu próprio serviço, profissional, horário de início, horário de término, duração e preço.

```text
Appointment
├── Client
├── status
├── observações
└── AppointmentItems
    ├── Service
    ├── Professional
    ├── início e término
    └── snapshots de nome, duração e preço
```

Os snapshots preservam o histórico: alterações futuras no nome, preço ou duração de um serviço não modificam agendamentos já registrados.

## Regras centrais da agenda

- Cada serviço é executado por um profissional.
- Cada item possui um intervalo independente, mas os itens do mesmo cliente não podem se sobrepor.
- Um profissional não pode executar dois atendimentos simultaneamente.
- Um cliente não pode receber dois atendimentos simultaneamente.
- Profissionais e clientes diferentes podem ocupar o mesmo horário.
- O agendamento deve respeitar a disponibilidade semanal do profissional.
- Bloqueios excepcionais tornam o profissional indisponível no período correspondente.
- Intervalos adjacentes são permitidos: `14:00–15:00` e `15:00–16:00` não conflitam.
- Agendamentos cancelados ou marcados como `no_show` deixam de bloquear o horário.
- Preço e duração são definidos no serviço e copiados para o item no momento do agendamento.

Os status previstos são:

```text
scheduled
confirmed
completed
cancelled
no_show
```

`confirmed` representa somente a confirmação de presença. Pagamentos ou sinais não fazem parte desse status nem do MVP.

## Agenda e experiência de uso

No desktop, a agenda é apresentada como uma grade semanal inspirada no Microsoft Teams:

- dias da semana organizados em colunas;
- horários dispostos verticalmente;
- cartões com cliente, profissional, serviço e intervalo;
- cores para identificar profissionais;
- filtro por profissional e navegação entre semanas.

No celular, a interface mostra um dia por vez para preservar a legibilidade.

A aplicação é uma PWA instalável. Com os assets compilados, acesse a aplicação em localhost ou via HTTPS e use a opção de instalação de um navegador compatível. A PWA guarda arquivos estáticos versionados, exibe uma página de indisponibilidade sem conexão e avisa quando há uma atualização. Consultas e alterações na agenda dependem da rede.

## Arquitetura

A aplicação usa Laravel com páginas renderizadas no servidor por Blade. Formulários enviam requisições às rotas web, e os controllers retornam views ou redirecionamentos com mensagens e erros de validação. JavaScript complementa as interações da interface.

```text
Blade + HTML/CSS/JavaScript
        ↓
    Rotas web
        ↓
 Laravel Controllers
        ↓
 Actions do domínio
        ↓
      Eloquent
        ↓
PostgreSQL 18
```

O código segue uma abordagem de monólito modular, com quatro áreas:

```text
Identity   → autenticação e usuários internos
Clients    → clientes atendidos
Catalog    → profissionais, serviços e suas associações
Scheduling → disponibilidades, bloqueios, agendamentos e conflitos
```

Controllers coordenam requisições, Form Requests validam o formato da entrada e Actions concentram os casos de uso e regras do domínio. Regras importantes não devem ficar em views Blade ou scripts do frontend, controllers ou models excessivamente grandes.

## Stack

- Laravel 13 e Blade, sem starter kit;
- PHP: requisito da aplicação `^8.3`; ambiente atual com PHP 8.5;
- Tailwind CSS 4;
- JavaScript e Vite 8;
- Eloquent ORM e PostgreSQL 18 via Docker Compose;
- Pest 5 e Laravel Pint;
- Laravel Boost para suporte às ferramentas de desenvolvimento.

As dependências de desenvolvimento devem respeitar os requisitos do `composer.lock`; use PHP 8.5 para reproduzir o ambiente atual. O PostgreSQL é executado pelo serviço `postgres` do `compose.yaml`. A suíte atual usa SQLite em memória, configurado no `phpunit.xml`; testes específicos de concorrência deverão usar PostgreSQL. Fortify, React, Inertia e TypeScript não fazem parte da base atual.

## Fora do MVP

Para manter o primeiro ciclo enxuto, não fazem parte do MVP:

- financeiro completo, PIX, pagamentos e controle de sinal;
- comissões e estoque;
- WhatsApp, SMS e notificações push;
- autoagendamento público;
- funcionamento offline para operações de agenda;
- salas, cadeiras, equipamentos e outros recursos físicos;
- múltiplas unidades, multiempresa, marketplace ou assinatura SaaS;
- relatórios avançados, fidelidade, pacotes e avaliações.

## Estrutura do código

- `routes/web.php`: login, logout, cadastros, disponibilidade semanal, bloqueios, criação, reagendamento, lista e transições de agendamentos, agenda real e pré-visualização do protótipo;
- `app/Http/Controllers/CalendarController.php`: consulta e prepara agendamentos, bloqueios, disponibilidades e profissionais do período exibido;
- `resources/views/`: layouts, componentes e telas Blade reais e do protótipo;
- `resources/prototype/data.json`: dados fictícios usados somente na pré-visualização;
- `resources/css/app.css`: entrada de estilos;
- `resources/js/app.js`: entrada JavaScript;
- `app/Models/`: models de usuário, cliente, profissional, serviço, disponibilidade, bloqueio, agendamento e item;
- `app/Enums/AppointmentStatus.php`: status previstos para os agendamentos;
- `app/Domain/Scheduling/AppointmentConflictChecker.php`: regras de disponibilidade, associação e conflitos usadas na criação e no reagendamento;
- `app/Actions/Scheduling/CreateAppointment.php`: cria agendamentos e itens em uma transação, com bloqueios de concorrência e snapshots dos serviços;
- `app/Actions/Scheduling/ChangeAppointmentStatus.php`: aplica as transições permitidas e registra o cancelamento;
- `database/migrations/`: migrations de usuários, cadastros, disponibilidades, bloqueios, agendamentos, cache e filas;
- `tests/Feature/` e `tests/Unit/`: testes em Pest para autenticação, cadastros, disponibilidade, bloqueios e regras dos agendamentos.

## Pré-visualização das telas

Com a aplicação em execução, acesse `/prototipo` na aplicação local. A navegação inclui login e recuperação de senha, agenda semanal (diária no celular), agendamentos, clientes, profissionais e serviços.

As views ficam em `resources/views/`, organizadas por tela, com layouts e componentes compartilhados. Os formulários incluem criação e edição, detalhes e reagendamento, disponibilidade semanal e bloqueios. Busca, filtros, navegação e abertura de painéis usam JavaScript simples, sem React ou Inertia.

Essa pré-visualização usa dados fictícios do protótipo original em `prototype_design/`. Seus formulários não autenticam usuários, enviam emails ou salvam alterações. As telas reais de login, clientes, profissionais, serviços e agendamentos usam autenticação, validação e persistência. A disponibilidade semanal e os bloqueios excepcionais são configurados na tela real de profissionais. A agenda em `/calendar` consulta os agendamentos e bloqueios persistidos; os dados fictícios permanecem restritos a `/prototipo`.

## Qualidade e testes

Execute os testes e compile os assets com os comandos disponíveis:

```bash
composer test
npm run build
```

Para formatar código PHP:

```bash
vendor/bin/pint
```

Ainda não há script `composer ci:check`, análise PHPStan ou verificações de ESLint, Prettier e TypeScript configuradas.

O desenvolvimento dos módulos deve seguir ciclos curtos:

```text
entender a regra
→ escrever um teste que falha
→ implementar o mínimo necessário
→ verificar
→ revisar
```

## Planejamento inicial

Etapas definidas no início do projeto, incluindo itens previstos para versões futuras.

1. autenticação interna;
2. clientes;
3. profissionais;
4. serviços e associação com profissionais;
5. disponibilidades recorrentes;
6. bloqueios de agenda;
7. agendamentos, itens e status;
8. detecção de conflitos;
9. criação e transições de agendamentos;
10. agenda semanal responsiva;
11. recursos de PWA;
12. identidade visual e refinamentos do dashboard.

## Documentação do projeto

- [Design completo do MVP](docs/superpowers/specs/2026-08-28-agenda-pro-multissetorial-design.md)
- [Roteiro da autenticação interna com Blade](docs/superpowers/plans/2026-08-28-internal-authentication.md)

Esses documentos registram as decisões atuais. Eles devem ser atualizados quando uma regra de negócio ou o escopo do MVP mudar.
