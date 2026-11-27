import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { BookOpen, ClipboardCheck, GraduationCap, Home, Layers, PenTool, Users } from 'lucide-react';
import { SafaraTypographyLogo } from './components/SafaraTypographyLogo';
import { HeaderSectionsDropdown, type PlatformSectionItem } from './components/HeaderSectionsDropdown';
import { SilkWaveBackground } from './components/SilkWaveBackground';
import {
  AnnotationProvider,
  AnnotationToolCursor,
  FloatingAnnotationPalette,
  GlobalAnnotationLayer,
  OpticalLaserLayer,
  useAnnotationActions,
} from './components/annotation';
import { HomeGateway } from './components/home/HomeGateway';
import type { ReadingInitialTarget } from './components/reading/ReadingProgram';
import { prefetchAllProgramsOnIdle, prefetchProgram } from './utils/programPrefetch';
import { TajweedTopicDropdown } from './components/tajweed/TajweedTopicDropdown';
import type { TajweedTabId } from './components/tajweed/tajweedConfig';
import type { StudentNavigationRequest } from './components/students/StudentsProgram';
import { playTabSwitch } from './utils/feedbackEffects';

const MushafView = lazy(() => import('./components/mushaf/MushafView'));
const TajweedProgram = lazy(() => import('./components/tajweed/TajweedProgram'));
const ReadingProgram = lazy(() => import('./components/reading/ReadingProgram'));
const WhiteboardProgram = lazy(() => import('./components/whiteboard/WhiteboardProgram'));
const ReportsProgram = lazy(() => import('./components/reports/ReportsProgram'));
const StudentsProgram = lazy(() => import('./components/students/StudentsProgram'));

export type AppView =
  | 'home'
  | 'mushaf'
  | 'tajweed'
  | 'reading'
  | 'whiteboard'
  | 'students'
  | 'reports';

const VIEW_PATHS: Record<AppView, string> = {
  home: '/',
  mushaf: '/mushaf',
  tajweed: '/tajweed',
  reading: '/reading',
  whiteboard: '/whiteboard',
  students: '/students',
  reports: '/reports',
};

const PROGRAM_SECTIONS: PlatformSectionItem[] = [
  { id: 'mushaf', domId: 'nav-mushaf-btn', label: 'المصحف الشريف', icon: BookOpen },
  { id: 'tajweed', domId: 'nav-tajweed-btn', label: 'برنامج التجويد', icon: GraduationCap },
  { id: 'reading', domId: 'nav-reading-btn', label: 'التدريب القرائي', icon: Layers },
  { id: 'whiteboard', domId: 'nav-whiteboard-btn', label: 'السبورة', icon: PenTool },
  { id: 'students', domId: 'nav-students-btn', label: 'ملف الطالب', icon: Users },
  { id: 'reports', domId: 'nav-reports-btn', label: 'تقارير الحصص', icon: ClipboardCheck },
];

function getViewFromPathname(pathname: string): AppView {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/mushaf') return 'mushaf';
  if (normalized === '/tajweed') return 'tajweed';
  if (normalized === '/reading' || normalized === '/noor-bayan') return 'reading';
  if (normalized === '/whiteboard') return 'whiteboard';
  if (normalized === '/students') return 'students';
  if (normalized === '/reports') return 'reports';
  return 'home';
}

const ProgramLoadingFallback: React.FC<{ label: string }> = ({ label }) => (
  <div className="wb-lazy-loader" role="status" aria-live="polite">
    {label}
  </div>
);

