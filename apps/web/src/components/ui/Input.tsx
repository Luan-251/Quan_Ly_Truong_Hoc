import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Icon } from './Icon';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode;
  error?: string;
  hint?: ReactNode;
}

/** Ô nhập có nhãn + thông báo lỗi. Dùng được với react-hook-form: {...register('x')} */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, className, id, type, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className={cn('field-label', className)}>
      {label && <label htmlFor={inputId}>{label}</label>}
      <div className="relative flex">
        <input
          ref={ref}
          id={inputId}
          type={isPassword && show ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-err` : undefined}
          className={cn('input', isPassword && 'pr-10', error && 'input-error')}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            className="absolute right-1 top-1/2 grid -translate-y-1/2 place-items-center rounded p-1.5 text-mut hover:bg-hov hover:text-txt"
          >
            <Icon name={show ? 'eyeOff' : 'eye'} size={16} />
          </button>
        )}
      </div>
      {error ? (
        <span id={`${inputId}-err`} className="text-xs font-normal text-red">
          {error}
        </span>
      ) : (
        hint && <span className="text-xs font-normal text-dim">{hint}</span>
      )}
    </div>
  );
});
