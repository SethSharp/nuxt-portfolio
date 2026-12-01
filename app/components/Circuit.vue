<script setup lang="ts">
import { useDark, useDebounceFn, useEventListener, useMediaQuery, useRafFn } from "@vueuse/core"
import { generateTraces, pointAt, type Point, type Trace } from "@/lib/circuit"

type Pulse = { trace: Trace, distance: number, speed: number, reversed: boolean }
type Glow = Point & { life: number }
type Shockwave = Point & { radius: number }

const NODE_RADIUS = 3
const CURSOR_RADIUS = 230
const SURGE_RADIUS = 260
const SHOCKWAVE_SPEED = 900
const SHOCKWAVE_REACH = 620
const SHOCKWAVE_WIDTH = 110
const TRAIL_LENGTH = 90
const TRAIL_STEPS = 10
const MAX_PULSES = 90

const baseCanvas = useTemplateRef<HTMLCanvasElement>('base')
const liveCanvas = useTemplateRef<HTMLCanvasElement>('live')

const isDark = useDark()
const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
const overclocked = useOverclock()

let width = 0
let height = 0
let rgb = '0, 0, 0'
let traces: Trace[] = []
let circuitPath: Path2D | undefined
let pulses: Pulse[] = []
let glows: Glow[] = []
let shockwaves: Shockwave[] = []

const pointer = { x: 0, y: 0, inside: false }
const cursor = { x: 0, y: 0, strength: 0 }

// Canvas gradients need the theme colour as RGB to vary its opacity
function readColour(name: string) {
  const sample = document.createElement('canvas').getContext('2d')
  if (!sample) return rgb

  sample.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  sample.fillRect(0, 0, 1, 1)
  return Array.from(sample.getImageData(0, 0, 1, 1).data.slice(0, 3)).join(', ')
}

function scaleCanvas(canvas: HTMLCanvasElement) {
  const ratio = Math.min(window.devicePixelRatio, 2)
  canvas.width = width * ratio
  canvas.height = height * ratio
  canvas.getContext('2d')?.scale(ratio, ratio)
}

function buildPath() {
  const path = new Path2D()

  traces.forEach(({ points }) => {
    points.forEach(({ x, y }, index) => index ? path.lineTo(x, y) : path.moveTo(x, y))

    for (const end of [points[0], points.at(-1)]) {
      if (!end) continue
      path.moveTo(end.x + NODE_RADIUS, end.y)
      path.arc(end.x, end.y, NODE_RADIUS, 0, Math.PI * 2)
    }
  })

  return path
}

function drawBase() {
  const context = baseCanvas.value?.getContext('2d')
  if (!context || !circuitPath) return

  rgb = readColour('--primary')
  context.clearRect(0, 0, width, height)
  context.strokeStyle = `rgba(${readColour('--foreground')}, ${isDark.value ? 0.06 : 0.08})`
  context.stroke(circuitPath)
}

function build() {
  if (!baseCanvas.value || !liveCanvas.value) return

  width = window.innerWidth
  height = window.innerHeight
  scaleCanvas(baseCanvas.value)
  scaleCanvas(liveCanvas.value)

  traces = generateTraces(width, height)
  circuitPath = buildPath()
  pulses = []
  glows = []
  drawBase()
}

function spawnPulse(trace = traces[Math.floor(Math.random() * traces.length)], reversed = Math.random() < 0.5) {
  if (!trace || pulses.length >= MAX_PULSES) return

  pulses.push({ trace, reversed, distance: 0, speed: 110 + Math.random() * 120 })
}

function surge({ x, y }: Point) {
  if (reducedMotion.value) return

  shockwaves.push({ x, y, radius: 0 })

  const distanceTo = (point?: Point) => point ? Math.hypot(point.x - x, point.y - y) : Infinity

  traces.forEach((trace) => {
    const start = distanceTo(trace.points[0])
    const end = distanceTo(trace.points.at(-1))

    if (Math.min(start, end) < SURGE_RADIUS) spawnPulse(trace, end < start)
  })
}

function drawCursor(context: CanvasRenderingContext2D, path: Path2D, seconds: number) {
  const ease = 1 - Math.exp(-10 * seconds)
  cursor.x += (pointer.x - cursor.x) * ease
  cursor.y += (pointer.y - cursor.y) * ease
  cursor.strength += ((pointer.inside ? 1 : 0) - cursor.strength) * ease
  if (cursor.strength < 0.01) return

  const gradient = context.createRadialGradient(cursor.x, cursor.y, 0, cursor.x, cursor.y, CURSOR_RADIUS)
  gradient.addColorStop(0, `rgba(${rgb}, ${0.75 * cursor.strength})`)
  gradient.addColorStop(1, `rgba(${rgb}, 0)`)
  context.strokeStyle = gradient
  context.stroke(path)
}

