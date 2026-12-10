import Icon, { type IconName } from "./Icon";

interface EmptyStateProps {
    icon?: IconName;
    title: string;
    description?: string;
    actionLabel?: string;
    onAction?: () => void;
}

export default function EmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps) {
    return (
        <div className="empty-state">
            {icon && (
                <div className="empty-state-icon" aria-hidden="true">
                    <Icon name={icon} size={26} />
                </div>
            )}
            <h3 className="empty-state-title">{title}</h3>
            {description && <p className="empty-state-text">{description}</p>}
            {actionLabel && onAction && (
                <button className="btn-primary" onClick={onAction}>
                    {actionLabel}
                </button>
            )}
        </div>
    );
}
