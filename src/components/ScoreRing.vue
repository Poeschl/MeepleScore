<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { playerFill, playerOnFill, playerText } from '../config/player-colors'
import { formatSigned, initialOf } from '../domain/format'
import {
  angleOf,
  moveRingDrag,
  pendingPoints,
  startRingDrag,
  stepRingDrag,
  type RingDrag,
} from '../domain/scoring'
import type { Participant } from '../domain/types'

// Above this count the handles are shown without a ring until the user taps one (FR-12).
const MAX_PLAYERS_ON_RING = 6
const CENTER = 150
const RING_RADIUS = 116
const HANDLE_RADIUS = 31
// Share of a grid cell that a handle fills.
const GRID_FILL = 0.4
const FULL_TURN = 2 * Math.PI
const KEY_STEPS: Readonly<Partial<Record<string, number>>> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }
const props = defineProps<{
  participants: readonly Participant[]
  pointsPerTurn: number
}>()

const emit = defineEmits<{
  score: [playerId: string, points: number]
  // The player of the active drag, so that the totals of the others can be dimmed.
  active: [playerId: string | null]
}>()

const { t } = useI18n()

interface ActiveDrag {
  readonly playerId: string
  // Null while the keyboard moves the handle.
  readonly pointerId: number | null
  readonly ring: RingDrag
  // Fixed at the start: a layout shift during the drag must not count as movement.
  readonly center: Point
}

interface Point {
  readonly x: number
  readonly y: number
}

const svg = useTemplateRef<SVGSVGElement>('svg')
const drag = ref<ActiveDrag | null>(null)
const focusedId = ref<string | null>(null)
// A released handle also fires a click, which must not open the single ring again.
let clickFollowsDrag = false

const needsFocus = computed(() => props.participants.length > MAX_PLAYERS_ON_RING)
const ringVisible = computed(() => !needsFocus.value || focusedId.value !== null)
const handles = computed(() =>
  props.participants
    .map((participant, index) => ({
      participant,
      // Seats run clockwise from the top (FR-08).
      angle: (index / props.participants.length) * FULL_TURN - Math.PI / 2,
    }))
    .filter(({ participant }) => focusedId.value === null || participant.playerId === focusedId.value),
)
// Without a ring the handles stand in a grid, in seat order row by row.
const grid = computed(() => {
  const columns = Math.ceil(Math.sqrt(props.participants.length))
  const cell = (2 * CENTER) / columns
  const rows = Math.ceil(props.participants.length / columns)
  return { columns, cell, top: CENTER - (rows * cell) / 2, radius: cell * GRID_FILL }
})
const handleRadius = computed(() => (ringVisible.value ? HANDLE_RADIUS : grid.value.radius))
const activeHandle = computed(() =>
  handles.value.find(({ participant }) => participant.playerId === drag.value?.playerId),
)
const pending = computed(() => (drag.value ? pendingPoints(drag.value.ring, props.pointsPerTurn) : 0))
const fullTurnDone = computed(() => Math.abs(drag.value?.ring.accumulatedAngle ?? 0) >= FULL_TURN)

const arcPath = computed(() => {
  if (!activeHandle.value || !drag.value) {
    return ''
  }
  const start = activeHandle.value.angle
  const sweep = drag.value.ring.accumulatedAngle % FULL_TURN
  const from = pointAt(start)
  const to = pointAt(start + sweep)
  const largeArc = Math.abs(sweep) > Math.PI ? 1 : 0
  const clockwise = sweep > 0 ? 1 : 0
  return ['M', from.x, from.y, 'A', RING_RADIUS, RING_RADIUS, 0, largeArc, clockwise, to.x, to.y].join(' ')
})

function pointAt(angle: number): { x: number; y: number } {
  return { x: CENTER + RING_RADIUS * Math.cos(angle), y: CENTER + RING_RADIUS * Math.sin(angle) }
}

