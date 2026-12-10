// Печатает в stdout секцию CHANGELOG.md для указанной версии.
// Использование: node scripts/release-notes.mjs v0.2.0
import { readFileSync } from "node:fs";

const changelogPath = new URL("../CHANGELOG.md", import.meta.url);
const version = (process.argv[2] ?? "").trim().replace(/^v/, "");

if (!version) {
    console.error("Укажите версию: node scripts/release-notes.mjs v0.2.0");
    process.exit(1);
}

const lines = readFileSync(changelogPath, "utf8").split(/\r?\n/);
const startIndex = lines.findIndex((line) => line.startsWith(`## [${version}]`));

if (startIndex === -1) {
    console.log(`Релиз ${version}.`);
    console.error(`Секция «## [${version}]» не найдена в CHANGELOG.md`);
    process.exit(0);
}

const body = [];
for (let i = startIndex + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## [")) break;
    body.push(lines[i]);
}

const text = body.join("\n").trim();
console.log(text.length > 0 ? text : `Релиз ${version}.`);
