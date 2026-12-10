import { useMemo, useState } from "react";
import type { Watch } from "../types";
import { getBrandById, getCountryById } from "../lib/dictionaries";

export function useWatchSearch(watches: Watch[]) {
    const [query, setQuery] = useState("");
    const normalized = query.trim().toLowerCase();

    const filtered = useMemo(() => {
        if (!normalized) return watches;

        return watches.filter((watch) => {
            const haystack = [
                watch.model,
                watch.year,
                ...watch.brandIds.map((id) => getBrandById(id)?.name ?? id),
                ...watch.countryIds.map((id) => getCountryById(id)?.name ?? id),
                ...watch.specs.flatMap((spec) => [spec.key, spec.value]),
            ]
                .join(" ")
                .toLowerCase();

            return haystack.includes(normalized);
        });
    }, [watches, normalized]);

    return { query, setQuery, filtered, isFiltering: normalized.length > 0 };
}
