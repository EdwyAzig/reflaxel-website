# Website enquiries

The shared contact form on the website and Growth Hub lets visitors choose email or WhatsApp. Both use the same selected-offer payload, including website/marketing proposals or the complete factory configuration and activation payment schedule.

Email uses Netlify Forms in production (`VITE_CONTACT_DELIVERY=netlify`). Form detection is enabled and the site's existing notification sends new submissions from any form to `info.reflaxel@gmail.com`, confirmed in the user's Netlify settings. The single site-wide notification covers all enquiry categories. The build registers separate forms with stable subjects for websites, marketing, software, factories, Growth Hub, REBITES and general requests. Each form keeps the submitter email for Reply-to. The optional Resend function remains an alternative only when explicitly configured.

WhatsApp prepares a message to `+39 351 292 4452`. The visitor must press Send inside WhatsApp. Opening the composer is never described as successful delivery. Email is optional for this channel; name and privacy consent remain required. Long messages are directed to email. Email failures retain the form and offer a prepared email-app fallback or a switch to WhatsApp.

Local development email requests remain local test records with an explicit status; production delivery requires the published Netlify build. Verification uses mocked email requests and checks WhatsApp URLs without sending real test messages.

The optional company lookup sends only the VAT identifier to the European Commission’s VIES service when the visitor clicks Search. Names and addresses are suggestions for empty fields. If VIES cannot find the number or return company details, people can finish the form manually.

Checks: `npm run test:contact`, `npm run test:contact-channels`, `npm run typecheck:contact`, and the production build/release checks.
