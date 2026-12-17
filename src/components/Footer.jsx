import { useEffect, useState } from 'react';

// Offline use (see src/sw.js). The footer shows the version of the saved copy the page runs on,
// so after an update you can check that the new one is installed.
function askVersion(worker, setVersion) {
  const channel = new MessageChannel();
  channel.port1.onmessage = (e) => setVersion(`Version ${e.data} · saved for offline use`);
  worker.postMessage('version', [channel.port2]);
}

function useOfflineVersion() {
  const [version, setVersion] = useState('Version: not saved for offline use yet');
  useEffect(() => {
    if (!import.meta.env.PROD) {
      setVersion('Version: development build, not saved for offline use');
      return;
    }
    if (!('serviceWorker' in navigator)) {
      setVersion('Version: this browser cannot save the app for offline use');
      return;
    }
    const sw = navigator.serviceWorker;
    const hadController = !!sw.controller;
    let reloading = false;
    if (hadController) askVersion(sw.controller, setVersion);
    const onChange = () => {
      // A new version took over: reload so the page runs the files it just saved.
      // Settings and progress are in local storage, so nothing is lost.
      if (hadController) {
        if (!reloading) { reloading = true; location.reload(); }
      } else {
        askVersion(sw.controller, setVersion);
      }
    };
    sw.addEventListener('controllerchange', onChange);
    sw.register('./sw.js').catch(() => setVersion('Version: could not save the app for offline use'));
    // Asks the browser not to clear saved data when space runs low (Android/Chrome; ignored elsewhere).
    navigator.storage?.persist?.();
    return () => sw.removeEventListener('controllerchange', onChange);
  }, []);
  return version;
}

export default function Footer() {
  const version = useOfflineVersion();
  return (
    <footer className="site-footer">
      <details className="offline">
        <summary>Use offline</summary>
        <p>
          Open this page once while online, then add it to your home screen.
          iPhone or iPad: Safari → Share → <b>Add to Home Screen</b>.
          Android: Chrome → ⋮ menu → <b>Add to Home screen</b> (or <b>Install app</b>).
          Computer: Chrome or Edge → the install icon at the right of the address bar (or menu → <b>Install Chess Cards</b>);
          Safari on a Mac → File → <b>Add to Dock</b>.
        </p>
        <p>
          Open it from the new icon. The cards and your progress are kept on this device and work without a connection.
          On iPhone and iPad, use the home screen app rather than Safari, since Safari can clear a site’s saved progress after a week without a visit.
          Progress is not shared between devices or browsers.
        </p>
      </details>
      <p className="version">{version}</p>
    </footer>
  );
}
