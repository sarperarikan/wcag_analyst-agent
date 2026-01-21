import React from 'react';

interface LoadingProps {
    size?: 'sm' | 'md' | 'lg';
    text?: string;
    subtext?: string;
    fullScreen?: boolean;
}

export const Loading: React.FC<LoadingProps> = ({
    size = 'md',
    text,
    subtext,
    fullScreen = false,
}) => {
    const sizeClass = size === 'sm' ? 'loading-spinner-sm' : size === 'lg' ? 'loading-spinner-lg' : '';

    const content = (
        <div className="loading-content" role="status" aria-live="polite">
            <span className={`loading-spinner ${sizeClass}`} aria-hidden="true" />
            {text && <p className="loading-text">{text}</p>}
            {subtext && <p className="loading-subtext">{subtext}</p>}
            <span className="sr-only">{text || 'Loading...'}</span>
        </div>
    );

    if (fullScreen) {
        return (
            <div className="loading-overlay" aria-busy="true">
                {content}
            </div>
        );
    }

    return content;
};

interface ProgressBarProps {
    value: number;
    max?: number;
    label?: string;
    showPercentage?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
    value,
    max = 100,
    label,
    showPercentage = true,
}) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

    return (
        <div className="progress-container">
            {(label || showPercentage) && (
                <div className="progress-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
                    {label && <span className="progress-label">{label}</span>}
                    {showPercentage && <span className="progress-percentage">{Math.round(percentage)}%</span>}
                </div>
            )}
            <div
                className="progress-bar"
                role="progressbar"
                aria-valuenow={value}
                aria-valuemin={0}
                aria-valuemax={max}
                aria-label={label || 'Progress'}
            >
                <div
                    className="progress-bar-fill"
                    style={{ width: `${percentage}%` }}
                />
            </div>
        </div>
    );
};
