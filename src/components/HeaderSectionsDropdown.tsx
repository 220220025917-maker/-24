import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, LayoutGrid, type LucideIcon } from 'lucide-react';
import type { AppView } from '../App';
import { prefetchProgram } from '../utils/programPrefetch';

export interface PlatformSectionItem {
  id: AppView;
  domId: string;
  label: string;
  icon: LucideIcon;
}

interface HeaderSectionsDropdownProps {
  currentView: AppView;
  sections: ReadonlyArray<PlatformSectionItem>;
  onSelectView: (view: AppView) => void;
}

export const HeaderSectionsDropdown: React.FC<HeaderSectionsDropdownProps> = ({
  currentView,
  sections,
  onSelectView,
}) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <div className="header-sections-dropdown-container" ref={dropdownRef}>
      <button
        type="button"
        id="header-sections-btn"
        className={`header-nav-btn header-sections-trigger ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="قائمة الأقسام"
      >
        <LayoutGrid className="header-nav-icon w-4 h-4" strokeWidth={2.1} aria-hidden="true" />
        <span className="header-nav-label">الأقسام</span>
        <ChevronDown
          className={`header-sections-chevron ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial="closed"
            animate="open"
            exit="closed"
            variants={{
              closed: {
                opacity: 0,
                y: -12,
                scale: 0.93,
                transition: {
                  duration: 0.14,
                  ease: [0.4, 0, 1, 1],
                },
              },
              open: {
                opacity: 1,
                y: 0,
                scale: 1,
                transition: {
                  type: 'spring',
                  stiffness: 430,
                  damping: 28,
                  mass: 0.78,
                  staggerChildren: 0.025,
                  delayChildren: 0.025,
                },
              },
            }}
            className="topic-dropdown-wrapper header-sections-dropdown-wrapper"
            role="menu"
            aria-label="أقسام المنصة"
          >
            <span className="topic-dropdown-caret" aria-hidden="true" />

            <div className="topic-dropdown-menu">
              <span className="topic-dropdown-top-rim" aria-hidden="true" />

              <div className="topic-dropdown-list">
                {sections.map((section) => {
                  const Icon = section.icon;
                  const isActive = currentView === section.id;
                  return (
                    <motion.button
                      key={section.id}
                      type="button"
                      id={section.domId}
                      role="menuitem"
                      aria-current={isActive ? 'page' : undefined}
                      variants={{
                        closed: {
                          opacity: 0,
                          y: -5,
                          transition: { duration: 0.09 },
                        },
                        open: {
                          opacity: 1,
                          y: 0,
                          transition: {
                            duration: 0.2,
                            ease: [0.16, 1, 0.3, 1],
                          },
                        },
                      }}
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        e.currentTarget.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
                        e.currentTarget.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
                      }}
                      className={`topic-dropdown-item ${isActive ? 'is-active' : ''}`}
                      onMouseEnter={() => prefetchProgram(section.id)}
                      onFocus={() => prefetchProgram(section.id)}
                      onClick={() => {
                        setOpen(false);
                        onSelectView(section.id);
                      }}
                    >
                      <div className="topic-dropdown-item-inner">
                        <span className="header-sections-item-main">
                          <span className="header-sections-item-icon" aria-hidden="true">
                            <Icon className="w-4 h-4" strokeWidth={isActive ? 2.25 : 2} />
                          </span>
                          <span className="topic-dropdown-title truncate">{section.label}</span>
                        </span>
                        {isActive && (
                          <span className="topic-dropdown-check" aria-label="القسم الحالي">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
