import { useCallback, useSyncExternalStore } from 'react'

export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (fn: () => void) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', fn)
      return () => m.removeEventListener('change', fn)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}

/** Pinned scroll scenes turn into plain stacked content here. */
export const useStacked = () => useMediaQuery('(prefers-reduced-motion: reduce), (max-height: 600px)')
