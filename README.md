# Agenda Pro

O Agenda Pro é uma aplicação web para equipes de salões, estúdios de maquiagem, barbearias e clínicas de estética que atendem com hora marcada. A equipe organiza clientes, profissionais e serviços, configura disponibilidades e cria atendimentos com um ou mais serviços. A agenda verifica conflitos de horário e pode ser instalada como PWA.

## Print da agenda

![Agenda semanal do Agenda Pro com os atendimentos distribuídos por dia e horário](docs/agenda-semanal.png)

## Executar localmente

Use PHP 8.5 com DOM, SimpleXML, XML, XMLWriter e `pdo_pgsql`, Composer 2, Node.js 22.12 ou superior com npm e Docker com Compose. [Como instalar as extensões do PHP no Ubuntu ou WSL](docs/guia-tecnico.md#ambiente-local)

Em um checkout novo, execute em Bash.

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

Abra o endereço exibido pelo servidor e entre com a conta de demonstração local, e-mail `test@example.com` e senha `password`.

Para testar um atendimento, cadastre um serviço, associe-o a um profissional com disponibilidade semanal e clique em **Agenda → Novo agendamento**. O seeder já cria clientes fictícios.

## Módulos da disciplina aplicados

1. **Módulo 5 — Views Blade.** A grade semanal reutiliza a mesma view para cada dia. [View da agenda](resources/views/calendar/index.blade.php)
2. **Módulo 7 — Forms e validação de requests.** O Form Request valida os campos, e a regra de negócio verifica disponibilidade e conflitos. [Form Request](app/Http/Requests/StoreAppointmentRequest.php) · [Validação de horários](app/Domain/Scheduling/AppointmentConflictChecker.php)
3. **Módulo 8 — Autenticação de usuários.** O login regenera a sessão e o middleware `auth` protege a agenda e os cadastros. [Controller](app/Http/Controllers/Auth/AuthController.php) · [Rotas](routes/web.php)
4. **Módulo 9 — Migrations e relacionamentos.** Chaves estrangeiras e o relacionamento `hasMany` vinculam cada agendamento aos seus itens. [Migration](database/migrations/2026_09_22_000004_create_appointments_tables.php) · [Model](app/Models/Appointment.php)
5. **Módulo 10 — Integridade e integração.** Os testes verificam o envio do formulário, a gravação, a exibição e a rejeição de agendamentos parciais. [Testes de criação](tests/Feature/CreateAppointmentTest.php)

O [guia técnico](docs/guia-tecnico.md) reúne a arquitetura, as regras de agendamento e concorrência, o funcionamento da PWA, a manutenção do banco e os comandos de teste.
