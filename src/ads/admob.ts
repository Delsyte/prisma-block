/**
 * Android build: talks to @capacitor-community/admob through the native bridge
 * (window.Capacitor.Plugins), so the web code needs no bundler.
 */
import { ADS } from '../config.js';
import { setBannerSpace, type AdProvider } from './types.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Plugin = any;

export function admobPlugin(): Plugin | undefined {
  const cap = (window as Plugin).Capacitor;
  return cap?.isNativePlatform?.() ? cap.Plugins?.AdMob : undefined;
}

export class AdMobAds implements AdProvider {
  private canRequest = true;
  private bannerShown = false;
  constructor(private readonly admob: Plugin) {}

  async init() {
    await this.admob.initialize({ initializeForTesting: ADS.testMode });
    await this.admob.addListener('bannerAdSizeChanged', (s: { height: number }) => setBannerSpace(s.height));
    try {
      // Google's consent form (required for EEA/UK users).
      let info = await this.admob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === 'REQUIRED') info = await this.admob.showConsentForm();
      this.canRequest = info.canRequestAds !== false;
    } catch { /* no consent form configured yet */ }
  }

  async showBanner() {
    if (!this.canRequest || this.bannerShown) return;
    this.bannerShown = true;
    await this.admob.showBanner({
      adId: ADS.units.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0, isTesting: ADS.testMode,
    });
  }

  async hideBanner() {
    this.bannerShown = false;
    setBannerSpace(0);
    await this.admob.removeBanner().catch(() => {});
  }

  async showInterstitial() {
    if (!this.canRequest) return;
    await this.admob.prepareInterstitial({ adId: ADS.units.interstitial, isTesting: ADS.testMode });
    await this.untilClosed(['interstitialAdDismissed', 'interstitialAdFailedToShow'], () => this.admob.showInterstitial());
  }

  async showRewarded() {
    if (!this.canRequest) return false;
    await this.admob.prepareRewardVideoAd({ adId: ADS.units.rewarded, isTesting: ADS.testMode });
    let earned = false;
    const handle = await this.admob.addListener('onRewardedVideoAdReward', () => { earned = true; });
    await this.untilClosed(['onRewardedVideoAdDismissed', 'onRewardedVideoAdFailedToShow'], () => this.admob.showRewardVideoAd());
    // The reward event can arrive just after the dismiss event.
    await new Promise(r => setTimeout(r, 300));
    await handle.remove();
    return earned;
  }

  private async untilClosed(events: string[], show: () => Promise<unknown>): Promise<void> {
    let close!: () => void;
    const closed = new Promise<void>(r => { close = r; });
    const handles = await Promise.all(events.map(e => this.admob.addListener(e, close)));
    try {
      show().catch(close);
      await closed;
    } finally {
      await Promise.all(handles.map(h => h.remove()));
    }
  }
}