function gridPoint(index: number): Point {
  const { columns, cell, top } = grid.value
  return { x: ((index % columns) + 0.5) * cell, y: top + (Math.floor(index / columns) + 0.5) * cell }
}

function handlePosition(playerId: string, angle: number, index: number): string {
  const moved = drag.value?.playerId === playerId ? drag.value.ring.accumulatedAngle : 0
  const point = ringVisible.value ? pointAt(angle + moved) : gridPoint(index)
  return 'translate(' + String(point.x) + ' ' + String(point.y) + ')'
}

function measure(): { center: Point; scale: number } | undefined {
  const box = svg.value?.getBoundingClientRect()
  if (!box) {
    return undefined
  }
  return {
    center: { x: box.left + box.width / 2, y: box.top + box.height / 2 },
    scale: Math.min(box.width, box.height) / (2 * CENTER),
  }
}

function pointerAngle(event: PointerEvent, center: Point): number {
  return angleOf(event.clientX - center.x, event.clientY - center.y)
}

function onPointerDown(event: PointerEvent, playerId: string): void {
  clickFollowsDrag = false
  // A pointer takes over from an unconfirmed keyboard change.
  if (!ringVisible.value || (drag.value && drag.value.pointerId !== null) || event.button !== 0) {
    return
  }
  const ring = measure()
  if (!ring) {
    return
  }
  ;(event.currentTarget as Element).setPointerCapture(event.pointerId)
  const { center } = ring
  drag.value = { playerId, center, pointerId: event.pointerId, ring: startRingDrag(pointerAngle(event, center)) }
  emit('active', playerId)
}

function onPointerMove(event: PointerEvent): void {
  if (drag.value?.pointerId !== event.pointerId) {
    return
  }
  drag.value = { ...drag.value, ring: moveRingDrag(drag.value.ring, pointerAngle(event, drag.value.center)) }
}

function onPointerUp(event: PointerEvent): void {
  if (drag.value?.pointerId !== event.pointerId) {
    return
  }
  const { playerId } = drag.value
  const points = pending.value
  clickFollowsDrag = true
  endDrag()
  focusedId.value = null
  if (points !== 0) {
    emit('score', playerId, points)
  }
}

// The browser took the pointer away, for example for a system gesture. No score changes (FR-12).
function onPointerCancel(event: PointerEvent): void {
  if (drag.value?.pointerId === event.pointerId) {
    endDrag()
  }
}

function endDrag(): void {
  drag.value = null
  emit('active', null)
}

function onHandleClick(playerId: string): void {
  if (needsFocus.value && focusedId.value === null && !clickFollowsDrag) {
    focusedId.value = playerId
  }
  clickFollowsDrag = false
}

// Arrow keys change the pending points, Enter saves them, Escape discards them (FR-12).
function onKeyDown(event: KeyboardEvent, playerId: string): void {
  const step = KEY_STEPS[event.key]
  if (step === undefined && !['Enter', ' ', 'Escape'].includes(event.key)) {
    return
  }
  event.preventDefault()
  if (drag.value && drag.value.pointerId !== null) {
    return
  }
  if (!ringVisible.value) {
    if (event.key === 'Enter' || event.key === ' ') {
      focusedId.value = playerId
    }
    return
  }
  const current = drag.value?.playerId === playerId ? drag.value : null
  if (step !== undefined) {
    const ring = stepRingDrag(current?.ring ?? startRingDrag(0), step, props.pointsPerTurn)
    drag.value = { playerId, pointerId: null, center: { x: 0, y: 0 }, ring }
    emit('active', playerId)
  } else if (event.key === 'Enter') {
    const points = current ? pending.value : 0
    endDrag()
    focusedId.value = null
    if (points !== 0) {
      emit('score', playerId, points)
    }
  } else if (event.key === 'Escape') {
    endDrag()
    focusedId.value = null
  }
}

