import { AdManager } from './ads/AdManager.js';
import { setMuted, unlockAudio } from './audio.js';
import { loadLevels } from './data/levels.js';
import './screens/home.js';
import './screens/levels.js';
import './screens/meta.js';
import './screens/play.js';
import { back, go } from './ui/app.js';
import { startBackground } from './ui/background.js';

async function boot(): Promise<void> {
  startBackground(document.getElementById('bg') as HTMLCanvasElement);
  await loadLevels();
  go({ name: 'home' });
  await AdManager.init();

  addEventListener('pointerdown', unlockAudio, { once: true });
  addEventListener('keydown', e => { if (e.key === 'Escape') back(); });
  document.addEventListener('visibilitychange', () => setMuted(document.hidden));

  // Android hardware back button.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const app = (window as any).Capacitor?.Plugins?.App;
  void app?.addListener('backButton', () => { if (!back()) void app.exitApp(); });
}

boot().catch(e => {
  console.error(e);
  document.getElementById('app')!.textContent = 'Gagal memuat game. Jalankan lewat server (npm start), bukan file://.';
});
