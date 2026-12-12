/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Central zero-dependency lookup of human-readable descriptive `title` attributes
 * for every internal route, fragment, external reference, and social/badge link.
 */

export const ROUTE_LINK_TITLES: Record<string, string> = {
  '/': 'LegalBates Home',
  '/bates-stamp-pdf': 'Bates Stamp PDF Tool',
  '/bates-numbering': 'Free Bates Numbering Tool',
  '/bates-stamp-court-exhibits': 'Bates Stamp Court Exhibits',
  '/redact-pdf': 'Redact PDF Client-Side',
  '/redact-text-in-pdf': 'Redact Text in PDF',
  '/redact-ssn-pii-pdf': 'Redact SSN and PII PDF Tool',
  '/hipaa-compliant-pdf-redaction': 'HIPAA Compliant PDF Redaction',
  '/tools/redact-medical-records-pdf': 'HIPAA Medical Records Redaction',
  '/strip-pdf-metadata': 'Strip PDF Metadata',
  '/sanitize-pdf-metadata': 'Sanitize PDF Metadata',
  '/remove-pdf-metadata-before-filing': 'Remove PDF Metadata Before Filing',
  '/privilege-watermark-pdf': 'Privilege Watermark PDF',
  '/exhibit-sticker-pdf': 'Exhibit Sticker PDF Tool',
  '/merge-court-exhibits': 'Merge Court Exhibits',
  '/split-discovery-pdf': 'Split Discovery PDF',
  '/normalize-pdf-margins': 'Normalize PDF Margins',
  '/evidence-photo-prep': 'Evidence Photo Prep Tool',
  '/court-exhibits': 'Court Exhibits Preparation',
  '/discovery-productions': 'Discovery Productions',
  '/redact-ssn-pii': 'Redact SSN and PII Workflow',
  '/confidential-stamps': 'Confidential Stamps Preset',
  '/financial-redaction': 'Financial Redaction Workflow',
  '/hipaa-medical-records': 'HIPAA Medical Records Redaction',
  '/guides': 'Legal PDF Guides',
  '/guides/bates-numbering-best-practices': 'Bates Numbering Guide',
  '/guides/bates-number-examples': 'Bates Number Examples',
  '/guides/bates-numbering-machine-history': 'History of Bates Numbering Machine',
  '/guides/adobe-acrobat-redaction-bates-alternative': 'Adobe Acrobat Bates Alternative Guide',
  '/guides/how-to-check-if-pdf-is-properly-redacted': 'How to Verify PDF Redaction',
  '/guides/how-to-add-bates-numbers-to-pdf': 'How to Add Bates Numbers to PDF',
  '/guides/bates-numbering-without-adobe-acrobat': 'Bates Numbering Without Acrobat',
  '/guides/why-black-boxes-fail-pdf-redaction': 'Why Black Boxes Fail PDF Redaction',
  '/guides/client-side-bates-stamping-vs-cloud-ediscovery': 'Client-Side Bates vs Cloud eDiscovery',
  '/guides/how-to-bates-stamp-a-pdf-for-court-exhibits': 'How to Bates Stamp Court Exhibits',
  '/guides/how-to-permanently-redact-ssns-and-phi-in-a-pdf': 'How to Permanently Redact SSNs and PHI',
  '/guides/pdf-metadata-removal-before-discovery-production': 'PDF Metadata Removal Before Discovery',
  '/guides/malformed-pdf-structure': 'Malformed PDF Structure Repair Guide',
  '/guides/how-client-side-redaction-works': 'How Client-Side Redaction Works',
  '/compare/legalbates-vs-smallpdf-sejda': 'LegalBates vs Smallpdf and Sejda',
  '/compare/adobe-acrobat-bates-stamping-alternative': 'Adobe Acrobat Bates Alternative Comparison',
  '/compare/legalbates-vs-xodo-pdf-redaction': 'LegalBates vs Xodo PDF Redaction',
  '/tools': 'All Legal PDF Tools',
  '/about': 'About LegalBates',
  '/contact': 'Contact LegalBates',
  '/privacy': 'Privacy Policy',
  '/terms': 'Terms of Service',
  '/sitemap': 'HTML Sitemap',
  '/llms.txt': 'LegalBates LLMs Summary',
  '/llms-full.txt': 'LegalBates Full Documentation for LLMs',
  '/sitemap.xml': 'LegalBates XML Sitemap',
  '/.well-known/ard.json': 'Agentic Resource Discovery Manifest',
  '#workspace': 'LegalBates PDF Processing Workspace',
  '#interactive-bates-layout': 'Interactive Bates Stamp Layout Preview',
  'mailto:contact@legalbates.com': 'Email LegalBates Support',
  'https://www.instagram.com/legalpdftools/': 'LegalBates on Instagram',
  'https://www.linkedin.com/company/legal-pdf-tools': 'LegalBates on LinkedIn',
  'https://www.facebook.com/profile.php?id=61597376314108': 'LegalBates on Facebook',
  'https://youtube.com/shorts/How2JmGHaRA?feature=share': 'LegalBates on YouTube',
  'https://postyourstartup.com/startup/legalbates?ref=badge': 'LegalBates Featured on PostYourStartup',
  'https://www.law.cornell.edu/rules/frcp/rule_34': 'Cornell LII FRCP Rule 34 Reference',
  'https://www.law.cornell.edu/rules/frcp/rule_5.2': 'Cornell LII FRCP Rule 5.2 Reference',
  'https://www.law.cornell.edu/rules/frcp/rule_26': 'Cornell LII FRCP Rule 26 Reference',
  'https://www.law.cornell.edu/rules/fre/rule_901': 'Cornell LII FRE Rule 901 Reference',
  'https://www.law.cornell.edu/rules/fre/rule_1006': 'Cornell LII FRE Rule 1006 Reference',
  'https://www.hhs.gov/hipaa/for-professionals/privacy/special-topics/de-identification/index.html':
    'HHS HIPAA Safe Harbor De-Identification Guidance',
  'https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_6_confidentiality_of_information/':
    'ABA Model Rule 1.6 Confidentiality Reference',
  'https://thesedonaconference.org/publication/The_Sedona_Principles':
    'The Sedona Principles Electronic Production Guide',
  'https://pacer.uscourts.gov/file-case': 'PACER CM/ECF Electronic Filing Guidelines',
  'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf':
    'ISO 32000-1 PDF 1.7 Technical Specification',
};

export function normalizeRouteKey(target: string): string {
  const trimmed = (target || '').trim();
  if (!trimmed) return '/';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('#')
  ) {
    return trimmed;
  }
  const withoutHash = trimmed.split('#')[0] || '/';
  const cleaned = withoutHash.replace(/\/+$/, '').toLowerCase();
  return cleaned || '/';
}

export function getDescriptiveLinkTitle(target: string, fallback?: string): string {
  const trimmed = (target || '').trim();
  if (ROUTE_LINK_TITLES[trimmed]) {
    return ROUTE_LINK_TITLES[trimmed];
  }
  const normalized = normalizeRouteKey(trimmed);
  if (ROUTE_LINK_TITLES[normalized]) {
    return ROUTE_LINK_TITLES[normalized];
  }
  const cleanFallback = (fallback || '').trim();
  if (cleanFallback && cleanFallback !== '/' && !cleanFallback.startsWith('/')) {
    return cleanFallback;
  }
  if (normalized === '/') {
    return 'LegalBates Home';
  }
  const human = normalized
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/^[#/]+/, '')
    .replace(/[/_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
  return human || 'LegalBates Resource';
}
