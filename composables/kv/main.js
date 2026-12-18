
import { SceneManager } from './SceneManager.js';
import { PostProcessingManager } from './PostProcessingManager.js';
import { UIControls } from './UIControls.js';
import { EventHandlers } from './EventHandlers.js';

export class App {
  /**
   * @param {{ onReady?: () => void }} [options]
   *   onReady: モデル・テクスチャ読み込み → シェーダーコンパイル → 最初の 1 フレーム描画が済んだら呼ばれる。
   *   読み込みに失敗しても（描けるものだけで）呼ばれるので、表示待ちが永遠に続くことはない。
   */
  constructor({ onReady } = {}) {
    this.isPaused = false;
    this.isReady = false;
    this.isDestroyed = false;
    this.animationFrameId = null;
    this.onReady = onReady;

    this.frameCount = 0;
    this.init().catch((error) => {
      console.error("KV initialization failed:", error);
      if (!this.isDestroyed) this.onReady?.();
    });
  }

  async init() {
    // Get canvas and screen dimensions
    this.canvas = document.getElementById("canvas");
    this.canvasWrapper = document.getElementById("canvas-wrapper");
    this.windowWidth = this.canvasWrapper.clientWidth;
    this.windowHeight = this.canvasWrapper.clientHeight;

    // Initialize managers
    this.sceneManager = new SceneManager(this.canvas, this.windowWidth, this.windowHeight);
    this.postProcessing = new PostProcessingManager(
      this.sceneManager.renderer,
      this.sceneManager.scene,
      this.sceneManager.camera,
      this.windowWidth,
      this.windowHeight
    );
    
    // this.ui = new UIControls(this.sceneManager, this.postProcessing);
    this.eventHandlers = new EventHandlers(
      this.sceneManager,
      this.postProcessing,
      this.ui
    );

    try {
      await this.sceneManager.ready;
    } catch (error) {
      console.error("Error loading KV assets:", error);
    }
    if (this.isDestroyed) return;

    try {
      await this.sceneManager.renderer.compileAsync(
        this.sceneManager.scene,
        this.sceneManager.camera
      );
    } catch (error) {
      console.warn("Shader precompile skipped:", error);
    }
    if (this.isDestroyed) return;

    this.sceneManager.update();
    this.postProcessing.render();
    this.isReady = true;
    this.onReady?.();

    // Start the render loop
    if (!this.isPaused) this.scheduleNextFrame();
  }

  scheduleNextFrame() {
    this.animationFrameId = setTimeout(() => {
      this.animationFrameId = requestAnimationFrame(() => this.animate());
    }, 1000 / 20);
  }

  animate() {
    if (this.isPaused) return;
    
    this.sceneManager.update();
    this.postProcessing.render();

    this.scheduleNextFrame();

    // this.frameCount++;
    
    // // reducing frame. 1/7 of RAF
    // if (this.frameCount % 7 === 0) {
    //   this.sceneManager.update();
    //   this.postProcessing.render();
    // }
    
    // this.animationFrameId = requestAnimationFrame((t) => this.animate(t));
  }

  pause() {
    this.isPaused = true;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      clearTimeout(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  resume() {
    if (!this.isPaused) return;
    this.isPaused = false;
    if (this.isReady) this.animate();
  }

  destroy() {
    this.isDestroyed = true;
    this.isPaused = true;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      clearTimeout(this.animationFrameId);
      this.animationFrameId = null;
    }

    this.sceneManager.destroy();
    this.postProcessing.destroy();
    // this.ui.destroy();
    this.eventHandlers.destroy();
  }
}
