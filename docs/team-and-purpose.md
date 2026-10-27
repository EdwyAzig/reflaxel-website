# Team and purpose page

Public route: `/chi-siamo`, with `/it/`, `/en/` and `/ro/` versions. Linked in the header and footer; included in static SEO output and sitemap.

Rachel and Flavio are introduced immediately as cousins and co-founders. Biographies use the experiences supplied by Flavio. The three-hour daily saving describes his previous company project, not a promise for every customer.

The vision has a short animated three-step story and a native, initially collapsed `details` section for the full text. The story advances only while in view, has pause/resume controls, stops advancing when a step is selected, and respects reduced-motion preferences. The roadmap explicitly describes future ambitions: no current social projects or fixed donation share is claimed.

## Voxel avatars and privacy

Final project assets:

- `public/images/team/rachel-voxel.webp`
- `public/images/team/flavio-voxel.webp`

At the user's request, both founders are represented by fictional voxel avatars. These retain broad style cues such as hair and glasses, not photographic faces. Neither clothing logos nor forehead blemishes are included. Actual photographic portraits have been removed from the public directory and build output, and were never committed to this repository. Intermediate local work stays under the ignored `artifacts` directory or the image tool's local output directory.

The built-in **imagegen** tool generated the selected avatars from user-supplied references. Sharp only resizes and encodes the selected results as WebP, preserving alpha.

Final selected prompt set:

**Rachel:**

> Use case: style-transfer, PRIVACY FIRST. Transform this reference portrait into a deliberately anonymous charming 3D VOXEL studio avatar, a clearly fictional low-resolution cube-built character, NOT a realistic likeness. This is Rachel, marketing cofounder. Retain only broad style cues: long dark-brown blocky hair with straight fringe, oversized light amber square glasses, black sweater with a white pointed collar. Generic friendly face with only tiny square pixel eyes, very simple block nose and subtle pixel smile. NO realistic skin, NO precise facial anatomy, NO facial texture, NO attempt at exact identity. Entire head and upper torso built from chunky visible cubic voxels, 24-to-32-voxel-wide head, polished isometric indie-game collectible render, matte material, soft studio light, view slight three-quarter angle facing toward viewer, centered chest-up composition with generous margin above and sides, full hair outline and shoulders inside frame. Actual transparent background. No text, no logos, no watermark, no photo backdrop. Warm muted brown, cream and black palette, soft lilac reflected light. This is one of a matching pair of founder avatars for a cream/lilac editorial website.

**Flavio:**

> Use case: style-transfer, PRIVACY FIRST. Transform this reference portrait into a deliberately anonymous charming 3D VOXEL studio avatar, a clearly fictional low-resolution cube-built character, NOT a realistic likeness. This is Flavio, software/websites cofounder. Retain only broad style cues: tousled wavy sandy-blond blocky hair, black roundish square-framed glasses, plain black crew-neck shirt with absolutely NO clothing text or logos. Generic friendly face with only tiny square pixel eyes, very simple block nose and subtle pixel smile, no forehead marks. NO realistic skin, NO precise facial anatomy, NO facial texture, NO attempt at exact identity. Entire head and upper torso built from chunky visible cubic voxels, 24-to-32-voxel-wide head, polished isometric indie-game collectible render, matte material, soft studio light, view slight three-quarter angle facing toward viewer, centered chest-up composition with generous margin above and sides, full hair outline and shoulders inside frame. Actual transparent background. No text, no logos, no watermark, no photo backdrop. Warm muted blond, cream and black palette, soft lilac reflected light. This is one of a matching pair of founder avatars for a cream/lilac editorial website.
