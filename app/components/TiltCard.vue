<script setup lang="ts">
const MAX_DEGREES = 12

const rotateX = ref(0)
const rotateY = ref(0)

function tilt(event: PointerEvent) {
  if (event.pointerType === 'touch') return

  const { left, top, width, height } = (event.currentTarget as HTMLElement).getBoundingClientRect()
  rotateY.value = ((event.clientX - left) / width - 0.5) * 2 * MAX_DEGREES
  rotateX.value = (0.5 - (event.clientY - top) / height) * 2 * MAX_DEGREES
}

function reset() {
  rotateX.value = 0
  rotateY.value = 0
}
</script>

<template>
  <div class="perspective-[60rem]" @pointermove="tilt" @pointerleave="reset">
    <div
      class="transition-transform duration-200 ease-out motion-reduce:transform-none!"
      :style="{ transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)` }"
    >
      <slot />
    </div>
  </div>
</template>
