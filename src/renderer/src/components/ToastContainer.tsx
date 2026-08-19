import { useToastStore } from '../stores/useToastStore'

const kindStyles = {
  success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  error: 'border-red-500/30 bg-red-500/10 text-red-300',
  info: 'border-accent-500/30 bg-accent-500/10 text-accent-400'
}

const kindIcon = {
  success: '✓',
  error: '✕',
  info: 'ℹ'
}

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts)
  const dismiss = useToastStore((s) => s.dismiss)

  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 w-80">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`animate-slide-up flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-card backdrop-blur-md bg-base-900/95 ${kindStyles[t.kind]}`}
        >
          <span className="mt-0.5 text-xs">{kindIcon[t.kind]}</span>
          <p className="flex-1 text-zinc-200">{t.message}</p>
          <button
            onClick={() => dismiss(t.id)}
            className="text-zinc-500 hover:text-zinc-300 transition-colors"
            aria-label="Dismiss"
          >
            &times;
          </button>
        </div>
      ))}
    </div>
  )
}
