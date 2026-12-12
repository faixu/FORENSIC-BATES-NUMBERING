import React from 'react';
import { ArrowRight, ChevronDown, Cpu, Layers, ShieldCheck } from 'lucide-react';
import { LEGAL_MEGA_MENU_COLUMNS } from '../data/legalToolsMenu';
import { renderMegaMenuIcon } from './LegalHeader';

interface NordicEditorialHomeSectionsProps {
  onNavigateToRoute: (route: string) => void;
}

const PROCESSING_STEPS = [
  {
    number: '01',
    title: 'Local Browser Memory Execution',
    icon: Cpu,
    body: 'Every PDF opens directly in your browser tab via ArrayBuffer RAM using pdf-lib and pdfjs-dist. Documents stay on your device from load through export.',
  },
  {
    number: '02',
    title: '300-DPI Burn-In Redaction',
    icon: Layers,
    body: 'Permanent redaction flattens each page onto an HTML5 Canvas at up to 600 DPI and burns opaque rectangles into pixels so underlying text cannot be copied or searched.',
  },
  {
    number: '03',
    title: 'Zero Server Uploads',
    icon: ShieldCheck,
    body: 'No files are transmitted to remote servers, cloud storage buckets, or third-party AI queues. Vector Bates stamps and XMP metadata scrubbing complete strictly offline-capable.',
  },
] as const;

const HOME_FAQS: Array<{ question: string; answer: string }> = [
  {
    question: 'Do my legal PDFs ever leave my computer or get uploaded to a server?',
    answer:
      'No. LegalBates executes PDF parsing, Bates stamping, 300-DPI HTML5 Canvas redaction, and metadata sanitization 100% locally inside your browser using pdf-lib and pdfjs-dist. You can verify zero outbound document traffic in your browser DevTools Network tab or disconnect from Wi-Fi after loading the page.',
  },
  {
    question: 'Why does permanent burn-in redaction prevent text recovery compared to black boxes?',
    answer:
      'Standard PDF editors often draw a black rectangle annotation on top of text, leaving the underlying characters selectable via Ctrl+A or searchable via Ctrl+F. LegalBates flattens redacted pages into high-resolution raster bitmaps (150, 300, or 600 DPI) and rebuilds a clean PDF without the original text stream.',
  },
  {
    question: 'What is the maximum file size supported in the browser workspace?',
    answer:
      'You can load individual legal PDFs up to 50 MB directly into browser memory. For multi-volume discovery productions, enable Discovery Productions batch sequencing to maintain continuous Bates ranges across multiple PDF files without manual renumbering.',
  },
  {
    question: 'Which hidden PDF metadata fields does LegalBates strip before filing?',
    answer:
      'In Strip Metadata mode, you can selectively purge the Document Info Dictionary (Author, Title, Subject, Keywords, Creator, Producer, and timestamps), XMP XML Metadata Streams, hidden page annotations and comments, and embedded file attachments.',
  },
  {
    question: 'Are Bates stamps and exhibit numbers applied without watermarks or accounts?',
    answer:
      'Yes. LegalBates is completely free with no account registration and adds zero watermarks or promotional footers to your stamped, redacted, or sanitized legal documents.',
  },
];

