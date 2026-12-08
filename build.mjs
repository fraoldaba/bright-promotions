import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const outDir = path.join(__dirname, 'dist');
const entriesToCopy = ['index.html', 'styles.css', 'app.js', 'assets'];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const entry of entriesToCopy) {
  const src = path.join(__dirname, entry);
  const dest = path.join(outDir, entry);

  if (!fs.existsSync(src)) {
    throw new Error(`Missing required static entry: ${entry}`);
  }

  fs.cpSync(src, dest, { recursive: true });
}

console.log('Built static site into dist/');
