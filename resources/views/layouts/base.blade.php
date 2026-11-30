<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#0d9488">
    <meta name="robots" content="noindex, nofollow">
    <link rel="manifest" href="{{ asset('manifest.webmanifest') }}">
    <link rel="apple-touch-icon" href="{{ asset('agenda-icon-192.png') }}">
    <title>{{ $title }} · Agenda Pro</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="h-dvh overflow-hidden antialiased">
    @yield('body')
    <aside data-pwa-update="{{ hash_file('sha256', public_path('service-worker.js')).hash_file('sha256', public_path('offline.html')) }}" class="fixed inset-x-4 bottom-24 z-[110] mx-auto max-w-sm rounded-xl bg-slate-900 p-4 text-sm text-white shadow-lg" aria-label="Atualização do Agenda Pro" hidden>
        <p role="status">Uma nova versão do Agenda Pro está disponível.</p>
        <button type="button" class="mt-2 rounded-md bg-white px-3 py-2 font-semibold text-slate-900">Atualizar agora</button>
    </aside>
    <div id="preview-message" class="fixed bottom-20 left-1/2 z-[100] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg" role="status" hidden></div>
</body>
</html>
