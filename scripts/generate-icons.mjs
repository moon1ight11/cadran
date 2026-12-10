// Рендерит src-tauri/icons/icon.svg в PNG, из которого `tauri icon` собирает весь набор иконок.
// Использование: npm run icons
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "src-tauri/icons/icon.svg");
const target = resolve(root, "src-tauri/icons/source-1024.png");

await mkdir(dirname(target), { recursive: true });

const png = await sharp(source, { density: 1024 })
    .resize(1024, 1024, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

await writeFile(target, png);
console.log(`rendered ${target} (${png.length} bytes)`);
console.log("next: npx tauri icon src-tauri/icons/source-1024.png");
