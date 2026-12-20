# Check a shield against CK3

| View | Best use | What is drawn |
| --- | --- | --- |
| **Shield** | Presenting a house | Decorative lighting, relief and a rim on built-in shapes |
| **Game** | Checking the design against your game | Active artwork, clipping and available cloth data. No added brass rim, relief shadow or vignette |
| **Flat** | Placing, aligning or inspecting hidden edges | The full square design without the frame or cloth |

## Set up the preview

1. Open **Game content**. Link your game folder and check that the enabled mods match the launcher. Using the browser edition requires selecting the unpacked folder each session. The starter artwork is illustrative.
2. Open a coat of arms in CK3, copy it and use **File → Paste from CK3** in ShieldSmith. Select **Game**. If the dynasty mask is available, it is selected by default. Choose the matching outline for your particular house, title or interface. The shape selection affects the preview and PNG only.
3. Read the status below the shield. **Game assets** indicates that the game folder, selected mask and cloth are available. **Built-in shape** means the outline uses a drawn path. **No cloth texture** means the artwork has no fabric effect. **Check design** opens a list of problems such as a missing symbol. The active playset and target game version still matter.
4. Use the eye to inspect small copies. **Use in CK3 → Game preview PNG** saves a shaded image with the current outline. **Transparent PNG** keeps the outline and removes the cloth. **Copy to CK3** transfers the design instructions. CK3 chooses its own surrounding decoration.

## Compare a screenshot

Capture the same design in CK3 straight on, without selection handles. A close crop and a lossless PNG work best. Select **Game → Compare** and paste, drop or select the image. The screenshot stays in memory for the comparison and closes with the dialog. This action leaves your layers untouched.

* Drag the screenshot into place. Scroll to zoom or use the magnifying glasses. Click the image and use the arrow keys for fine adjustments, with Shift for larger steps. Match the shield edges and the field division before judging an emblem.
* Drag the gold divider or use the slider below it. Place the line across a distinctive point such as a star or the tip of a sword.
* Select **Differences**. Dark regions are closer and bright regions differ more. A double edge often points to a size or position mismatch. A consistent change over the whole field can indicate lighting or colour differences. The curved arrow resets alignment.

![ShieldSmith highlighting a deliberate scale mismatch in a local test image](Difference-map.png)

This example uses the **same ShieldSmith render enlarged to 115%** to demonstrate a mismatch. It demonstrates how to read the map without requiring a CK3 installation.

The mean colour difference is the average absolute difference across the red, green and blue channels at 384 × 384 comparison resolution. Values run from 0 to 255. Pixels where either alpha is below 128 are excluded. A small overlap can give a misleadingly low result. Check the edges and the full image in Split view first. The metric measures the two images you aligned, including any scaling, interface effects and screenshot compression.

## What the renderer can reproduce

* The [CK3 format notes](https://github.com/Nambers/ck3-heraldry/blob/main/docs/ck3-format.md) describe the unit square, centre coordinates, negative scales and clockwise rotation before nonuniform scale. The same inverse transform applies to picking visible artwork. Higher depth draws farther back. Equal depths retain script order.
* Pattern red, green and blue mix the field inks in sequence. The renderer preserves DDS and TGA pattern weights even where the stored alpha is zero. Coloured emblems use green for the second ink, red for the third, blue for detail and alpha for shape. Textured emblems retain their own colours. Field masks follow the unrotated pattern.
* The [community shader analysis](https://github.com/Nargodian/CK3CoatOfArmsEditor/tree/master/docs/specifications) describes paint coverage and the final GUI mask. In Game view, green from `gfx/coat_of_arms/coa_mask_texture.dds` multiplies each emblem's opacity by twice the normalised channel value. The result is clamped after multiplication. The separate blue channel supplies 20% shading. ShieldSmith uses hard-light blending with blue as the source to reproduce the overlay argument order described by the [independent renderer](https://github.com/jaynoe/ck3-heraldry-creator/blob/main/src/core/render/render.ts).
* The final outline comes from the alpha of the selected frame in `gfx/interface/coat_of_arms/frames`. The default game mask is `dynasty_mask.dds` when available. A varying greyscale frame with fully opaque alpha uses its grey channel as a fallback.

ShieldSmith uses an sRGB Canvas 2D preview. It tints texture pixels before browser filtering and applies cloth shading once across the assembled field. The precise game colour pipeline, mip selection, atlas resolution, portrait effects, custom frame crops and nested section shading need checks on a live game. The game may also rewrite an imported design. See [verification](Verification.md) for automated results and [engineering](Engineering.md) for the manual game checks.
