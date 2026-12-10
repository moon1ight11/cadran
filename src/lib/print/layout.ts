// Размер листа A4 в миллиметрах и поля печати
export const PAGE = { width: 210, height: 297, margin: 8 } as const;

export interface SheetLayout {
    columns: number;
    rows: number;
    perSheet: number;
}

// Столбцов подбираем по пропорциям карточки, но не больше, чем влезает в лист
export function layoutFor(perSheet: number, cardWidthMm: number, cardHeightMm: number, gapMm: number): SheetLayout {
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
