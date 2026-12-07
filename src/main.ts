import './style.css';

const PRESET_PROMPTS = [
  {
    label: '🥞 Pancakes Macro',
    prompt: 'stack of fluffy pancakes topped with fresh strawberries, blueberries, and dripping maple syrup, warm morning light, food photography',
  },
  {
    label: '🏯 Kyoto Tea Shop',
    prompt: 'cozy traditional wooden tea shop in Kyoto at night, glowing paper lanterns, rain reflections on wet stone street, cinematic lighting, 4k',
  },
  {
    label: '🐼 Snowy Red Panda',
    prompt: 'cute red panda wearing a tiny knitted scarf in a snowy pine forest, warm sunlight, detailed storybook illustration',
  },
  {
    label: '🚀 Cyberpunk Visor',
    prompt: 'portrait of a cyberpunk astronaut with glowing neon visor, cinematic studio rim lighting, detailed digital art',
  },
  {
    label: '🧙‍♂️ Wizard Library',
    prompt: 'isometric miniature cutaway of a magical wizard library with floating books and glowing potions, 3d render, blender cycles, soft studio lighting',
  },
];

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <div class="min-h-screen flex flex-col justify-between">
    <!-- Top Creator & Model Bar -->
    <header class="border-b border-zinc-800/80 glass-panel sticky top-0 z-20">
      <div class="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-zinc-950 font-bold shadow-lg shadow-emerald-500/20">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
            </svg>
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h1 class="font-semibold text-sm sm:text-base tracking-tight text-white">Tiny-SD WebGPU</h1>
              <span class="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                &lt;500 MB Local AI
              </span>
            </div>
            <p class="text-[11px] text-zinc-400">100% client-side browser diffusion • Zero server</p>
          </div>
        </div>

        <div class="flex items-center gap-2.5">
          <a
            href="https://huggingface.co/vikasghodke/tiny-sd-webgpu-500mb"
            target="_blank"
            rel="noopener noreferrer"
            class="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 transition"
          >
            <span>🤗</span>
            <span>Model Weights</span>
          </a>

          <a
            href="https://x.com/vikasfrontend"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium bg-white text-zinc-950 hover:bg-zinc-200 transition shadow-sm"
          >
            <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
            <span>Follow Vikas Ghodke</span>
          </a>
        </div>
      </div>
    </header>

    <!-- Main Studio Workspace -->
    <main class="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        <!-- Left Controls Column (7 cols) -->
        <section class="lg:col-span-7 glass-panel border border-zinc-800/90 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-medium uppercase tracking-wider text-zinc-400">Prompt Studio</span>
            <span id="backend-badge" class="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-zinc-900 text-zinc-300 border border-zinc-800">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Ready • WebGPU / WASM</span>
            </span>
          </div>

          <!-- Quick Example Chips -->
          <div class="space-y-1.5">
            <label class="text-xs text-zinc-400">Try a sample prompt:</label>
            <div id="preset-chips" class="flex flex-wrap gap-1.5">
              ${PRESET_PROMPTS.map(
                (p, idx) => `
                <button
                  type="button"
                  data-preset-idx="${idx}"
                  class="preset-chip px-2.5 py-1 rounded-lg text-xs bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 hover:border-zinc-700 transition cursor-pointer"
                >
                  ${p.label}
                </button>`
              ).join('')}
            </div>
          </div>

          <!-- Positive Prompt -->
          <div class="space-y-1.5">
            <label for="prompt-input" class="block text-xs font-medium text-zinc-300">Prompt</label>
            <textarea
              id="prompt-input"
              rows="3"
              placeholder="Describe what you want to create..."
              class="w-full p-3.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500/80 focus:ring-2 focus:ring-emerald-500/15 transition resize-none"
            >stack of fluffy pancakes topped with fresh strawberries, blueberries, and dripping maple syrup, warm morning light, food photography</textarea>
          </div>

          <!-- Negative Prompt -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label for="neg-prompt-input" class="text-xs font-medium text-zinc-400">Negative Prompt (What to avoid)</label>
              <button id="reset-neg-btn" type="button" class="text-[11px] text-zinc-500 hover:text-zinc-300 cursor-pointer">
                Reset default
              </button>
            </div>
            <input
              id="neg-prompt-input"
              type="text"
              value="blurry, out of focus, low quality, distorted, muddy, soft edges, grainy, ugly"
              class="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900/70 border border-zinc-800/90 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500/70 transition"
            />
          </div>

          <!-- Scheduler & Seed Parameters -->
          <div class="grid grid-cols-1 sm:grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label class="block text-xs font-medium text-zinc-400 mb-1.5">Resolution</label>
              <select id="size-select" class="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500">
                <option value="384" selected>⚡ 384×384 (Fast)</option>
                <option value="512">🖼 512×512 (HD)</option>
              </select>
            </div>
            
            <div class="space-y-1">
              <label for="steps-select" class="block text-[11px] font-medium text-zinc-400">DPM++ Karras Steps</label>
              <select
                id="steps-select"
                class="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="6">6 Steps (Fastest)</option>
                <option value="5" selected>8 Steps (Balanced)</option>
                <option value="12">12 Steps (Detailed)</option>
              </select>
            </div>

            <div class="space-y-1">
              <label for="cfg-select" class="block text-[11px] font-medium text-zinc-400">Guidance (CFG)</label>
              <select
                id="cfg-select"
                class="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="6.5">6.5 (Natural)</option>
                <option value="7.5" selected>7.5 (Standard)</option>
                <option value="8.5">8.5 (Strong Prompt)</option>
              </select>
            </div>

            <div class="space-y-1">
              <label for="seed-input" class="block text-[11px] font-medium text-zinc-400">Seed (-1 = Random)</label>
              <div class="flex gap-1.5">
                <input
                  id="seed-input"
                  type="number"
                  value="-1"
                  class="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
                />
                <button
                  id="random-seed-btn"
                  type="button"
                  title="Reset to random seed"
                  class="px-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300 transition cursor-pointer"
                >
                  🎲
                </button>
              </div>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="flex items-center gap-2.5 pt-1">
            <button
              id="generate-btn"
              type="button"
              class="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-zinc-950 font-semibold text-sm shadow-lg shadow-emerald-500/20 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Generate Image</span>
            </button>

            <button
              id="cancel-btn"
              type="button"
              class="hidden py-3 px-4 rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25 font-medium text-sm transition cursor-pointer"
            >
              Stop
            </button>
          </div>

          <!-- Progress Bar -->
          <div id="progress-box" class="hidden p-3.5 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2">
            <div class="flex justify-between text-xs">
              <span id="progress-label" class="text-zinc-300 font-medium">Initializing...</span>
              <span id="progress-pct" class="text-emerald-400 font-mono">0%</span>
            </div>
            <div class="w-full h-2 bg-zinc-950 rounded-full overflow-hidden">
              <div
                id="progress-bar"
                class="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-200"
                style="width: 0%"
              ></div>
            </div>
          </div>

          <!-- Error Alert -->
          <pre
            id="error-box"
            class="hidden text-xs text-rose-300 bg-rose-950/60 border border-rose-800/80 p-3.5 rounded-xl whitespace-pre-wrap break-words max-h-40 overflow-auto"
          ></pre>
        </section>

        <!-- Right Output Canvas Column (5 cols) -->
        <section class="lg:col-span-5 glass-panel border border-zinc-800/90 rounded-2xl p-5 shadow-2xl space-y-4">
          <div class="flex items-center justify-between">
            <span class="text-xs font-medium uppercase tracking-wider text-zinc-400">Output Preview</span>
            <span id="res-badge" class="text-[11px] font-mono px-2 py-0.5 rounded-md bg-zinc-900 text-zinc-400 border border-zinc-800">
              384 × 384 px
            </span>
          </div>

          <!-- Square Image Viewport -->
          <div class="relative aspect-square w-full rounded-xl overflow-hidden checker-bg border border-zinc-800 flex items-center justify-center group">
            <canvas id="output-canvas" width="384" height="384" class="w-full h-full object-contain hidden"></canvas>
            <div id="canvas-placeholder" class="text-center px-6 space-y-2">
              <div class="w-11 h-11 mx-auto rounded-2xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-500">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                </svg>
              </div>
              <p class="text-xs text-zinc-400 font-medium">Ready to generate locally</p>
              <p class="text-[11px] text-zinc-500 leading-relaxed">
                First run caches ~465 MB in browser OPFS storage. Repeat runs start in ~1s.
              </p>
            </div>
          </div>

          <!-- Post-Process & Export Actions -->
          <div class="grid grid-cols-2 gap-2.5">
            <button
              id="upscale-btn"
              type="button"
              disabled
              class="py-2.5 px-3 rounded-xl bg-indigo-600/90 disabled:bg-zinc-900 disabled:text-zinc-600 disabled:border-zinc-800 border border-indigo-500/40 hover:bg-indigo-500 text-xs font-semibold text-white transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>✨ Upscale 2x (768px)</span>
            </button>

            <button
              id="download-btn"
              type="button"
              disabled
              class="py-2.5 px-3 rounded-xl bg-zinc-800 disabled:bg-zinc-900 disabled:text-zinc-600 border border-zinc-700/80 disabled:border-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-100 transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>⬇️ Download PNG</span>
            </button>
          </div>

          <div class="flex items-center justify-between pt-1 border-t border-zinc-800/70 text-[11px] text-zinc-500">
            <span id="seed-readout">Seed: —</span>
            <button id="clear-cache-btn" type="button" class="hover:text-zinc-300 underline cursor-pointer">
              Clear OPFS cache
            </button>
          </div>
        </section>
      </div>
    </main>

    <!-- Footer -->
    <footer class="border-t border-zinc-800/70 py-4 px-4 sm:px-6 text-xs text-zinc-500">
      <div class="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        <p>
          Built by <a href="https://x.com/vikasfrontend" target="_blank" rel="noopener noreferrer" class="text-zinc-300 hover:text-emerald-400 font-medium transition">Vikas Ghodke (@vikasfrontend)</a> • Powered by WebGPU &amp; ONNX Runtime Web
        </p>
        <div class="flex items-center gap-4">
          <a href="https://huggingface.co/vikasghodke/tiny-sd-webgpu-500mb" target="_blank" rel="noopener noreferrer" class="hover:text-zinc-300 transition">
            vikasghodke/tiny-sd-webgpu-500mb
          </a>
        </div>
      </div>
    </footer>
  </div>
