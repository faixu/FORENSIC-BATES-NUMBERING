# LegalBates SEO Audit Report

**Domain:** www.legalbates.com  
**Audit Date:** 2026-12-11  
**Business Type:** SaaS (Legal Tech / Browser-Based PDF Tools)  
**Primary Keywords:** bates numbering, pdf redaction, bates stamping, client-side pdf, legal pdf tools

---

## Executive Summary

LegalBates is a **technically excellent** site with near-flawless on-page SEO, comprehensive structured data, and industry-leading AI agent readiness. The site scores **95/100** on the SEO Health Score.

**Key Strengths:**
- Zero technical SEO blockers (crawlability, indexability, canonicalization all perfect)
- Comprehensive Schema.org markup (9 JSON-LD blocks, all valid)
- Industry-leading AI agent readiness: llms.txt, ai-catalog.json, MCP server card, Markdown delivery, 100/100 Agent-UX score
- Strong content depth (1,800–1,900 words on homepage, 900–1,200 on tools/guides)
- Clean URL structure, proper robots.txt with AI crawler support, comprehensive sitemap

**Primary Opportunities:**
1. **Keyword Cannibalization** — 46 cannibalization candidates detected (bates numbering across 7 pages, pdf redaction across 7 pages)
2. **Core Web Vitals Unverified** — PSI quota exhausted; no field data available
3. **FAQPage Schema** — Google retired FAQ rich results (May 7, 2026); existing FAQPage is harmless but provides no SERP benefit
4. **Missing Search Volume Data** — Keyword discovery is unmeasured; needs GSC/DataForSEO connection for prioritization

---

## Technical SEO Audit (Score: 98/100)

### Crawlability & Indexability ✅ EXCELLENT

| Check | Status | Details |
|-------|--------|---------|
| robots.txt | ✅ Optimal | Allows all important pages, blocks /api/ and tracking params, supports AI crawlers (GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot, Google-Extended) with Content-Signal headers (RFC 9309 compliant) |
| XML Sitemap | ✅ Optimal | 49 URLs, all 200 OK, proper `<lastmod>`, `<changefreq>`, `<priority>`, image annotations |
| Canonical Tags | ✅ Perfect | Self-referencing on all checked pages, no loops |
| Noindex Issues | ✅ None | All important pages indexable |
| Redirect Chains | ✅ None | Clean HTTP 200 on all 49 crawled pages |
| Click Depth | ✅ Shallow | All tools/guides reachable within 2 clicks from homepage |

### URL Structure ✅ EXCELLENT

- Clean, descriptive URLs: `/bates-stamp-pdf`, `/redact-pdf`, `/guides/how-to-add-bates-numbers-to-pdf`
- No dynamic parameters on canonical pages
- HTTPS enforced with HSTS preload (max-age=63072000)

### Security Headers ✅ EXCELLENT

