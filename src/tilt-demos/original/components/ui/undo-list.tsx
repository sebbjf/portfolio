"use client"

import * as React from "react"
import { useSmoothList } from "@/hooks/use-smooth-list"
import { cn } from "@/lib/utils"

export type UndoListItem = {
  id: string
  title: string
  description?: string
  /** Shown in a small tile at the start of the row. */
  icon?: React.ReactNode
}

export type UndoListProps = {
  label: string
  defaultItems: UndoListItem[]
  /** Runs when the time to undo is over. Rejecting puts the items back. */
  onCommit: (ids: string[]) => unknown
  /** Time to undo, in ms. */
  duration?: number
  actionText?: string
  undoText?: string
  emptyText?: string
  removedText?: (items: UndoListItem[]) => string
  errorText?: string
  className?: string
}

/** Removes at once and commits later. Several removals share one Undo. */
export function UndoList({
  label,
  defaultItems,
  onCommit,
  duration = 5000,
  actionText = "Archive",
  undoText = "Undo",
  emptyText = "Nothing left here",
  removedText = (items) => (items.length === 1 ? `${items[0]!.title} archived` : `${items.length} archived`),
  errorText = "Couldn’t archive, so everything is back.",
  className,
}: UndoListProps) {
  // Items stay in `items` while hidden, so undoing or failing restores their place.
  const [items] = React.useState(defaultItems)
  const [hidden, setHidden] = React.useState<string[]>([])
  const [pending, setPending] = React.useState<string[]>([])
  // Rows the server refused. They stay marked until the next change.
  const [returned, setReturned] = React.useState<string[]>([])
  const failed = returned.length > 0
  const listRef = React.useRef<HTMLUListElement>(null)
  const latest = React.useRef({ pending, onCommit })

  const visible = items.filter((item) => !hidden.includes(item.id))
  const removed = items.filter((item) => pending.includes(item.id))
  useSmoothList(listRef, visible.length)

  React.useEffect(() => {
    latest.current = { pending, onCommit }
  })
  // Unmounting or closing the tab does not lose what was removed.
  React.useEffect(() => {
    const flush = () => void commit()
    window.addEventListener("pagehide", flush)
    return () => {
      window.removeEventListener("pagehide", flush)
      flush()
    }
  }, [])

  const restore = (ids: string[]) => setHidden((all) => all.filter((id) => !ids.includes(id)))

  async function commit() {
    const { pending: ids, onCommit } = latest.current
    if (!ids.length) return
    // Cleared at once, so closing the tab after the timer does not send them twice.
    latest.current = { pending: [], onCommit }
    setPending([])
    try {
      await onCommit(ids)
    } catch {
      restore(ids)
      setReturned(ids)
    }
  }

  function undo() {
    restore(pending)
    setPending([])
    listRef.current?.focus({ preventScroll: true })
  }

  function remove(id: string, index: number) {
    setReturned([])
    setHidden((all) => [...all, id])
    setPending((all) => [...all, id])
    // The pressed button is going away: keep the focus in the list.
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("li:not([inert]) button")
    ;(buttons?.[index + 1] ?? buttons?.[index - 1] ?? listRef.current)?.focus()
  }

  return (
    <div
      className={cn("w-full text-sm", className)}
      onKeyDown={(event) => {
        if (event.key.toLowerCase() !== "z" || !(event.ctrlKey || event.metaKey) || event.shiftKey || !pending.length) return
        event.preventDefault()
        undo()
      }}
    >
      <ul ref={listRef} tabIndex={-1} aria-label={label} className={cn("relative flex flex-col divide-y overflow-hidden rounded-xl border border-input bg-card shadow-xs outline-none", visible.length === 0 && "border-dashed bg-transparent shadow-none")}>
        {visible.map((item, index) => (
          <li key={item.id} className={cn("group/row flex items-center justify-between gap-3 bg-card py-2.5 pr-2 pl-3.5 transition-colors duration-300", returned.includes(item.id) && "bg-linear-to-r from-destructive/10 to-destructive/10")}>
            {item.icon && <span aria-hidden="true" className="mr-0.5 shrink-0 text-muted-foreground transition-colors duration-150 group-hover/row:text-foreground">{item.icon}</span>}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{item.title}</span>
              {item.description && <span className="block truncate text-muted-foreground">{item.description}</span>}
            </span>
            <button
              type="button"
              aria-label={`${actionText} ${item.title}`}
              onClick={() => remove(item.id, index)}
              className="h-9 shrink-0 cursor-pointer rounded-lg px-2.5 font-medium text-muted-foreground outline-none transition-[color,background-color,scale] duration-150 group-hover/row:text-foreground active:scale-[0.97] motion-reduce:active:scale-100 hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-11"
            >
              {actionText}
            </button>
          </li>
        ))}
        {visible.length === 0 && <li key="empty" className="py-6 text-center text-muted-foreground transition-opacity duration-500 starting:opacity-0">{emptyText}</li>}
      </ul>

      {/* Fixed height, so the page does not move when the bar comes and goes. */}
      <div className="relative mt-4 h-12">
        {/* What is waiting to be sent piles up behind the bar. */}
        {removed.length > 2 && <span aria-hidden="true" className="absolute inset-x-5 -top-2.5 h-6 rounded-xl bg-foreground/25 transition-[translate,opacity] duration-400 ease-spring starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none" />}
        {removed.length > 1 && <span aria-hidden="true" className="absolute inset-x-2.5 -top-[5px] h-6 rounded-xl border-t border-background/40 bg-foreground/60 transition-[translate,opacity] duration-400 ease-spring starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none" />}
        {removed.length > 0 && (
          <div className="group relative flex h-full items-center justify-between gap-4 overflow-hidden rounded-xl bg-foreground pr-2 pl-4 text-background transition-[opacity,translate] duration-400 ease-spring starting:opacity-0 motion-safe:starting:translate-y-2">
            <span className="truncate font-medium">{removedText(removed)}</span>
            <button
              type="button"
              onClick={undo}
              aria-keyshortcuts="Control+Z Meta+Z"
              className="h-8 shrink-0 cursor-pointer rounded-lg bg-background/15 px-3.5 font-medium outline-none transition-[scale,background-color] duration-150 hover:bg-background/25 active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-background pointer-coarse:h-10"
            >
              {undoText}
            </button>
            {/* This bar is the timer. Another removal restarts it; hover or focus pauses it. */}
            <span
              key={pending.length}
              aria-hidden="true"
              onAnimationEnd={commit}
              style={{ animationDuration: `${duration}ms` }}
              className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-background/50 animate-undo-countdown group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused] motion-reduce:opacity-0"
            />
          </div>
        )}
        {failed && removed.length === 0 && (
          <p className="flex h-full items-center gap-2 rounded-xl bg-destructive/10 px-4 font-medium text-destructive transition-opacity duration-300 starting:opacity-0">
            {errorText}
          </p>
        )}
      </div>
      <span role="status" className="sr-only">
        {removed.length ? `${removedText(removed)}. ${undoText}?` : failed ? errorText : ""}
      </span>
    </div>
  )
}
