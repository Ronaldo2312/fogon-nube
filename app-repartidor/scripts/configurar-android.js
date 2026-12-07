// Ajusta el proyecto Android que genera "npx cap add android":
// permisos de ubicación en segundo plano, texto de la notificación e ícono de la app.
const fs = require('fs');
const path = require('path');
const { png } = require('../../api/icon.js');

const main = path.join(__dirname, '..', 'android', 'app', 'src', 'main');
const res = path.join(main, 'res');

// 1) Permisos
const manifestPath = path.join(main, 'AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');
const permisos = [
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_FINE_LOCATION',
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_LOCATION',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.WAKE_LOCK'
].filter(p => !manifest.includes(`"${p}"`))
  .map(p => `    <uses-permission android:name="${p}" />`);
permisos.push('    <uses-feature android:name="android.hardware.location.gps" android:required="false" />');
manifest = manifest.replace('</manifest>', permisos.join('\n') + '\n</manifest>');
fs.writeFileSync(manifestPath, manifest);

// 2) Notificación que ve el repartidor mientras el GPS trabaja
const stringsPath = path.join(res, 'values', 'strings.xml');
let strings = fs.readFileSync(stringsPath, 'utf8');
if (!strings.includes('capacitor_background_geolocation_notification_channel_name')) {
  strings = strings.replace('</resources>',
    '    <string name="capacitor_background_geolocation_notification_channel_name">Reparto en curso</string>\n' +
    '    <string name="capacitor_background_geolocation_notification_color">#D93A26</string>\n</resources>');
  fs.writeFileSync(stringsPath, strings);
}

// 3) Ícono de la llama (versión amarilla del repartidor)
fs.rmSync(path.join(res, 'mipmap-anydpi-v26'), { recursive: true, force: true });
const tamanos = { 'mipmap-mdpi': 48, 'mipmap-hdpi': 72, 'mipmap-xhdpi': 96, 'mipmap-xxhdpi': 144, 'mipmap-xxxhdpi': 192 };
for (const [carpeta, s] of Object.entries(tamanos)) {
  const dir = path.join(res, carpeta);
  fs.mkdirSync(dir, { recursive: true });
  const img = png(s, 'rep');
  for (const nombre of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) fs.writeFileSync(path.join(dir, nombre), img);
}
console.log('Android configurado: permisos, notificación e ícono.');
