# LegalBates SEO audit

**Verdict:** LegalBates has strong crawl access, a submitted sitemap, useful topical coverage, and the homepage plus `/bates-stamp-pdf` are indexed. The main opportunity is to align the editor's SEO fields with the public page metadata, improve coverage of priority tool pages, and build focused content around the query data already appearing in Search Console.

## Priority fixes

### 1. Align the homepage title and description

- **Status:** Checked
- **Page:** Homepage
- **Finding:** The Hostinger AI Builder SEO fields show the title `Legal Bates Stamping & Redaction Tools | LegalBates` and a description about secure Bates stamping and PDF redaction. The publicly rendered homepage shows the title `LegalBates - Free Online PDF Redactor & Bates Stamping Tool` and a different description focused on local browser processing.
- **Exact change:** Use one consistent title, preferably `Free Online PDF Redactor & Bates Stamping Tool | LegalBates`, and one description such as `Free online PDF redactor and Bates stamping tool running locally in your browser. Add sequential Bates numbers, permanent redactions, and strip metadata.`
- **Impact:** High. This removes conflicting search snippets and makes the homepage target its clearest product terms.
- **Effort:** Low.

### 2. Resolve indexing coverage for the highest-value tools

- **Status:** Checked
- **Pages:** `/redact-pdf`, `/bates-stamp-pdf`, `/merge-court-exhibits`, and `/privilege-watermark-pdf`
- **Finding:** Search Console confirms the homepage and `/bates-stamp-pdf` as submitted and indexed. `/redact-pdf` returned `URL is unknown to Google` in inspection. The sitemap report showed 94 submitted web URLs and 0 indexed sitemap URLs, while individual inspections show that at least two URLs are indexed, so the sitemap counters are lagging or incomplete rather than proof that every page is excluded.
- **Exact change:** In Search Console, inspect `/redact-pdf`, `/merge-court-exhibits`, and `/privilege-watermark-pdf`; request indexing for the priority pages that remain unknown. Keep the sitemap submitted and ensure each priority page is linked from the homepage or Guides hub with descriptive anchors such as `Permanent PDF redaction` and `Merge court exhibits`.
- **Impact:** High.
- **Effort:** Low to medium.

### 3. Create a focused troubleshooting guide for the query already appearing

- **Status:** Checked
- **Page to create:** A guide titled `Malformed PDF Structure: Causes, Fixes, and Safe Repair Steps`
- **Finding:** Search Console recorded impressions for `malformed pdf structure`, including an average position of 8.5, but the public sitemap does not show a guide clearly dedicated to that phrase.
- **Exact change:** Create the guide under `/guides/`, explain common malformed-PDF symptoms, link to `/repair-pdf`, and add a short FAQ. Link to it from the Repair PDF page and the Guides hub using the anchor `fix a malformed PDF structure`.
- **Impact:** High.
- **Effort:** Medium.

### 4. Strengthen the homepage's search intent match

- **Status:** Checked
- **Page:** Homepage
- **Finding:** Search Console recorded an impression for the misspelled query `bate stamping`; the homepage has a clear H1 about a free online PDF redactor and Bates stamping tool, but the editor focus keyword is only `Bates stamping`.
- **Exact change:** Keep the correct phrase `Bates stamping` in the title, H1, first paragraph, and one internal-link anchor. Add a natural sentence in the homepage copy: `Bates stamping adds sequential identifiers to every page of a legal PDF.` Do not deliberately add the misspelling.
- **Impact:** Medium.
- **Effort:** Low.

### 5. Differentiate the large redaction and metadata topic cluster