`;

let activeWorker: Worker | null = null;
let currentImageRgba: Uint8ClampedArray | null = null;
let currentWidth = 384;
let currentHeight = 384;

const promptInput = document.getElementById('prompt-input') as HTMLTextAreaElement;
const negPromptInput = document.getElementById('neg-prompt-input') as HTMLInputElement;
const resetNegBtn = document.getElementById('reset-neg-btn') as HTMLButtonElement;
const stepsSelect = document.getElementById('steps-select') as HTMLSelectElement;
const sizeSelect = document.getElementById('size-select') as HTMLSelectElement;
const cfgSelect = document.getElementById('cfg-select') as HTMLSelectElement;
const seedInput = document.getElementById('seed-input') as HTMLInputElement;
const randomSeedBtn = document.getElementById('random-seed-btn') as HTMLButtonElement;
const generateBtn = document.getElementById('generate-btn') as HTMLButtonElement;
const cancelBtn = document.getElementById('cancel-btn') as HTMLButtonElement;
const upscaleBtn = document.getElementById('upscale-btn') as HTMLButtonElement;
const progressBox = document.getElementById('progress-box') as HTMLDivElement;
const progressLabel = document.getElementById('progress-label') as HTMLSpanElement;
const progressPct = document.getElementById('progress-pct') as HTMLSpanElement;
const progressBar = document.getElementById('progress-bar') as HTMLDivElement;
const errorBox = document.getElementById('error-box') as HTMLPreElement;
const canvas = document.getElementById('output-canvas') as HTMLCanvasElement;
const placeholder = document.getElementById('canvas-placeholder') as HTMLDivElement;
const downloadBtn = document.getElementById('download-btn') as HTMLButtonElement;
const backendBadge = document.getElementById('backend-badge') as HTMLSpanElement;
const resBadge = document.getElementById('res-badge') as HTMLSpanElement;
const seedReadout = document.getElementById('seed-readout') as HTMLSpanElement;
const clearCacheBtn = document.getElementById('clear-cache-btn') as HTMLButtonElement;

document.querySelectorAll<HTMLButtonElement>('.preset-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.presetIdx);
    if (PRESET_PROMPTS[idx]) {
      promptInput.value = PRESET_PROMPTS[idx].prompt;
    }
  });
});

resetNegBtn.addEventListener('click', () => {
  negPromptInput.value = 'blurry, out of focus, low quality, distorted, muddy, soft edges, grainy, ugly';
});

randomSeedBtn.addEventListener('click', () => {
  seedInput.value = '-1';
});

function setBusy(busy: boolean) {
  generateBtn.disabled = busy;
  generateBtn.classList.toggle('opacity-50', busy);
  upscaleBtn.disabled = busy || !currentImageRgba || currentWidth >= 768;
  cancelBtn.classList.toggle('hidden', !busy);
  progressBox.classList.toggle('hidden', !busy);
  if (busy) {
    errorBox.classList.add('hidden');
    errorBox.textContent = '';
  }
}

function stopAndFreeWorker() {
  if (activeWorker) {
    activeWorker.postMessage({ type: 'cancel' });
    activeWorker.terminate();
    activeWorker = null;
  }
}

function spawnWorker(): Worker {
  stopAndFreeWorker();
  const w = new Worker(new URL('./workers/imageGen.worker.ts', import.meta.url), { type: 'module' });
  w.onerror = (err) => {
    errorBox.textContent = `Worker error: ${err.message || 'Unknown error'}`;
    errorBox.classList.remove('hidden');
    setBusy(false);
    stopAndFreeWorker();
  };
  w.onmessage = (e) => {
    const msg = e.data;
    if (msg.type === 'status') {
      backendBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span><span>Running • ${msg.backend}</span>`;
      if (msg.seed !== undefined) {
        seedReadout.textContent = `Seed: ${msg.seed}`;
      }
    } else if (msg.type === 'progress') {
      progressLabel.textContent = msg.stage;
      progressPct.textContent = `${msg.percent}%`;
      progressBar.style.width = `${msg.percent}%`;
    } else if (msg.type === 'complete') {
      currentImageRgba = new Uint8ClampedArray(msg.rgba);
      currentWidth = msg.width;
      currentHeight = msg.height;
      canvas.width = currentWidth;
      canvas.height = currentHeight;

      const ctx = canvas.getContext('2d')!;
      ctx.putImageData(new ImageData(new Uint8ClampedArray(currentImageRgba), currentWidth, currentHeight), 0, 0);

      canvas.classList.remove('hidden');
      placeholder.classList.add('hidden');
      downloadBtn.disabled = false;
      resBadge.textContent = `${currentWidth} × ${currentHeight} px`;
      backendBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span><span>Done • Memory Freed</span>`;
      stopAndFreeWorker();
      setBusy(false);
    } else if (msg.type === 'upscale_complete') {
      currentImageRgba = new Uint8ClampedArray(msg.rgba);
      currentWidth = msg.width;
      currentHeight = msg.height;
      canvas.width = currentWidth;
      canvas.height = currentHeight;

      const ctx = canvas.getContext('2d')!;
      ctx.putImageData(new ImageData(new Uint8ClampedArray(currentImageRgba), currentWidth, currentHeight), 0, 0);

      resBadge.textContent = `${currentWidth} × ${currentHeight} px`;
      backendBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-indigo-400"></span><span>Upscaled 2x • Memory Freed</span>`;
      stopAndFreeWorker();
      setBusy(false);
    } else if (msg.type === 'error') {
      errorBox.textContent = `Error: ${msg.message}`;
      errorBox.classList.remove('hidden');
      stopAndFreeWorker();
      setBusy(false);
    }
  };
  activeWorker = w;
  return w;
}

