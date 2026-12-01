export type Point = { x: number, y: number }

export type Trace = {
  points: Point[]
  // Distance from the start of the trace to each point
  distances: number[]
  length: number
}

const CELL = 26
const MIN_STEPS = 4
const MAX_STEPS = 18
const TURN_CHANCE = 0.22

// Clockwise, so neighbouring entries are 45 degrees apart
const DIRECTIONS: Point[] = [
  { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }, { x: -1, y: 1 },
  { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 },
]

function toTrace(cells: Point[]): Trace {
  const points = cells.map(({ x, y }) => ({ x: x * CELL, y: y * CELL }))
  let length = 0
  let previous = points[0]

  const distances = points.map((point) => {
    if (previous) length += Math.hypot(point.x - previous.x, point.y - previous.y)
    previous = point
    return length
  })

  return { points, distances, length }
}

// Walks random paths over a grid, never reusing a cell so traces don't overlap
export function generateTraces(width: number, height: number): Trace[] {
  const columns = Math.ceil(width / CELL)
  const rows = Math.ceil(height / CELL)
  const taken = new Set<string>()
  const traces: Trace[] = []

  const key = ({ x, y }: Point) => `${x},${y}`
  const isFree = (cell: Point) => cell.x >= 0 && cell.y >= 0
    && cell.x <= columns && cell.y <= rows
    && !taken.has(key(cell))

  const attempts = Math.round(columns * rows / 4)

  for (let attempt = 0; attempt < attempts; attempt++) {
    let cell = {
      x: Math.floor(Math.random() * (columns + 1)),
      y: Math.floor(Math.random() * (rows + 1)),
    }
    if (!isFree(cell)) continue

    const cells = [cell]
    const steps = MIN_STEPS + Math.floor(Math.random() * (MAX_STEPS - MIN_STEPS))
    let direction = Math.floor(Math.random() * 4) * 2

    for (let step = 0; step < steps; step++) {
      if (Math.random() < TURN_CHANCE) direction = (direction + (Math.random() < 0.5 ? 1 : 7)) % 8

      const move = DIRECTIONS[direction]!
      const next = { x: cell.x + move.x, y: cell.y + move.y }
      if (!isFree(next)) break

      // A diagonal can cut between two occupied cells, which would cross a trace
      if (!isFree({ x: next.x, y: cell.y }) && !isFree({ x: cell.x, y: next.y })) break

      cells.push(next)
      cell = next
    }

    if (cells.length <= MIN_STEPS) continue

    cells.forEach((visited) => taken.add(key(visited)))
    traces.push(toTrace(cells))
  }

  return traces
}

export function pointAt({ points, distances, length }: Trace, distance: number): Point {
  const clamped = Math.min(Math.max(distance, 0), length)
  const index = Math.max(1, distances.findIndex((value) => value >= clamped))

  const from = points[index - 1]!
  const to = points[index]!
  const start = distances[index - 1]!
  const progress = (clamped - start) / (distances[index]! - start)

  return { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress }
}
