import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import {
  CheckCircleIcon, CircleNotchIcon, ClockIcon, InfoIcon, StarIcon, WarningCircleIcon, type Icon,
} from '@phosphor-icons/react'
import { useI18n } from '../i18n'

/* ---------------- Buttons ----------------
   primary: lime, the one main action on a screen.
   secondary: a filled raised button, no outline. quiet: underlined text.
   Pressed = darker and slightly smaller. Disabled main button = a solid dim lime with faded
   text, so it still reads as the next step; always paired with a sentence saying why (Lab 6). */

export type Variant = 'primary' | 'secondary' | 'quiet'

const base =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-5 text-body font-semibold select-none ' +
  'transition-[transform,background-color,border-color,filter] duration-150 ease-out active:scale-[.97] ' +
  'disabled:cursor-not-allowed disabled:active:scale-100 aria-disabled:cursor-not-allowed'

const variants: Record<Variant, string> = {
  primary:
    'bg-action text-on-action hover:brightness-105 active:brightness-90 ' +
    'disabled:bg-action-off disabled:text-on-action-off disabled:brightness-100',
  secondary:
    'bg-raised text-ink ring-1 ring-transparent hover:ring-line active:brightness-90 disabled:bg-transparent disabled:ring-divider disabled:text-muted',
  quiet:
    'min-h-11 px-2 text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink',
}

export function buttonClass(variant: Variant = 'primary', extra = '') {
  return `${base} ${variants[variant]} ${extra}`
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; busy?: boolean }

export function Button({ variant = 'primary', busy, className = '', children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, className)} aria-busy={busy || undefined} {...rest}>
      {busy && <CircleNotchIcon aria-hidden size={18} weight="bold" className="spin" />}
      {children}
    </button>
  )
}

export function ButtonLink({ variant = 'primary', className = '', ...rest }: LinkProps & { variant?: Variant }) {
  return <Link className={buttonClass(variant, className)} {...rest} />
}

/* ---------------- Status: always an icon and a word, never colour alone ---------------- */

type Tone = 'success' | 'waiting' | 'error' | 'neutral'

const toneIcon: Record<Tone, Icon> = {
  success: CheckCircleIcon,
  waiting: ClockIcon,
  error: WarningCircleIcon,
  neutral: InfoIcon,
}
const toneText: Record<Tone, string> = {
  success: 'text-success',
  waiting: 'text-waiting',
  error: 'text-error',
  neutral: 'text-muted',
}

export function StatusTag({
  tone,
  icon,
  children,
  className = '',
}: {
  tone: Tone
  icon?: Icon
  children: ReactNode
  className?: string
}) {
  const I = icon ?? toneIcon[tone]
  return (
    <span className={`inline-flex items-center gap-1.5 text-small font-semibold ${toneText[tone]} ${className}`}>
      <I aria-hidden size={18} weight="fill" className="shrink-0" />
      <span>{children}</span>
    </span>
  )
}

/* ---------------- Headings ---------------- */

/** Page title. Takes focus after navigation so screen readers announce the new screen. */
export function Title({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <h1 tabIndex={-1} data-page-title className={`text-title font-semibold outline-none ${className}`}>
      {children}
    </h1>
  )
}

/* ---------------- Rating ---------------- */

export function Rating({ value, count }: { value: number | null; count: number }) {
  const { t } = useI18n()
  if (value === null) return <span className="text-small text-muted">{t('rating.none')}</span>
  return (
    <span className="inline-flex items-center gap-1 text-small" aria-label={t('rating.aria', { v: value.toFixed(1), n: count })}>
      <StarIcon aria-hidden size={16} weight="fill" className="text-ink" />
      <span className="font-semibold">{value.toFixed(1)}</span>
      <span className="text-muted">({count})</span>
    </span>
  )
}

/* ---------------- Loading, empty and error states ---------------- */

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`skeleton ${className}`} />
}

export function LoadingNote({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-2 text-small text-muted">
      <CircleNotchIcon aria-hidden size={16} weight="bold" className="spin" />
      {children}
    </p>
  )
}

export function EmptyState({
  icon: I,
  title,
  children,
  action,
}: {
  icon: Icon
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg bg-panel px-6 py-10 text-center shadow-card">
      <I aria-hidden size={36} weight="duotone" className="text-muted" />
      <h2 className="text-heading font-semibold">{title}</h2>
      {children && <p className="max-w-sm text-muted">{children}</p>}
      {action && <div className="mt-2 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  )
}

export function ErrorState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  const { t } = useI18n()
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border-2 border-error bg-panel p-5">
      <StatusTag tone="error">{t('somethingWrong')}</StatusTag>
      <h2 className="text-heading font-semibold">{title}</h2>
      {children && <p className="text-muted">{children}</p>}
      {action && <div className="mt-1 flex flex-wrap gap-3">{action}</div>}
    </div>
  )
}
