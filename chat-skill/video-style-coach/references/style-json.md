# style.json keys (template — remove keys you have no evidence for)

```json
{
  "_comment": "Filled in by the learn-style skill from the reference videos. Every key is optional; missing keys fall back to engine/default-style.json. Asset paths start with style-assets/ (this folder's assets/ is copied there on build).",
  "name": "{{style-name}}",
  "brand": { "name": "{{Brand name or empty}}", "tagline": "{{tagline or empty}}", "logo": "style-assets/logos/{{logo.png}}" },
  "colors": {
    "primary": "{{main graphic colour, e.g. #1F7A8C}}",
    "accent": "{{highlight colour, e.g. #FF6B4A}}",
    "paper": "{{light background for cards}}",
    "ink": "{{dark text colour}}",
    "text": "{{text colour on primary/footage, usually #FFFFFF}}",
    "shade": "rgba(0,0,0,.45)"
  },
  "fonts": {
    "body": "{{caption/body font family}}",
    "display": "{{headline font family}}",
    "files": [
      { "family": "{{Family}}", "src": "style-assets/fonts/{{File-Bold.ttf}}", "weight": 700 }
    ]
  },
  "shape": { "radius": 28 },
  "safeZone": { "left": 70, "right": 940, "top": 250, "bottom": 1450 },
  "captions": {
    "mode": "{{word | chunk | none}}",
    "case": "{{upper | lower | none}}",
    "size": 92,
    "weight": 800,
    "color": "#FFFFFF",
    "emphasisColor": "{{accent}}",
    "emphasizeNumbers": true,
    "emphasis": [],
    "stroke": 0,
    "strokeColor": "#000000",
    "shadow": "0 4px 18px rgba(0,0,0,.55)",
    "letterSpacing": "0em",
    "pill": false,
    "pillColor": "{{accent}}",
    "pillTextColor": "#0A0A0A",
    "maxWords": 5,
    "minWords": 3,
    "punctuation": false,
    "top": 1300,
    "topOverGraphics": 1300,
    "phraseTop": 1100,
    "ctaTop": 1240,
    "popFrom": 0.9
  },
  "chips": { "bg": "{{primary}}", "text": "#FFFFFF" },
  "motion": { "enter": 0.6, "exit": 0.55, "ease": "power3.out", "easeIn": "power3.in" },
  "music": { "volume": 0.08 },
  "sfx": { "notify": "style-assets/sfx/{{notify.mp3 or empty}}", "pop": "", "whoosh": "" },
  "themes": {
    "_example_variant": { "colors": { "paper": "#FFFFFF" }, "captions": { "color": "#111111" } }
  },
  "css": ""
}
```

Caption modes: word | chunk | none. Phrase variants: light, bold, caps, capsStack, stack, outline, tracked, accent.
