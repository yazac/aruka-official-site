<template>
  <div ref="componentRoot" :class="`text-logo-wrapper text-logo-wrapper-color--${props.color}`" :style="{
    '--logo-height-pc': props.height.pc, 
    '--logo-height-sp': props.height.sp
  }">
    <!-- CSS モード: SSR 時点でアニメーション開始。コンポジタで動くためメインスレッドが詰まってもコマ落ちしない -->
    <template v-if="props.animation === 'css'">
      <div
        class="text-logo-css-anim"
        v-for="(image, index) in imageList"
        :key="index"
        :style="cssAnimVars[index]"
      >
        <span :style="{maskImage: `url(${image[0]})`, aspectRatio: `${image[1]} / 30`}"></span>
      </div>
    </template>

    <!-- JS モード: trigger で再生（フッターなど） -->
    <div v-else class="u-anim-stepmotion" v-for="(image, index) in imageList" :key="index" v-step-animation="{
        duration: 500,
        delay: index * 60,
        startPosition: { x: 0, y: 20 },
        startRotation: random(-20, 20),
        startScale:  1
      }">
      <span :style="{maskImage: `url(${image[0]})`, aspectRatio: `${image[1]} / 30`}"></span>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  color?: 'black' | 'white' | 'brown' | 'lightgreen' | 'darkgreen'
  trigger?: boolean
  // 'js': v-step-animation（trigger で再生） / 'css': CSS keyframes（表示と同時に再生）
  animation?: 'js' | 'css'
  height?: {
    pc: number,
    sp: number,
  }
}

const props = withDefaults(defineProps<Props>(), {
  color: 'black',
  trigger: false,
  animation: 'js',
  height: () => ({
    pc: 30,
    sp: 30
  })
})

const componentRoot = ref<HTMLElement | null>(null)

const imageList = [
  ['/images/aruka-logo/img-aruka-logo-a-01.svg', "52.8"],
  ['/images/aruka-logo/img-aruka-logo-r.svg', "63.2"],
  ['/images/aruka-logo/img-aruka-logo-u.svg', "58.4"],
  ['/images/aruka-logo/img-aruka-logo-k.svg', "64"],
  ['/images/aruka-logo/img-aruka-logo-a-02.svg', "71.6"],
]

// CSS モード用: useStepAnimation と同じ計算（ease-out + 減衰するジッター）で
// 各コマの姿勢を事前生成し、CSS 変数としてキーフレームに渡す。
// SSR とクライアントで値を一致させるため useState で共有する（ハイドレーション不一致防止）。
const CSS_ANIM_START_Y = 20
const CSS_ANIM_LETTER_DELAY = 60
const CSS_ANIM_EASED = [0.36, 0.64, 0.84, 0.96] // 1 - (1 - k/5)^2, k = 1..4

const round1 = (n: number) => Math.round(n * 10) / 10
const jitter = (amp: number) => (Math.random() * 2 - 1) * amp

const cssAnimVars = props.animation === 'css'
  ? useState(`logo-text-css-anim-${useId()}`, () =>
      imageList.map((_, index) => {
        const startRot = random(-20, 20)
        const vars: Record<string, string> = {
          '--delay': `${index * CSS_ANIM_LETTER_DELAY}ms`,
          '--x0': '0px',
          '--y0': `${CSS_ANIM_START_Y}px`,
          '--r0': `${startRot}deg`,
        }
        CSS_ANIM_EASED.forEach((eased, i) => {
          const decay = 1 - eased
          const posAmp = (CSS_ANIM_START_Y * 0.5 + 6) * decay / 10
          const rotAmp = (Math.abs(startRot) * 0.3 + 3) * decay * 10
          vars[`--x${i + 1}`] = `${round1(jitter(posAmp))}px`
          vars[`--y${i + 1}`] = `${round1(CSS_ANIM_START_Y * decay + jitter(posAmp))}px`
          vars[`--r${i + 1}`] = `${round1(startRot * decay + jitter(rotAmp))}deg`
        })
        return vars
      })
    ).value
  : []

watch(() => props.trigger, (newVal) => {
  if (componentRoot.value) {
    const stepItems = componentRoot.value.querySelectorAll<HTMLElement>('.u-anim-stepmotion')
    if (newVal) {
      stepItems.forEach((item) => {
        item.classList.add('js-active')
      })
    }
    else {
      stepItems.forEach((item) => {
        item.classList.remove('js-active')
      })
    }
  }
});
</script>

<style scoped lang="scss">
@use '@/assets/css/_var.scss';
@use '@/assets/css/_mixin.scss';

.text-logo-wrapper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  

  @include mixin.pc {
    height: calc(var(--logo-height-pc) * 1px);
  }
  @include mixin.sp {
    height: calc(var(--logo-height-sp) / 375 * 100vw);
  }

  .u-anim-stepmotion,
  .text-logo-css-anim {
    width: auto;
    height: 100%;

    span {
      mask-size: cover;
      mask-position: center;
      mask-repeat: no-repeat;
      width: auto;
      height: 100%;
      display: block;
    }
  }

  // CSS モード: 100ms ごとのコマ送り（step-end で各キーフレームの姿勢を保持）
  .text-logo-css-anim {
    display: inline-block;
    transform-origin: center center;
    will-change: transform, opacity;
    opacity: 0;
    // forwards のみ: delay 中は上の opacity: 0 のまま隠れ、開始と同時にパッと現れる
    animation: text-logo-step 500ms step-end var(--delay) forwards;

    @media (prefers-reduced-motion: reduce) {
      opacity: 1;
      animation: none;
    }
  }

  &-color--black span {
    background-color: var.$color-black;
  }
  &-color--white span {
    background-color: var.$color-white;
  }
  &-color--lightgreen span {
    background-color: var.$color-light-green;
  }
  &-color--darkgreen span {
    background-color: var.$color-dark-green;
  }
}

// 0%: 初期姿勢 → 20〜80%: 減衰ジッター付きのコマ → 100%: 定位置
// opacity は 0% で 1 にしたまま step-end で保持（フェードではなく急に現れる）
@keyframes text-logo-step {
  0%   { opacity: 1; transform: translate(var(--x0), var(--y0)) rotate(var(--r0)); }
  20%  { opacity: 1; transform: translate(var(--x1), var(--y1)) rotate(var(--r1)); }
  40%  { opacity: 1; transform: translate(var(--x2), var(--y2)) rotate(var(--r2)); }
  60%  { opacity: 1; transform: translate(var(--x3), var(--y3)) rotate(var(--r3)); }
  80%  { opacity: 1; transform: translate(var(--x4), var(--y4)) rotate(var(--r4)); }
  100% { opacity: 1; transform: none; }
}
</style>