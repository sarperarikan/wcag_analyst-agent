import React, { forwardRef } from 'react';

interface SelectOption {
    value: string;
    label: string;
    disabled?: boolean;
}

interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
    label?: string;
    options: SelectOption[];
    placeholder?: string;
    error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(({
    label,
    options,
    placeholder,
    error,
    className = '',
    id,
    ...props
}, ref) => {
    const selectId = id || `select-${Math.random().toString(36).substr(2, 9)}`;

    return (
        <div className="input-group">
            {label && (
                <label htmlFor={selectId} className="input-label">
                    {label}
                </label>
            )}
            <select
                ref={ref}
                id={selectId}
                className={`select ${error ? 'input-error' : ''} ${className}`}
                aria-invalid={error ? 'true' : 'false'}
                aria-describedby={error ? `${selectId}-error` : undefined}
                {...props}
            >
                {placeholder && (
                    <option value="" disabled>
                        {placeholder}
                    </option>
                )}
                {options.map((option) => (
                    <option
                        key={option.value}
                        value={option.value}
                        disabled={option.disabled}
                    >
                        {option.label}
                    </option>
                ))}
            </select>
            {error && (
                <span id={`${selectId}-error`} className="input-error-message" role="alert">
                    {error}
                </span>
            )}
        </div>
    );
});

Select.displayName = 'Select';
