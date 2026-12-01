import { useEventListener } from "@vueuse/core"

export function useSpotlight() {
  useEventListener('pointermove', ({ target, clientX, clientY }) => {
    const card = target instanceof Element ? target.closest<HTMLElement>('.spotlight') : undefined
    if (!card) return

    const { left, top } = card.getBoundingClientRect()
    card.style.setProperty('--spot-x', `${clientX - left}px`)
    card.style.setProperty('--spot-y', `${clientY - top}px`)
  }, { passive: true })
}
