interface EmptyStateProps {
    icon: string;
    title: string;
    description?: string;
    actionLabel?: string;
    onAction?: () => void;
}

export default function EmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps) {
    return (
        <div className="empty-state">
            <div className="empty-state-icon" aria-hidden="true">
                {icon}
            </div>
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
