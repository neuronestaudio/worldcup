# FIFA World Cup 2026 — Scroll Sequence

A cinematic single-page site where the World Cup trophy rotates under scroll control.
The rotation is a 240-frame image sequence extracted from a source `.mp4` with ffmpeg
and scrubbed against scroll position on a `<canvas>` (the Apple-style "sequence scroll" technique).

## Run locally

It is fully static. Serve the folder over HTTP (the canvas loads frames via `fetch`, so
opening `index.html` directly with `file://` will be blocked by the browser).

```bash
# from this folder
python -m http.server 8000
# then open http://127.0.0.1:8000
```

## How the frames were made

```bash
ffmpeg -i source.mp4 -vf "scale=1152:-1" -c:v libwebp -quality 74 -compression_level 6 frames/frame_%04d.webp
```

240 frames, ~45 KB each, ~11 MB total. All are preloaded behind the intro loader so the
scrub stays smooth.

## Structure

| File | Role |
|------|------|
| `index.html` | Markup and copy |
| `styles.css` | Dark + gold theme, layout, reveals |
| `main.js`    | Frame preload, scroll-to-frame mapping, moment timing |
| `frames/`    | 240 WebP frames |

## Deploy

Push to a repo and enable GitHub Pages (serve from the folder containing `index.html`),
or drop the folder on Netlify / Vercel / Cloudflare Pages. No build step.

## Notes

Honors `prefers-reduced-motion` (sequence collapses to a static frame).
Add `?seek=0.5` to the URL to jump to a fraction of the sequence (debug aid).
FIFA World Cup is a trademark of FIFA. This is an unofficial tribute build.