function AppContent() {
  const { setPaletteOpen, setActiveTool } = useAnnotationActions();

  const [appView, setAppView] = useState<AppView>(() =>
    typeof window !== 'undefined' ? getViewFromPathname(window.location.pathname) : 'home'
  );
  const [currentTopic, setCurrentTopic] = useState('noon_sakinah');
  const [tajweedActiveTab, setTajweedActiveTab] = useState<TajweedTabId>('explain');
  const [readingDeepLink, setReadingDeepLink] = useState<ReadingInitialTarget | null>(null);
  const [mushafPresentationMode, setMushafPresentationMode] = useState(false);

  const autoOpenedPaletteRef = useRef(false);
  const readingTargetSeqRef = useRef(1);

  // Idle-prefetch all platform programs & Mushaf dataset progressively on Home screen
  useEffect(() => {
    if (appView !== 'home') return;
    return prefetchAllProgramsOnIdle();
  }, [appView]);

  const navigateView = (
    nextView: AppView,
    tajweedTopic?: string,
    options?: {
      tajweedTab?: TajweedTabId;
      readingTarget?: { mainCat: string; subTab: string };
    }
  ) => {
    if (tajweedTopic) {
      setCurrentTopic(tajweedTopic);
      setTajweedActiveTab(options?.tajweedTab ?? 'explain');
    } else if (options?.tajweedTab) {
      setTajweedActiveTab(options.tajweedTab);
    }
    if (options?.readingTarget) {
      readingTargetSeqRef.current += 1;
      setReadingDeepLink({
        mainCat: options.readingTarget.mainCat,
        subTab: options.readingTarget.subTab,
        seq: readingTargetSeqRef.current,
      });
    }
    if (nextView === appView) return;
    if (nextView !== 'mushaf') {
      setMushafPresentationMode(false);
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    }
    playTabSwitch();
    setAppView(nextView);
    if (typeof window !== 'undefined') {
      const targetPath = VIEW_PATHS[nextView];
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view: nextView }, '', targetPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateFromStudent = (req: StudentNavigationRequest) => {
    navigateView(req.view, req.tajweedTopic, {
      tajweedTab: req.tajweedTab,
      readingTarget: req.readingTarget,
    });
  };

  // Handle browser back/forward history
  useEffect(() => {
    function handlePopState() {
      const viewFromUrl = getViewFromPathname(window.location.pathname);
      if (viewFromUrl !== 'mushaf') {
        setMushafPresentationMode(false);
      }
      setAppView(viewFromUrl);
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const toggleMushafPresentation = () => {
    setMushafPresentationMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
      return next;
    });
  };

  useEffect(() => {
    if (!mushafPresentationMode) return;
    let enteredNativeFullscreen = !!document.fullscreenElement;
    function onFsChange() {
      if (document.fullscreenElement) {
        enteredNativeFullscreen = true;
      } else if (enteredNativeFullscreen) {
        setMushafPresentationMode(false);
      }
    }
    function onEscPresentation(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMushafPresentationMode(false);
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
      }
    }
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onEscPresentation);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onEscPresentation);
    };
  }, [mushafPresentationMode]);

  const isAnnotationSupportedView =
    appView !== 'home' && appView !== 'students' && appView !== 'reports';

  // Disable drawing & laser tools on Home/Students/Reports & auto-open pen palette on first supported program entry
  useEffect(() => {
    if (!isAnnotationSupportedView) {
      setActiveTool('cursor');
    } else if (!autoOpenedPaletteRef.current) {
      autoOpenedPaletteRef.current = true;
      setPaletteOpen(true);
    }
  }, [isAnnotationSupportedView, setActiveTool, setPaletteOpen]);

  return (
    <>
      <SilkWaveBackground />
      <div className={`app ${appView === 'mushaf' && mushafPresentationMode ? 'is-mushaf-presentation' : ''}`}>
        {/* Global Academy Header */}
        <header id="main-header" className="main-app-header">
          <div className="header-standalone-logo" id="header-brand-logo">
            <button
              type="button"
              className="header-logo-home-btn"
              onClick={() => navigateView('home')}
              aria-label="العودة إلى الشاشة الرئيسية"
            >
              <SafaraTypographyLogo size="md" showTagline={false} />
            </button>
          </div>

          {appView !== 'home' && (
            <div className="header-topic-slot" id="header-topic-menu">
              {appView === 'tajweed' && (
                <>
                  <TajweedTopicDropdown
                    currentTopic={currentTopic}
                    onSelectTopic={(topicId) => {
                      setCurrentTopic(topicId);
                      setTajweedActiveTab('explain');
                    }}
                  />
                  <span className="header-slot-divider" aria-hidden="true" />
                </>
              )}

              <nav className="header-nav-actions is-compact" aria-label="التنقل السريع">
                <button
                  type="button"
                  id="nav-home-btn"
                  className="header-nav-btn"
                  onMouseEnter={() => prefetchProgram('home')}
                  onFocus={() => prefetchProgram('home')}
                  onClick={() => navigateView('home')}
                >
                  <Home className="header-nav-icon w-4 h-4" strokeWidth={2.1} aria-hidden="true" />
                  <span className="header-nav-label">الرئيسية</span>
                </button>

                <span className="header-sections-divider" aria-hidden="true" />

                <HeaderSectionsDropdown
                  currentView={appView}
                  sections={PROGRAM_SECTIONS}
                  onSelectView={(view) => navigateView(view)}
                />
              </nav>
            </div>
          )}
        </header>

        {/* Active Academy Program Router (each program isolated in its own lazy module) */}
        {appView === 'home' && <HomeGateway onNavigate={(view) => navigateView(view)} />}

        {appView === 'mushaf' && (
          <Suspense fallback={<ProgramLoadingFallback label="جارٍ تحميل المصحف الشريف..." />}>
            <MushafView
              isPresentationMode={mushafPresentationMode}
              onTogglePresentationMode={toggleMushafPresentation}
              onOpenReports={() => navigateView('reports')}
            />
          </Suspense>
        )}

        {appView === 'tajweed' && (
          <Suspense fallback={<ProgramLoadingFallback label="جارٍ تحميل برنامج التجويد..." />}>
            <TajweedProgram
              currentTopic={currentTopic}
              activeTab={tajweedActiveTab}
              onTabChange={setTajweedActiveTab}
            />
          </Suspense>
        )}

        {appView === 'reading' && (
          <Suspense fallback={<ProgramLoadingFallback label="جارٍ تحميل التدريب القرائي..." />}>
            <ReadingProgram
              onNavigateView={navigateView}
              initialTarget={readingDeepLink}
            />
          </Suspense>
        )}

        {appView === 'whiteboard' && (
          <Suspense fallback={<ProgramLoadingFallback label="جارٍ تحميل السبورة التفاعلية..." />}>
            <WhiteboardProgram />
          </Suspense>
        )}

        {appView === 'students' && (
          <Suspense fallback={<ProgramLoadingFallback label="جارٍ تحميل ملفات الطلاب..." />}>
            <StudentsProgram onNavigateProgram={handleNavigateFromStudent} />
          </Suspense>
        )}

        {appView === 'reports' && (
          <Suspense fallback={<ProgramLoadingFallback label="جارٍ تحميل تقارير الحصص..." />}>
            <ReportsProgram onOpenMushaf={() => navigateView('mushaf')} />
          </Suspense>
        )}

        {/* Global Footer */}
        <footer id="main-footer">
          <div className="footer-content">
            <span>منصة مَعَ السَّفَرَة — تعليم قراءة العربية والقرآن والتجويد</span>
            {appView === 'tajweed' && (
              <div className="footer-keys-hint" title="يمكنك التنقل بين المراحل بالأسهم">
                <span className="key-badge">←</span>
                <span className="key-badge">→</span>
                <span>للتنقل السريع بين المراحل</span>
              </div>
            )}
          </div>
        </footer>

        {isAnnotationSupportedView && <GlobalAnnotationLayer />}
      </div>

      {isAnnotationSupportedView && (
        <>
          <OpticalLaserLayer />
          <AnnotationToolCursor />
          <FloatingAnnotationPalette />
        </>
      )}
    </>
  );
}

export default function App() {
  return (
    <AnnotationProvider defaultOpen={false}>
      <AppContent />
    </AnnotationProvider>
  );
}
