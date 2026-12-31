import { AlertCircle, Inbox, Loader2 } from 'lucide-react';

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-accent text-white border border-accent hover:bg-accent-hover',
    secondary: 'bg-surface text-ink border border-border hover:bg-canvas',
    ghost: 'bg-transparent text-muted border border-transparent hover:text-ink hover:bg-canvas',
    link: 'bg-transparent text-accent border border-transparent hover:underline px-0',
  };

  const sizes = {
    sm: 'text-sm px-3 py-1.5',
    md: 'text-sm px-4 py-2',
    lg: 'text-base px-5 py-2.5',
  };

  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Card({ className = '', children, ...props }) {
  return (
    <div className={`bg-surface border border-border rounded-lg ${className}`} {...props}>
      {children}
    </div>
  );
}

export function Badge({ tone = 'neutral', children }) {
  const tones = {
    neutral: 'bg-canvas text-muted border-border',
    accent: 'bg-accent text-white border-accent',
    green: 'bg-status-green-bg text-status-green border-transparent',
    amber: 'bg-status-amber-bg text-status-amber border-transparent',
    red: 'bg-status-red-bg text-status-red border-transparent',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-lg border whitespace-nowrap ${tones[tone] || tones.neutral}`}
    >
      {children}
    </span>
  );
}

export function StatCard({ label, value, hint, statusTone = 'neutral' }) {
  const hintColor = {
    neutral: 'text-muted',
    green: 'text-status-green',
    amber: 'text-status-amber',
    red: 'text-status-red',
  }[statusTone];

  return (
    <Card className="p-6">
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-ink">{value}</p>
      {hint && <p className={`mt-1 text-sm ${hintColor}`}>{hint}</p>}
    </Card>
  );
}

export function Input({ label, id, error, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-ink placeholder:text-muted transition-colors duration-150 focus:border-accent focus-visible:outline-none ${className}`}
        {...props}
      />
      {error && <p className="text-sm text-status-red">{error}</p>}
    </div>
  );
}

export function LoadingState({ message = 'Loading records...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-muted">
      <Loader2 className="w-5 h-5 animate-spin mb-2 text-accent" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

export function EmptyState({ title = 'No records found', description = 'Try adjusting your search or filter.' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <Inbox className="w-6 h-6 text-muted mb-2" />
      <p className="text-sm font-medium text-ink">{title}</p>
      <p className="text-sm text-muted mt-1">{description}</p>
    </div>
  );
}

export function ErrorState({ message = 'Unable to load data.', onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <AlertCircle className="w-6 h-6 text-status-red mb-2" />
      <p className="text-sm font-medium text-ink">Something went wrong</p>
      <p className="text-sm text-muted mt-1 max-w-sm">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
