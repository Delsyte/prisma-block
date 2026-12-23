/** Every ID and tunable number lives here. */
export const ADS = {
  /** true = Google's demo ad units (safe to click). Set to false only with your own IDs below. */
  testMode: true,
  appId: 'ca-app-pub-3940256099942544~3347511713',
  units: {
    banner: 'ca-app-pub-3940256099942544/9214589741',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
  },
  /** Browser build only: show placeholder ads. Set false before publishing the web version. */
  webMockAds: true,
  interstitialEvery: [3, 4] as const,
  interstitialMinGapMs: 90_000,
};

export const ECONOMY = {
  startCoins: 400,
  prices: { freeze: 90, hammer: 100, vacuum: 150, magnet: 120, hint: 50, revive: 200, skip: 300, removeAds: 2800 },
  rewardedPerDay: 8,
  rewardedCoins: [50, 100] as const,
};

export const RULES = {
  freezeSeconds: 15,
  freezeMoves: 5,
  classicStartMoves: 30,
  reviveSeconds: 30,
  reviveMoves: 10,
  maxRevives: 2,
};
