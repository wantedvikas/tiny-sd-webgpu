/// <reference lib="webworker" />

const MODEL_BASE = 'https://huggingface.co/vikasghodke/tiny-sd-webgpu-500mb/resolve/main';
const CLIP_BASE = 'https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/main';
const UPSCALER_URL = 'https://huggingface.co/Xenova/swin2SR-classical-sr-x2-64/resolve/main/onnx/model_quantized.onnx';

let isCancelled = false;

async function loadOrt() {
  if (!(globalThis as any).ort) {
    const mod = await (new Function("u", "return import(u)"))('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.all.min.mjs'
    );
    (globalThis as any).ort = mod;
    mod.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
    mod.env.wasm.numThreads = 4;
  }
  return (globalThis as any).ort;
}

self.onmessage = async (e: MessageEvent) => {
  const {
    type,
    prompt,
    negativePrompt = 'blurry, out of focus, low quality, distorted, muddy, soft edges, grainy, ugly',
    steps = 8,
    guidanceScale = 7.5,
    seed = -1,
    rgba,
    width,
    height, size = 384 } = e.data;

  if (type === 'cancel') {
    isCancelled = true;
    return;
  }

  if (type === 'generate') {
    isCancelled = false;
    try {
      await runPipeline(prompt, negativePrompt, steps, guidanceScale, seed, size);
    } catch (err: any) {
      if (!isCancelled) {
        self.postMessage({ type: 'error', message: err?.stack || err?.message || String(err) });
      }
    }
  }

  if (type === 'upscale') {
    isCancelled = false;
    try {
      await runUpscale2x(new Uint8ClampedArray(rgba), width, height);
    } catch (err: any) {
      if (!isCancelled) {
        self.postMessage({ type: 'error', message: err?.stack || err?.message || String(err) });
      }
    }
  }
};

class SimpleClipTokenizer {
  private encoder: Record<string, number>;
  private bpeRanks: Map<string, number>;
  private byteEncoder: Map<number, string>;
  private cache = new Map<string, string>();

  constructor(vocab: Record<string, number>, mergesText: string) {
    this.encoder = vocab;
    this.byteEncoder = this.buildByteEncoder();
    const lines = mergesText.split('\n').slice(1, 49152 - 256 - 2 + 1);
    this.bpeRanks = new Map();
    lines.forEach((line, idx) => {
      const pair = line.trim();
      if (pair) this.bpeRanks.set(pair, idx);
    });
  }

  private buildByteEncoder(): Map<number, string> {
    const bs: number[] = [];
    for (let i = 33; i <= 126; i++) bs.push(i);
    for (let i = 161; i <= 172; i++) bs.push(i);
    for (let i = 174; i <= 255; i++) bs.push(i);
    const cs = [...bs];
    let n = 0;
    for (let b = 0; b < 256; b++) {
      if (!bs.includes(b)) {
        bs.push(b);
        cs.push(256 + n);
        n++;
      }
    }
    const map = new Map<number, string>();
    bs.forEach((b, i) => map.set(b, String.fromCharCode(cs[i])));
    return map;
  }

  private bpe(token: string): string {
    if (this.cache.has(token)) return this.cache.get(token)!;
    let word = [...token.slice(0, -1), token.slice(-1) + '</w>'];
    if (word.length === 1) return word[0];

    while (true) {
      let minRank = Infinity;
      let bestPair: [string, string] | null = null;
      for (let i = 0; i < word.length - 1; i++) {
        const key = `${word[i]} ${word[i + 1]}`;
        const rank = this.bpeRanks.get(key);
        if (rank !== undefined && rank < minRank) {
          minRank = rank;
          bestPair = [word[i], word[i + 1]];
        }
      }
      if (!bestPair) break;

      const [first, second] = bestPair;
      const newWord: string[] = [];
      let i = 0;
      while (i < word.length) {
        const j = word.indexOf(first, i);
        if (j === -1) {
          newWord.push(...word.slice(i));
          break;
        }
        newWord.push(...word.slice(i, j));
        if (j < word.length - 1 && word[j + 1] === second) {
          newWord.push(first + second);
          i = j + 2;
        } else {
          newWord.push(word[j]);
          i = j + 1;
        }
      }
      word = newWord;
      if (word.length === 1) break;
    }

    const res = word.join(' ');
    this.cache.set(token, res);
    return res;
  }

