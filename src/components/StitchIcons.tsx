import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & {
  filled?: boolean;
};

/** Material Symbols `bolt` (filled) for the GOGIGI brand mark */
export function BoltIcon({ filled = true, className = 'w-5 h-5', ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={filled ? 0 : 1.75}
      className={className}
      aria-hidden="true"
      {...rest}
    >
      <path d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21Z" />
    </svg>
  );
}

/** Material Symbols `check_circle` */
export function CheckCircleIcon({ filled = false, className = 'w-5 h-5', ...rest }: IconProps) {
  if (filled) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" {...rest}>
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2Zm-1.4 14.6-4.2-4.2 1.4-1.4 2.8 2.8 5.6-5.6 1.4 1.4-7 7Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      <circle cx="12" cy="12" r="9.25" />
      <path d="m8.5 12.2 2.3 2.3 4.8-4.8" />
    </svg>
  );
}

/** Material Symbols `local_fire_department` */
export function FireIcon({ filled = false, className = 'w-5 h-5', ...rest }: IconProps) {
  if (filled) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" {...rest}>
        <path d="M13.5 0.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67ZM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      <path d="M12.5 2.5c.6 2.1.3 4.3-1.4 5.5-1.1.8-2.6.6-3.3-.6-.2-.4-.3-.8-.3-1.2C5.4 8.2 4.5 11 4.5 13.8a7.5 7.5 0 0 0 15 0c0-4.6-2.8-8.8-7-11.3Z" />
      <path d="M12 19a3.5 3.5 0 0 1-3.5-3.5c0-1.6 1-2.7 2.5-3.1 1.4-.4 2.7-1.1 3.5-2.2.3 1 .5 2 .5 3.2 0 3.1-1.3 5.6-3 5.6Z" />
    </svg>
  );
}

/** Material Symbols `schedule` */
export function ScheduleIcon({ filled = false, className = 'w-5 h-5', ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      {filled ? (
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2Zm3.5 14.5-4.3-2.6c-.4-.2-.7-.7-.7-1.2V7h1.5v5.3l4.1 2.4-.6 1.8Z" />
      ) : (
        <>
          <circle cx="12" cy="12" r="9.25" />
          <path d="M12 7v5l3.5 2" />
        </>
      )}
    </svg>
  );
}

/** Material Symbols `tune` */
export function TuneIcon({ className = 'w-5 h-5', ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      <path d="M3 6h6m4 0h8M11 4v4" />
      <path d="M3 12h12m4 0h2M17 10v4" />
      <path d="M3 18h3m4 0h11M8 16v4" />
    </svg>
  );
}

/** Material Symbols `add` */
export function AddIcon({ className = 'w-5 h-5', ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/** Material Symbols `close` */
export function CloseIcon({ className = 'w-5 h-5', ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.1}
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

/** Material Symbols `check` */
export function CheckIcon({ className = 'w-5 h-5', ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function ArrowUpIcon({ className = 'w-4 h-4', ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  );
}

export function ArrowDownIcon({ className = 'w-4 h-4', ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  );
}

export function EditIcon({ className = 'w-4 h-4', ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      <path d="M4 20h4l10.5-10.5a2 2 0 0 0-2.83-2.83L5.17 17.17 4 20Z" />
      <path d="m13.5 6.5 4 4" />
    </svg>
  );
}
