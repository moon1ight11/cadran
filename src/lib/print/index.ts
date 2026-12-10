import type { Watch, CardPreset } from "../../types";
import { buildPrintHtml } from "./html";
import { loadPrintSettings } from "./settings";
import type { PrintSettings } from "./settings";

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

export { PRINT_OPTIONS, loadPrintSettings, savePrintSettings } from "./settings";
export type { PrintSettings } from "./settings";
