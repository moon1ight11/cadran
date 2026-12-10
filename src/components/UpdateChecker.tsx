import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
    RELEASES_URL,
    ReleaseInfo,
    fetchLatestRelease,
    formatCheckDate,
    isNewerVersion,
    loadLastCheck,
    rememberCheck,
} from "../lib/updates";

type Status = "idle" | "checking" | "error";

export default function UpdateChecker() {
    const [currentVersion, setCurrentVersion] = useState("");
    const [status, setStatus] = useState<Status>("idle");
    const [release, setRelease] = useState<ReleaseInfo | null>(null);
    const [upToDate, setUpToDate] = useState(false);
    const [error, setError] = useState("");
    const [checkedAt, setCheckedAt] = useState<Date | null>(() => loadLastCheck());

    useEffect(() => {
        getVersion()
            .then(setCurrentVersion)
            .catch(() => setCurrentVersion("dev"));
    }, []);

    const check = async () => {
        setStatus("checking");
        setError("");
        setRelease(null);
        setUpToDate(false);

        try {
            const version = currentVersion || (await getVersion().catch(() => "0.0.0"));
            const latest = await fetchLatestRelease();

            const now = new Date();
            setCheckedAt(now);
            rememberCheck(now);

            if (!latest) {
                setError("Релизов пока нет: репозиторий закрыт или ещё не публиковался.");
                setStatus("error");
                return;
            }

            if (isNewerVersion(latest.version, version)) {
                setRelease(latest);
            } else {
                setUpToDate(true);
            }
            setStatus("idle");
        } catch (e) {
            setError(e instanceof Error ? e.message : "Не удалось проверить обновления");
            setStatus("error");
        }
    };

    const openRelease = async (url: string) => {
        try {
            await openUrl(url);
        } catch {
            setError("Не удалось открыть браузер. Ссылка: " + url);
        }
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                <button onClick={check} disabled={status === "checking"} className="btn-primary" style={{ padding: "8px 16px" }}>
                    {status === "checking" ? "Проверяем..." : "Проверить обновления"}
                </button>
                <button onClick={() => openRelease(RELEASES_URL)} style={{ padding: "8px 16px" }}>
                    Все релизы на GitHub
                </button>
                <span style={{ color: "var(--text-muted)", fontSize: "13px" }}>
                    Версия {currentVersion || "…"} · проверка: {formatCheckDate(checkedAt)}
                </span>
            </div>

            {upToDate && (
                <div className="update-note update-note-success">
                    Установлена последняя версия. Обновлений нет.
                </div>
            )}

            {error && <div className="update-note update-note-error">{error}</div>}

            {release && (
                <div className="update-note update-note-available">
                    <div style={{ fontWeight: 600, marginBottom: "6px" }}>
                        Доступна версия {release.version}
                        {release.publishedAt && (
                            <span style={{ fontWeight: 400, color: "var(--text-muted)" }}>
                                {" "}
                                · {new Date(release.publishedAt).toLocaleDateString("ru-RU")}
                            </span>
                        )}
                    </div>
                    {release.notes && <pre className="update-changelog">{release.notes}</pre>}
                    <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                        <button onClick={() => openRelease(release.url)} className="btn-primary" style={{ padding: "8px 16px" }}>
                            Скачать обновление
                        </button>
                        <button onClick={() => openRelease(RELEASES_URL)} style={{ padding: "8px 16px" }}>
                            Что нового
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
