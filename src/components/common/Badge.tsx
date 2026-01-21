import React from 'react';
import type { IssueSeverity } from '../../types';

interface BadgeProps {
    variant?: 'critical' | 'serious' | 'moderate' | 'minor' | 'success' | 'default';
    children: React.ReactNode;
    className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ variant = 'default', children, className = '' }) => {
    return (
        <span className={`badge badge-${variant} ${className}`}>
            {children}
        </span>
    );
};

export const SeverityBadge: React.FC<{ severity: IssueSeverity }> = ({ severity }) => {
    const labels: Record<IssueSeverity, string> = {
        critical: 'Critical',
        serious: 'Serious',
        moderate: 'Moderate',
        minor: 'Minor',
    };

    return <Badge variant={severity}>{labels[severity]}</Badge>;
};

export const LevelBadge: React.FC<{ level: 'A' | 'AA' | 'AAA' }> = ({ level }) => {
    const variants: Record<string, 'success' | 'moderate' | 'serious'> = {
        A: 'success',
        AA: 'moderate',
        AAA: 'serious',
    };

    return <Badge variant={variants[level]}>Level {level}</Badge>;
};
