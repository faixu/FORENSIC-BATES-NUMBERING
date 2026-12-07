/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import {
  ChevronDown,
  Code2,
  Crop,
  Eraser,
  EyeOff,
  FileImage,
  Images,
  Maximize2,
  Minimize2,
  RotateCw,
  Scaling,
  ShieldCheck,
  SlidersHorizontal,
  Smile,
  Stamp,
} from 'lucide-react';
import {
  IMAGE_TOOLS_MEGA_MENU_COLUMNS,
  isImageToolRoute,
  type ImageToolIconKey,
} from '../../data/imageToolsRegistry';

export function renderImageToolIcon(iconKey: ImageToolIconKey, className = 'w-4 h-4') {
  switch (iconKey) {
    case 'minimize':
      return <Minimize2 className={className} />;
    case 'maximize':
      return <Maximize2 className={className} />;
    case 'eraser':
      return <Eraser className={className} />;
    case 'smile':
      return <Smile className={className} />;
    case 'sliders':
      return <SlidersHorizontal className={className} />;
    case 'scaling':
      return <Scaling className={className} />;
    case 'crop':
      return <Crop className={className} />;
    case 'rotate':
      return <RotateCw className={className} />;
    case 'file-image':
      return <FileImage className={className} />;
    case 'images':
      return <Images className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'stamp':
      return <Stamp className={className} />;
    case 'eye-off':
      return <EyeOff className={className} />;
    default:
      return <FileImage className={className} />;
  }
}

interface ImageToolsMegaMenuProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  currentRoutePath: string;
  onNavigateToRoute: (route: string) => void;
  onCloseOtherMenus: () => void;
}

export const ImageToolsMegaMenu: React.FC<ImageToolsMegaMenuProps> = ({
  isOpen,
  onOpenChange,
  currentRoutePath,
  onNavigateToRoute,
  onCloseOtherMenus,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const isAnyImageToolActive = isImageToolRoute(currentRoutePath);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onOpenChange(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
      if (closeTimeoutRef.current) window.clearTimeout(closeTimeoutRef.current);
    };
  }, [onOpenChange]);

  const handleMouseEnter = () => {
    if (closeTimeoutRef.current) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    onCloseOtherMenus();
    onOpenChange(true);
  };

  const handleMouseLeave = () => {
    closeTimeoutRef.current = window.setTimeout(() => {
      onOpenChange(false);
    }, 140);
  };

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        onClick={() => {
          onCloseOtherMenus();
          onOpenChange(!isOpen);
        }}
        aria-expanded={isOpen}
        aria-controls="image-tools-mega-menu"
        data-testid="header-nav-image-tools"
        className={`inline-flex items-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-md transition-colors whitespace-nowrap shrink-0 py-1 px-1.5 ${
          isAnyImageToolActive
            ? 'text-[#2563EB] font-semibold'
            : 'text-[#0F172A] hover:text-[#2563EB]'
        }`}
      >
        <span>Image Tools</span>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 transition-transform ${
            isOpen ? 'rotate-180 text-[#2563EB]' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          id="image-tools-mega-menu"
          role="menu"
          aria-label="Image Tools Mega-Menu"
          className="fixed left-1/2 -translate-x-1/2 top-[62px] w-[1080px] max-w-[96vw] p-5 bg-white rounded-xl border border-slate-200 shadow-xl z-50"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {IMAGE_TOOLS_MEGA_MENU_COLUMNS.map((col) => (
              <div key={col.category} className="space-y-1.5">
                <div className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-slate-400 border-b border-slate-100">
                  {col.category}
                </div>
                <div className="space-y-1 pt-0.5">
                  {col.items.map((item) => {
                    const active = currentRoutePath === item.route;
                    return (
                      <a
                        key={item.route}
                        href={item.route}
                        role="menuitem"
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenChange(false);
                          onNavigateToRoute(item.route);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`group flex items-start gap-2.5 p-2 rounded-lg transition-colors ${
                          active
                            ? 'bg-blue-50/80 ring-1 ring-[#2563EB]/25'
                            : 'hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                            active
                              ? 'bg-[#2563EB] text-white border-[#2563EB]'
                              : 'bg-[#F8FAFC] text-[#2563EB] border-slate-200 group-hover:bg-blue-50 group-hover:border-blue-200'
                          }`}
                        >
                          {renderImageToolIcon(item.iconKey, 'w-3.5 h-3.5')}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={`block text-xs font-semibold leading-snug ${
                              active
                                ? 'text-[#2563EB]'
                                : 'text-[#0F172A] group-hover:text-[#2563EB]'
                            }`}
                          >
                            {item.navLabel}
                          </span>
                          <span className="block text-[11px] text-slate-500 leading-tight mt-0.5">
                            {item.shortDesc}
                          </span>
                        </span>
                      </a>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>100% Local Processing — Your images never leave your device.</span>
            </span>
            <span>HTML5 Canvas · Batch ZIP Export · Zero Server Uploads</span>
          </div>
        </div>
      )}
    </div>
  );
};

interface MobileImageToolsAccordionProps {
  isOpen: boolean;
  onToggle: () => void;
  currentRoutePath: string;
  onSelectRoute: (route: string) => void;
}

export const MobileImageToolsAccordion: React.FC<MobileImageToolsAccordionProps> = ({
  isOpen,
  onToggle,
  currentRoutePath,
  onSelectRoute,
}) => {
  return (
    <div className="pt-2 border-t border-slate-100">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls="mobile-image-tools-accordion-list"
        data-testid="mobile-nav-image-tools"
        className="w-full flex items-center justify-between px-2 py-2 text-sm font-bold text-[#0F172A] rounded-lg hover:bg-[#F8FAFC]"
      >
        <span>Image Tools</span>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 transition-transform ${
            isOpen ? 'rotate-180 text-[#2563EB]' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div id="mobile-image-tools-accordion-list" className="mt-2 space-y-3 pl-1">
          {IMAGE_TOOLS_MEGA_MENU_COLUMNS.map((col) => (
            <div key={col.category} className="space-y-1">
              <div className="px-2.5 text-[11px] font-semibold tracking-wider text-slate-400">
                {col.category}
              </div>
              <div className="space-y-0.5">
                {col.items.map((item) => {
                  const active = currentRoutePath === item.route;
                  return (
                    <a
                      key={item.route}
                      href={item.route}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectRoute(item.route);
                      }}
                      className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-blue-50/80 text-[#2563EB]'
                          : 'text-[#0F172A] hover:bg-[#F8FAFC] hover:text-[#2563EB]'
                      }`}
                    >
                      <span className="w-6 h-6 rounded-md bg-blue-50 text-[#2563EB] border border-blue-100 flex items-center justify-center shrink-0">
                        {renderImageToolIcon(item.iconKey, 'w-3.5 h-3.5')}
                      </span>
                      <span className="truncate">{item.navLabel}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
