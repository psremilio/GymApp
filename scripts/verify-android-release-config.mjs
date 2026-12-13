#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relativePath) => JSON.parse(fs.readFileSync(path.join(projectRoot, relativePath), 'utf8'));
const readText = (relativePath) => fs.readFileSync(path.join(projectRoot, relativePath), 'utf8');

const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
};

const app = readJson('app.json').expo;
const eas = readJson('eas.json');
const buildScript = readText('scripts/build-android-local.ps1');

const pluginOptions = (name) => {
  const plugin = (app.plugins || []).find((entry) =>
    Array.isArray(entry) ? entry[0] === name : entry === name
  );
  return Array.isArray(plugin) ? plugin[1] || {} : {};
};

const androidPermissions = new Set(app.android?.permissions || []);
const blockedPermissions = new Set(app.android?.blockedPermissions || []);
const camera = pluginOptions('expo-camera');
const imagePicker = pluginOptions('expo-image-picker');
const notifications = pluginOptions('expo-notifications');
const studioBackground = '#E9E3D5';
const studioPrimary = '#173F2A';

check(app.name === 'Gym App', 'expo.name must use the readable Gym App label');
check(app.version === '1.1.0', 'expo.version must be 1.1.0');
check(app.android?.versionCode === 35, 'expo.android.versionCode must be 35');
check(app.android?.allowBackup === false, 'expo.android.allowBackup must be false');
check(app.backgroundColor === studioBackground, `expo.backgroundColor must be ${studioBackground}`);
check(app.splash?.backgroundColor === studioBackground, `Splash background must be ${studioBackground}`);
check(app.android?.adaptiveIcon?.backgroundColor === studioBackground, `Adaptive icon background must be ${studioBackground}`);
check(app.web?.themeColor === studioPrimary, `PWA themeColor must be ${studioPrimary}`);
check(app.web?.backgroundColor === studioBackground, `PWA backgroundColor must be ${studioBackground}`);
check(app.web?.barStyle === 'default', 'PWA status bar style must be default for the light Studio background');
check(notifications.color === studioPrimary, `Notification accent must be ${studioPrimary}`);

check(androidPermissions.has('android.permission.CAMERA'), 'CAMERA permission must remain enabled for barcode scanning');
check(androidPermissions.has('android.permission.POST_NOTIFICATIONS'), 'POST_NOTIFICATIONS permission must remain enabled');
check(!androidPermissions.has('android.permission.RECORD_AUDIO'), 'RECORD_AUDIO must not be explicitly requested');
check(!androidPermissions.has('android.permission.SYSTEM_ALERT_WINDOW'), 'SYSTEM_ALERT_WINDOW must not be explicitly requested');
check(blockedPermissions.has('android.permission.RECORD_AUDIO'), 'RECORD_AUDIO must be blocked against dependency manifests');
check(blockedPermissions.has('android.permission.SYSTEM_ALERT_WINDOW'), 'SYSTEM_ALERT_WINDOW must be blocked against dependency manifests');
check(camera.recordAudioAndroid === false, 'expo-camera recordAudioAndroid must be false');
check(imagePicker.microphonePermission === false, 'expo-image-picker microphonePermission must be false');
check(typeof imagePicker.photosPermission === 'string' && imagePicker.photosPermission.length > 0, 'Photo picker permission explanation must remain configured');

check(eas.build?.preview?.channel === 'preview', 'EAS preview profile must use the preview update channel');
check(eas.build?.production?.channel === 'production', 'EAS production profile must use the production update channel');

check(/\[switch\]\$Universal/.test(buildScript), 'Local build script must expose an explicit -Universal switch');
check(
  /\$architectures\s*=\s*if\s*\(\$Universal\)\s*\{\s*'armeabi-v7a,arm64-v8a,x86,x86_64'\s*\}\s*else\s*\{\s*'arm64-v8a'\s*\}/s.test(buildScript),
  'Local build script must default to arm64-v8a and make universal output opt-in'
);
check(/Set-GradleProperty\s+'reactNativeArchitectures'\s+\$architectures/.test(buildScript), 'Selected architecture must be applied to Gradle');
check(/gym-app-\$appVersionName-\$artifactArchitecture-release\.apk/.test(buildScript), 'Versioned architecture-specific APK output name is missing');
check(/\$studioBackgroundColor\s*=\s*\[string\]\$expoConfig\.backgroundColor/.test(buildScript), 'Native system bar color must come from Expo backgroundColor');
check(/android:statusBarColor[\s\S]*\$studioBackgroundColor/.test(buildScript), 'Android status bar must use the Studio background color');
check(/android:navigationBarColor[\s\S]*\$studioBackgroundColor/.test(buildScript), 'Android navigation bar must use the Studio background color');
check(!/#ffffff/i.test(buildScript), 'Local Android generation must not retain a hard-coded white system bar color');

check(/EAS Android signing material is missing/.test(buildScript), 'Missing EAS signing material must cause an explicit failure');
check(/APK signer certificate does not match the configured EAS production credential/.test(buildScript), 'Built APK certificate must be checked against the EAS credential');
check(!/gymapp-local-release\.p12/.test(buildScript), 'Conflicting local fallback keystore must not be used');
check(!/-genkeypair/.test(buildScript), 'Build script must not generate a fallback signing key');
check(!/Write-Host[^\n]*(storePassword|keyPassword)/i.test(buildScript), 'Build script must never log signing passwords');

if (failures.length > 0) {
  console.error('Android release configuration verification failed:');
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log(JSON.stringify({
  ok: true,
  version: app.version,
  versionCode: app.android.versionCode,
  defaultApkArchitecture: 'arm64-v8a',
  universalApkOptIn: true,
  appearance: {
    name: app.name,
    background: studioBackground,
    primary: studioPrimary,
    statusBarStyle: app.web.barStyle,
  },
  allowBackup: app.android.allowBackup,
  blockedPermissions: [...blockedPermissions].sort(),
  updateChannels: {
    preview: eas.build.preview.channel,
    production: eas.build.production.channel,
  },
  signingPolicy: 'existing EAS production credential required and certificate verified',
}, null, 2));
