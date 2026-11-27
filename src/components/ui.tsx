import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatMoney } from '@/utils/format';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
}

const buttonStyles: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-hover',
  secondary: 'border border-primary bg-white text-primary hover:bg-primary-tint',
  ghost: 'bg-transparent text-primary hover:bg-primary-tint',
  accent: 'bg-accent text-navy hover:brightness-95',
  danger: 'bg-white text-danger border border-danger/30 hover:bg-danger-tint',
};

export function Button({ variant = 'primary', loading, className = '', children, disabled, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${buttonStyles[variant]} ${className}`}
    >
      {loading ? 'Please wait…' : children}
    </button>
  );
}

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

export function Field({ label, error, hint, children }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {hint && !error ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
      {error ? <span className="mt-1 block text-xs text-danger">{error}</span> : null}
    </label>
  );
}

const controlClass = 'w-full rounded-xl border border-[#7B879C] bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-primary';

export function TextField({
  label, error, hint, ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string }) {
  return (
    <Field label={label} error={error} hint={hint}>
      <input {...props} className={`${controlClass} ${props.className ?? ''}`} />
    </Field>
  );
}

export function TextArea({
  label, error, hint, ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string; hint?: string }) {
  return (
    <Field label={label} error={error} hint={hint}>
      <textarea {...props} className={`${controlClass} min-h-28 ${props.className ?? ''}`} />
    </Field>
  );
}

export function SelectField({
  label, error, hint, children, ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string; hint?: string }) {
  return (
    <Field label={label} error={error} hint={hint}>
      <select {...props} className={`${controlClass} ${props.className ?? ''}`}>{children}</select>
    </Field>
  );
}

export function Alert({ tone = 'info', children }: { tone?: 'info' | 'success' | 'error' | 'warning'; children: React.ReactNode }) {
  const styles = {
    info: 'bg-primary-tint text-primary border-primary/15',
    success: 'bg-success-tint text-success border-success/15',
    error: 'bg-danger-tint text-danger border-danger/15',
    warning: 'bg-accent-tint text-accent-text border-accent/40',
  };
  return <div className={`rounded-xl border px-4 py-3 text-sm ${styles[tone]}`} role={tone === 'error' ? 'alert' : 'status'}>{children}</div>;
}

export function Modal({
  open, title, children, onClose,
}: { open: boolean; title: string; children: React.ReactNode; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-navy/50 p-4 sm:items-center" role="presentation" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-card"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" className="rounded-lg px-2 py-1 text-sm text-muted hover:bg-canvas" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open, title, message, confirmLabel = 'Confirm', danger, loading, onConfirm, onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="text-sm text-secondary">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="button" variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-secondary">{message}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-line/70 ${className}`} aria-hidden="true" />;
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, index) => <Skeleton key={index} className="h-80" />)}
    </div>
  );
}

export function Pagination({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (page: number) => void }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter((item) => item === 1 || item === totalPages || Math.abs(item - page) <= 1);
  return (
    <nav className="flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
      <Button type="button" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
      {pages.map((item, index) => {
        const previous = pages[index - 1];
        return (
          <span key={item} className="flex items-center gap-2">
            {previous && item - previous > 1 ? <span className="text-muted">…</span> : null}
            <button
              type="button"
              aria-current={item === page ? 'page' : undefined}
              onClick={() => onPage(item)}
              className={`h-10 min-w-10 rounded-xl px-3 text-sm font-semibold ${item === page ? 'bg-primary text-white' : 'bg-white text-ink ring-1 ring-line'}`}
            >
              {item}
            </button>
          </span>
        );
      })}
      <Button type="button" variant="secondary" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next</Button>
    </nav>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
            {index > 0 ? <span aria-hidden="true">/</span> : null}
            {item.to ? <Link className="hover:text-primary" to={item.to}>{item.label}</Link> : <span className="text-secondary">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Price({ value, className = '' }: { value: number; className?: string }) {
  return <span className={`font-head font-bold text-ink ${className}`}>{formatMoney(value)}</span>;
}

export function Rating({ value, count }: { value: number; count?: number }) {
  const rounded = Math.round(value);
  return (
    <span className="inline-flex items-center gap-1 text-sm text-secondary" aria-label={`${value.toFixed(1)} out of 5`}>
      <span className="text-accent" aria-hidden="true">{'★'.repeat(rounded)}{'☆'.repeat(Math.max(0, 5 - rounded))}</span>
      <span>{value ? value.toFixed(1) : 'New'}</span>
      {typeof count === 'number' ? <span className="text-muted">({count})</span> : null}
    </span>
  );
}

export function QuantitySelector({ value, min = 1, max = 99, onChange }: { value: number; min?: number; max?: number; onChange: (value: number) => void }) {
  return (
    <div className="inline-flex items-center rounded-xl border border-line bg-white">
      <button type="button" className="h-10 w-10 text-lg" aria-label="Decrease quantity" onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <span className="min-w-8 text-center text-sm font-semibold" aria-live="polite">{value}</span>
      <button type="button" className="h-10 w-10 text-lg" aria-label="Increase quantity" onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </div>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'ok' | 'low' | 'out' | 'info' }) {
  const styles = {
    neutral: 'bg-canvas text-secondary',
    ok: 'bg-success-tint text-success',
    low: 'bg-accent-tint text-accent-text',
    out: 'bg-danger-tint text-danger',
    info: 'bg-primary-tint text-primary',
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[tone]}`}>{children}</span>;
}

export function PageHeader({ title, subtitle, aside }: { title: string; subtitle?: string; aside?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-secondary">{subtitle}</p> : null}
      </div>
      {aside}
    </div>
  );
}

export function PasswordHint({ password }: { password: string }) {
  const score = password.length >= 12 ? 3 : password.length >= 8 && /\d/.test(password) ? 2 : password.length > 0 ? 1 : 0;
  const label = ['', 'Weak', 'Okay', 'Strong'][score];
  return (
    <div className="mt-2">
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <span key={step} className={`h-1.5 flex-1 rounded-full ${score >= step ? (score === 1 ? 'bg-danger' : score === 2 ? 'bg-accent' : 'bg-success') : 'bg-line'}`} />
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">{password ? `${label}. Use 8 or more characters with letters and a number.` : 'Use at least 8 characters, including letters and a number.'}</p>
    </div>
  );
}

export function StarPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const name = useId();
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <label key={star} className="cursor-pointer text-2xl text-accent">
          <input className="sr-only" type="radio" name={name} value={star} checked={value === star} onChange={() => onChange(star)} />
          <span aria-hidden="true">{star <= value ? '★' : '☆'}</span>
          <span className="sr-only">{star} star{star > 1 ? 's' : ''}</span>
        </label>
      ))}
    </div>
  );
}

export function useDisclosure(initial = false): [boolean, () => void, (open: boolean) => void] {
  const [open, setOpen] = useState(initial);
  return [open, () => setOpen((value) => !value), setOpen];
}
