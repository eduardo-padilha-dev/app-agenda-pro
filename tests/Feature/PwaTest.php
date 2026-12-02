<?php

test('login exposes the Agenda Pro manifest and update prompt', function () {
    $this->withoutVite()
        ->get(route('login'))
        ->assertOk()
        ->assertSee('rel="manifest"', false)
        ->assertSee('/manifest.webmanifest')
        ->assertSee('Atualizar agora');
});

test('the install manifest targets the app and ships icons of the declared sizes', function () {
    $manifest = json_decode(file_get_contents(public_path('manifest.webmanifest')), true, flags: JSON_THROW_ON_ERROR);

    expect($manifest['name'])->toBe('Agenda Pro')
        ->and($manifest['start_url'])->toBe('./')
        ->and($manifest['display'])->toBe('standalone')
        ->and(array_column($manifest['icons'], 'sizes'))->toBe(['192x192', '512x512']);

    foreach ($manifest['icons'] as $icon) {
        [$width, $height] = getimagesize(public_path($icon['src']));
        expect("{$width}x{$height}")->toBe($icon['sizes']);
    }
});
