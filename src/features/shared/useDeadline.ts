import { useCallback, useLayoutEffect, useRef, useState } from 'react'

// A monotonic deadline avoids accumulating interval drift. Changing the key starts a new clock.
export function useDeadline(durationMs: number, active: boolean, key: string | number, onExpire: () => void) {
  const callback = useRef(onExpire)
  callback.current = onExpire
  const deadline = useRef<number | null>(null)
  const [remaining, setRemaining] = useState(durationMs)
  const getRemaining = useCallback(() => deadline.current === null ? durationMs : Math.max(0, deadline.current - performance.now()), [durationMs])

  useLayoutEffect(() => {
    if (!active) { deadline.current = null; return }
    deadline.current = performance.now() + durationMs
    setRemaining(durationMs)
    let expired = false
    const tick = () => {
      if (expired) return
      const left = Math.max(0, (deadline.current ?? 0) - performance.now())
      setRemaining(left)
      if (left <= 0) { expired = true; clearInterval(interval); callback.current() }
    }
    const interval = window.setInterval(tick, 50)
    return () => { clearInterval(interval); deadline.current = null }
  }, [durationMs, active, key])
  return { remaining, getRemaining }
}
