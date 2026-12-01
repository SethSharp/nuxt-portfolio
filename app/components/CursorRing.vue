<script setup lang="ts">
import { useEventListener, useMediaQuery, useMounted, useRafFn } from "@vueuse/core"

const INTERACTIVE = 'a, button, [role="option"]'
const FOLLOW_SPEED = 16

const mounted = useMounted()
const canHover = useMediaQuery('(hover: hover) and (pointer: fine)')
const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
const enabled = computed(() => mounted.value && canHover.value && !reducedMotion.value)

const ring = useTemplateRef<HTMLElement>('ring')
const visible = ref(false)
const active = ref(false)

const target = { x: 0, y: 0 }
const position = { x: 0, y: 0 }

const { pause, resume } = useRafFn(({ delta }) => {
  const ease = 1 - Math.exp(-FOLLOW_SPEED * Math.min(delta, 50) / 1000)
  position.x += (target.x - position.x) * ease
  position.y += (target.y - position.y) * ease

  if (ring.value) ring.value.style.translate = `${position.x}px ${position.y}px`
  if (Math.hypot(target.x - position.x, target.y - position.y) < 0.1) pause()
}, { immediate: false })

function follow(event: PointerEvent) {
  if (!enabled.value || event.pointerType === 'touch') return

  target.x = event.clientX
  target.y = event.clientY
  if (!visible.value) Object.assign(position, target)

  visible.value = true
  active.value = event.target instanceof Element && !!event.target.closest(INTERACTIVE)
  resume()
}

useEventListener('pointermove', follow, { passive: true })
useEventListener('blur', () => visible.value = false)
useEventListener('pointerout', ({ relatedTarget }: PointerEvent) => {
  if (!relatedTarget) visible.value = false
})
</script>

<template>
  <div v-if="enabled" ref="ring" aria-hidden="true" class="fixed top-0 left-0 z-60 pointer-events-none">
    <div
      class="size-8 -translate-1/2 rounded-full border border-primary/60 transition duration-200"
      :class="[visible ? 'opacity-100' : 'opacity-0', active ? 'scale-150 bg-primary/10' : 'scale-100']"
    />
  </div>
</template>
