import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  FileX2,
  FolderPlus,
  Hash,
  Maximize2,
  Menu,
  Scale,
  ScanLine,
  Scissors,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { WorkspaceToolMode } from '../utils/legalWorkflows';
import {
  HEADER_UTILITY_LINKS,
  LEGAL_MEGA_MENU_COLUMNS,
  isAnyLegalToolRouteActive,
  isMegaMenuItemActive,
  normalizeMenuPath,
  type MegaMenuIconKey,
} from '../data/legalToolsMenu';

export function renderMegaMenuIcon(icon: MegaMenuIconKey, className = 'w-4 h-4') {
  switch (icon) {
    case 'hash':
      return <Hash className={className} aria-hidden="true" />;
    case 'scan':
      return <ScanLine className={className} aria-hidden="true" />;
    case 'file-x':
      return <FileX2 className={className} aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'folder':
      return <FolderPlus className={className} aria-hidden="true" />;
    case 'scissors':
      return <Scissors className={className} aria-hidden="true" />;
    case 'expand':
      return <Maximize2 className={className} aria-hidden="true" />;
    case 'camera':
      return <Camera className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

interface LegalHeaderProps {
  currentRoutePath: string;
  toolMode: WorkspaceToolMode;
  onNavigateToRoute: (route: string) => void;
  onSelectHome: () => void;
}

export const LegalHeader: React.FC<LegalHeaderProps> = ({
  currentRoutePath,
  toolMode,
  onNavigateToRoute,
  onSelectHome,
}) => {
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const megaMenuContainerRef = useRef<HTMLDivElement | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const hoverOpenedAtRef = useRef<number>(0);

  const cleanRoute = normalizeMenuPath(currentRoutePath);
  const isGuidesActive = cleanRoute === '/guides' || cleanRoute.startsWith('/guides/');
  const isToolsMenuActive = isAnyLegalToolRouteActive(cleanRoute, toolMode);

  const clearHoverCloseTimer = () => {
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  };

  const openMegaMenu = () => {
    clearHoverCloseTimer();
    setMegaMenuOpen((wasOpen) => {
      if (!wasOpen) {
        hoverOpenedAtRef.current = Date.now();
      }
      return true;
    });
  };

  const handleTriggerClick = () => {
    clearHoverCloseTimer();
    setMegaMenuOpen((wasOpen) => {
      if (wasOpen && Date.now() - hoverOpenedAtRef.current < 350) {
        hoverOpenedAtRef.current = 0;
        return true;
      }
      hoverOpenedAtRef.current = 0;
      return !wasOpen;
    });
  };

  const scheduleCloseMegaMenu = () => {
    clearHoverCloseTimer();
    hoverCloseTimerRef.current = window.setTimeout(() => {
      setMegaMenuOpen(false);
    }, 160);
  };

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        megaMenuContainerRef.current &&
        !megaMenuContainerRef.current.contains(event.target as Node)
      ) {
        setMegaMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMegaMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      clearHoverCloseTimer();
    };
  }, []);

  const handleRouteClick = (route: string) => {
    setMegaMenuOpen(false);
    setMobileMenuOpen(false);
    onNavigateToRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-zinc-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Left: Brand Wordmark + Primary Nav Links */}
        <div className="flex items-center gap-7 min-w-0">
          <a
            href="/"
            title="LegalBates Home"
            aria-label="LegalBates Home"
            onClick={(e) => {
              e.preventDefault();
              setMegaMenuOpen(false);
              setMobileMenuOpen(false);
              onSelectHome();
            }}
            className="inline-flex items-center gap-2.5 text-base font-semibold tracking-tight text-zinc-950 whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4 stroke-[2]" aria-hidden="true" />
            </span>
            <span>LegalBates</span>
          </a>

          {/* Primary Nav Links (Desktop) */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-1">
            {/* Legal Tools Mega-Menu Trigger + Floating Panel */}
            <div
              ref={megaMenuContainerRef}
              className="relative"
              onMouseEnter={openMegaMenu}
              onMouseLeave={scheduleCloseMegaMenu}
            >
              <button
                type="button"
                aria-expanded={megaMenuOpen}
                aria-haspopup="true"
                aria-controls="legal-tools-mega-menu"
                onClick={handleTriggerClick}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  megaMenuOpen || isToolsMenuActive
                    ? 'text-blue-700 bg-blue-50/70'
                    : 'text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100/70'
                }`}
              >
                <span>Legal Tools</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${
                    megaMenuOpen ? 'rotate-180 text-blue-700' : 'text-zinc-500'
                  }`}
                  aria-hidden="true"
                />
              </button>

              {megaMenuOpen && (
                <div
                  id="legal-tools-mega-menu"
                  role="region"
                  aria-label="Legal Tools Directory"
                  onMouseEnter={openMegaMenu}
                  onMouseLeave={scheduleCloseMegaMenu}
                  className="absolute left-0 top-full pt-2.5 z-50 w-[min(92vw,760px)]"
                >
                  <div className="bg-white rounded-2xl shadow-xl border border-zinc-200 p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                    {LEGAL_MEGA_MENU_COLUMNS.map((column) => (
                      <div key={column.id} className="space-y-3">
                        <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase px-2">
                          {column.heading}
                        </p>
                        <ul className="space-y-1.5">
                          {column.items.map((item) => {
                            const isActive = isMegaMenuItemActive(
                              item,
                              cleanRoute,
                              toolMode
                            );
                            return (
                              <li key={item.id}>
                                <a
                                  href={item.route}
                                  title={item.title}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    handleRouteClick(item.route);
                                  }}
                                  aria-current={isActive ? 'page' : undefined}
                                  className={`group flex items-center justify-between gap-3 p-2.5 rounded-xl border transition-colors ${
                                    isActive
                                      ? 'border-blue-200 bg-blue-50/40'
                                      : 'border-transparent hover:border-zinc-200 hover:bg-zinc-50'
                                  }`}
                                >
                                  <div className="flex items-start gap-3 min-w-0">
                                    <span
                                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                                        isActive
                                          ? 'bg-blue-100/80 text-blue-700 border-blue-200'
                                          : 'bg-blue-50 text-blue-700 border-blue-100 group-hover:bg-blue-100/70'
                                      }`}
                                    >
                                      {renderMegaMenuIcon(item.icon, 'w-4 h-4')}
                                    </span>
                                    <div className="min-w-0">
                                      <span className="block text-sm font-semibold text-zinc-950 leading-snug">
                                        {item.title}
                                      </span>
                                      <span className="block text-xs text-zinc-600 mt-0.5 leading-snug">
                                        {item.description}
                                      </span>
                                    </div>
                                  </div>

                                  {isActive && (
                                    <span
                                      className="w-2 h-2 rounded-full bg-blue-600 shrink-0"
                                      aria-label="Active tool"
                                    />
                                  )}
                                </a>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Guides Link */}
            <a
              href="/guides"
              title="Legal PDF Guides"
              onClick={(e) => {
                e.preventDefault();
                handleRouteClick('/guides');
              }}
              aria-current={isGuidesActive ? 'page' : undefined}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                isGuidesActive
                  ? 'text-blue-700 bg-blue-50/70'
                  : 'text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100/70'
              }`}
            >
              Guides
            </a>
          </nav>
        </div>

        {/* Right: Utility Links + Contact CTA + Mobile Toggle */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <nav
            aria-label="Utility Navigation"
            className="hidden lg:flex items-center gap-1 mr-1"
          >
            {HEADER_UTILITY_LINKS.map((item) => {
              const isActive = cleanRoute === item.route;
              return (
                <a
                  key={item.route}
                  href={item.route}
                  title={item.title}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRouteClick(item.route);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-2.5 py-1.5 rounded-lg text-sm transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'font-semibold text-zinc-950 bg-zinc-100'
                      : 'font-medium text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100/70'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <a
            href="/contact"
            title="Contact LegalBates"
            onClick={(e) => {
              e.preventDefault();
              handleRouteClick('/contact');
            }}
            className="hidden sm:inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors whitespace-nowrap shrink-0"
          >
            Contact
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle Navigation Menu"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-100 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-5 space-y-6 max-h-[82vh] overflow-y-auto">
          {LEGAL_MEGA_MENU_COLUMNS.map((column) => (
            <div key={column.id} className="space-y-2.5">
              <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase px-1">
                {column.heading}
              </p>
              <ul className="space-y-1.5">
                {column.items.map((item) => {
                  const isActive = isMegaMenuItemActive(item, cleanRoute, toolMode);
                  return (
                    <li key={item.id}>
                      <a
                        href={item.route}
                        title={item.title}
                        onClick={(e) => {
                          e.preventDefault();
                          handleRouteClick(item.route);
                        }}
                        className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border transition-colors ${
                          isActive
                            ? 'border-blue-200 bg-blue-50/40'
                            : 'border-zinc-200 bg-white hover:bg-zinc-50'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center shrink-0">
                            {renderMegaMenuIcon(item.icon, 'w-4 h-4')}
                          </span>
                          <div className="min-w-0">
                            <span className="block text-sm font-semibold text-zinc-950 leading-snug">
                              {item.title}
                            </span>
                            <span className="block text-xs text-zinc-600 mt-0.5 leading-snug">
                              {item.description}
                            </span>
                          </div>
                        </div>
                        {isActive && (
                          <span
                            className="w-2 h-2 rounded-full bg-blue-600 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          <div className="pt-4 border-t border-zinc-200 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <a
                href="/guides"
                title="Legal PDF Guides"
                onClick={(e) => {
                  e.preventDefault();
                  handleRouteClick('/guides');
                }}
                className="px-3 py-2 rounded-lg border border-zinc-200 text-sm font-medium text-zinc-800 text-center hover:bg-zinc-50"
              >
                Guides
              </a>
              {HEADER_UTILITY_LINKS.map((item) => (
                <a
                  key={item.route}
                  href={item.route}
                  title={item.title}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRouteClick(item.route);
                  }}
                  className="px-3 py-2 rounded-lg border border-zinc-200 text-sm font-medium text-zinc-800 text-center hover:bg-zinc-50"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <a
              href="/contact"
              title="Contact LegalBates"
              onClick={(e) => {
                e.preventDefault();
                handleRouteClick('/contact');
              }}
              className="w-full inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors"
            >
              Contact
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