- **Status:** Inferred
- **Pages:** `/redact-pdf`, `/redact-text-in-pdf`, `/redact-ssn-pii-pdf`, `/hipaa-compliant-pdf-redaction`, `/sanitize-pdf-metadata`, `/strip-pdf-metadata`, and related guides
- **Finding:** The sitemap exposes several closely related redaction and metadata URLs. From the URL themes and the pages read, these topics are likely to overlap unless each page has a distinct audience and task.
- **Exact change:** Give each page one primary intent: general permanent redaction, text/PII redaction, HIPAA workflows, or metadata sanitization. Add a two-sentence “when to use this page” section and one unique example to each, then link the pages together with descriptive anchors rather than repeating the same introduction.
- **Impact:** Medium to high.
- **Effort:** Medium.

### 6. Add named authorship and review information to guides

- **Status:** Inferred
- **Pages:** Guides hub and guide pages
- **Finding:** The pages identify a LegalBates Engineering Team and show update dates, but the sampled pages do not identify a named author or reviewer.
- **Exact change:** Add a named author or editorial owner, a reviewer where legal or privacy claims are discussed, a short credentials line, and the last-reviewed date to each guide. Keep the disclaimer that the material is technical information, not legal advice.
- **Impact:** Medium.
- **Effort:** Medium.

## On-page and technical checks

- **Checked:** Homepage, Bates tool, redaction tool, Guides hub, guide page, About, and Contact pages returned HTTP 200 and exposed page titles and meta descriptions.
- **Checked:** Each sampled page has a visible H1. The homepage H1 is `Free Online PDF Redactor & Bates Stamping Tool`; the Bates page H1 is `Free Bates Stamp PDF Online - Sequential Bates Numbering`; the redaction page H1 is `Redact PDF Free Online - Permanent Client-Side PDF Redactor`.
- **Checked:** Internal navigation is extensive and links the homepage, tools, guides, About, privacy, terms, contact, and sitemap. The Guides hub links to relevant tool pages.
- **Checked:** `robots.txt` allows crawling of public pages, blocks `/api/` and tracking/session query variants, and declares the XML sitemap.
- **Checked:** The XML sitemap contains 94 submitted web URLs and 36 submitted image URLs in Search Console, with no reported errors or warnings.
- **Checked:** Homepage structured data returned by the Builder is `WebSite`. Search Console detected breadcrumbs on inspected pages, but the breadcrumb item was unnamed.
- **Checked:** Search Console crawled the homepage and Bates page as mobile, with successful fetches and indexing allowed.
- **Inferred:** The public route set is much larger than the two pages exposed by the Builder SEO metadata result, which may mean not every public route is editable or covered by the same SEO settings. Verify priority routes in the editor or their publishing source.

## Content and search evidence

- **Checked:** Search Console data for November 10 through December 7, 2026 recorded 0 clicks and 1 impression for `bate stamping`, 0 clicks and 2 impressions for `malformed pdf structure`, and page impressions across the homepage, About, Guides, Bates stamping, court exhibits, repair PDF, and several guide/tool pages.
- **Checked:** The homepage had 20 impressions and 1 click, with an average position of 2.15 in the returned page report. `/bates-stamp-pdf` had 2 impressions at an average position of 10.5. These are small samples, not stable ranking claims.
- **Checked:** Public search checks for the exact phrases `site:legalbates.com "Bates stamping" "PDF redaction"` and `site:legalbates.com "Bates Stamp PDF"` returned no matching results from the search source used.
- **Not checked:** Search volume, full keyword ranking coverage, backlink quality, Core Web Vitals, real-user speed, image alt attributes, JavaScript-rendered accessibility tree, and conversion rate. Check these with a current PageSpeed test, a browser accessibility crawl, and Search Console over a longer date range.

## Pages and sources read

- Public pages: homepage, `/bates-stamp-pdf`, `/redact-pdf`, `/guides`, `/guides/how-to-add-bates-numbers-to-pdf`, `/about`, and `/contact`.
- Technical files: `/robots.txt` and `/sitemap.xml`.
- Account-side evidence: Hostinger AI Builder page SEO metadata and publication state.
- Search evidence: Google Search Console property for the public site, URL inspections, sitemap report, query report, and page report.