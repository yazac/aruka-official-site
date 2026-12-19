<template>
  <div 
    class="c-works-modal_content u-anim-stepmotion"
    v-step-animation="{ 
      duration: 200,
      delay: 0,
      startPosition: { x: 0, y: 100 },
      startRotation: random(-1, 1),
      startScale:  0.5
    }"
    v-intersection-observe="{
      threshold: 0.5,
      retrigger: false,
    }"
  >
    <template v-if="matchedWork">
      <div class="c-works-modal_content-image-wrap">
        <template v-if="matchedWork.image.length > 1">
          <Swiper :modules="modules" navigation loop :speed="300">
            <SwiperSlide v-for="(image, index) in matchedWork.image" :key="index">
              <NuxtImg
                :src="workImageSrc(image)"
                :provider="workImageProvider(image)"
                :alt="`${matchedWork.title[getCurrentLanguage()]} - image ${index + 1}`"
                loading="lazy"
                placeholder
                width="800"
                height="800"
                quality="80"
                fit="contain"
              />
            </SwiperSlide>
          </Swiper>
        </template>
        <template v-else>
          <NuxtImg
            :src="workImageSrc(matchedWork.image[0])"
            :provider="workImageProvider(matchedWork.image[0])"
            :alt="matchedWork.title[getCurrentLanguage()]"
            loading="lazy"
            placeholder
            width="800"
            height="800"
            quality="80"
            fit="contain"
          />
        </template>
      </div>

      <div class="c-works-modal_content-texts">
        <CommonTextNormal class="c-works-modal_content-title">
          {{ matchedWork.title[getCurrentLanguage()] }}
        </CommonTextNormal>

        <CommonTextNormal class="c-works-modal_content-desc">
          <span v-html="matchedWork.description[getCurrentLanguage()]">
          </span>
        </CommonTextNormal>

        <CommonTextNormal class="c-works-modal_content-url">
          <a :href="matchedWork.url" target="_blank" rel="noopener noreferrer" v-if="matchedWork.url">
            link
          </a>
        </CommonTextNormal>
      </div>
    </template>

    <!-- Fallback if no match -->
    <p v-else class="c-works-modal_content-not-found">
      Work not found.
    </p>

    <button 
      type="button"
      class="c-works-modal-close-button"
      @click="closeModal()"
      aria-label="Close modal"
    ></button>
    <div class="frame">
      <CommonTornPaper />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Swiper, SwiperSlide } from 'swiper/vue'
import { Navigation } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'

import worksData from '@/assets/json/works.json'
const { closeModal } = useModal()
const worksDetailData = worksData.works

interface Props {
  id: string
}

const props = defineProps<Props>()
const matchedWork = computed(() =>
  worksDetailData.find((item) => String(item.id) === props.id)
)

const modules = [Navigation]
</script>

<style scoped lang="scss">
@use '@/assets/css/_var.scss';
@use '@/assets/css/_mixin.scss';

.c-works-modal_content {
  // 背景と影は .frame の破れた紙が担う（本体に背景があると紙との境目が見えるため持たない）
  display: flex;

  @include mixin.pc {
    aspect-ratio: 1.414/1;
    height: 70vh;
    padding: 5vh;
    gap: 3vh;
  }

  @include mixin.sp {
    aspect-ratio: 1/1.414;
    width: 90vw;
    padding: 8vw;
    flex-wrap: wrap;
    align-content: stretch;
    margin-bottom: 10vh;
  }
}

.frame {
  position: absolute;
  display: block;
  width: 105%;
  height: 105%;
  top: 0;
  bottom: 0;
  margin: auto;
  left: 50%;
  transform: translateX(-50%);
  filter: drop-shadow(0 0 3px rgba(0, 0, 0, 0.2));
  // 本体の transform（u-anim-stepmotion）が stacking context なので、本体の中身の背面に回る
  z-index: -1;
  pointer-events: none;
}

.c-works-modal_content-texts {
  width: 100%;
  word-break: break-word;
  position: relative;
  @include mixin.pc {
    p {
      font-size: 1.7vh;
    }
  }
  @include mixin.sp {
    width: 100%;
  }
}

.c-works-modal_content-image-wrap {
  position: relative;
  aspect-ratio: 1;
  --swiper-navigation-size: 25px;
  border: solid 1px #f2f2f2;

  @include mixin.pc {
    width: 60vh;
    flex-shrink: 0;
  }
  @include mixin.sp {
    width: 100%;
    margin-bottom: mixin.vw(16, var.$dsSp);
  }

  .swiper {
    :deep(.swiper-button-prev) {
      color: var.$color-white;
      filter: drop-shadow(0.1rem 0.2rem 0.2rem rgba(0, 0, 0, 0.3))
    }
    :deep(.swiper-button-next) {
      color: var.$color-white;
      filter: drop-shadow(0.1rem 0.2rem 0.2rem rgba(0, 0, 0, 0.3))
    }
  }

  :deep(.swiper-slide) {
    position: relative;
    aspect-ratio: 1;
  }

  > img,
  :deep(.swiper-slide > img) {
    position: absolute;
    top: 0;
    bottom: 0;
    margin: auto;
    background: gray;
  }
}

.c-works-modal-close-button {
  mask-image: url("/images/common/close.svg");
  mask-size: contain;
  mask-position: center;
  mask-repeat: no-repeat;
  display: block;
  position: absolute;
  top: 0;
  right: 0;
  background: var.$color-dark-green;
  
  @include mixin.pc {
    padding: 20px;
  }
  @include mixin.sp {
    padding: mixin.vw(16, var.$dsSp);
  }
}

.c-works-modal_content-desc {
  white-space: pre-wrap;
  @include mixin.pc {
    margin-top: 2vh;
  }
  @include mixin.sp {
    margin-top: mixin.vw(16, var.$dsSp);
  }
}
</style>