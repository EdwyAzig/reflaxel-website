# Team and purpose page

Public route: `/chi-siamo`, with `/it/`, `/en/` and `/ro/` versions. Linked in the header and footer; included in static SEO output and sitemap.

Rachel and Flavio are introduced immediately as cousins and co-founders. Biographies use the experiences supplied by Flavio. The three-hour daily saving describes his previous company project, not a promise for every customer.

The vision has a short animated three-step story and a native, initially collapsed `details` section for the full text. The story advances only while in view, has pause/resume controls, stops advancing when a step is selected, and respects reduced-motion preferences. The roadmap explicitly describes future ambitions: no current social projects or fixed donation share is claimed.

## Illustrated avatars and privacy

Current public assets are `public/images/team/rachel-anime-hd.webp` and `public/images/team/flavio-anime.webp`.

The user selected two supplied illustrations: the dark-haired girl for Rachel and Loid for Flavio. They replace the earlier voxel avatars. Loid uses the supplied artwork encoded as WebP. At the user's later request, Rachel's small 236 × 236 image was restored at higher resolution with the built-in imagegen tool and encoded as WebP. This is a generative restoration guided by the original, not recovery of an unavailable higher-resolution source. CSS framing remains unchanged: Loid is enlarged and centered on the character, with excess café background cropped away; Rachel's illustration is lightly zoomed. The same framing applies to the opening cards and the biographies.

No real photographic founder portraits are shipped. The release check allows only the two selected illustrated assets in the team folder. Earlier local working images are kept under the ignored artifacts directory, outside the public build.

### Rachel restoration prompt

> Use case: precise-object-edit / faithful image restoration and upscaling ONLY. Restore the exact supplied 236x236 anime illustration as a clean high-resolution square image, approximately 1024x1024. This is quality improvement, NOT a redesign or new interpretation. Keep the exact same composition and crop, same dark-haired anime girl, same neutral unimpressed expression, eye shapes and gaze, hairstyle and pink headband and bow, tan jacket, pale blue shirt, red tie, black cat at left, muted mauve/burgundy wallpaper and stars. Preserve all poses, proportions, positions, original drawing style, line placement and muted color palette. Remove only JPEG compression artifacts, blockiness and blur; make the existing linework clearer and colors more stable without adding detail that changes the character. No photorealism, no 3D, no beautification, no changes to face/expression/body/clothes/background, no additional objects, no text or watermark. Retain original opaque background. Output the same exact scene square, just sharper and higher resolution.
