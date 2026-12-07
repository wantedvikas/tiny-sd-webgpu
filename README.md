# 🎨 Tiny-SD WebGPU Studio (<500 MB)

<div align="center">
  <a href="https://huggingface.co/spaces/vikasghodke/tiny-sd-webgpu-demo"><img src="https://img.shields.io/badge/Live_Demo-Hugging_Face_Spaces-emerald?style=for-the-badge" alt="Live Demo"></a>
  <br><br>
  <a href="https://huggingface.co/vikasghodke/tiny-sd-webgpu-500mb"><img src="https://img.shields.io/badge/Model_Weights-vikasghodke%2Ftiny--sd--webgpu--500mb-blue?style=for-the-badge" alt="Model Weights"></a>
  <br><br>
  <a href="https://x.com/vikasfrontend"><img src="https://img.shields.io/badge/Follow-@vikasfrontend-black?style=for-the-badge&logo=x" alt="Follow on X"></a>
</div>

<br><br>
A fast, 100% client-side **Text-to-Image & 2x Super-Resolution Studio** running locally in your browser via **ONNX Runtime Web (`WebGPU` / `WASM`)** with a total model footprint **under 500 MB**—zero backend servers, zero API keys, and full privacy.

## 🔗 Links
* **Live Interactive Demo:** [Hugging Face Space](https://huggingface.co/spaces/vikasghodke/tiny-sd-webgpu-demo)
* **Quantized Model Weights (<500 MB):** [vikasghodke/tiny-sd-webgpu-500mb](https://huggingface.co/vikasghodke/tiny-sd-webgpu-500mb)
* **Creator:** [Vikas Ghodke (@vikasfrontend)](https://x.com/vikasfrontend)

## ✨ Features
* **100% Local Browser Inference:** Executes CLIP text encoding, UNet diffusion denoising, and TAESD latent decoding directly on the user's GPU/CPU.
* **Under 500 MB Total Payload:** Streams quantized 4-bit + FP16 `.onnx` weights and caches them in **OPFS** so repeat runs start in ~1 second offline.
* **DPM-Solver++ (2M) Karras Scheduler:** Crisp images in **4 to 8 steps** with **Negative Prompts**, **CFG**, and **Seed** control.
* **Dual Resolution Modes:** Switch between **⚡ `384×384` (Fast)** and **🖼 `512×512` (HD)**.
* **Instant (<50 ms) 2x Upscaler:** Catmull-Rom bicubic + Contrast-Adaptive Sharpening (`768×768` / `1024×1024`) with one-click PNG export.

## 🚀 Run Locally
```bash
git clone https://github.com/wantedvikas/tiny-sd-webgpu.git
cd tiny-sd-webgpu
npm install && npm run dev
```

## 🙏 Credits & License
* **Author:** [Vikas Ghodke (@vikasfrontend)](https://x.com/vikasfrontend)
* **Base Weights:** `segmind/tiny-sd` & `madebyollin/taesd`
* **License:** CreativeML Open RAIL-M
