# Deric Music service site

Static site for service.dericmusic.com. GitHub Pages publishes the main branch.

## Section links

Edit `index.html` for studio sections and `faq.html` for the standalone FAQ. Run
`node build-routes.cjs` after changing the homepage and commit the generated HTML
alongside it. Run `node build-routes.cjs --check` to check for stale copies and
verify the studio styles, footer, FAQ and privacy links on every public page.
GitHub Pages serves these files at /compare, /pack, /rates, /sessions, /writing, /vocals,
/mixing. The script `routes.js` handles in-page navigation and older
bookmarks with fragments.

The homepage is a short introduction. The menu leads to service pages and the sample pack. Standard service packages link directly to Stripe. Custom work uses the project inquiry form. After Stripe checkout, send buyers to /intake?package=KEY using the matching option value in intake.html. The form collects a shared folder link and project notes via the existing Formspree endpoint. Match checkout email, package and payment status in Stripe before work. A submitted brief or visit is never proof of payment. Intake excludes analytics.

## Lead delivery

`js/inquiry-config.js` contains the public Formspree endpoint used by the existing dericmusic.com contact form. It sends to the verified info@dericmusic.com address, delivered into the contact@dericmusic.com music inbox. No API secret is stored in site code. Two marked tests were received on October 29, 2026 UTC, including one through the actual two-step form logic.

Each inquiry contains a unique reference, selected service category and exact package when chosen, project and contact fields, optional budget/deadline/music/social fields, submitting page, optional referral domain, and campaign tags. All four package CTAs preselect the right service and package; visitors may change it or ask for help choosing. Changing category clears an incompatible package. The email subject names the selected package. The form preserves entered details on failure and suppresses repeated submissions. It does not subscribe people to MailerLite.

After confirmed acceptance, visitors see the same inquiry reference included in the submission email. The follow-up email link includes that reference in its subject, without contact or project text. Nothing is displayed as sent until the form endpoint confirms acceptance. No automatic client email or guaranteed response window is claimed.

## Booking scope

Seven standard packages use direct Stripe links. Lead Vocal Mix is $45 for up to four vocal tracks, Stacked Vocal Mix is $80 for up to nine, and Vocal Mix & Master is $125 for up to fifteen. Each is for one song up to four minutes over a stereo beat. All three include a stereo WAV mix, and the master tier adds a separate mastered WAV. Engineering checkout confirmations include instructions for sending files. Custom scopes, editing, tuning, and publishing buyouts use the inquiry form. Credits, splits, and release terms are confirmed before recording starts.

## Campaign attribution and conversions

Use campaign-tagged ad URLs, for example:

`https://service.dericmusic.com/?utm_source=instagram&utm_medium=paid_social&utm_campaign=custom_hooks`

Standard UTM fields are carried between pages in session storage and included in inquiry emails. Unattributed inquiries are labelled direct_or_unattributed. Submission counts by campaign are available from the inquiry records; email attribution alone does not calculate visit-to-lead conversion rates or optimize an ad platform.

`js/tracking-config.js` accepts a public GA4 measurement ID and/or Meta Pixel ID. Both are currently blank, so no Google or Meta measurement tag is active. Once IDs are connected, tags run only on service.dericmusic.com after the visitor allows measurement. GPC and Do Not Track disable these optional tags. Conversion events exclude contact/project text and use only allowlisted service/package values. GA4 uses generate_lead with service_category and optional service_package; Meta uses Lead with an inquiry reference as event ID and optional content_name. Events fire only after Formspree confirms acceptance. No purchase event or revenue value is fabricated.

Events include audio_play, mix_switch, package_select, checkout_click and generate_lead. To finish account reporting, connect the correct ID, verify a real event in the provider dashboard, mark generate_lead as a GA4 key event or Lead as the intended Meta conversion, and connect it to the relevant ads account. Update privacy.html when tags are activated. Account ID and dashboard access are still needed.

## Mobile and validation

The homepage uses the owner's approved EPK portrait, with the photo above the heading on mobile. Service cards and selected supporting sections use two EPK portraits and existing performance photos. Responsive WebP renditions are in `assets/images/portraits`; `sources.json` records provenance. Original unselected EPK photos are not published. Headings and navigation use the approved capitalization, and upward link arrows are removed.

Custom play/pause and seek controls enhance native audio; native controls remain if JavaScript is unavailable. One track plays at a time, with a direct audio link on playback errors.

25 automated DOM/behavior checks cover navigation, local routes, form validation and budget choices, submission outcomes/duplicates, inquiry references, all four exact package handoffs, audio controls, and consent-gated conversions. Live Formspree acceptance and inbox receipt were verified. No payment was made. Rendered desktop/iPhone QA remains pending because local browser access was disabled. Real analytics-provider verification also remains pending.
