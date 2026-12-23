/**
 * Placeholder ads for the browser build. AdMob only serves native apps; for a
 * public website, swap this provider for Google's H5 games ads (AdSense).
 */
import { setBannerSpace, type AdProvider } from './types.js';

function overlay(seconds: number, rewarded: boolean): Promise<boolean> {
  return new Promise(resolve => {
    const el = document.createElement('div');
    el.className = 'mock-ad';
    el.innerHTML = `<div class="mock-tag">TEST AD</div><div class="mock-art">▶</div>
      <p>${rewarded ? 'Rewarded ad' : 'Interstitial ad'} (placeholder)</p><p class="mock-count"></p><button class="mock-close">✕</button>`;
    document.body.append(el);
    let left = seconds;
    const count = el.querySelector('.mock-count')!;
    const tick = () => { count.textContent = left > 0 ? String(left) : (rewarded ? '✓ Reward' : ''); };
    tick();
    const id = setInterval(() => { left--; tick(); if (left <= 0) clearInterval(id); }, 1000);
    el.querySelector('button')!.addEventListener('click', () => {
      clearInterval(id);
      el.remove();
      resolve(left <= 0);
    });
  });
}

export class WebMockAds implements AdProvider {
  private banner: HTMLElement | null = null;
  async init() {}
  async showBanner() {
    if (!this.banner) {
      this.banner = document.createElement('div');
      this.banner.className = 'mock-banner';
      this.banner.textContent = 'TEST AD · Banner 320×50';
      document.body.append(this.banner);
    }
    setBannerSpace(56);
  }
  async hideBanner() {
    this.banner?.remove();
    this.banner = null;
    setBannerSpace(0);
  }
  async showInterstitial() { await overlay(3, false); }
  showRewarded() { return overlay(5, true); }
}

export class NoAds implements AdProvider {
  async init() {}
  async showBanner() {}
  async hideBanner() {}
  async showInterstitial() {}
  async showRewarded() { return false; }
}
