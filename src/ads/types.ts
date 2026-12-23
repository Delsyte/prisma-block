export interface AdProvider {
  init(): Promise<void>;
  showBanner(): Promise<void>;
  hideBanner(): Promise<void>;
  showInterstitial(): Promise<void>;
  /** Resolves true only if the player earned the reward. */
  showRewarded(): Promise<boolean>;
}

export function setBannerSpace(px: number): void {
  document.documentElement.style.setProperty('--banner', px + 'px');
}