function drawShockwaves(context: CanvasRenderingContext2D, path: Path2D, seconds: number) {
  shockwaves = shockwaves.filter((wave) => {
    wave.radius += SHOCKWAVE_SPEED * seconds
    const strength = 1 - wave.radius / SHOCKWAVE_REACH
    if (strength <= 0) return false

    const inner = Math.max(0, wave.radius - SHOCKWAVE_WIDTH)
    const gradient = context.createRadialGradient(wave.x, wave.y, inner, wave.x, wave.y, wave.radius)
    gradient.addColorStop(0, `rgba(${rgb}, 0)`)
    gradient.addColorStop(0.8, `rgba(${rgb}, ${0.8 * strength})`)
    gradient.addColorStop(1, `rgba(${rgb}, 0)`)
    context.strokeStyle = gradient
    context.stroke(path)
    return true
  })
}

function drawTrail(context: CanvasRenderingContext2D, { trace, reversed, distance }: Pulse) {
  const locate = (along: number) => pointAt(trace, reversed ? trace.length - along : along)
  const stepLength = TRAIL_LENGTH / TRAIL_STEPS

  for (let step = 0; step < TRAIL_STEPS; step++) {
    const head = distance - step * stepLength
    const tail = head - stepLength
    if (head <= 0 || tail >= trace.length) continue

    const from = locate(head)
    const to = locate(tail)
    context.strokeStyle = `rgba(${rgb}, ${0.6 * (1 - step / TRAIL_STEPS)})`
    context.beginPath()
    context.moveTo(from.x, from.y)
    context.lineTo(to.x, to.y)
    context.stroke()
  }
}

function drawPulses(context: CanvasRenderingContext2D, seconds: number) {
  context.save()
  context.lineWidth = 1.75
  context.lineCap = 'round'

  pulses = pulses.filter((pulse) => {
    const { trace, reversed, distance: previous } = pulse
    pulse.distance += pulse.speed * (overclocked.value ? 3 : 1) * seconds
    drawTrail(context, pulse)

    const hasArrived = previous < trace.length && pulse.distance >= trace.length
    if (hasArrived) glows.push({ ...pointAt(trace, reversed ? 0 : trace.length), life: 1 })

    return pulse.distance - TRAIL_LENGTH < trace.length
  })

  context.restore()
}

function drawGlows(context: CanvasRenderingContext2D, seconds: number) {
  glows = glows.filter((glow) => {
    glow.life -= seconds * 1.6
    if (glow.life <= 0) return false

    context.fillStyle = `rgba(${rgb}, ${0.5 * glow.life})`
    context.beginPath()
    context.arc(glow.x, glow.y, NODE_RADIUS + 5 * (1 - glow.life), 0, Math.PI * 2)
    context.fill()
    return true
  })
}

const { pause, resume } = useRafFn(({ delta }) => {
  const context = liveCanvas.value?.getContext('2d')
  if (!context || !circuitPath) return

  // Capped so a backgrounded tab doesn't jump ahead on return
  const seconds = Math.min(delta, 50) / 1000
  context.clearRect(0, 0, width, height)

  const pulsesPerSecond = (overclocked.value ? 24 : 3) * Math.min(1, width / 1200)
  if (Math.random() < pulsesPerSecond * seconds) spawnPulse()

  drawCursor(context, circuitPath, seconds)
  drawShockwaves(context, circuitPath, seconds)
  drawPulses(context, seconds)
  drawGlows(context, seconds)
}, { immediate: false })

// Mobile browsers resize as the address bar hides, so only a new width or a
// taller viewport needs a new board
useEventListener('resize', useDebounceFn(() => {
  if (window.innerWidth !== width || window.innerHeight > height) build()
}, 200))

useEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch') return

  pointer.x = event.clientX
  pointer.y = event.clientY
  if (!pointer.inside && cursor.strength < 0.01) Object.assign(cursor, { x: pointer.x, y: pointer.y })
  pointer.inside = true
}, { passive: true })

useEventListener('pointerout', ({ relatedTarget }) => {
  if (!relatedTarget) pointer.inside = false
})

useEventListener('click', ({ clientX, clientY, detail }) => {
  // Activating a link by keyboard also fires click, with no position
  if (detail) surge({ x: clientX, y: clientY })
})

watch(overclocked, (isOn) => {
  if (isOn) surge({ x: width / 2, y: height / 2 })
})

// Wait for useDark to update the class the colours come from
watch(isDark, () => requestAnimationFrame(drawBase), { flush: 'post' })

onMounted(() => {
  build()

  watch(reducedMotion, (isReduced) => {
    if (!isReduced) return resume()

    pause()
    liveCanvas.value?.getContext('2d')?.clearRect(0, 0, width, height)
  }, { immediate: true })
})
</script>

<template>
  <div aria-hidden="true" class="fixed inset-0 -z-10 pointer-events-none">
    <canvas ref="base" class="absolute inset-0 size-full" />
    <canvas ref="live" class="absolute inset-0 size-full" />
  </div>
</template>
