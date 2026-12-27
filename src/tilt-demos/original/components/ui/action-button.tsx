"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export type ActionButtonStatus = "idle" | "pending" | "success" | "error"
export type ActionButtonVariant = "primary" | "secondary" | "destructive"

export type ActionButtonProps = Omit<React.ComponentProps<"button">, "onError"> & {
  /** Runs on press. May be sync or async; throwing or rejecting shows the error state. */
  action: () => unknown
  pendingText?: string
  successText?: string
  errorText?: string
  onSuccess?: (result: unknown) => void
  onError?: (error: unknown) => void
  /** How long the success label stays, in ms. `Infinity` keeps it, and the button stays done. */
  resetAfter?: number
  variant?: ActionButtonVariant
}

const SPINNER_DELAY = 150

// It goes in when pressed and stays in while the action runs.
const PRESSED = "scale-[0.97] shadow-none motion-reduce:scale-100"

const variants: Record<ActionButtonVariant, string> = {
  primary: "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
  secondary: "border border-input bg-card text-foreground shadow-xs hover:bg-accent data-[status=error]:text-destructive",
  destructive: "bg-destructive text-card shadow-xs hover:bg-destructive/90",
}

/** With `drawn` set, the line draws itself when it turns true. */
function Icon({ path, className, drawn }: { path: string; className?: string; drawn?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-4 shrink-0", className)}
    >
      <path
        d={path}
        pathLength={drawn === undefined ? undefined : 1}
        className={drawn === undefined ? undefined : "transition-[stroke-dashoffset] duration-400 ease-out [stroke-dasharray:1] motion-reduce:transition-none"}
        style={drawn === undefined ? undefined : { strokeDashoffset: drawn ? 0 : 1, transitionDelay: drawn ? "120ms" : "300ms" }}
      />
    </svg>
  )
}

export function ActionButton({
  action,
  pendingText = "Working",
  successText = "Done",
  errorText = "Try again",
  onSuccess,
  onError,
  resetAfter = 2000,
  variant = "primary",
  type = "button",
  className,
  children,
  onClick,
  "aria-disabled": ariaDisabled,
  ...props
}: ActionButtonProps) {
  const [status, setStatus] = React.useState<ActionButtonStatus>("idle")
  // The label on screen. It lags behind `status` while a pending action is still fast.
  const [shown, setShown] = React.useState<ActionButtonStatus>("idle")
  const stack = React.useRef<HTMLSpanElement>(null)
  const locked = React.useRef(false)
  const mounted = React.useRef(true)
  const spinnerTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const resetTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined)

  React.useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(spinnerTimer.current)
      clearTimeout(resetTimer.current)
    }
  }, [])

  function settle(next: "success" | "error") {
    clearTimeout(spinnerTimer.current)
    // An error unlocks at once so a press retries; success unlocks on reset.
    if (next === "error") locked.current = false
    if (!mounted.current) return
    setStatus(next)
    setShown(next)
    if (next === "error" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      stack.current?.animate({ translate: ["0", "-5px", "4px", "-2px", "1px", "0"] }, { duration: 320, easing: "ease-out" })
    }
    if (next === "success" && Number.isFinite(resetAfter)) {
      resetTimer.current = setTimeout(() => {
        locked.current = false
        setStatus("idle")
        setShown("idle")
      }, resetAfter)
    }
  }

  async function run() {
    locked.current = true
    setStatus("pending")
    spinnerTimer.current = setTimeout(() => setShown("pending"), SPINNER_DELAY)
    let result: unknown
    try {
      // Called synchronously, so clipboard and popup permissions still apply.
      result = await action()
    } catch (error) {
      settle("error")
      onError?.(error)
      return
    }
    settle("success")
    onSuccess?.(result)
  }

  const labels: Record<ActionButtonStatus, React.ReactNode> = {
    idle: children,
    pending: (
      <>
        <Icon path="M21 12a9 9 0 1 1-6.2-8.56" className="animate-spin motion-reduce:animate-none" />
        {pendingText}
      </>
    ),
    success: (
      <>
        <Icon path="M4 12l5 5L20 6" drawn={shown === "success"} />
        {successText}
      </>
    ),
    error: (
      <>
        <Icon path="M20 12a8 8 0 1 1-2.3-5.7L20 8.5M20 4v4.5h-4.5" />
        {errorText}
      </>
    ),
  }

  return (
    <>
      <button
        {...props}
        type={type}
        data-status={status}
        aria-busy={status === "pending" || undefined}
        aria-disabled={status === "pending" || ariaDisabled || undefined}
        onClick={(event) => {
          if (locked.current || ariaDisabled === true || ariaDisabled === "true") {
            event.preventDefault()
            return
          }
          onClick?.(event)
          if (!event.defaultPrevented) void run()
        }}
        className={cn(
          "inline-grid min-h-10 max-w-full place-items-center cursor-pointer touch-manipulation rounded-lg px-4 py-2 text-sm font-medium outline-none select-none pointer-coarse:min-h-11 pointer-coarse:min-w-11",
          "transition-[scale,box-shadow,opacity,background-color,color] duration-150 ease-out motion-reduce:transition-none",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-default",
          variants[variant],
          "active:scale-[0.97] active:shadow-none motion-reduce:active:scale-100",
          status === "pending" && PRESSED,
          className,
        )}
      >
        <span ref={stack} className="grid max-w-full place-items-center">
        {(Object.keys(labels) as ActionButtonStatus[]).map((key, index, keys) => (
          <span
            key={key}
            aria-hidden={key !== shown || undefined}
            className={cn(
              "col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-[opacity,translate,filter] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              key !== shown && "pointer-events-none opacity-0 blur-[3px]",
              index < keys.indexOf(shown) && "-translate-y-3",
              index > keys.indexOf(shown) && "translate-y-3",
            )}
          >
            {labels[key]}
          </span>
        ))}
        </span>
      </button>
      <span role="status" className="sr-only">
        {shown === "pending" ? pendingText : shown === "success" ? successText : ""}
      </span>
      <span role="alert" className="sr-only">
        {status === "error" ? errorText : ""}
      </span>
    </>
  )
}
