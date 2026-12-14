# MIS overview video

MIS is an office network and device management system: one HQ panel to see every device, a small agent in each office that reaches HQ without opening any inbound door, safe engineer access, and private networks that make devices in different places behave like one office LAN.

This folder holds a ~107 second overview video (English narration, 1080p) and the material behind it.

- **Watch:** [mis-overview-v2-1.mp4](https://github.com/redfieldchristabel/product-videos/releases/download/mis-v2.1/mis-overview-v2-1.mp4) (Release mis-v2.1)
- **Read:** [mis-overview.pdf](./docs/mis-overview.pdf), one page per scene with the problem it solves
- **Script:** [docs/narration.md](./docs/narration.md) and [docs/storyboard.md](./docs/storyboard.md)

This is an overview, not an install guide. All screens in the video are stylised mock-ups with made-up data.

## Rebuild

The video is a [Remotion](https://remotion.dev) v4 composition (`src/promo-mis/MisPromoV21.tsx`, scene data in `mis_promo_v2_1.json`). Narration audio and timings used in the video are in `src/audio/`.

```bash
npx remotion render src/index.ts MisPromoV21 mis-overview-v2-1.mp4 \
  --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=192k
```

Register the composition at 1920x1080, 30 fps, and place the audio under `public/audio/mis-promo/`.
