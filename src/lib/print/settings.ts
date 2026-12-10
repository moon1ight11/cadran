export interface PrintSettings {
    perSheet: number;
    gapMm: number;
}

export const PRINT_OPTIONS = [4, 6, 9] as const;

const STORAGE_KEY = "cadran.print-settings";

const DEFAULTS: PrintSettings = { perSheet: 6, gapMm: 4 };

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
