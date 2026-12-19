<template>
  <div ref="root" class="c-torn-paper" aria-hidden="true">
    <svg
      v-if="path"
      class="c-torn-paper-svg"
      :viewBox="`0 0 ${size.w} ${size.h}`"
      :width="size.w"
      :height="size.h"
    >
      <path :d="path" :fill="props.color" />
    </svg>
  </div>
</template>

<script setup lang="ts">
interface Props {
  color?: string
  // 外周から内側への最大の食い込み量(px)
  depth?: number
  // 破れ方のパターン
  seed?: number
}

const props = withDefaults(defineProps<Props>(), {
  color: '#fffeef',
  depth: 5,
  seed: 1,
})

const root = ref<HTMLElement | null>(null)
const size = reactive({ w: 0, h: 0 })

// 決定的な疑似乱数 [0, 1)
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + props.seed * 311.7) * 43758.5453
  return x - Math.floor(x)
}

// 格子点の乱数をなめらかに補間したノイズ [-1, 1]
const valueNoise = (t: number, cell: number, salt: number) => {
  const u = t / cell
  const i = Math.floor(u)
  let f = u - i
  f = f * f * (3 - 2 * f)
  const a = hash(salt + i) * 2 - 1
  const b = hash(salt + i + 1) * 2 - 1
  return a * (1 - f) + b * f
}

// 辺 side 上の位置 t における食い込み量
const depthAt = (side: number, t: number, jag: number) => {
  const D = props.depth
  const salt = side * 10007
  const d =
    D * 0.5 +
    valueNoise(t, 180, salt) * D * 0.28 + // 大きなうねり
    valueNoise(t, 26, salt + 3001) * D * 0.14 + // 中くらいのデコボコ
    jag // 細かいギザギザ
  return Math.min(D, Math.max(0.5, d))
}

// 辺 side に沿って、[c, len - c] の区間の [t, 食い込み] を列挙する。
// 両端を角から c だけ手前で止め、隣の辺とは斜めに結ぶ（角での自己交差を防ぐ）
const sidePoints = (side: number, len: number) => {
  const D = props.depth
  const c = D
  const salt = side * 10007 + 5003
  const STEP = 3
  const out: [number, number][] = []
  for (let k = Math.ceil(c / STEP); k * STEP <= len - c; k++) {
    const t = k * STEP + (hash(salt + k) - 0.5) * 2
    let jag = (hash(salt + k + 0.5) - 0.5) * D * 0.22
    const r = hash(salt + k + 0.25)
    if (r < 0.1) jag -= D * (0.18 + hash(salt + k + 0.75) * 0.22) // 外へ飛び出す繊維
    else if (r > 0.94) jag += D * (0.18 + hash(salt + k + 0.75) * 0.18) // 内へ欠ける
    out.push([t, depthAt(side, t, jag)])
  }
  return out
}

const path = computed(() => {
  const { w, h } = size
  if (!w || !h) return ''
  const r = (n: number) => Math.round(n * 10) / 10
  const pts: string[] = []
  // 時計回り: 上 → 右 → 下 → 左。角は隣り合う辺の最初/最後の点を結んで閉じる
  sidePoints(0, w).forEach(([t, d]) => pts.push(`${r(t)} ${r(d)}`))
  sidePoints(1, h).forEach(([t, d]) => pts.push(`${r(w - d)} ${r(t)}`))
  sidePoints(2, w).forEach(([t, d]) => pts.push(`${r(w - t)} ${r(h - d)}`))
  sidePoints(3, h).forEach(([t, d]) => pts.push(`${r(d)} ${r(h - t)}`))
  return `M${pts.join(' L')} Z`
})

let observer: ResizeObserver | null = null

onMounted(() => {
  if (!root.value) return
  observer = new ResizeObserver(([entry]) => {
    if (!entry) return
    // ピクセル境界に揃えて、縁がにじまないようにする
    size.w = Math.round(entry.contentRect.width)
    size.h = Math.round(entry.contentRect.height)
  })
  observer.observe(root.value)
})

onUnmounted(() => {
  observer?.disconnect()
})
</script>

<style scoped lang="scss">
.c-torn-paper {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.c-torn-paper-svg {
  display: block;
  overflow: visible;
}
</style>