sizeSelect.addEventListener('change', () => {
    const s = Number(sizeSelect.value);
    resBadge.textContent = `${s} × ${s} px`;
    upscaleBtn.textContent = `✨ Upscale 2x (${s * 2}px)`;
  });
  generateBtn.addEventListener('click', () => {
  const prompt = promptInput.value.trim();
  if (!prompt) return promptInput.focus();

  currentImageRgba = null;
  setBusy(true);
  downloadBtn.disabled = true;

  const w = spawnWorker();
  w.postMessage({
    type: 'generate',
    prompt,
    negativePrompt: negPromptInput.value.trim(),
    steps: Number(stepsSelect.value),
      size: Number(sizeSelect.value),
    guidanceScale: Number(cfgSelect.value),
    seed: Number(seedInput.value),
  });
});

upscaleBtn.addEventListener('click', () => {
  if (!currentImageRgba) return;
  setBusy(true);
  const copy = new Uint8ClampedArray(currentImageRgba);
  const w = spawnWorker();
  w.postMessage(
    {
      type: 'upscale',
      rgba: copy,
      width: currentWidth,
      height: currentHeight,
    },
    [copy.buffer]
  );
});

cancelBtn.addEventListener('click', () => {
  stopAndFreeWorker();
  backendBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-zinc-500"></span><span>Cancelled • Memory Freed</span>`;
  setBusy(false);
});

downloadBtn.addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = `tiny-sd-vikasghodke-${currentWidth}px-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
});

clearCacheBtn.addEventListener('click', async () => {
  stopAndFreeWorker();
  const root = await navigator.storage.getDirectory();
  for (const file of ['text_encoder_q4.onnx', 'unet_q4.onnx', 'taesd_decoder_fp16.onnx', 'swin2sr_x2_q8.onnx']) {
    try {
      await root.removeEntry(file);
    } catch {}
  }
  alert('Cached ONNX models cleared from browser OPFS storage.');
});