  encode(text: string): Int32Array {
    const cleaned = text.replace(/\s+/g, ' ').trim().toLowerCase();
    const pat = /'s|'t|'re|'ve|'m|'ll|'d|[\p{L}]+|[\p{N}]|[^\s\p{L}\p{N}]+/gu;
    const matches = cleaned.match(pat) || [];
    const tokens: number[] = [49406];
    const utf8 = new TextEncoder();

    for (const m of matches) {
      const encodedBytes = Array.from(utf8.encode(m))
        .map((b) => this.byteEncoder.get(b)!)
        .join('');
      for (const bpeTok of this.bpe(encodedBytes).split(' ')) {
        if (this.encoder[bpeTok] !== undefined) {
          tokens.push(this.encoder[bpeTok]);
        }
      }
    }

    tokens.push(49407);
    const out = new Int32Array(77).fill(49407);
    for (let i = 0; i < Math.min(77, tokens.length); i++) {
      out[i] = tokens[i];
    }
    return out;
  }
}

let cachedTokenizer: SimpleClipTokenizer | null = null;
async function getTokenizer(): Promise<SimpleClipTokenizer> {
  if (cachedTokenizer) return cachedTokenizer;
  const [vocabRes, mergesRes] = await Promise.all([
    fetch(`${CLIP_BASE}/vocab.json`),
    fetch(`${CLIP_BASE}/merges.txt`),
  ]);
  if (!vocabRes.ok || !mergesRes.ok) {
    throw new Error('Failed to download CLIP tokenizer files');
  }
  cachedTokenizer = new SimpleClipTokenizer(await vocabRes.json(), await mergesRes.text());
  return cachedTokenizer;
}

