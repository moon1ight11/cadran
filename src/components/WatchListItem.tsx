import type { Watch } from "../types";
import Icon from "./Icon";
import { getBrandById, getCountryById } from "../lib/dictionaries";

interface WatchListItemProps {
    watch: Watch;
    index: number;
    expanded: boolean;
    onToggleSpecs: () => void;
    onEdit: () => void;
    onDelete: () => void;
    onPrint: () => void;
}

export default function WatchListItem({ watch, index, expanded, onToggleSpecs, onEdit, onDelete, onPrint }: WatchListItemProps) {
    const visibleSpecs = expanded ? watch.specs : watch.specs.slice(0, 3);

    return (
        <article className="watch-item-card" style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}>
            <div className="watch-image-container">
                {watch.photoUrl ? (
                    <img src={watch.photoUrl} alt={watch.model} />
                ) : (
                    <span className="no-photo">Нет фото</span>
                )}
            </div>

            <div className="watch-info">
                <h3 className="watch-title">
                    {watch.brandIds.map((id) => getBrandById(id)?.name || id).join(" × ")} — {watch.model}
                </h3>

                <div className="watch-meta">
                    {watch.countryIds.map((id) => getCountryById(id)?.name || id).join(", ")} • {watch.year || "—"} •{" "}
                    {watch.status === "original" ? "Оригинал" : "Реплика"}
                </div>

                <button type="button" className="watch-specs" onClick={onToggleSpecs}>
                    {visibleSpecs.map((spec, i) => (
                        <span className="watch-spec" key={i}>
                            <strong>{spec.key}:</strong> {spec.value}
                        </span>
                    ))}
                    {!expanded && watch.specs.length > 3 && (
                        <span className="more-specs">Показать все ({watch.specs.length})</span>
                    )}
                </button>

                <div className="watch-actions">
                    <button className="btn-icon" onClick={onEdit} title="Редактировать">
                        <Icon name="edit" />
                    </button>
                    <button className="btn-icon btn-danger" onClick={onDelete} title="Удалить">
                        <Icon name="trash" />
                    </button>
                    <button className="btn-icon" onClick={onPrint} title="Печать">
                        <Icon name="print" />
                    </button>
                </div>
            </div>
        </article>
    );
}
