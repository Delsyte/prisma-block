import { ADS } from '../config.js';
import { setMuted } from '../audio.js';
import { save } from '../data/save.js';
import { admobPlugin, AdMobAds } from './admob.js';
import type { AdProvider } from './types.js';
import { NoAds, WebMockAds } from './web.js';

/** The only ad API the game uses. Ad failures never block gameplay. */
class Manager {
  private provider: AdProvider = new NoAds();
  private clears = 0;
  private nextAfter: number = ADS.interstitialEvery[0];
  private lastShown = 0;
  private busy = false;
  private wantBanner = false;

  async init(): Promise<void> {
    const native = admobPlugin();
    this.provider = native ? new AdMobAds(native) : ADS.webMockAds ? new WebMockAds() : new NoAds();
    await this.safe(() => this.provider.init(), undefined);
    await this.banner(this.wantBanner);
  }

  async banner(visible: boolean): Promise<void> {
    this.wantBanner = visible;
    await this.safe(() => (visible && !save.removeAds ? this.provider.showBanner() : this.provider.hideBanner()), undefined);
  }

  countClear(): void { this.clears++; }

  /** Call between screens or boards: shows an interstitial every 3-4 clears. */
  async between(): Promise<void> {
    if (this.clears >= this.nextAfter) await this.interstitial();
  }

  async returnedHome(): Promise<void> {
    if (this.clears > 0 && Date.now() - this.lastShown > ADS.interstitialMinGapMs) await this.interstitial();
  }

  async rewarded(): Promise<boolean> {
    return this.fullscreen(() => this.provider.showRewarded(), false);
  }

  private async interstitial(): Promise<void> {
    if (save.removeAds) return;
    const [min, max] = ADS.interstitialEvery;
    this.clears = 0;
    this.nextAfter = min + Math.floor(Math.random() * (max - min + 1));
    this.lastShown = Date.now();
    await this.fullscreen(() => this.provider.showInterstitial(), undefined);
  }

  private async fullscreen<T>(run: () => Promise<T>, fallback: T): Promise<T> {
    if (this.busy) return fallback;
    this.busy = true;
    setMuted(true);
    try { return await this.safe(run, fallback); }
    finally { this.busy = false; setMuted(false); }
  }

  private async safe<T>(run: () => Promise<T>, fallback: T): Promise<T> {
    try { return await run(); }
    catch (e) { console.warn('[ads]', e); return fallback; }
  }
}

export const AdManager = new Manager();
