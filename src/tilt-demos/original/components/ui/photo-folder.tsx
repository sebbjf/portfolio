"use client"

import * as React from "react"
import { quietRetry } from "@/hooks/quiet-retry"
import { cn } from "@/lib/utils"

export type FolderPhoto = { id: string; src: string; alt: string }

export type PhotoFolderProps = Omit<React.ComponentProps<"div">, "title" | "onError"> & {
  title: string
  description?: string
  /** At the bottom left, such as a day. */
  date?: React.ReactNode
  /** How many there are in all. */
  count: number
  countText?: (count: number) => string
  /** The picture that peeks out while it is closed. */
  cover: string
  /** Gets the photos the first time it opens. If it rejects it is tried once more, and then the folder shuts and says so. */
  loadPhotos: (signal: AbortSignal) => Promise<FolderPhoto[]>
  errorText?: string
  loadingText?: string
}

/** Up to this many are laid out. The last one says how many are left. */
const SHOWN = 6
const ERROR_FOR = 4000

function Photo({ photo, index, more }: { photo?: FolderPhoto; index: number; more: number }) {
  const [state, setState] = React.useState<"waiting" | "ready" | "broken">("waiting")
  return (
    <li
      style={{ transitionDelay: `${index * 35}ms` }}
      className="relative aspect-square overflow-hidden rounded-lg bg-foreground/10 transition-[opacity,translate,scale] duration-400 ease-spring starting:translate-y-6 starting:scale-90 starting:opacity-0 motion-reduce:transition-none"
    >
      {photo && state !== "broken" && (
        <img
          src={photo.src}
          alt={photo.alt}
          draggable={false}
          onLoad={() => setState("ready")}
          onError={() => setState("broken")}
          className={cn("size-full object-cover transition-[opacity,filter] duration-500 ease-out motion-reduce:transition-none", state === "waiting" && "opacity-0 blur-sm")}
        />
      )}
      {/* One that is gone keeps its place and its words. */}
      {photo && state === "broken" && <span className="absolute inset-0 grid place-items-center p-1.5 text-center text-xs text-muted-foreground">{photo.alt}</span>}
      {more > 0 && photo && <span className="absolute inset-0 grid place-items-center bg-black/50 font-medium text-white tabular-nums">+{more}</span>}
    </li>
  )
}

/** A folder with photos in it. The front leans towards you, and drops when you open it. */
export function PhotoFolder({
  title,
  description,
  date,
  count,
  countText = (total) => `${total} photos`,
  cover,
  loadPhotos,
  errorText = "Couldn’t open it. Try again.",
  loadingText = "Loading photos",
  className,
  ...props
}: PhotoFolderProps) {
  const id = React.useId()
  const [open, setOpen] = React.useState(false)
  const [photos, setPhotos] = React.useState<FolderPhoto[]>()
  const [failed, setFailed] = React.useState(false)
  const request = React.useRef<AbortController>(undefined)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)

  React.useEffect(
    () => () => {
      request.current?.abort()
      request.current = undefined
      clearTimeout(timer.current)
    },
    [],
  )

  async function toggle() {
    clearTimeout(timer.current)
    setFailed(false)
    setOpen(!open)
    if (open || photos) {
      // Shut before they came: nobody is waiting for them now.
      request.current?.abort()
      request.current = undefined
      return
    }
    const controller = new AbortController()
    request.current = controller
    try {
      const loaded = await quietRetry(() => loadPhotos(controller.signal), controller.signal)
      if (request.current === controller) setPhotos(loaded)
    } catch {
      if (request.current !== controller) return
      setOpen(false)
      setFailed(true)
      timer.current = setTimeout(() => setFailed(false), ERROR_FOR)
    }
  }

  const slots = Math.min(photos?.length ?? count, SHOWN)

  return (
    <div {...props} className={cn("group/folder relative aspect-[1/1.04] w-72 max-w-full rounded-[1.75rem] bg-card p-1.5 text-foreground shadow-xl ring-1 shadow-black/8 ring-border", className)}>
      <div className="@container relative size-full overflow-hidden rounded-[1.4rem] bg-secondary perspective-[60rem]">
        <img
          src={cover}
          alt=""
          draggable={false}
          className={cn("absolute inset-x-0 top-0 h-[62%] w-full object-cover transition-[scale,opacity,filter] duration-500 ease-out motion-reduce:transition-none", open ? "scale-110 opacity-0 blur-md" : "motion-safe:group-hover/folder:scale-105")}
        />
        {open && (
          <ul id={id} aria-label={title} aria-busy={!photos || undefined} className="absolute inset-x-0 top-0 grid grid-cols-3 gap-1.5 p-2">
            {Array.from({ length: slots }, (_, i) => (
              <Photo key={i} photo={photos?.[i]} index={i} more={i === SHOWN - 1 ? count - SHOWN : 0} />
            ))}
          </ul>
        )}

        {/* The front. All of it is the button. */}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={() => void toggle()}
          className={cn(
            "absolute inset-x-0 bottom-0 h-[58%] origin-bottom cursor-pointer touch-manipulation text-left outline-none select-none [filter:drop-shadow(0_-1px_0_var(--color-border))_drop-shadow(0_-6px_12px_rgb(0_0_0/0.1))]",
            "transition-[translate,transform] duration-500 ease-spring motion-reduce:transition-none",
            open ? "translate-y-[42%]" : "motion-safe:group-hover/folder:[transform:rotateX(-16deg)] motion-safe:group-has-focus-visible/folder:[transform:rotateX(-16deg)]",
            "group/front",
          )}
        >
          {/* The tab: a flat piece, a slope, and the body under both. */}
          <span aria-hidden="true" className="absolute top-0 left-0 h-[1.1875rem] w-[34%] rounded-tl-[1.4rem] bg-card" />
          <svg aria-hidden="true" viewBox="0 0 48 19" className="absolute top-0 left-[calc(34%-1px)] h-[1.1875rem] w-12 fill-card">
            <path d="M0 0C19 0 27 19 48 19H0z" />
          </svg>
          <span aria-hidden="true" className="absolute inset-x-0 top-[1.125rem] bottom-0 rounded-tr-[1.4rem] bg-card" />
          <span className="absolute inset-0 flex flex-col rounded-[1.4rem] px-4.5 pt-4 pb-3.5 group-focus-visible/front:ring-2 group-focus-visible/front:ring-ring group-focus-visible/front:ring-inset">
            <span className="truncate text-xl leading-7 font-medium tracking-tight">{title}</span>
            {/* A small one has no room for it once it is open. */}
            <span className={cn("relative text-sm text-muted-foreground transition-opacity duration-200", open && "@max-[13rem]:opacity-0")}>
              <span className={cn("block truncate transition-opacity duration-300", failed && "opacity-0")}>{description ?? "\u00a0"}</span>
              {failed && <span className="absolute inset-x-0 top-0 font-medium text-destructive transition-opacity duration-300 starting:opacity-0">{errorText}</span>}
            </span>
            <span className={cn("mt-auto flex items-baseline justify-between gap-4 transition-opacity duration-300", open && "opacity-0")}>
              <span className="font-medium">{date}</span>
              <span className="text-sm text-muted-foreground tabular-nums">{countText(count)}</span>
            </span>
          </span>
        </button>
      </div>
      <span role="status" className="sr-only">
        {failed ? errorText : open ? (photos ? countText(count) : loadingText) : ""}
      </span>
    </div>
  )
}
