import { save } from './data/save.js';

const STRINGS: Record<string, [string, string]> = {
  adventure: ['Petualangan', 'Adventure'], adventureSub: ['50 level', '50 levels'],
  classic: ['Klasik', 'Classic'], classicSub: ['Tanpa akhir', 'Endless'],
  daily: ['Tantangan Harian', 'Daily Challenge'], shop: ['Toko', 'Shop'], settings: ['Pengaturan', 'Settings'], profile: ['Profil', 'Profile'],
  level: ['Level {n}', 'Level {n}'], easy: ['Pemula', 'Beginner'], medium: ['Menengah', 'Medium'], hard: ['Sulit', 'Hard'],
  score: ['Skor', 'Score'], moves: ['Langkah', 'Moves'], board: ['Papan {n}', 'Board {n}'], combo: ['COMBO x{n}', 'COMBO x{n}'],
  paused: ['Jeda', 'Paused'], resume: ['Lanjutkan', 'Resume'], restart: ['Ulangi', 'Restart'], home: ['Menu utama', 'Home'], next: ['Level berikutnya', 'Next level'],
  win: ['Level selesai!', 'Level cleared!'], timeUp: ['Waktu habis', "Time's up"], noMoves: ['Langkah habis', 'Out of moves'],
  revive: ['Lanjut ({c} koin)', 'Revive ({c} coins)'], reviveAd: ['Lanjut gratis (iklan)', 'Revive free (watch ad)'],
  skip: ['Lewati level ({c})', 'Skip level ({c})'], giveUp: ['Menyerah', 'Give up'], playAgain: ['Main lagi', 'Play again'],
  newHigh: ['REKOR BARU!', 'NEW HIGH SCORE!'], boardClear: ['Papan bersih! +{n}', 'Board clear! +{n}'],
  freeze: ['Bekukan', 'Freeze'], hammer: ['Palu', 'Hammer'], vacuum: ['Penyedot', 'Vacuum'], magnet: ['Magnet', 'Magnet'], hint: ['Petunjuk', 'Hint'],
  freezeDesc: ['Waktu berhenti 15 dtk (Klasik: 5 langkah gratis)', 'Stops the timer 15s (Classic: 5 free moves)'],
  hammerDesc: ['Hancurkan satu blok', 'Smash one block'],
  vacuumDesc: ['Sedot semua blok satu warna', 'Remove every block of one colour'],
  magnetDesc: ['Tarik keluar 2 blok terdekat pintunya', 'Pulls out the 2 blocks closest to their gates'],
  pickBlock: ['Ketuk sebuah blok', 'Tap a block'], cancel: ['Batal', 'Cancel'],
  adFail: ['Iklan belum tersedia', 'Ad not available'],
  noCoins: ['Koin tidak cukup', 'Not enough coins'], noHint: ['Geser blok lain untuk membuka ruang', 'Slide blocks to open some room'],
  boosters: ['Booster', 'Boosters'], special: ['Spesial', 'Special'], buy: ['Beli', 'Buy'], owned: ['Punya: {n}', 'Owned: {n}'],
  freeAd: ['Gratis (iklan)', 'Free (ad)'], freeCoins: ['Koin gratis', 'Free coins'], leftToday: ['Sisa {n} hari ini', '{n} left today'],
  removeAds: ['Hapus iklan', 'Remove ads'], removeAdsDesc: ['Tanpa banner & interstitial', 'No banner or interstitial ads'],
  starter: ['Paket Pemula', 'Starter Pack'], starterDesc: ['1500 koin + 3 tiap booster', '1500 coins + 3 of each booster'],
  demoBuy: ['Ambil (simulasi)', 'Get (simulated)'], demoNote: ['Pembelian simulasi: tidak ada pembayaran nyata.', 'Simulated purchase: no real payment.'],
  done: ['Sudah', 'Done'], music: ['Musik', 'Music'], sfx: ['Efek suara', 'Sound effects'], haptic: ['Getaran', 'Haptics'], language: ['Bahasa', 'Language'],
  reset: ['Hapus progres', 'Reset progress'], resetAsk: ['Hapus semua progres dan koin?', 'Erase all progress and coins?'],
  stats: ['Statistik', 'Statistics'], cleared: ['Level selesai', 'Levels cleared'], starsTotal: ['Total bintang', 'Total stars'],
  highScore: ['Skor tertinggi', 'High score'], bestCombo: ['Combo terbaik', 'Best combo'], mostBlocks: ['Blok terbanyak', 'Most blocks'],
  totalBlocks: ['Total blok keluar', 'Blocks released'], streak: ['Login beruntun', 'Login streak'], earned: ['Koin didapat', 'Coins earned'],
  leaderboard: ['Papan peringkat lokal', 'Local leaderboard'], achievements: ['Pencapaian', 'Achievements'], empty: ['Belum ada skor', 'No scores yet'],
  loginTitle: ['Bonus harian', 'Daily bonus'], loginDay: ['Hari ke-{n} beruntun', 'Day {n} streak'], claim: ['Klaim', 'Claim'],
  dailyIntro: ['Satu papan baru tiap hari. Hadiah 30–80 koin.', 'A new board every day. Win 30–80 coins.'],
  dailyDone: ['Hadiah hari ini sudah diambil', "Today's reward already claimed"], play: ['Main', 'Play'],
  unlocked: ['Pencapaian: {n}', 'Achievement: {n}'],
  tut1: ['Geser blok merah ke pintu merah di kiri.', 'Drag the red block to the red gate on the left.'],
  tut2: ['Blok hanya keluar lewat pintu sewarna yang cukup lebar.', 'Blocks leave only through a wide enough gate of their colour.'],
  tut3: ['Urutan penting: keluarkan blok yang menghalangi dulu.', 'Order matters: move the blocker out first.'],
};

export function t(key: string, vars: Record<string, string | number> = {}): string {
  const s = STRINGS[key]?.[save.settings.lang === 'id' ? 0 : 1] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}
