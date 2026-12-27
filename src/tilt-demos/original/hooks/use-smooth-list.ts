import * as React from "react"

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"

/**
 * New rows fade in, removed rows fade out and the others glide to their place instead of jumping.
 * The list must be `position: relative`.
 */
export function useSmoothList(ref: React.RefObject<HTMLUListElement | null>, count: number) {
  const height = React.useRef<{ from: number; glide?: Animation }>(undefined)
  const tops = React.useRef<Map<Element, number>>(undefined)
  React.useLayoutEffect(() => {
    const list = ref.current
    const before = tops.current
    const now = new Map<Element, number>()
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    for (const row of list?.children ?? []) {
      // A row on its way out.
      if ((row as HTMLElement).inert) continue
      const top = (row as HTMLElement).offsetTop
      now.set(row, top)
      // Rows that are there from the start do not animate.
      if (still || !before) continue
      const old = before.get(row)
      const timing = { duration: 450, easing: EASE }
      if (old === undefined) row.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], timing)
      else if (old !== top) row.animate([{ transform: `translateY(${old - top}px)` }, { transform: "none" }], timing)
    }
    if (list && !still) {
      for (const [row, top] of before ?? []) {
        if (now.has(row) || row.isConnected) continue
        // React has let go of this row: a copy fades out where it was, out of reach and out of the way.
        const ghost = row.cloneNode(true) as HTMLElement
        ghost.inert = true
        ghost.ariaHidden = "true"
        ghost.style.cssText = `position:absolute;inset-inline:0;top:${top}px;margin:0;pointer-events:none`
        list.append(ghost)
        ghost.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(0.97)" }], { duration: 220, easing: EASE, fill: "forwards" }).onfinish = () => ghost.remove()
      }
    }
    if (list) {
      // What is below the list glides along with it. A change halfway starts from where the last one was.
      const from = height.current?.glide?.playState === "running" ? list.offsetHeight : height.current?.from
      height.current?.glide?.cancel()
      const to = list.offsetHeight
      const glide = !still && before && from !== undefined && from !== to ? list.animate([{ height: `${from}px`, overflow: "hidden" }, { height: `${to}px`, overflow: "hidden" }], { duration: 450, easing: EASE }) : undefined
      height.current = { from: to, glide }
    }
    tops.current = now
  }, [ref, count])
}
