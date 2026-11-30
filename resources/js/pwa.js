export async function registerPwa(buildUrl) {
    const manifest = document.querySelector('link[rel="manifest"]');
    const notice = document.querySelector('[data-pwa-update]');
    if (!manifest || !notice || !('serviceWorker' in navigator)) return;

    const workerUrl = new URL('service-worker.js', manifest.href);
    workerUrl.searchParams.set('build', buildUrl.pathname);
    workerUrl.searchParams.set('pwa', notice.dataset.pwaUpdate);

    const { serviceWorker } = navigator;
    const registration = await serviceWorker.register(workerUrl);
    let reloadForUpdate = false;

    const showUpdate = () => {
        if (registration.waiting && serviceWorker.controller) {
            notice.hidden = false;
        }
    };

    notice.querySelector('button').addEventListener('click', () => {
        if (!registration.waiting) return;
        reloadForUpdate = true;
        registration.waiting.postMessage('activate-update');
    });

    serviceWorker.addEventListener('controllerchange', () => {
        notice.hidden = true;
        if (reloadForUpdate) location.reload();
    });

    const watchInstall = () => registration.installing?.addEventListener('statechange', showUpdate);
    registration.addEventListener('updatefound', watchInstall);
    watchInstall();
    showUpdate();
}
