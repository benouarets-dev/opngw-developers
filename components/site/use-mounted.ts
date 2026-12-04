import { useSyncExternalStore } from "react"

const subscribe = () => () => {}

/** `false` during server rendering and hydration, `true` afterwards. */
export function useMounted() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
}