async function fetchWithOPFSCache(url: string, cacheKey: string, label: string): Promise<ArrayBuffer> {
  const root = await navigator.storage.getDirectory();

  try {
    const handle = await root.getFileHandle(cacheKey);
    const file = await handle.getFile();
    if (file.size > 0) {
      self.postMessage({ type: 'progress', stage: `Loaded ${label} from cache`, percent: 100 });
      return await file.arrayBuffer();
    }
  } catch {
    // Not cached yet
  }

  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch ${label} (HTTP ${response.status})`);

  const total = Number(response.headers.get('content-length')) || 0;
  const reader = response.body!.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;

  while (true) {
    if (isCancelled) {
      await reader.cancel();
      throw new Error('Cancelled');
    }
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;

    if (total > 0) {
      const percent = Math.round((received / total) * 100);
      const mbDone = (received / 1048576).toFixed(1);
      const mbTotal = (total / 1048576).toFixed(1);
      self.postMessage({
        type: 'progress',
        stage: `Downloading ${label} (${mbDone} / ${mbTotal} MB)...`,
        percent,
      });
    }
  }

  const buffer = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.length;
  }

  const fileHandle = await root.getFileHandle(cacheKey, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(buffer);
  await writable.close();

  return buffer.buffer;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createGaussianLatents(shape: number[], seed: number): Float32Array {
  const rand = mulberry32(seed);
  const size = shape.reduce((a, b) => a * b, 1);
  const data = new Float32Array(size);
  for (let i = 0; i < size; i += 2) {
    const u1 = Math.max(1e-7, rand());
    const u2 = rand();
    const mag = Math.sqrt(-2.0 * Math.log(u1));
    data[i] = mag * Math.cos(2.0 * Math.PI * u2);
    if (i + 1 < size) data[i + 1] = mag * Math.sin(2.0 * Math.PI * u2);
  }
  return data;
}

function getKarrasSchedule(steps: number) {
  const betas = new Float32Array(1000);
  const start = Math.sqrt(0.00085);
  const end = Math.sqrt(0.012);
  for (let i = 0; i < 1000; i++) {
    const b = start + (i / 999) * (end - start);
    betas[i] = b * b;
  }
  const alphasCumprod = new Float32Array(1000);
  let prod = 1.0;
  for (let i = 0; i < 1000; i++) {
    prod *= 1.0 - betas[i];
    alphasCumprod[i] = prod;
  }

  const allSigmas = new Float32Array(1000);
  for (let i = 0; i < 1000; i++) {
    allSigmas[i] = Math.sqrt((1 - alphasCumprod[i]) / alphasCumprod[i]);
  }

  const sigmaMin = allSigmas[0];
  const sigmaMax = allSigmas[999];
  const rho = 7.0;
  const invRho = 1.0 / rho;
  const minInvRho = Math.pow(sigmaMin, invRho);
  const maxInvRho = Math.pow(sigmaMax, invRho);

  const sigmas = new Float32Array(steps + 1);
  const timesteps = new Int32Array(steps);

  for (let i = 0; i < steps; i++) {
    const ramp = i / Math.max(1, steps - 1);
    const sigma = Math.pow(maxInvRho + ramp * (minInvRho - maxInvRho), rho);
    sigmas[i] = sigma;

    let bestT = 0;
    let bestDiff = Infinity;
    for (let t = 0; t < 1000; t++) {
      const diff = Math.abs(allSigmas[t] - sigma);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestT = t;
      }
    }
    timesteps[i] = bestT;
  }
  sigmas[steps] = 0.0;
  return { sigmas, timesteps };
}

function getLowMemorySessionOptions(useWebGPU: boolean) {
  return {
    executionProviders: useWebGPU ? ['webgpu', 'wasm'] : ['wasm'],
    enableMemPattern: false,
    enableCpuMemArena: false,
    executionMode: 'sequential',
  };
}

async function createSafeSession(ort: any, buffer: ArrayBuffer, label: string) {
  const hasWebGPU = 'gpu' in navigator;
  if (hasWebGPU) {
    try {
      return await ort.InferenceSession.create(buffer, getLowMemorySessionOptions(true));
    } catch (e) {
      console.warn(`WebGPU fallback to WASM for ${label}:`, e);
    }
  }
  return await ort.InferenceSession.create(buffer, getLowMemorySessionOptions(false));
}

async function encodeTokens(ort: any, session: any, ids: Int32Array): Promise<Float32Array> {
  const inputName = session.inputNames?.[0] || 'input_ids';
  const outputName = session.outputNames?.[0] || 'last_hidden_state';

  try {
    const t = new ort.Tensor('int32', ids, [1, 77]);
    const out = await session.run({ [inputName]: t });
    const copy = new Float32Array(out[outputName].data);
    t.dispose?.();
    out[outputName].dispose?.();
    return copy;
  } catch {
    const t64 = new ort.Tensor('int64', BigInt64Array.from(ids, (v) => BigInt(v)), [1, 77]);
    const out = await session.run({ [inputName]: t64 });
    const copy = new Float32Array(out[outputName].data);
    t64.dispose?.();
    out[outputName].dispose?.();
    return copy;
  }
}

async function runPipeline(
  prompt: string,
  negativePrompt: string,
  steps: number,
  guidanceScale: number,
  seed: number
, size: number = 384) {
  const ort = await loadOrt();
  const activeSeed = seed >= 0 ? seed : Math.floor(Math.random() * 2147483647);

  self.postMessage({
    type: 'status',
    backend: 'gpu' in navigator ? 'WebGPU' : 'WASM (CPU)',
    seed: activeSeed,
  });

  // 1. Tokenize & Encode Positive + Negative Prompts
  self.postMessage({ type: 'progress', stage: 'Tokenizing prompt & negative prompt...', percent: 5 });
  const tokenizer = await getTokenizer();
  const condIds = tokenizer.encode(prompt);
  const uncondIds = tokenizer.encode(negativePrompt || '');

  const teBuffer = await fetchWithOPFSCache(
    `${MODEL_BASE}/text_encoder_q4.onnx`,
    'text_encoder_q4.onnx',
    'Text Encoder'
  );
  if (isCancelled) return;

  self.postMessage({ type: 'progress', stage: 'Encoding text embeddings...', percent: 12 });
  const textEncoder = await createSafeSession(ort, teBuffer, 'Text Encoder');
  const condEmbeds = await encodeTokens(ort, textEncoder, condIds);
  const uncondEmbeds = await encodeTokens(ort, textEncoder, uncondIds);
  await textEncoder.release();

  // 2. DPM-Solver++ (2M) with Karras Sigmas
  const unetBuffer = await fetchWithOPFSCache(
    `${MODEL_BASE}/unet_q4.onnx`,
    'unet_q4.onnx',
    'UNet Diffusion'
  );
  if (isCancelled) return;

  const unet = await createSafeSession(ort, unetBuffer, 'UNet');
  const { sigmas, timesteps } = getKarrasSchedule(steps);

  let latents = createGaussianLatents([1, 4, size / 8, size / 8], activeSeed);
  const initSigma = sigmas[0];
  for (let i = 0; i < latents.length; i++) latents[i] *= initSigma;

  const condTensor = new ort.Tensor('float32', condEmbeds, [1, 77, 768]);
  const uncondTensor = new ort.Tensor('float32', uncondEmbeds, [1, 77, 768]);
  const outName = unet.outputNames?.[0] || 'out_sample';

  let prevDenoised: Float32Array | null = null;
  let prevSigma = 0;

  for (let i = 0; i < steps; i++) {
    if (isCancelled) {
      await unet.release();
      return;
    }

    const t = timesteps[i];
    const sigma = sigmas[i];
    const sigmaNext = sigmas[i + 1];

    self.postMessage({
      type: 'progress',
      stage: `DPM++ Karras step ${i + 1} of ${steps}...`,
      percent: 15 + Math.round(((i + 1) / steps) * 75),
    });

    const cIn = 1.0 / Math.sqrt(sigma * sigma + 1.0);
    const scaledInput = new Float32Array(latents.length);
    for (let j = 0; j < latents.length; j++) scaledInput[j] = latents[j] * cIn;

    const sampleTensor = new ort.Tensor('float32', scaledInput, [1, 4, size / 8, size / 8]);
    const tTensor = new ort.Tensor('int64', BigInt64Array.from([BigInt(t)]), [1]);

    const uncondOut = await unet.run({
      sample: sampleTensor,
      timestep: tTensor,
      encoder_hidden_states: uncondTensor,
    });
    const epsUncond = new Float32Array(uncondOut[outName].data);
    uncondOut[outName].dispose?.();

    const condOut = await unet.run({
      sample: sampleTensor,
      timestep: tTensor,
      encoder_hidden_states: condTensor,
    });
    const epsCond = new Float32Array(condOut[outName].data);
    condOut[outName].dispose?.();

    sampleTensor.dispose?.();
    tTensor.dispose?.();

    const denoised = new Float32Array(latents.length);
    for (let j = 0; j < latents.length; j++) {
      const eps = epsUncond[j] + guidanceScale * (epsCond[j] - epsUncond[j]);
      denoised[j] = latents[j] - sigma * eps;
    }

    const nextLatents = new Float32Array(latents.length);
    if (sigmaNext === 0) {
      nextLatents.set(denoised);
    } else if (prevDenoised === null) {
      const tCur = -Math.log(sigma);
      const tNext = -Math.log(sigmaNext);
      const h = tNext - tCur;
      const ratio = sigmaNext / sigma;
      const coeff = Math.expm1(-h);
      for (let j = 0; j < latents.length; j++) {
        nextLatents[j] = ratio * latents[j] - coeff * denoised[j];
      }
    } else {
      const tCur = -Math.log(sigma);
      const tNext = -Math.log(sigmaNext);
      const tPrev = -Math.log(prevSigma);
      const h = tNext - tCur;
      const hLast = tCur - tPrev;
      const r = hLast / h;
      const ratio = sigmaNext / sigma;
      const expm1NegH = Math.expm1(-h);

      for (let j = 0; j < latents.length; j++) {
        const d1 = (1.0 + 1.0 / (2.0 * r)) * denoised[j] - (1.0 / (2.0 * r)) * prevDenoised[j];
        nextLatents[j] = ratio * latents[j] - expm1NegH * d1;
      }
    }

    prevDenoised = denoised;
    prevSigma = sigma;
    latents = nextLatents;

    await new Promise((r) => setTimeout(r, 15));
  }

  condTensor.dispose?.();
  uncondTensor.dispose?.();
  await unet.release();

  // 3. Decode Latents via TAESD
  const vaeBuffer = await fetchWithOPFSCache(
    `${MODEL_BASE}/taesd_decoder_fp16.onnx`,
    'taesd_decoder_fp16.onnx',
    'TAESD Decoder'
  );
  if (isCancelled) return;

  self.postMessage({ type: 'progress', stage: 'Decoding ${size}×${size} image...', percent: 95 });
  const vae = await createSafeSession(ort, vaeBuffer, 'TAESD');
  const vaeInName = vae.inputNames?.[0] || 'latent_sample';
  const vaeOutName = vae.outputNames?.[0] || 'sample';

  const latentTensor = new ort.Tensor('float32', latents, [1, 4, size / 8, size / 8]);
  const vaeOut = await vae.run({ [vaeInName]: latentTensor });
  const dData = vaeOut[vaeOutName].data as Float32Array;

  const rgba = new Uint8ClampedArray(size * size * 4);
  const plane = size * size;

  for (let i = 0; i < plane; i++) {
    rgba[i * 4] = Math.min(255, Math.max(0, (dData[i] + 1) * 127.5));
    rgba[i * 4 + 1] = Math.min(255, Math.max(0, (dData[i + plane] + 1) * 127.5));
    rgba[i * 4 + 2] = Math.min(255, Math.max(0, (dData[i + plane * 2] + 1) * 127.5));
    rgba[i * 4 + 3] = 255;
  }

  latentTensor.dispose?.();
  vaeOut[vaeOutName].dispose?.();
  await vae.release();

  self.postMessage({ type: 'complete', rgba, width: size, height: size, seed: activeSeed  }, [rgba.buffer]);
}

async function runUpscale2x(rgba: Uint8ClampedArray, width: number, height: number) {
  const ort = await loadOrt();
  const upBuffer = await fetchWithOPFSCache(UPSCALER_URL, 'swin2sr_x2_q8.onnx', '2x Super-Resolution (~12 MB)');
  if (isCancelled) return;

  const upscaler = await createSafeSession(ort, upBuffer, 'Swin2SR Upscaler');
  const inName = upscaler.inputNames?.[0] || 'pixel_values';
  const outName = upscaler.outputNames?.[0] || 'reconstruction';

  const outW = width * 2;
  const outH = height * 2;
  const outRgba = new Uint8ClampedArray(outW * outH * 4);

  const tileSize = 128;
  const grid = Math.ceil(width / tileSize);
  const totalTiles = grid * grid;
  let doneTiles = 0;

  for (let ty = 0; ty < grid; ty++) {
    for (let tx = 0; tx < grid; tx++) {
      if (isCancelled) {
        await upscaler.release();
        return;
      }

      const x0 = tx * tileSize;
      const y0 = ty * tileSize;
      const tw = Math.min(tileSize, width - x0);
      const th = Math.min(tileSize, height - y0);

      const inputData = new Float32Array(3 * th * tw);
      const tilePlane = th * tw;
      for (let y = 0; y < th; y++) {
        for (let x = 0; x < tw; x++) {
          const srcIdx = ((y0 + y) * width + (x0 + x)) * 4;
          const dstIdx = y * tw + x;
          inputData[dstIdx] = rgba[srcIdx] / 255.0;
          inputData[dstIdx + tilePlane] = rgba[srcIdx + 1] / 255.0;
          inputData[dstIdx + tilePlane * 2] = rgba[srcIdx + 2] / 255.0;
        }
      }

      const inTensor = new ort.Tensor('float32', inputData, [1, 3, th, tw]);
      const res = await upscaler.run({ [inName]: inTensor });
      const outData = res[outName].data as Float32Array;

      const uW = tw * 2;
      const uH = th * 2;
      const uPlane = uW * uH;
      const ox0 = x0 * 2;
      const oy0 = y0 * 2;

      for (let y = 0; y < uH; y++) {
        for (let x = 0; x < uW; x++) {
          const srcIdx = y * uW + x;
          const dstIdx = ((oy0 + y) * outW + (ox0 + x)) * 4;
          outRgba[dstIdx] = Math.min(255, Math.max(0, Math.round(outData[srcIdx] * 255)));
          outRgba[dstIdx + 1] = Math.min(255, Math.max(0, Math.round(outData[srcIdx + uPlane] * 255)));
          outRgba[dstIdx + 2] = Math.min(255, Math.max(0, Math.round(outData[srcIdx + uPlane * 2] * 255)));
          outRgba[dstIdx + 3] = 255;
        }
      }

      inTensor.dispose?.();
      res[outName].dispose?.();
      doneTiles++;
      self.postMessage({
        type: 'progress',
        stage: `Upscaling to 1024×1024 (${doneTiles}/${totalTiles} tiles)...`,
        percent: Math.round((doneTiles / totalTiles) * 100),
      });
      await new Promise((r) => setTimeout(r, 10));
    }
  }

  await upscaler.release();
  self.postMessage({ type: 'upscale_complete', rgba: outRgba, width: outW, height: outH }, [outRgba.buffer]);
}
