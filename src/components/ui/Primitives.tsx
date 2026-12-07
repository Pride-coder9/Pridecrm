import React, { useEffect } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type SemanticTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const TONE_CLASSES: Record<SemanticTone, string> = {
  neutral:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700',
  info: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70',
  success:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
  warning:
    'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
  danger:
    'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/70',
};

export const StatusLabel: React.FC<{
  label: string;
  tone?: SemanticTone;
  className?: string;
}> = ({ label, tone = 'neutral', className = '' }) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded border whitespace-nowrap shrink-0 ${TONE_CLASSES[tone]} ${className}`}
    >
      {tone === 'success' && <CheckCircle2 className="w-3 h-3 shrink-0" />}
      {tone === 'warning' && <AlertTriangle className="w-3 h-3 shrink-0" />}
      {tone === 'danger' && <AlertCircle className="w-3 h-3 shrink-0" />}
      {tone === 'info' && <Info className="w-3 h-3 shrink-0" />}
      <span>{label}</span>
    </span>
  );
};

export const MetricTile: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  tone?: SemanticTone;
  onClick?: () => void;
  active?: boolean;
}> = ({ label, value, hint, tone = 'neutral', onClick, active }) => {
  const valueTone =
    tone === 'danger'
      ? 'text-red-600 dark:text-red-400'
      : tone === 'warning'
      ? 'text-amber-600 dark:text-amber-400'
      : tone === 'success'
      ? 'text-emerald-600 dark:text-emerald-400'
      : 'text-[var(--text-primary)]';

  const baseClass = `text-left rounded-lg border p-4 bg-[var(--bg-surface)] transition-colors ${
    active
      ? 'border-blue-600 dark:border-blue-500 ring-1 ring-blue-600/20'
      : 'border-[var(--border-subtle)]'
  } ${onClick ? 'cursor-pointer hover:border-[var(--border-strong)]' : ''}`;

  const content = (
    <>
      <div className="text-xs font-medium text-[var(--text-muted)]">{label}</div>
      <div className={`mt-1.5 text-2xl font-semibold font-mono tabular-nums tracking-tight ${valueTone}`}>
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-[var(--text-muted)]">{hint}</div>}
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={baseClass}>
        {content}
      </button>
    );
  }
  return <div className={baseClass}>{content}</div>;
};

export const AlertBanner: React.FC<{
  tone: SemanticTone;
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ tone, title, description, action }) => {
  const Icon =
    tone === 'danger'
      ? AlertCircle
      : tone === 'warning'
      ? AlertTriangle
      : tone === 'success'
      ? CheckCircle2
      : Info;

  return (
    <div
      role="status"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${TONE_CLASSES[tone]}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className="w-4 h-4 mt-0.5 shrink-0" />
        <div className="min-w-0">
          <div className="font-semibold">{title}</div>
          {description && <div className="text-xs opacity-90 mt-0.5">{description}</div>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

export const ActionHeader: React.FC<{
  title: string;
  subtitle: string;
  journeyCode?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, journeyCode, actions }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight text-balance">
            {title}
          </h1>
          {journeyCode && (
            <span className="text-[11px] font-mono text-[var(--text-muted)] border border-[var(--border-subtle)] rounded px-1.5 py-0.5">
              {journeyCode}
            </span>
          )}
        </div>
        <p className="text-sm text-[var(--text-muted)] mt-0.5">{subtitle}</p>
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
};

export const ProgressBar: React.FC<{
  percent: number;
  tone?: SemanticTone;
  heightClass?: string;
}> = ({ percent, tone = 'info', heightClass = 'h-2' }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const barColor =
    tone === 'danger'
      ? 'bg-red-600 dark:bg-red-500'
      : tone === 'warning'
      ? 'bg-amber-500 dark:bg-amber-400'
      : tone === 'success'
      ? 'bg-emerald-600 dark:bg-emerald-500'
      : 'bg-blue-600 dark:bg-blue-500';

  return (
    <div className={`w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden ${heightClass}`}>
      <div
        className={`${heightClass} rounded-full transition-all duration-200 ${barColor}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-2xl', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]">
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xl`}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="text-base font-semibold">{title}</h2>
            {subtitle && <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const PrimaryButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }
> = ({ variant = 'primary', className = '', children, ...props }) => {
  const styles =
    variant === 'primary'
      ? 'bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 border-transparent'
      : variant === 'danger'
      ? 'bg-red-600 text-white hover:bg-red-700 border-transparent'
      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]';

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${styles} ${className}`}
    >
      {children}
    </button>
  );
};

export const inputClass =
  'w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600';

export const labelClass = 'block text-xs font-medium text-[var(--text-secondary)] mb-1';
