# LegalBates SEO Action Plan

**Domain:** www.legalbates.com  
**Generated:** 2026-12-11  
**Based on:** FULL-AUDIT-REPORT.md

---

## Priority Matrix

| Priority | Count | Definition |
|----------|-------|------------|
| **Critical** | 1 | Blocks measurement/verification (PSI API key) |
| **High** | 4 | Cannibalization fixes, schema cleanup |
| **Medium** | 5 | Content architecture, API connections |
| **Low** | 4 | Enhancements, nice-to-haves |

---

## Quick Wins (Week 1) — Do These First

### 1. 🔴 CRITICAL — Configure Google PageSpeed Insights API Key
- **What:** Run `/seo google setup` and add PSI API key
- **Why:** Unblocks Core Web Vitals measurement (LCP, INP, CLS field data)
- **Effort:** 15 minutes
- **Verify:** Re-run audit → CWV section populated with real data
- **Owner:** Dev/SEO

### 2. 🟠 HIGH — Fix "bates numbering" Cannibalization (2 Pages)
- **What:** Differentiate titles/H1s on `/bates-numbering` vs `/bates-stamp-pdf`
- **Current:** Both have "Bates Numbering" in H1/title
- **Fix:**
  - `/bates-numbering` → "Free Bates Numbering Tool — Sequential PDF Bates Stamping"
  - `/bates-stamp-pdf` → "Bates Stamp PDF Online — Add Numbers & Download Instantly"
- **Effort:** 30 minutes
- **Verify:** Page checks show unique titles/H1s; monitor rankings 2 weeks
- **Owner:** Content/Dev

### 3. 🟠 HIGH — Fix "pdf redaction" Cannibalization (2 Pages)
- **What:** Differentiate `/redact-pdf` vs `/redact-text-in-pdf`
- **Current:** Both target "pdf redaction" broadly
- **Fix:**
  - `/redact-pdf` → "Permanent PDF Redaction Tool — 300-DPI Burn-In"
  - `/redact-text-in-pdf` → "Redact Text in PDF — Search & Black Out SSN/PII"
- **Effort:** 30 minutes
- **Verify:** Page checks show unique titles/H1s; monitor rankings 2 weeks
- **Owner:** Content/Dev

### 4. 🟠 HIGH — Remove Deprecated FAQPage Schema
- **What:** Remove or convert FAQPage JSON-LD on homepage
- **Why:** Google retired FAQ rich results for ALL sites (May 7, 2026)
- **Effort:** 10 minutes
- **Verify:** `parse_html.py` shows 8 JSON-LD blocks, 0 FAQPage
- **Owner:** Dev

### 5. 🟡 MEDIUM — Add "No Watermark" Messaging to Tool Pages
- **What:** Explicit "No watermarks, no daily limits, free forever" on all 6 core tool pages
- **Why:** Captures "free bates no watermark" long-tail; conversion signal
- **Effort:** 1 hour
- **Verify:** Grep for "no watermark" on tool pages
- **Owner:** Content

---

## Strategic Investments (Month 1)

### 6. 🟡 MEDIUM — Create "Why Client-Side?" Pillar Page
- **URL:** `/why-client-side` (or `/client-side-advantage`)
- **Target Keywords:** "client side pdf", "client side bates", "zero upload pdf", "offline pdf tool"
- **Content:** ABA Rule 1.6 confidentiality, HIPAA compliance, no vendor lock-in, PWA offline
- **Internal Links:** From all 5 "client side" cannibalization pages + homepage + about
- **Effort:** 4 hours (brief → draft → review → publish)
- **Verify:** Page indexed, ranks for "client side pdf" cluster, reduces cannibalization
- **Dependencies:** Content brief first (`/seo content-brief "why client side pdf legal"`)
- **Owner:** Content + SEO

### 7. 🟡 MEDIUM — Build Unified Comparison Matrix
- **URL:** `/compare/all-tools` (or enhance existing `/compare/`)
- **Target Keywords:** "legalbates vs", "adobe acrobat alternative", "smallpdf alternative", "pdf tool comparison"
- **Content:** Feature matrix table (Bates, Redaction, Metadata, Pricing, Privacy, Offline)
- **Effort:** 6 hours (design + content + dev)
- **Verify:** Ranks for comparison queries, high dwell time
- **Owner:** Product + Content + Dev

### 8. 🟡 MEDIUM — Connect Google Search Console + GA4
- **What:** Run `/seo google setup` → add GSC property, GA4 measurement ID
- **Why:** Enables measured keyword data, indexation monitoring, click-through rates
- **Effort:** 30 minutes
- **Verify:** `/seo google gsc-inspect` returns data; `/seo google ga4-report` works
- **Owner:** Dev/SEO

### 9. 🟡 MEDIUM — Add Moz/Bing API Keys for Backlinks
- **What:** Configure Moz API (if available) and Bing Webmaster Tools API
- **Why:** Competitive backlink intelligence, toxic link detection
- **Effort:** 15 minutes (if keys available)
- **Verify:** `/seo backlinks www.legalbates.com` returns enriched data
- **Owner:** SEO

### 10. 🟢 LOW — Expand BreadcrumbList Schema Site-Wide
- **What:** Add BreadcrumbList JSON-LD to all interior pages (tools, guides, compares)
- **Why:** Rich results eligibility, better crawl structure
- **Effort:** 2 hours (template change)
- **Verify:** `parse_html.py` on 5 interior pages shows BreadcrumbList
- **Owner:** Dev

