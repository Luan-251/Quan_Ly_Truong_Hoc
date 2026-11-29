import { forwardRef, useId, type ReactNode, type SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { Icon } from './Icon';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: ReactNode;
  options: SelectOption[];
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, options, error, className, id, ...rest },
  ref,
) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <div className={cn('field-label', className)}>
      {label && <label htmlFor={selectId}>{label}</label>}
      <div className="relative flex">
        <select
          ref={ref}
          id={selectId}
          className={cn('input cursor-pointer appearance-none pr-8', error && 'input-error')}
          {...rest}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-mut">
          <Icon name="down" size={14} />
        </span>
      </div>
      {error && <span className="text-xs font-normal text-red">{error}</span>}
    </div>
  );
});
