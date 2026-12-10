import { Watch, CardPreset } from "../types";
import { getBrandById, getCountryById, brandLogoUrl, countryFlagUrl } from "./dictionaries";

export interface PrintSettings {
    perSheet: number;
    gapMm: number;
}

const STORAGE_KEY = "cadran.print-settings";

export const PRINT_OPTIONS = [4, 6, 9] as const;

const DEFAULTS: PrintSettings = { perSheet: 6, gapMm: 4 };

const PAGE = { width: 210, height: 297, margin: 8 };

export function loadPrintSettings(): PrintSettings {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return DEFAULTS;
        const parsed = JSON.parse(raw);
        return {
            perSheet: PRINT_OPTIONS.includes(parsed.perSheet) ? parsed.perSheet : DEFAULTS.perSheet,
            gapMm: typeof parsed.gapMm === "number" && parsed.gapMm > 0 ? parsed.gapMm : DEFAULTS.gapMm,
        };
    } catch {
        return DEFAULTS;
    }
}

export function savePrintSettings(settings: PrintSettings) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

function escapeHtml(value: string | number | null | undefined): string {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// Столбцов подбираем по пропорциям карточки, но не больше, чем влезает в лист
function layoutFor(perSheet: number, cardWidthMm: number, cardHeightMm: number, gapMm: number) {
    const usableWidth = PAGE.width - PAGE.margin * 2;
    const usableHeight = PAGE.height - PAGE.margin * 2;

    const maxColumns = Math.max(1, Math.floor((usableWidth + gapMm) / (cardWidthMm + gapMm)));
    const maxRows = Math.max(1, Math.floor((usableHeight + gapMm) / (cardHeightMm + gapMm)));

    let best: { columns: number; rows: number } | null = null;

    for (let columns = 1; columns <= maxColumns; columns++) {
        const rows = Math.ceil(perSheet / columns);
        if (rows > maxRows) continue;

        const waste = columns * rows - perSheet;
        // Минимум пустых мест, при равенстве — меньше колонок (карточки вертикальные)
        if (!best || waste < best.columns * best.rows - perSheet) {
            best = { columns, rows };
        }
    }

    if (!best) best = { columns: maxColumns, rows: maxRows };

    return { ...best, perSheet: Math.min(perSheet, best.columns * best.rows) };
}

function renderCard(watch: Watch, cardWidthMm: number, cardHeightMm: number): string {
    const base = Math.max(6, cardWidthMm * 0.2);

    const logos = watch.brandIds
        .map((id) => getBrandById(id))
        .map((brand) => ({ brand, url: brandLogoUrl(brand) }))
        .filter((item) => item.url)
        .map(({ brand, url }) => `<img src="${url}" alt="${escapeHtml(brand!.name)}" />`)
        .join("");

    const flags = watch.countryIds
        .map((id) => getCountryById(id))
        .map((country) => ({ country, url: countryFlagUrl(country) }))
        .filter((item) => item.url)
        .map(({ country, url }) => `<img src="${url}" alt="${escapeHtml(country!.name)}" class="flag-img" />`)
        .join("");

    const specs = watch.specs
        .filter((spec) => spec.key.trim() || spec.value.trim())
        .map(
            (spec) =>
                `<div class="spec"><span class="spec-key">${escapeHtml(spec.key)}:</span> ${escapeHtml(spec.value)}</div>`
        )
        .join("");

    return `
        <div class="card" style="width: ${cardWidthMm}mm; height: ${cardHeightMm}mm; font-size: ${base.toFixed(2)}pt;">
            <div class="header">
                <div class="brand">${logos}</div>
                <div class="flag">${flags}</div>
            </div>
            <div class="model">${escapeHtml(watch.model)}</div>
            <div class="status">${watch.status === "original" ? "✓ Original" : "✕ Replica"}</div>
            <div class="year">${escapeHtml(watch.year)}</div>
            <div class="specs">${specs}</div>
        </div>
    `;
}

export function buildPrintHtml(watches: Watch[], preset: CardPreset, settings: PrintSettings): string {
    const { widthMm, heightMm } = preset;
    const { gapMm } = settings;
    const layout = layoutFor(settings.perSheet, widthMm, heightMm, gapMm);

    const sheets: Watch[][] = [];
    for (let i = 0; i < watches.length; i += layout.perSheet) {
        sheets.push(watches.slice(i, i + layout.perSheet));
    }

    const sheetsHtml = sheets
        .map(
            (pageWatches) => `
            <div class="sheet" style="gap: ${gapMm}mm; grid-template-columns: repeat(${layout.columns}, ${widthMm}mm);">
                ${pageWatches.map((watch) => renderCard(watch, widthMm, heightMm)).join("")}
            </div>
        `
        )
        .join("");

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            @font-face {
              font-family: 'Excalifont';
              src: url('/fonts/Excalifont-Regular.woff2') format('woff2');
              unicode-range: U+20-7E, U+A0-A3, U+A5-A6, U+A8-AB, U+AD-B1, U+B4, U+B6-B8, U+BA-FF, U+2013-2014, U+2018-201A, U+201C-201E, U+2020, U+2022, U+2024-2026, U+20AC, U+2122, U+2212;
            }
            @font-face {
              font-family: 'Excalifont';
              src: url('/fonts/Excalifont-Latin-Ext.woff2') format('woff2');
              unicode-range: U+100-130, U+132-137, U+139-149, U+14C-151, U+154-17E, U+1E80-1E85, U+1EF2-1EF3;
            }
            @font-face {
              font-family: 'Excalifont';
              src: url('/fonts/Excalifont-Cyrillic.woff2') format('woff2');
              unicode-range: U+400-45F, U+490-491, U+2116;
            }
            @font-face {
              font-family: 'Caveat';
              src: url('/fonts/Caveat-Latin.woff2') format('woff2');
              unicode-range: U+0000-00FF, U+2000-206F, U+20AC, U+2122;
            }
            @font-face {
              font-family: 'Caveat';
              src: url('/fonts/Caveat-Cyrillic.woff2') format('woff2');
              unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116;
            }

            @page { size: A4 portrait; margin: 0; }

            html, body {
              margin: 0;
              padding: 0;
              background: #fff;
              color: #000;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }

            body { font-family: 'Excalifont', 'Caveat', cursive; line-height: 1.35; }

            .sheet {
              width: ${PAGE.width}mm;
              height: ${PAGE.height}mm;
              box-sizing: border-box;
              padding: ${PAGE.margin}mm;
              display: grid;
              justify-content: center;
              align-content: center;
              break-after: page;
              page-break-after: always;
            }
            .sheet:last-child { break-after: auto; page-break-after: auto; }

            .card {
              box-sizing: border-box;
              border: 1px solid #111;
              border-radius: 3mm;
              padding: 3.5mm;
              display: flex;
              flex-direction: column;
              overflow: hidden;
              break-inside: avoid;
              page-break-inside: avoid;
            }
            .header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              gap: 2mm;
              margin-bottom: 2mm;
              min-height: 6mm;
            }
            .brand { display: flex; gap: 2mm; align-items: center; min-width: 0; }
            .brand img { max-height: 6mm; max-width: 16mm; object-fit: contain; }
            .flag { display: flex; gap: 1.5mm; flex-shrink: 0; }
            .flag-img { width: 8mm; height: 5mm; object-fit: cover; border: 1px solid #ccc; }
            .model {
              font-size: 1.35em;
              font-weight: 600;
              line-height: 1.15;
              margin-bottom: 1.5mm;
              overflow-wrap: anywhere;
            }
            .status { margin-bottom: 0.5mm; }
            .year { margin-bottom: 2mm; }
            .specs { font-size: 0.85em; line-height: 1.35; overflow: hidden; }
            .spec { margin-bottom: 0.5mm; overflow-wrap: anywhere; }
            .spec-key { font-weight: 600; }
          </style>
        </head>
        <body>
          ${sheetsHtml}
          <script>
            (async function () {
              try { await document.fonts.ready; } catch (e) {}
              window.focus();
              window.print();
            })();
          </script>
        </body>
      </html>
    `;
}

function openPrintWindow(html: string) {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "1px";
    iframe.style.height = "1px";
    iframe.style.opacity = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const cleanup = () => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    };

    const doc = iframe.contentWindow?.document;
    if (!doc) {
        cleanup();
        throw new Error("Не удалось открыть окно печати");
    }

    doc.open();
    doc.write(html);
    doc.close();

    iframe.contentWindow!.onafterprint = () => setTimeout(cleanup, 300);
    // Страховка, если браузер не пришлёт afterprint
    setTimeout(cleanup, 60000);
}

export function printCards(watches: Watch[], preset: CardPreset, settings: PrintSettings = loadPrintSettings()) {
    if (watches.length === 0) return;
    openPrintWindow(buildPrintHtml(watches, preset, settings));
}