// Leaving a handle discards an unconfirmed keyboard change.
function onBlur(playerId: string): void {
  if (drag.value?.pointerId === null && drag.value.playerId === playerId) {
    endDrag()
  }
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (focusedId.value === null || drag.value) {
    return
  }
  const ring = measure()
  if (!ring) {
    return
  }
  const distance = Math.hypot(event.clientX - ring.center.x, event.clientY - ring.center.y)
  if (distance > (RING_RADIUS + HANDLE_RADIUS) * ring.scale) {
    focusedId.value = null
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
})
</script>

<template>
  <svg
    ref="svg"
    class="score-ring"
    :viewBox="'0 0 ' + 2 * CENTER + ' ' + 2 * CENTER"
    role="group"
    :aria-label="t('match.ring')"
  >
    <circle
      v-if="ringVisible"
      class="score-ring-track"
      :cx="CENTER"
      :cy="CENTER"
      :r="RING_RADIUS"
    />
    <template v-if="activeHandle">
      <circle
        v-if="fullTurnDone"
        class="score-ring-turn"
        :cx="CENTER"
        :cy="CENTER"
        :r="RING_RADIUS"
        :style="{ stroke: playerFill(activeHandle.participant.color) }"
      />
      <path
        class="score-ring-arc"
        :d="arcPath"
        :style="{ stroke: playerFill(activeHandle.participant.color) }"
      />
      <text
        class="score-ring-pending"
        :x="CENTER"
        :y="CENTER"
        :style="{ fill: playerText(activeHandle.participant.color) }"
      >{{ formatSigned(pending) }}</text>
    </template>
    <g
      v-for="({ participant, angle }, index) in handles"
      :key="participant.playerId"
      class="score-ring-handle"
      :class="{ 'is-dimmed': drag && drag.playerId !== participant.playerId, 'is-draggable': ringVisible }"
      :transform="handlePosition(participant.playerId, angle, index)"
      :data-player="participant.playerId"
      tabindex="0"
      :role="ringVisible ? 'slider' : 'button'"
      :aria-label="t(ringVisible ? 'match.ringHandle' : 'match.ringSelect', { name: participant.name })"
      :aria-valuenow="ringVisible ? (drag?.playerId === participant.playerId ? pending : 0) : undefined"
      @pointerdown="onPointerDown($event, participant.playerId)"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerCancel"
      @lostpointercapture="onPointerCancel"
      @click="onHandleClick(participant.playerId)"
      @keydown="onKeyDown($event, participant.playerId)"
      @blur="onBlur(participant.playerId)"
    >
      <circle
        :r="handleRadius"
        :style="{ fill: playerFill(participant.color) }"
      />
      <text
        :style="{ fill: playerOnFill(participant.color), fontSize: handleRadius + 'px' }"
      >{{ initialOf(participant.name) }}</text>
    </g>
  </svg>
</template>

<style scoped>
.score-ring {
  display: block;
  width: 100%;
  height: 100%;
  /* A drag must not scroll the page. Set on the svg, because browsers ignore it on a g element. */
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.score-ring text {
  text-anchor: middle;
  dominant-baseline: central;
  font-weight: 700;
}

.score-ring-track,
.score-ring-turn,
.score-ring-arc {
  fill: none;
}

.score-ring-track {
  stroke: var(--bulma-border);
  stroke-width: 10;
}

.score-ring-turn {
  opacity: 0.4;
  stroke-width: 20;
}

.score-ring-arc {
  stroke-linecap: round;
  stroke-width: 28;
}

.score-ring-pending {
  font-size: 56px;
}

.score-ring-handle {
  cursor: pointer;
  outline: none;
}

.score-ring-handle:focus-visible circle {
  stroke: var(--bulma-text-strong);
  stroke-width: 6;
}

.score-ring-handle.is-draggable {
  cursor: grab;
}

.score-ring-handle circle {
  stroke: var(--bulma-scheme-main);
  stroke-width: 2;
}

.score-ring-handle.is-dimmed {
  opacity: 0.25;
}
</style>