export const NordicEditorialHomeSections: React.FC<NordicEditorialHomeSectionsProps> = ({
  onNavigateToRoute,
}) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: string) => {
    e.preventDefault();
    onNavigateToRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-16">
      {/* Ad-Safe Reservation Slot — Strictly Below the Workspace Fold (Zero CLS) */}
      <aside
        aria-label="Reserved Advertisement Slot"
        className="min-h-[250px] sm:min-h-[90px] max-w-4xl mx-auto my-8 border border-dashed border-zinc-200 rounded-xl flex items-center justify-center text-xs text-zinc-600 bg-white/70 overflow-hidden contain-layout"
      >
        <span className="font-mono tracking-wide uppercase">Reserved Ad-Safe Placement</span>
      </aside>

      {/* Section A — How Client-Side Processing Works */}
      <section aria-labelledby="how-it-works-heading" className="space-y-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-zinc-600">
            Architecture
          </p>
          <h2
            id="how-it-works-heading"
            className="text-2xl font-semibold tracking-tight text-zinc-950 mt-1"
          >
            How Client-Side Processing Works
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PROCESSING_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.number}
                className="bg-white border border-zinc-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <span className="font-mono text-xs font-semibold text-zinc-700 bg-zinc-100 border border-zinc-200 px-2.5 py-1 rounded-md">
                      Step {step.number}
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-zinc-950 tracking-tight">
                    {step.title}
                  </h3>
                  <p className="text-sm text-zinc-600 mt-2 leading-relaxed">{step.body}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section B — Complete Legal eDiscovery Suite (Mirrors Mega-Menu 2-Column Layout) */}
      <section aria-labelledby="ediscovery-suite-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-zinc-600">
              Dedicated Browser Workspaces
            </p>
            <h2
              id="ediscovery-suite-heading"
              className="text-2xl font-semibold tracking-tight text-zinc-950 mt-1"
            >
              Complete Legal eDiscovery Suite
            </h2>
          </div>
          <a
            href="/tools"
            title="All Legal PDF Tools"
            onClick={(e) => handleLinkClick(e, '/tools')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
          >
            <span>Browse All Utilities</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {LEGAL_MEGA_MENU_COLUMNS.map((column) => (
            <div
              key={column.id}
              className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4"
            >
              <div className="pb-3 border-b border-zinc-200 flex items-center justify-between gap-3">
                <h3 className="text-xs font-semibold tracking-wider text-zinc-600 uppercase">
                  {column.heading}
                </h3>
                <span className="font-mono text-xs text-zinc-600 tabular-nums">
                  {column.items.length} tools
                </span>
              </div>

              <ul className="divide-y divide-zinc-100">
                {column.items.map((item) => (
                  <li key={item.id} className="first:pt-0 last:pb-0 py-1">
                    <a
                      href={item.route}
                      title={item.title}
                      onClick={(e) => handleLinkClick(e, item.route)}
                      className="group flex items-center justify-between gap-4 p-3 -mx-3 rounded-xl hover:bg-zinc-50 transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 group-hover:bg-blue-100/70 flex items-center justify-center shrink-0 transition-colors">
                          {renderMegaMenuIcon(item.icon, 'w-4 h-4')}
                        </span>
                        <div className="min-w-0">
                          <span className="block text-sm font-semibold text-zinc-950 group-hover:text-blue-700 transition-colors">
                            {item.title}
                          </span>
                          <span className="block text-xs text-zinc-600 mt-0.5 leading-relaxed">
                            {item.description}
                          </span>
                        </div>
                      </div>

                      <ArrowRight
                        className="w-4 h-4 text-zinc-500 group-hover:text-blue-700 group-hover:translate-x-0.5 shrink-0 transition-all"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Section C — Frequently Asked Questions */}
      <section aria-labelledby="home-faq-heading" className="space-y-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-zinc-600">
            eDiscovery &amp; Security
          </p>
          <h2
            id="home-faq-heading"
            className="text-2xl font-semibold tracking-tight text-zinc-950 mt-1"
          >
            Frequently Asked Questions
          </h2>
        </div>

        <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl bg-white">
          {HOME_FAQS.map((item, idx) => (
            <details key={item.question} open={idx === 0} className="group">
              <summary className="flex items-center justify-between gap-4 px-6 py-4 text-left cursor-pointer list-none font-medium text-sm sm:text-base text-zinc-950 hover:bg-zinc-50/70 transition-colors">
                <span>{item.question}</span>
                <ChevronDown
                  className="w-4 h-4 text-zinc-600 shrink-0 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="px-6 pb-5 pt-1 text-sm text-zinc-600 leading-relaxed max-w-3xl">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
};
