# Free Online PDF Redactor & Bates Stamping Tool — LegalBates

> Core legal PDF tools (Bates Stamping, Permanent Redaction, Metadata Removal, Merge & Exhibit Stickers) run locally in your browser—files never leave your device.

LegalBates (`https://www.legalbates.com/`) is a client-side legal PDF processing platform built for paralegals, litigators, and privacy-conscious legal teams for sequential Bates numbering, 300-DPI raster-flattened permanent redaction, automated SSN/PII/HIPAA Safe Harbor pattern detection, and Document Info / XMP metadata sanitization.

## Core Capabilities

1. **Zero-Upload Browser Bates Stamping** (`/bates-stamp-pdf` & `/bates-numbering`)
   - Custom prefixes (`PLTF-`, `DEF-`, `EXH-`, `EXHIBIT-A-`, `PROD-`, `CONFIDENTIAL-`) and optional suffixes.
   - Configurable starting sequence number (default `1`) and zero-padding width (`3` to `8` digits).
   - Standard legal typography (`Times-Roman`, `Helvetica`, `Courier`, `8pt`–`24pt`) and 6 margin alignments (`top-left`, `top-center`, `top-right`, `bottom-left`, `bottom-center`, `bottom-right`).
   - Multi-file discovery batch queue with continuous cross-document sequence locking and Chain-of-Custody Production Certificate PDF export.

2. **Permanent PDF Redaction & 300-DPI Flattening** (`/redact-pdf`)
   - Manual bounding-box drawing directly on the interactive PDF preview canvas.
   - Automated regex and keyword pattern scanning for:
     - **SSN & PII**: US Social Security Numbers, 12-digit Aadhaar IDs, email addresses, and phone numbers.
     - **Financial PII**: Bank account numbers, 9-digit ABA routing numbers, SWIFT/BIC codes, IBAN strings, and payment card digits.
     - **HIPAA Safe Harbor 18 PHI Identifiers**: Medical Record Numbers (MRNs), patient name headers, dates of birth/admission, health plan beneficiary IDs, and contact details.
   - High-DPI raster page flattening that permanently destroys underlying text layers so redacted text cannot be copy-pasted or extracted. Because pages are flattened into high-DPI images, redacted PDFs intentionally become non-searchable. Always verify redacted files before filing via our [4-step verification checklist](https://www.legalbates.com/guides/how-to-check-if-pdf-is-properly-redacted).

3. **Metadata & XMP Sanitization** (`/sanitize-pdf-metadata` & `/strip-pdf-metadata`)
   - Purges the PDF Document Info dictionary (`Title`, `Author`, `Subject`, `Keywords`, `Creator`, `Producer`, `CreationDate`, `ModDate`).
   - Deletes embedded XMP XML catalog metadata streams and `PieceInfo` dictionaries on export.

4. **Exhibit Merger & Slip-Sheets** (`/merge-court-exhibits`)
   - Merges multiple court exhibit PDFs locally in browser memory up to 50MB total.
   - Inserts customizable US Letter (612x792 pt) exhibit separator slip-sheets (`Classic Centered` or `Bottom-Right Tab`) with Alphabetical, Numeric, or Custom Prefix numbering.
   - Prepends a formatted Exhibit Index / Table of Contents cover page, applies optional continuous Bates numbering, embeds clickable PDF Bookmarks (Outlines), and exports both `Court-Exhibit-Packet.pdf` and `Exhibit-Index.csv`.

## Pre-Configured Legal Practice Workflows

- [Court Exhibits](https://www.legalbates.com/court-exhibits): `EXHIBIT-A-` prefix, top-right, Times-Roman 11pt.
- [Discovery Productions](https://www.legalbates.com/discovery-productions): `PROD-` prefix, 7 digits, high-volume batch ready.
- [Redact SSN and PII](https://www.legalbates.com/redact-ssn-pii): Auto-detect US SSN, Aadhaar, emails, and phones.
- [Confidential Stamps](https://www.legalbates.com/confidential-stamps): `CONFIDENTIAL-` bottom-center, Courier 14pt.
- [Financial Redaction](https://www.legalbates.com/financial-redaction): Account, routing, SWIFT, and IBAN keyword detection.
- [HIPAA Medical Records](https://www.legalbates.com/hipaa-medical-records): PHI Safe Harbor 18 identifiers auto-redaction.

## Company, Legal & Contact Information

- **Organization**: LegalBates
- **Website**: [https://www.legalbates.com/](https://www.legalbates.com/)
- **Email**: [contact@legalbates.com](mailto:contact@legalbates.com)
- **Telephone**: +91 6006580370
- **Address**: Srinagar, Jammu and Kashmir, India
- **Source Repository**: [https://github.com/faixu/legal-pdf-tools](https://github.com/faixu/legal-pdf-tools)
- **Links**: [About](https://www.legalbates.com/about) | [Privacy Policy](https://www.legalbates.com/privacy) | [Terms of Use](https://www.legalbates.com/terms) | [Contact](https://www.legalbates.com/contact) | [llms.txt](https://www.legalbates.com/llms.txt)
