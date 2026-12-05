const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const root = path.join(__dirname, '..');
const svg = fs.readFileSync(path.join(root, 'assets', 'logo.svg'), 'utf8');

function render(size, outFile) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, png);
  console.log(`  ${size}x${size} -> ${path.relative(root, outFile)}`);
}

const androidRes = path.join(root, 'android', 'app', 'src', 'main', 'res');
const targets = [
  [1024, path.join(root, 'assets', 'icon.png')],
  [512, path.join(root, 'assets', 'icon-512.png')],
  [48, path.join(androidRes, 'mipmap-mdpi', 'ic_launcher.png')],
  [72, path.join(androidRes, 'mipmap-hdpi', 'ic_launcher.png')],
  [96, path.join(androidRes, 'mipmap-xhdpi', 'ic_launcher.png')],
  [144, path.join(androidRes, 'mipmap-xxhdpi', 'ic_launcher.png')],
  [192, path.join(androidRes, 'mipmap-xxxhdpi', 'ic_launcher.png')],
];

console.log('Rendering Lily icons:');
for (const [size, out] of targets) render(size, out);
