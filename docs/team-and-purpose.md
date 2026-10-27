# Team and purpose page

Public route: `/chi-siamo`, with `/it/`, `/en/` and `/ro/` versions. Linked in the header and footer; included in static SEO output and sitemap.

Rachel and Flavio are introduced immediately as cousins and co-founders. Biographies use the experiences supplied by Flavio. The three-hour daily saving describes his previous company project, not a promise for every customer.

The vision has a short animated three-step story and a native, initially collapsed `details` section for the full text. The story advances only while in view, has pause/resume controls, stops advancing when a step is selected, and respects reduced-motion preferences. The roadmap explicitly describes future ambitions: no current social projects or fixed donation share is claimed.

## Illustrated avatars and privacy

Current public assets are `public/images/team/rachel-anime.webp` and `public/images/team/flavio-anime.webp`.

The user selected two supplied illustrations: the dark-haired girl for Rachel and Loid for Flavio. They replace the earlier voxel avatars. The selected images are encoded as WebP without inventing details or upscaling the source. Framing is implemented in CSS: Loid is enlarged and centered on the character, with excess café background cropped away; Rachel's illustration is lightly zoomed. The same framing applies to the opening cards and the biographies.

No real photographic founder portraits are shipped. The release check allows only the two selected illustrated assets in the team folder. Earlier local working images are kept under the ignored artifacts directory, outside the public build.