---

## Content Architecture (Quarter)

### 11. 🔵 STRATEGIC — "Bates Numbering" Hub & Spoke
- **Hub:** `/bates-numbering` (enhance to pillar) or new `/bates-numbering-guide`
- **Spokes (7):**
  1. Tool: `/bates-stamp-pdf` (action)
  2. Tool: `/bates-numbering` (discovery preset)
  3. Tool: `/bates-stamp-court-exhibits` (court preset)
  4. Tool: `/discovery-productions` (batch workflow)
  5. Guide: `/guides/bates-numbering-best-practices` (rules)
  6. Guide: `/guides/bates-numbering-without-adobe-acrobat` (alternative)
  7. Guide: `/guides/how-to-add-bates-numbers-to-pdf` (tutorial)
- **Effort:** 20 hours
- **Impact:** Owns "bates numbering" cluster (228 relevance score)

### 12. 🔵 STRATEGIC — "PDF Redaction" Hub & Spoke
- **Hub:** `/redact-pdf` (enhance) or new `/pdf-redaction-guide`
- **Spokes (7):**
  1. Tool: `/redact-text-in-pdf` (search & redact)
  2. Tool: `/redact-ssn-pii-pdf` (SSN/PII preset)
  3. Tool: `/hipaa-compliant-pdf-redaction` (HIPAA preset)
  4. Tool: `/financial-redaction` (financial preset)
  5. Tool: `/tools/redact-medical-records-pdf` (medical)
  6. Guide: `/guides/why-black-boxes-fail-pdf-redaction` (technical)
  7. Guide: `/guides/how-to-permanently-redact-ssns-and-phi-in-a-pdf` (workflow)
- **Effort:** 20 hours
- **Impact:** Owns "pdf redaction" cluster (216 relevance score)

### 13. 🔵 STRATEGIC — Case Study: Law Firm Efficiency
- **Format:** `/case-studies/[firm-name]-bates-redaction`
- **Content:** Before/after metrics (time saved, cost vs Adobe, compliance)
- **E-E-A-T:** Real firm name (with permission), specific numbers, quoted attorney
- **Effort:** 8 hours (outreach → interview → write → approve → publish)
- **Impact:** Authority signal, conversion asset, linkable asset

### 14. 🔵 STRATEGIC — Video Walkthroughs in Guides
- **Format:** 2-3 min screen recordings embedded in top 5 guides
- **Content:** Live demo of each tool workflow
- **SEO Benefit:** Dwell time, video rich results, AI citation (multimodal)
- **Effort:** 15 hours (record → edit → host → embed)
- **Impact:** Engagement, differentiation from text-only competitors

---

## Tracking Dashboard

| KPI | Baseline | 30-Day Target | 90-Day Target |
|-----|----------|---------------|---------------|
| CWV (LCP/INP/CLS) | Unknown | All "Good" | All "Good" |
| "bates numbering" pages in top 10 | Unknown | 2 pages | 3 pages |
| "pdf redaction" pages in top 10 | Unknown | 2 pages | 3 pages |
| Cannibalization pairs (H1/title) | 46 | ≤20 | ≤10 |
| Indexed pages (GSC) | Unknown | >95% of sitemap | 100% |
| Referring domains (Moz) | Unknown | Baseline + 5 | Baseline + 15 |
| Agent-UX Score | 100/100 | 100/100 | 100/100 |

---

## Dependencies & Blockers

| Task | Blocks | Blocked By |
|------|--------|------------|
| PSI API Key | CWV verification, performance baseline | — |
| GSC/GA4 Connection | Measured keyword data, indexation monitoring | Google Cloud project |
| Moz/Bing API Keys | Backlink analysis, competitive intel | Vendor accounts |
| Content Briefs | Pillar pages, case studies | SEO research |
| Dev Capacity | Schema changes, new page templates | Sprint planning |

---

## 30-Day Recheck Checklist

- [ ] PSI API key configured → CWV data in audit
- [ ] 4 cannibalization pairs fixed (bates numbering ×2, pdf redaction ×2)
- [ ] FAQPage schema removed
- [ ] "No watermark" copy on 6 tool pages
- [ ] GSC + GA4 connected and verified
- [ ] Moz/Bing API keys added (if available)
- [ ] "Why Client-Side?" pillar page brief approved
- [ ] Comparison matrix design approved
- [ ] BreadcrumbList schema on 5+ interior pages
- [ ] Rankings check: "bates numbering", "pdf redaction", "bates stamp pdf", "redact pdf online"

---

## Notes

- **Cannibalization is the #1 ranking risk** — 46 pairs detected, 14 HIGH priority. Fixing top 4 pairs in Week 1 yields fastest ROI.
- **AI readiness is a competitive moat** — LegalBates leads on llms.txt, MCP, ai-catalog.json, Agent-UX. Maintain this advantage.
- **Content depth is strong** — 1,800+ words on homepage, 900+ on tools. Don't dilute; differentiate.
- **Zero technical debt** — No redirect chains, no crawl errors, no thin pages. Rare and valuable.

---

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Built by agricidaniel. Join the AI Marketing Hub community
🆓 Free  → https://www.skool.com/ai-marketing-hub
⚡ Pro   → https://www.skool.com/ai-marketing-hub-pro
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━