// Run after `npx cap add android`: AdMob app ID, permissions, portrait, icons, version.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { ADS } from '../dist/js/config.js';

const manifest = 'android/app/src/main/AndroidManifest.xml';
let xml = readFileSync(manifest, 'utf8');
if (!xml.includes('com.google.android.gms.ads.APPLICATION_ID')) {
  xml = xml.replace('</application>', `    <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${ADS.appId}" />\n    </application>`);
  xml = xml.replace('<activity', '<activity\n            android:screenOrientation="portrait"');
  xml = xml.replace('</manifest>', '    <uses-permission android:name="android.permission.VIBRATE" />\n</manifest>');
}
writeFileSync(manifest, xml);

rmSync('android/app/src/main/res/mipmap-anydpi-v26', { recursive: true, force: true });
cpSync('android-res', 'android/app/src/main/res', { recursive: true });

const gradle = 'android/app/build.gradle';
const code = process.env.GITHUB_RUN_NUMBER ?? '1';
writeFileSync(gradle, readFileSync(gradle, 'utf8').replace(/versionCode \d+/, `versionCode ${code}`));
console.log('Android project patched (versionCode ' + code + ')');
