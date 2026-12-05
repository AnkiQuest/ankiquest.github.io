# Quest-chan chibi

OpenAI's built-in image generation tool drew two chibi faces from
Quest-chan's full-size headshot. The tool did not report a model identifier.
The [closed smile](../../quest-chan/chibi/first-design/face.png) and
[open smile](../../quest-chan/found/chibi-open-smile.png) were compared
with the full-size face on light and dark backgrounds. Candidate A, the
closed smile, supplied the first chibi face master.

The drawing was fitted inside a 1044-pixel square and centred on a
transparent 1254 × 1254 canvas. The cleanup clears alpha values below 5
and isolated specks. The [prompts](prompts.md) and
[measurements](measurements.json) identify both designs and the selected
source and master.

All [eight first-design chibi poses](../../quest-chan/chibi/first-design/README.md)
were checked on light and dark backgrounds and at 64 pixels. The walking
wave supplied the body proportions for the six other full-body poses.
Each keeps the two flashcards clipped to the high bun and the trail
outfit from the full-size design.

The [pose prompts](core-prompts.md) record both candidates for each of the
seven full-body drawings. The [pose measurements](core-measurements.json)
record the framing and the SHA-256 hashes of each selected source and
master.
