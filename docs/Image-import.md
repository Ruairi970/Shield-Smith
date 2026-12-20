# Bring an image into ShieldSmith

Choose **Import image** at the top of the library. You can also drop an image on the editor, use Ctrl+O or paste an image while the import window is open. Choose a picture you have permission to use. A bold silhouette on a transparent PNG or self-contained SVG usually reads best in a small shield.

ShieldSmith fits the image inside a square, keeping its proportions. It accepts PNG, JPEG, WebP, BMP, SVG, AVIF and the first frame of a GIF up to 20 MB and 40 megapixels, subject to browser decoding support. The optional background control removes every shade close to the first solid pixel, including matching areas inside the drawing. Compare the preview before adding the icon. A transparent source gives you more control.

![Block import preview with the original and the shield side by side](Image-import.png)

## Choose how CK3 should draw it

| Mode | What CK3 receives | Best use | Limits |
| --- | --- | --- | --- |
| Blocks | A set of coloured `ce_block_02.dds` instances | Simple logos without installing an extra mod | Pixelated edges, hard transparency, possible seams or lag. The playset must provide the block texture. |
| Tintable | A coloured DDS emblem and a designer entry in a local mod | A single emblem you can recolour | Silhouette or up to three inks. Look under Manmade if your designer version recognises the entry. |
| Full colour | A textured DDS emblem in a local mod | Shading, gradients and partial transparency | Fixed colours. Designer paste support is uncertain. Try Tintable if it disappears. |

**Add icon to shield** creates one movable layer. Resize, rotate, flip, mask, duplicate or hide it. Use **Properties** to change block or tintable colours. Ctrl+S saves an editable project with the converted artwork inside. Keep the original image separately if you might convert it differently later. A project you share can disclose this artwork.

## Without a companion mod

Start with 24 or 32 cells across. Try a silhouette for a small badge. Use **Use in CK3** to see the final block count. Right angles keep merged rectangles intact. Other angles use individual squares and can make a much longer script. ShieldSmith limits block output to 4,000 instances per section as an application safeguard. This is not a documented game maximum. Prefer fewer blocks if CK3 slows down.

Choose **Copy to CK3** and paste into the coat of arms editor. Imported blocks are separate instances in CK3. Keep the ShieldSmith project for single-layer editing. Other symbols or backgrounds from mods still require their source mods.

## With a companion mod

1. Choose **Use in CK3**, enter the installed game's version in the version box and choose **Download mod**. This sets the launcher's version label. It does not test that version.
2. Extract both the `.mod` file and its matching folder directly into `Documents/Paradox Interactive/Crusader Kings III/mod`. If Documents is redirected, use the folder the launcher uses. The descriptor and folder should be siblings, with no extra ZIP wrapper folder. The generated folder contains `descriptor.mod` and `gfx`.
3. In the Paradox Launcher, add **ShieldSmith Icons** with the matching suffix to your playset and enable it. Restart CK3. Avoid replacing or deleting icon packs used by other saves.
4. In ShieldSmith, confirm that you will use the matching mod, copy the design, and try **Paste from Clipboard** on a disposable design. Check position, transparency, colour, small map icons and appearance after saving and reloading. Keep the mod enabled wherever the design is used.
5. If the game ignores the full-colour emblem, try Tintable or Blocks. For mod authors, **Mod definition** can export a separate named script. Use the exact house or title key for your own mod. Enabling an icon pack alone does not assign a coat of arms.

The ZIP contains the visible imported DDS emblems and the descriptors needed for those images. It never packages game or Workshop content. Re-export after adding a new image. Changes to position and tint colours are in the clipboard script. ShieldSmith leaves installation and playset choices under your control.

## What has been checked

Automated tests decode the generated DDS files, inspect their channels and alpha, index a mixed pack through a simulated launcher profile and resolve the design against the indexed assets. The clipboard transfers references or blocks. It has no documented field for embedding arbitrary image bytes. Windows, the real Paradox Launcher and CK3 were unavailable for live verification. Texture discovery, small-icon filtering, seams and paste behaviour remain experimental. See [research notes](Research.md) and [verification](Verification.md).
