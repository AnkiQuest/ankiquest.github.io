# Almost-transparent pixel cleanup

Local Pillow edit approved for issue #88. The five original PNG masters already
look clean when correctly composited. Some raw previews exaggerate the RGB in
pixels with extremely low alpha; this change does not redraw their contours.

For `comeback`, `freeze_used`, `streak_hot`, `streak_blazing` and `streak_legend`,
set RGBA to `(0, 0, 0, 0)` only where `0 < alpha <= 4` (at most 1.6% opacity).
All pixels above alpha 4 remain byte-for-byte unchanged. Dimensions remain
1254 x 1254. Original generation prompts still describe the artwork; no new
image was generated.

Each pose was compared before and after the cleanup at 128px and 64px on white
and dark backgrounds. All five cleaned masters were also inspected at full size.
[Measurements](measurements.json) record source/output SHA-256 hashes and pixel
counts. Compositing over white, dark and magenta changes no channel by more
than 4/255. No erosion, color replacement or outline masking was applied.

The masters were written with Pillow. The same pixels, from the source
hashes, with the `image` crate (the PNG encoding, and so the file hash,
depends on the encoder):

```rust
let mut image = image::open(source)?.into_rgba8();
for pixel in image.pixels_mut() {
    if (1..=4).contains(&pixel[3]) {
        *pixel = image::Rgba([0, 0, 0, 0]);
    }
}
image.save(destination)?;
```

## Duo

`static/duo/friends.png` (Aki and Ankilope high-fiving) had the same faint
pixels, shown as yellow and red specks around the ears and the high-five
marks, plus isolated dark noise away from the drawing. It got the same
rule, and additionally every 8-connected group of pixels above alpha 4
whose alpha never exceeds 16 was cleared: 567 pixels in specks of at most
alpha 11, none touching the drawing. Pixels in the drawing, its outline and
the high-five marks are unchanged. Compositing over white, dark and magenta
changes no channel by more than 9/255. Hashes are in
[measurements](measurements.json).

The [Android export record](android-exports.json) lists the master and
336-pixel WebP checksums for all five poses. Android used a Lanczos resize,
WebP quality 88, full-quality alpha and method 6. A second export reproduced
all five WebPs byte for byte. The Android exports were compared at 128 and
64 pixels on light and dark backgrounds.
The record keeps its original paths: `drawable` is the exported copy's path
in AnkiQuest-Android, `master` the master's path in AnkiQuest-Server. The
same masters, by SHA-256, are now `aki/comeback.png`, `aki/frozen.png`
(`freeze_used`), `aki/streak_hot.png`, `aki/streak_blazing.png` and
`aki/streak_legend.png`.

Regenerate the matching Android WebPs with
`cargo run -p ankiquest-xtask -- export-android-art <android-checkout>`.
The remaining mascot parity, framing and canonical-source work stays in #88.
