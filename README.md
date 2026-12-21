# The Computer Room

[Open the ASCII photo booth](https://jacksonelia.com/ascii-art/)

Turn a photo into a souvenir inspired by vintage Six Flags line printer portraits. Upload, drag, paste or use the camera. Everything runs in the browser. Images and camera frames stay in memory on the device. The app uses no analytics or remote conversion services.

## Making a print

Try a well-lit close-up. Detail controls the number of characters across, from 40 to 200. Adjust brightness and contrast until you can see both highlights and shadows. Click the preview to enlarge it, then click again to inspect individual characters.

Download PNG preserves the square character spacing, ink, paper and optional frame. Use the arrow beside it to print or download plain text. The clipboard button copies the same text. For the closest match in a text editor, disable line wrapping, choose a monospaced font and set the line height to the width of a character.

## Development

Serve this directory with any local HTTP server and visit it on localhost. There is no build step. Camera and clipboard access require a secure context such as localhost or HTTPS. Run the converter tests with `node --test printer.test.mjs` on Node 22.12 or newer.

- `app.js` handles images, camera access, preview sizing and export.
- `printer.js` samples luminance, sharpens edges, converts tones to ASCII and draws the print with a glyph atlas.
- GitHub Pages serves the root of the main branch. The project inherits the account site's domain. No custom domain file or changes to the account site are needed.

## Assets

Caprasimo, DM Sans and IBM Plex Mono are self-hosted. Their SIL Open Font Licenses are in [assets/fonts](assets/fonts/).

The [sample portrait](assets/summer.jpg) was generated with OpenAI's built-in image generation tool using this prompt.

> Make a square photorealistic vintage 1970s summer amusement park snapshot. Close head-and-shoulders portrait of one happy young adult woman with voluminous dark wavy shoulder-length hair blowing in the wind, wearing very large round BLACK sunglasses with tiny white glints and a white ringer T-shirt with dark edging. Her face is big, centered and fully visible, chin lifted slightly and head tilted playfully to the viewer's right, with a natural joyful open smile showing white teeth, dark lips. Strong bright directional sunlight on her face with beautiful shadows, dark hair framing her light face. Behind her is a pale sunlit sky, with part of a big out of focus Ferris wheel visible at upper left. Nostalgic Kodachrome film colors, summery and candid. Simple high contrast iconic shapes so this photo will still read at low resolution. Hair almost touches the top of the frame. No text, no borders, no graphic treatment, no frame, no watermark.
