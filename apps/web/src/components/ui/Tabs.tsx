import { cn } from '@/lib/cn';

interface TabsProps<T extends string> {
  value: T;
  items: { value: T; label: string }[];
  onChange: (v: T) => void;
}

/** Thanh tab gạch chân (giống bản mẫu). */
export function Tabs<T extends string>({ value, items, onChange }: TabsProps<T>) {
  return (
    <div role="tablist" className="flex flex-wrap gap-[22px] border-b border-line">
      {items.map((it) => {
        const on = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(it.value)}
            className={cn(
              '-mb-px border-b-2 py-2 text-[13px]',
              on
                ? 'border-pri font-semibold text-pri'
                : 'border-transparent text-mut hover:text-txt',
            )}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}
