// Ajusta el proyecto iPhone que genera "npx cap add ios":
// permisos de ubicación (también con la pantalla bloqueada), cámara e ícono de la app.
const fs = require('fs');
const path = require('path');
const { png } = require('../../api/icon.js');

const app = path.join(__dirname, '..', 'ios', 'App', 'App');

// 1) Permisos y GPS en segundo plano (Info.plist)
const plistPath = path.join(app, 'Info.plist');
let plist = fs.readFileSync(plistPath, 'utf8');
const textos = {
  NSLocationWhenInUseUsageDescription: 'Tu ubicación se envía al cliente mientras llevas su pedido, para que vea dónde viene su moto.',
  NSLocationAlwaysAndWhenInUseUsageDescription: 'Con el GPS activo, tu ubicación se sigue enviando aunque bloquees el celular, solo durante tu turno de reparto.',
  NSCameraUsageDescription: 'Para tomar la foto de evidencia al entregar cada pedido.',
  NSPhotoLibraryUsageDescription: 'Para elegir la foto de evidencia de la entrega.'
};
let extra = '';
for (const [k, v] of Object.entries(textos)) if (!plist.includes(`<key>${k}</key>`)) extra += `\t<key>${k}</key>\n\t<string>${v}</string>\n`;
if (!plist.includes('<key>UIBackgroundModes</key>')) extra += '\t<key>UIBackgroundModes</key>\n\t<array>\n\t\t<string>location</string>\n\t</array>\n';
if (!plist.includes('<key>ITSAppUsesNonExemptEncryption</key>')) extra += '\t<key>ITSAppUsesNonExemptEncryption</key>\n\t<false/>\n';
const fin = plist.lastIndexOf('</dict>');
plist = plist.slice(0, fin) + extra + plist.slice(fin);
fs.writeFileSync(plistPath, plist);

// 2) Ícono de la llama (versión amarilla del repartidor), 1024x1024 sin transparencia
const iconos = path.join(app, 'Assets.xcassets', 'AppIcon.appiconset');
const img = png(1024, 'rep');
const pngs = fs.readdirSync(iconos).filter(f => f.endsWith('.png'));
for (const f of pngs.length ? pngs : ['AppIcon-512@2x.png']) fs.writeFileSync(path.join(iconos, f), img);

console.log('iPhone configurado: permisos de ubicación y cámara, GPS en segundo plano e ícono.');