```
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Content-Security-Policy: Comprehensive (allows necessary Google/AdSense/Analytics origins)
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

---

## On-Page SEO Audit (Score: 95/100)

### Homepage Analysis

| Element | Value | Status |
|---------|-------|--------|
| Title Tag | "Free Online PDF Redactor & Bates Stamping Tool \| LegalBates" (59 chars) | ✅ Optimal (50-60 target) |
| Meta Description | "Free online PDF redactor and Bates stamping tool running locally in your browser. Add sequential Bates numbers, permanent redactions, and strip metadata." (153 chars) | ✅ Optimal (120-160 target) |
| H1 | "Free Online PDF Redactor & Bates Stamping Tool" (1 H1) | ✅ Perfect |
| Heading Structure | H1 → 12 H2 → 14 H3, zero level skips | ✅ Perfect |
| Word Count | 1,806 words | ✅ Substantial |
| Images | 1 hero image, eager loaded, proper alt + dimensions | ✅ Good |
| Open Graph | Complete (title, description, 1200×630 image, alt) | ✅ Complete |
| Twitter Card | summary_large_image with alt | ✅ Complete |

### Key Tool Pages (Sample)

| Page | Title (chars) | Meta Desc (chars) | H1 | Word Count | Issues |
|------|---------------|-------------------|-----|------------|--------|
| /bates-stamp-pdf | 57 | 146 | 1 | 924 | None |
| /guides/how-to-add-bates-numbers-to-pdf | 54 | 145 | 1 | 1,225 | None (0 images — minor) |

**All checked pages: Zero Critical/High/Medium findings.**

---

## Structured Data Audit (Score: 92/100)

### JSON-LD Blocks Detected (9 total, 0 invalid)

| Schema Type | @id | Quality | Notes |
|-------------|-----|---------|-------|
| Organization | #organization | ✅ Complete | Name, logo, address (Srinagar, IN), contactPoint, sameAs (GitHub, IndieHackers) |
| WebSite | #website | ✅ Complete | Publisher ref to Organization |
| BreadcrumbList | #breadcrumb | ✅ Complete | Single-item (Home) — could expand on interior pages |
| Person | #lead-engineer | ✅ Complete | Faisal Hassan Dar, worksFor Org, sameAs GitHub |
| ImageObject | #primaryimage | ✅ Complete | 1200×630, license, creator, copyright |
| WebApplication | #webapplication | ✅ Complete | Category, OS, browserRequirements, free |
| SoftwareApplication | #software | ✅ Complete | Version 2.6, keywords, offers (price: 0), featureList (5 items) |
| HowTo | #howto | ✅ Complete | 4 steps with URLs, tool reference |
| **FAQPage** | #faq | ⚠️ Info | **Google retired FAQ rich results for ALL sites (May 7, 2026)**. No SERP benefit. Keep for AI/LLM citation potential but don't add new FAQPage for Google. |

### Recommendations

1. **[LOW]** Remove FAQPage schema or convert to QAPage if genuine user Q&A exists
2. **[LOW]** Expand BreadcrumbList on interior pages (currently only on homepage)
3. **[LOW]** Add `aggregateRating` to SoftwareApplication if review data available

---

## Content & Keyword Analysis (Score: 85/100)

### Keyword Discovery (Unmeasured — On-Site N-grams)

**Top Clusters & Cannibalization Risk:**

| Cluster | Primary Keyword | Pages Competing | Cannibalization Risk |
|---------|-----------------|-----------------|---------------------|
| **bates** | bates numbering | 12 pages | 🔴 **HIGH** — 7 pages with term in H1/title |
| **pdf** | pdf redaction | 12 pages | 🔴 **HIGH** — 7 pages with term in H1/title |
| **bates** | bates stamping | 11 pages | 🟡 MEDIUM — 6 pages in H1/title |
| **client** | client side | 9 pages | 🟡 MEDIUM — 5 pages in H1/title |
| **metadata** | pdf metadata | 4 pages | 🟡 MEDIUM — 4 pages in H1/title |

**Top 10 Keywords by Relevance Score:**
1. bates numbering (228.0) — 12 URLs
2. pdf redaction (216.0) — 12 URLs
3. bates stamping (133.12) — 11 URLs
4. client side (110.5) — 9 URLs
5. bates stamp (64.12) — 5 URLs
6. pdf metadata (56.0) — 4 URLs
7. 300 dpi (52.5) — 8 URLs
8. adobe acrobat (43.0) — 4 URLs
8. court exhibits (43.0) — 4 URLs
10. client side pdf (36.22) — 5 URLs

### Questions Discovered (20)

High-value question clusters already covered:
- "How does bates numbering work?" → Multiple guides + tools
- "How does pdf redaction work?" → Guides + tool pages
- "What is bates numbering/stamping?" → Guides
- "How does client side work?" → About, privacy, guides
- "How to Bates Stamp a PDF for Court Exhibits?" → Dedicated guide
- "How to Permanently Redact SSNs & PHI?" → Dedicated guide
- "Why Black Boxes Fail in PDF Redaction?" → Dedicated guide

### Content Gap Opportunities

| Intent | Current Coverage | Gap |
|--------|------------------|-----|
| **"bates numbering software comparison"** | Compare pages exist but thin | Expand comparison tables with feature matrices |
| **"hipaa compliant pdf redaction tool"** | Dedicated preset page | Add case study / testimonial content |
| **"free bates numbering no watermark"** | Implied but not explicit | Add "no watermark" messaging to tool pages |
| **"offline pdf redaction tool"** | PWA mentioned but not prominent | Create dedicated offline-capability page |

---

## AI Agent Readiness / GEO (Score: 100/100) — INDUSTRY LEADING

| Signal | Status | Details |
|--------|--------|---------|
| llms.txt | ✅ Present | Comprehensive directory with 50+ entries, categorized |
| llms-full.txt | ✅ Linked | Referenced in llms.txt |
| ai-catalog.json | ✅ Present | SEP-1649 compliant, 23 entries, 6 core tools |
| MCP Server Card | ✅ Present | `.well-known/mcp/server-card.json`, 3 tools (bates_stamp_pdf, permanently_redact_pdf, sanitize_pdf_metadata) |
| Markdown Delivery | ✅ Present | `/index.md` via content negotiation (`Accept: text/markdown`) |
| Agent-UX Score | **100/100** | 27 real buttons, 141 anchors, 0 div-onclick widgets, 24 landmarks, 0 unnamed interactive |
| Content-Signal Headers | ✅ RFC 9309 | `search=yes, ai-input=yes, ai-train=no` on all crawler user-agents |
| robots.txt AI Policy | ✅ Explicit | Separate rules for Google-Extended, GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot |

**This is a reference implementation for AI agent accessibility.**

---

## Core Web Vitals / Performance (Score: UNKNOWN — Data Gap)

| Metric | Status | Notes |
|--------|--------|-------|
| LCP | ❓ Unknown | PSI quota exhausted (429) — no API key configured |
| INP | ❓ Unknown | Same |
| CLS | ❓ Unknown | Same |
| TTFB (Homepage) | 581 ms | Good (< 800ms) |
| HTML Size | 56.7 KB | Excellent |
| DOM Nodes | 378 | Good (< 1,500) |
| Max DOM Depth | 11 | Excellent (< 32) |

### Critical Action Required
**Configure Google PageSpeed Insights API key** via `/seo google setup` to unblock CWV measurement. The site appears well-optimized (preload hero image, preconnect fonts, minimal JS) but field data is essential for verification.

---

## Backlink Profile (Common Crawl Only — No API Keys)

| Metric | Status |
|--------|--------|
| Referring Domains (CC) | Not measured — needs Moz/Bing API keys |
| Domain Authority | Not measured |
| Toxic Links | Not measured |

**Action:** Add Moz API key and/or Bing Webmaster Tools API to enable backlink analysis in future audits.

---

## Cannibalization Map (Action Required)

### HIGH PRIORITY — "bates numbering" (7 pages in H1/title)

| URL | Current H1 | Recommended Differentiation |
|-----|------------|----------------------------|
| `/bates-numbering` | "Free Bates Numbering & Bates Stamping Tool" | **Primary tool page** — keep broad |
| `/bates-stamp-pdf` | "Free Bates Stamp PDF Online — Sequential Bates Numbering" | **Action-oriented** — "Stamp & Download" focus |
| `/bates-stamp-court-exhibits` | (not checked) | **Preset page** — "EXH- prefix, court exhibits" |
| `/discovery-productions` | (not checked) | **Workflow page** — "PROD- prefix, batch discovery" |
| `/guides/bates-numbering-best-practices` | (not checked) | **Guide** — "Rules, conventions, standards" |
| `/guides/bates-numbering-without-adobe-acrobat` | (not checked) | **Comparison/Alternative** — "Free vs Adobe" |
| `/guides/how-to-add-bates-numbers-to-pdf` | "How to Add Bates Numbers to a PDF (Step-by-Step Guide & Rules)" | **Tutorial** — "Step-by-step instructions" |

### HIGH PRIORITY — "pdf redaction" (7 pages in H1/title)

| URL | Recommended Differentiation |
|-----|----------------------------|
| `/redact-pdf` | Primary tool — "Permanent burn-in redaction" |
| `/redact-text-in-pdf` | Specific — "Search & redact text patterns" |
| `/redact-ssn-pii-pdf` | Preset — "SSN/PII auto-detection" |
| `/hipaa-compliant-pdf-redaction` | Preset — "HIPAA Safe Harbor 18 PHI" |
| `/financial-redaction` | Preset — "Financial identifiers" |
| `/tools/redact-medical-records-pdf` | Tool — "Medical records specific" |
| `/guides/why-black-boxes-fail-pdf-redaction` | Guide — "Technical explanation" |

### MEDIUM PRIORITY Clusters

- **"bates stamping"** (6 pages) — Consolidate messaging on tool vs guide pages
- **"client side"** (5 pages) — Create dedicated "Why Client-Side?" pillar page, link from all
- **"pdf metadata"** (4 pages) — `/sanitize-pdf-metadata` vs `/strip-pdf-metadata` need clear differentiation
- **"300 dpi"** (3 pages) — Technical detail, keep in guides not tool pages

---

## ACTION PLAN

### Quick Wins (Week 1)

| # | Action | Effort | Impact | Verify |
|---|--------|--------|--------|--------|
| 1 | Add Google PSI API key (`/seo google setup`) | 15 min | **Unblocks CWV data** | Re-run audit with field data |
| 2 | Differentiate `/bates-numbering` vs `/bates-stamp-pdf` titles/H1s | 30 min | Reduces cannibalization | Check rankings in 2 weeks |
| 3 | Differentiate `/redact-pdf` vs `/redact-text-in-pdf` titles/H1s | 30 min | Reduces cannibalization | Check rankings in 2 weeks |
| 4 | Remove FAQPage schema (Google retired May 2026) | 10 min | Cleanup | Validate schema |
| 5 | Add "no watermark" messaging to all tool pages | 1 hr | Conversion + long-tail | Monitor "free bates no watermark" queries |

### Strategic Investments (Month 1)

| # | Action | Effort | Impact | Dependencies |
|---|--------|--------|--------|--------------|
| 6 | Create "Why Client-Side?" pillar page at `/why-client-side` | 4 hrs | Captures "client side pdf" cluster, reduces cannibalization | Content brief first |
| 7 | Build comparison feature matrix page: `/compare/all-tools` | 6 hrs | Captures "legalbates vs" + "adobe acrobat alternative" intent | Design + content |
| 8 | Connect GSC + GA4 (`/seo google setup`) | 30 min | Enables measured keyword data, indexation monitoring | API keys |
| 9 | Add Moz/Bing API keys for backlink analysis | 15 min | Competitive intelligence | API credentials |
| 10 | Expand BreadcrumbList schema on all interior pages | 2 hrs | Rich results eligibility | Dev implementation |

### Content Architecture (Quarter)

| # | Action | Effort | Impact |
|---|--------|--------|--------|
| 11 | Hub-and-spoke: "Bates Numbering Hub" → 7 spokes | 20 hrs | Owns "bates numbering" cluster |
| 12 | Hub-and-spoke: "PDF Redaction Hub" → 7 spokes | 20 hrs | Owns "pdf redaction" cluster |
| 13 | Case study: "How [Law Firm] Cut Redaction Time 80%" | 8 hrs | E-E-A-T, conversion |
| 14 | Video walkthroughs embedded in guides | 15 hrs | Dwell time, AI citation |

---

## Verification Checklist (30-Day Recheck)

- [ ] PSI API key configured, CWV field data captured
- [ ] Cannibalization pairs reduced: target ≤2 pages per primary keyword in H1/title
- [ ] FAQPage schema removed / converted
- [ ] "Why Client-Side?" pillar page live and linked from 5+ pages
- [ ] GSC connected, sitemap submitted, indexing >95%
- [ ] Backlink baseline established (Moz/Bing)
- [ ] Core tool pages rank top 10 for primary keywords

---

## Audit Metadata

- **Crawl Date:** 2026-12-11
- **Pages Crawled:** 49 (all 200 OK)
- **Tools Used:** crawl_site, fetch_page, page_checks, parse_html, keyword_discover, lighthouse_agentic, agent_ux_check
- **Data Sources:** On-site crawl, robots.txt, sitemap.xml, JSON-LD extraction, Common Crawl (domain-level only), unmeasured keyword discovery
- **Limitations:** No PSI API key (CWV unknown), no GSC/GA4 (measured keywords unknown), no Moz/Bing (backlinks unknown)

---

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Built by agricidaniel. Join the AI Marketing Hub community
🆓 Free  → https://www.skool.com/ai-marketing-hub
⚡ Pro   → https://www.skool.com/ai-marketing-hub-pro
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━