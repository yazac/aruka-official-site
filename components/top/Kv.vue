<template>
  <div ref="moduleRoot" class="c-kv" :data-ready="isReady" v-intersection-observe="{
    threshold: 0.5
  }">
    <div class="c-kv-bg" id="canvas-wrapper">
      <div class="overlay"></div>
      <canvas id="canvas"></canvas>
    </div>
  </div>
</template>

<script setup lang="ts">
type KvApp = { pause(): void; resume(): void; destroy(): void }

const kvResourcesLoaded = useKVResourcesLoadedState()
const moduleRoot = ref<HTMLElement | null>(null)
const pageVisibleState = usePageVisibleState()

const isReady = ref(false)
let appObj: KvApp | null = null
let isUnmounted = false

useHead({
  link: [
    { rel: 'preload', as: 'fetch', href: '/object/aruku_chan_white2.glb', crossorigin: 'anonymous' },
    { rel: 'preload', as: 'image', href: '/images/kv/gold_grass.png', crossorigin: 'anonymous' },
  ],
})

const markReady = () => {
  if (isUnmounted) return
  isReady.value = true
  kvResourcesLoaded.value = true
}

const onVisibilityChange = () => {
  pageVisibleState.value = document.visibilityState === 'visible'
}
const waitForLayout = (el: HTMLElement) => new Promise<void>((resolve) => {
  if (el.isConnected && el.clientWidth > 0 && el.clientHeight > 0) return resolve()
  const observer = new ResizeObserver(() => {
    if (el.isConnected && el.clientWidth > 0 && el.clientHeight > 0) {
      observer.disconnect()
      resolve()
    }
  })
  observer.observe(el)
})

onMounted(async () => {
  window.addEventListener('visibilitychange', onVisibilityChange)

  try {
    const [{ App }] = await Promise.all([
      import('@/composables/kv/main.js'),
      moduleRoot.value ? waitForLayout(moduleRoot.value) : Promise.resolve(),
    ])
    if (isUnmounted) return
    appObj = new App({ onReady: markReady })
  } catch (error) {
    console.warn('KV initialization failed:', error)
    markReady()
  }
})

watch(pageVisibleState, (isVisible) => {
  if (!appObj) return

  if (isVisible) {
    appObj.resume()
  } else {
    appObj.pause()
  }
})

onUnmounted(() => {
  isUnmounted = true
  window.removeEventListener('visibilitychange', onVisibilityChange)
  if (appObj) {
    appObj.destroy()
    appObj = null
  }
})
</script>

<style scoped lang="scss">
.c-kv {
  width: 100%;
  position: sticky;
  top: 0;
  overflow: hidden;
  opacity: 0;
  transition: opacity 0.5s;

  // js-active はディレクティブが classList で付けるため、Vue の :class と混在させると
  // 再レンダリング時に消される。準備状態は data 属性で持つ。
  &.js-active[data-ready="true"] {
    opacity: 1;
  }
}

.c-kv-bg {
  width: 100%;
  height: 100vh;
  position: relative;
}

.overlay {
  mix-blend-mode: color-burn;
  background: url("/images/kv/sunburnpaper6.jpg") repeat center center;
  background-size: contain;
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  z-index: 0;
  opacity: 0.4;
  pointer-events: none;
}
</style>