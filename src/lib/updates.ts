import { fetch } from "@tauri-apps/plugin-http";

export const REPO = "moon1ight11/cadran";
export const RELEASES_URL = `https://github.com/${REPO}/releases`;

const LATEST_RELEASE_URL = `https://api.github.com/repos/${REPO}/releases/latest`;
const LAST_CHECK_KEY = "cadran.last-update-check";

export interface ReleaseInfo {
    version: string;
    name: string;
    url: string;
    publishedAt: string;
    notes: string;
}

export function normalizeVersion(value: string): string {
    return value.trim().replace(/^v/i, "");
}

function versionParts(value: string): number[] {
    return normalizeVersion(value)
        .split(/[.+-]/)
        .map((part) => {
            const parsed = Number.parseInt(part, 10);
            return Number.isFinite(parsed) ? parsed : 0;
        });
}

export function compareVersions(left: string, right: string): number {
    const a = versionParts(left);
    const b = versionParts(right);
    const length = Math.max(a.length, b.length);

    for (let i = 0; i < length; i++) {
        const diff = (a[i] ?? 0) - (b[i] ?? 0);
        if (diff !== 0) return diff > 0 ? 1 : -1;
    }
    return 0;
}

export function isNewerVersion(latest: string, current: string): boolean {
    return compareVersions(latest, current) > 0;
}

/**
 * Возвращает null, если релизов нет или репозиторий ещё закрыт (GitHub отдаёт 404 в обоих случаях).
 */
export async function fetchLatestRelease(): Promise<ReleaseInfo | null> {
    let response;
    try {
        response = await fetch(LATEST_RELEASE_URL, {
            headers: {
                Accept: "application/vnd.github+json",
                "User-Agent": "Cadran",
            },
        });
    } catch {
        throw new Error("Не удалось связаться с GitHub. Проверьте подключение к интернету.");
    }

    if (response.status === 404) return null;
    if (response.status === 403) {
        throw new Error("GitHub временно ограничил запросы. Попробуйте позже.");
    }
    if (!response.ok) {
        throw new Error(`GitHub ответил ошибкой ${response.status}. Попробуйте позже.`);
    }

    const data = await response.json();
    const version = normalizeVersion(String(data.tag_name ?? data.name ?? ""));
    if (!version) return null;

    return {
        version,
        name: String(data.name || data.tag_name || version),
        url: String(data.html_url || RELEASES_URL),
        publishedAt: String(data.published_at || ""),
        notes: String(data.body || "").trim(),
    };
}

export function loadLastCheck(): Date | null {
    const raw = localStorage.getItem(LAST_CHECK_KEY);
    if (!raw) return null;

    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function rememberCheck(date: Date) {
    localStorage.setItem(LAST_CHECK_KEY, date.toISOString());
}

export function formatCheckDate(date: Date | null): string {
    if (!date) return "ещё не проверяли";
    return date.toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}
