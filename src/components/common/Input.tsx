import React, { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    icon?: React.ReactNode;
    helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({
    label,
    error,
    icon,
    helperText,
    className = '',
    id,
    ...props
}, ref) => {
    const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`;

    return (
        <div className="input-group">
            {label && (
                <label htmlFor={inputId} className="input-label">
                    {label}
                </label>
            )}
            <div className="input-wrapper">
                {icon && <span className="input-icon" aria-hidden="true">{icon}</span>}
                <input
                    ref={ref}
                    id={inputId}
                    className={`input ${icon ? 'input-with-icon' : ''} ${error ? 'input-error' : ''} ${className}`}
                    aria-invalid={error ? 'true' : 'false'}
                    aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
                    {...props}
                />
            </div>
            {error && (
                <span id={`${inputId}-error`} className="input-error-message" role="alert">
                    {error}
                </span>
            )}
            {helperText && !error && (
                <span id={`${inputId}-helper`} className="input-helper-text">
                    {helperText}
                </span>
            )}
        </div>
    );
});

Input.displayName = 'Input';
