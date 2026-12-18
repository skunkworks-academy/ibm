# Skunkworks Academy IBM Training

Public static site for the Skunkworks Academy IBM Training hub at:

https://ibm.skunkworksacademy.com/

## Purpose

This repository hosts the IBM-focused Academy catalogue, domain hubs and learning material for enterprise training, technical enablement and custom workshops.

The page positions Skunkworks Academy delivery across:

- IBM Power Systems, AIX, PowerVM and HMC operations
- LinuxONE and IBM Z enablement
- Db2, DataStage, information governance and lineage
- IBM MQ, App Connect and DataPower integration
- Guardium, QRadar and Verify security training
- Cloud Pak, OpenShift-aligned and hybrid cloud enablement

## Published self-paced courses

- `db2/cla96/` — IBM Db2 relational DBA self-paced learning experience
- `db2/zbsec1/` — **ZBSEC1 · IBM Db2 for z/OS Banking Security**, including theory, Mermaid security architecture diagrams, labs, playbooks, tabletop exercises, compliance mapping, synthetic evidence and an 80% mastery assessment

## SKA-AIX-101 · Deploy IBM AIX 7.3 on Power11

The [course overview](https://ibm.skunkworksacademy.com/aix-power11/) and
[four-sheet A4 checklist](https://ibm.skunkworksacademy.com/aix-power11/checklist/)
are generated during staging. Eight lessons cover an S1122 installation from
compatibility review through rollback and service acceptance. The four-hour
estimate includes worked scenarios, documentation and worksheet practice.

Edit the original teaching scenarios in `scripts/aix/lessons.py`, IBM references
and page templates in `scripts/aix/build.py`, and print sheets in
`scripts/aix/checklist.py`. The interaction and print styles live in `aix-power11/`.
Recheck the [processor map](https://www.ibm.com/support/pages/node/7282898),
[system maps](https://www.ibm.com/support/pages/node/6020074) and
[VIOS support](https://www.ibm.com/support/pages/node/7240631) before refreshing
the dated examples. The simulated decisions cannot determine live support.

The [3D and KornShell directory](https://ibm.skunkworksacademy.com/aix-power11/#workshops)
links to eight optional exercises. Try [a single VIOS path failure](https://ibm.skunkworksacademy.com/aix-power11/paths/#workshop).
The model follows each prompt. Learners can also compare its three states
independently. `scripts/aix/workshops.py` provides the state descriptions and
`aix-power11/prompts.mjs` defines accepted commands, replies and fictional output.
The guided simulator recognises a small set of answers. It never runs shell
code or sends input to a server. Restart clears the in-memory transcript and
history. Browser storage holds the lab pass flag, best quiz score and a
separate optional practice flag for each lesson. The course reset clears all
three. The checklist leaves identifying details for a controlled paper copy.

The player loads on approach to the exercise. Each lesson uses one WebGL2
canvas with an orthographic camera (+Y up, +Z towards the viewer at zero
rotation). Schematics and moving markers illustrate states and flows without
representing physical dimensions, speeds or live telemetry. Drag horizontally
or use the rotation and reset buttons. The renderer batches up to 1,024 shapes
in one instanced draw with a 40 KiB instance buffer. It targets 30 fps, limits
pixel ratio to 1.6 and the drawing buffer to 1,280 × 900. Animation pauses
offscreen and starts paused with reduced motion. Without WebGL2, the same
states and shell exercises remain available in text. Without JavaScript, all
state descriptions remain readable.

The browser suite includes `tests/aix.cjs` for the ten routes, retries, path
failures, practice export, scoped reset, storage errors and A4 pagination.
`tests/aix-workshop.cjs` checks all 34 steps, command history, hints, retries,
separate completion, WebGL controls where available and forced text fallback.

## SKA-DP-101 public pilot

The independent [Storage Defender course](https://ibm.skunkworksacademy.com/storage-defender/) is generated during staging.

| Interactive course summary | What to try |
| --- | --- |
| [Virtual node sizing](https://ibm.skunkworksacademy.com/storage-defender/#sizing) | Convert TiB and GiB, test the preferred data-to-metadata ratio x/y ≤ 16 and calculate the shortfall per node. |
| [AWS deployment and troubleshooting](https://ibm.skunkworksacademy.com/storage-defender/aws/) | Compare NGCE profiles, check regional EC2 quotas and resolve six simulated incidents. This optional 35-minute extension runs locally in the browser. |
| [Erasure-coding fragment calculator](https://ibm.skunkworksacademy.com/storage-defender/#fragments) | Change the data and parity split, then remove fragments to find the recovery threshold. |
| [Storage domains and views](https://ibm.skunkworksacademy.com/storage-defender/#storage) | Create a domain and two views, compare inherited settings and test file access before and after a lock expires. |
| [IBM or Cohesity support guide](https://ibm.skunkworksacademy.com/storage-defender/#support) | Choose the affected product and agreement, then prepare a case for the right support team. |
| [Support Site Connectivity Check lab](https://ibm.skunkworksacademy.com/storage-defender/connectivity/) | Interpret eight simulated traces, choose a cause and remedy, verify the rerun and answer five knowledge checks. Optional, 25 minutes. |

With **4 data + 2 parity** fragments, a 12 TiB payload gives 6 fragments of 3 TiB each in the teaching model.
The encoded size is `payload × (k + m) / k` = 18 TiB, with 50% overhead and 66.67% efficiency.
Any four fragments of this idealised stripe suffice. Losing a third makes recovery impossible.
These are fictional Academy exercises. Check supported layouts and fault domains before sizing a real cluster.

**[IBM resources for SKA-DP-101](https://ibm.skunkworksacademy.com/storage-defender/#resources)**

- [Data Protect documentation and release-specific User Guides](https://www.ibm.com/docs/en/storage-defender/base?topic=storage-defender-data-protect)
- [Data Protect product capabilities](https://www.ibm.com/products/storage-defender/data-protect)
- [Support for integrations and applications](https://www.ibm.com/support/pages/ibm-storage-defender-data-protect-support-integrations-and-applications)
- [IBM Redbooks, IBM Storage Defender: IBM Data Management Service and IBM Data Protect, chapter 3 (PDF)](https://www.redbooks.ibm.com/redbooks/pdfs/sg248554.pdf)
- [Third-party hardware support matrix](https://www.ibm.com/support/pages/ibm-storage-defender-data-protect-third-party-hardware-support-matrix)
- [Third-party software support matrix](https://www.ibm.com/support/pages/ibm-storage-defender-data-protect-third-party-software-support-matrix)
- [Support information and release-specific guides](https://www.ibm.com/support/pages/ibm-storage-defender-data-protect-support-information)

Edit the eight lessons in `scripts/defender/` and the simulator in `storage-defender/`.
The stage includes an overview, eight lessons, AWS and connectivity extensions, a practice record and a text workbook.
The course uses the common Academy shell and IBM theme. Its local design foundations come
from [tokens.css](https://brand.skunkworks.africa/tokens.css) and
[components.css](https://brand.skunkworks.africa/components.css), version 1.0.0.

The Johannesburg depot, incidents, teaching text, diagram and formative questions were
created for the Academy. IBM documentation links provide product references. Keep vendor
courseware, real equipment details, credentials and controlled assessments out of this site.
All exercises run locally and represent simplified cases. No live operation or formal
assessment takes place. Results are browser-local and can be exported or cleared.

Stage with the commands below. The browser gate also runs `tests/defender.cjs` to exercise
the twelve sitemap entries, corrections, incident branches, local progress and export.
Publish the IBM course before enabling its Academy catalogue and Learn links.

### Course analytics

On 17 December 2026 the Academy approved explicit, course-only opt-in for the existing
GA4 stream `G-NWBW8HWEDR`. The purpose is to measure course discovery, identify difficult
lessons and improve practice activities. This does not enable analytics elsewhere.

The only loader is [Google Tag Manager](https://tagmanager.google.com/) container
`GTM-N9K723H8`. After consent, the course supplies its GA4 destination on the frame's
`dataLayer`. Keep the configuration in one place. Adding a separate GA4 configuration,
automatic page view or forwarding tag in GTM could duplicate these events. Review
container changes against this course's event and consent boundaries before publishing.
The frame is hosted on a dedicated, different origin,
`https://skunkworks-dp101-analytics.vercel.app`, containing only the analytics bootstrap
and a cookie/storage cleanup document. Its sandbox permits scripts and its own origin,
but not top navigation, forms, popups or downloads. Browser same-origin policy denies
GTM access to the course DOM, cookies and Web Storage. The parent pins the exact
collector origin; the child accepts a port only from the approved Academy origin.
Do not serve the collector from the IBM course origin or use it for learner content.
The frame's
CSP permits its hashed bootstrap and the existing tag host; the parent transfers a
single MessageChannel port and sends only preconstructed analytics commands after a
fresh consent check when the tag reports ready. Keep custom HTML, user data lookups,
automatic forwarding and advertising tags out of the container. The CSP also restricts
network destinations; it is not a guarantee of the behaviour of future tag changes.

**Read the reports**

1. Open [Google Analytics](https://analytics.google.com/analytics/web/) with Academy reporting access.
   Select the property containing the stream above. Use Realtime to check incoming events.
2. In Pages and screens filter the page path to **starts with** `/storage-defender/`.
   Compare views and active users by page. Review session source / medium for traffic.
3. In Events filter event names by `dp101_`. In Explore, use event name and page path
   as rows with event count and total users as values. No custom dimensions are needed.
4. For a progression funnel, use a lesson view, a lab attempt, a lesson completion and a
   course completion in sequence. Learners may enter through any lesson. Check the two
   optional labs separately. Compare lab passes with attempts on the same lesson to spot
   retries. An enquiry click measures intent. It does not confirm a registration.

| Event names (course events use the prefix `dp101_`) | Trigger |
| --- | --- |
| `page_view` (standard GA4 event) | Current canonical course page on opt-in or consented navigation |
| `start_or_resume`, `lesson_view` | Start/resume link activated, core lesson viewed |
| `lab_attempt`, `lab_pass` | Core exercise submitted, all required steps passed |
| `quiz_attempt`, `quiz_pass` | Core or connectivity check submitted, all questions correct |
| `lesson_complete`, `course_complete` | Transition to a passed lab and full quiz marks, then all eight core lessons complete |
| `trace_open`, `incident_attempt`, `incident_resolved`, `incident_documented` | Verbose output opened, AWS or support decision submitted, successful resolution, expected isolation recorded |
| `sizing_used`, `fragments_used`, `storage_used`, `support_guide_used`, `aws_planner_used` | First interaction with each tool per measured page visit |
| `workbook_click`, `record_export`, `reference_click`, `enquiry_click` | Resource or enquiry action requested |

Each course event carries fixed `course_id` and `course_page` labels. Names, email
addresses, user IDs, answers, individual scores, lab values, receipt text, query strings
and fragments are excluded. The tag runs in an empty frame with a canonical page URL
and selected referring origins only. Advertising consent and Google signals are disabled.
Because the collector cannot read the course cookie, the course itself supplies a
random, course-scoped GA4 browser client ID (not a learner or account ID) from a
`skadp101_client` cookie on the trusted parent. It expires no later than the current
opt-in; withdrawing removes it and any legacy course analytics cookies. The tag no
longer has access to its usual session cookies, so session attribution and returning
browser continuity across the migration may differ. Validate the live tag in an
intercepted prepublication test before enabling the change.
GA4 can still process browser identifiers, device and network information. Counts describe
consenting browsers and may undercount people who decline, block tags or use the offline
edition. Reopening saved work does not generate completions. Clearing local results allows
a new completion. A browser lock deduplicates concurrent course completions across tabs.
Browsers without Web Locks use a best-effort marker. No prior activity is uploaded.

**Choice and retention**

Course analytics defaults to off. The explicit preference and course-scoped analytics
cookies expire within 90 days. Expired choices are discarded when checked. Use
**Course analytics → Turn off analytics** on any page to stop collection across open
course tabs, close analytics message channels, and remove course-site analytics cookies.
A tag-free cleanup document on the dedicated origin also attempts to remove its own
cookies and Web Storage using both a host-scoped Clear-Site-Data header and a
JavaScript fallback; browser third-party storage restrictions may prevent cleanup.
The cleanup document is only requested after a collector has been opened. This leaves
local learning progress intact. Global Privacy Control, blocked preference storage and explicit host denial
prevent activation. Withdrawal is prospective; commands not yet handed to the frame
are discarded, while already handed-off or in-flight requests cannot be recalled.
Historical reporting follows the existing
[GA4 property's retention settings](https://support.google.com/analytics/answer/7667196).
The browser expiry does not set server retention. Property administrators can verify
the configured period in Admin under Data retention.

The release gate runs `tests/defender-activity.cjs` with intercepted requests in four
locales. It verifies sandbox-enforced access denial, consent, event scope, retry and
completion behaviour, withdrawal and expiry. An adversarial tag stub attempts to read
learner state, and synthetic collection requests are intercepted without contributing
test traffic. The bridge protocol and CSP hash can also be tested independently with
`node tests/defender-activity-bridge.cjs`. These checks do not prove compatibility
with Google's live container. The release gate therefore also runs
`tests/defender-activity-live-tag.cjs`: only approved GTM/GA4 script downloads
are requested; all collection requests are intercepted, and destination, event
payload, stable client ID and withdrawal are checked without sending test hits.
The dedicated host must serve only the two collector documents, enforce the HTTP
Content-Security-Policy frame-ancestors directive for the IBM course origin, and
serve the reviewed bytes before the site is published. The reviewed deployment
headers are in `scripts/defender-collector-vercel.json`.
See the [Academy analytics decision](https://github.com/skunkworks-academy/www/blob/main/docs/decisions/analytics-privacy.md).

## Site architecture

The site is intentionally static and GitHub Pages friendly.

Core files:

- `index.html` — IBM catalogue, domain pathways and learning-resource landing page
- `assets/ibm-learning.css` — the canonical Academy IBM component design
- `assets/ibm-hubs.css` — domain-hub and resource-card extensions
- `assets/ibm-site.css` — the same design applied to existing course and lab templates
- `assets/ibm-reference.json` — reference commit, adaptations and asset checksums
- `data/ibm-learning/catalogue.json` — the same course-reference snapshot as the main Academy IBM page
- `404.html` — branded fallback page
- `CNAME` — custom domain configuration for `ibm.skunkworksacademy.com`
- `.nojekyll` — disables Jekyll processing for predictable static hosting
- `db2/zbsec1/index.html` — generated ZBSEC1 Docusaurus entry point

## Design alignment

The design reference for **every page** is [the Academy IBM page](https://www.skunkworksacademy.com/ibm/).

- White/blue light mode and black/blue dark mode, with IBM Plex body typography and the Academy display family.
- Square Carbon controls, flat cards, restrained headings and responsive content gutters.
- Exactly one shared Academy header and footer. Course-specific lesson navigation remains available, including its mobile sidebar control.
- Direct canonical `www` UI, footer and v11 navigation runtimes. Do not reintroduce the `academy-navigation.js` compatibility loader: it selects a different Learn theme on this hostname.
- The final publication pass adds the shared IBM styles and checks their presence on every HTML route, including generated Docusaurus lessons.

The catalogue stylesheet, Carbon components, fonts, licence notices and dataset are copied from a reviewed `skunkworks-academy/www` commit. To refresh those assets from a local checkout:

```bash
python3 scripts/sync-ibm-reference.py --source ../academy-www
```

Review the resulting `assets/ibm-reference.json` and page behaviour before merging. The only catalogue-module adaptation uses the absolute Academy registration URL so enquiries from the subdomain reach the correct form. Refreshing reference assets does not overwrite the domain curriculum or existing course material.

When refreshing the reviewed reference commit, also update the literal `ref` in the **Checkout reviewed Academy shell assets** step of `.github/workflows/pages-deploy.yml` to the same SHA. The browser gate verifies that the fixture checkout matches `assets/ibm-reference.json`; keep this checkout pin explicit rather than reading an executable reference from a workflow output.

## Release verification

Build both course projects with `npm run quality` in their own directories, then compose the complete site:

```bash
python3 scripts/stage-ibm-site.py --output _site
python3 scripts/check-ibm-site.py _site
```

For a quick local preview using the previously committed course output, add `--use-existing-courses` to staging. Production always uses fresh course builds.

The Pages workflow tests the final artifact on pull requests before deployment. Its browser gate covers 16 page templates at 390px, 768px and 1440px in light and dark modes, along with catalogue enquiries, shortlist persistence, mobile lesson navigation and interactive exercise state. Screenshots and accessibility findings are retained in the `ibm-browser-evidence` artifact. Contrast failures, missing assets, duplicate global chrome or horizontal page overflow stop publication.

To run that same browser gate locally, check out `skunkworks-academy/www` at the commit recorded in `assets/ibm-reference.json` into `_reference-www`, then run:

```bash
npm ci
npx playwright install chromium
npm run test:browser
```

After deployment, `verify-ibm-live.py` verifies the exact release commit, every non-404 public route and the shared stylesheets. Docusaurus provider bridges keep course diagrams and React exercises aligned with the Academy's theme controls.

## Maintenance notes

When updating the page:

1. Keep the direct canonical shell and shared IBM style contract included. Do not add a second global header/footer or a separate local theme.
2. Preserve the canonical URL: `https://ibm.skunkworksacademy.com/`.
3. Keep IBM vendor names factual and avoid implying direct vendor ownership unless contractually approved.
4. Validate the staged site, both colour modes, mobile layout, course navigation and catalogue enquiries before publishing.
5. For generated Docusaurus payloads committed by GitHub Actions, explicitly request a GitHub Pages rebuild after the payload reaches `main`; commits made with the workflow `GITHUB_TOKEN` do not themselves trigger a Pages build.

## Contact

Training requests: training@skunkworks.africa

Skunkworks Academy: https://skunkworksacademy.com/
