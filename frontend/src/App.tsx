import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AnnotationModal } from './components/layout/AnnotationModal';
import { InfoModal } from './components/layout/InfoModal';
import { LeftSidebar } from './components/layout/LeftSidebar';
import { RightSidebar } from './components/layout/RightSidebar';
import { TopNav } from './components/layout/TopNav';
import { AnatomyViewport } from './components/viewport/AnatomyViewport';
import { useAnatomyStore } from './store/useAnatomyStore';

export default function App() {
  const initialize = useAnatomyStore((s) => s.initialize);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);

  const cameraSnapshotRef = useRef<{
    position: [number, number, number];
    target: [number, number, number];
  }>({
    position: [0, 1.05, 2.35],
    target: [0, 0.9, 0],
  });

  useEffect(() => {
    void initialize();
  }, [initialize]);

  // Collapse sidebars automatically on narrow mobile viewports
  useEffect(() => {
    if (window.innerWidth < 768) {
      setLeftOpen(false);
      setRightOpen(false);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await shellRef.current?.requestFullscreen?.();
    } else {
      await document.exitFullscreen?.();
    }
  };

  return (
    <div ref={shellRef} className="h-screen w-screen flex flex-col bg-[#090b0e] text-[#e6edf6] overflow-hidden">
      <TopNav
        leftOpen={leftOpen}
        rightOpen={rightOpen}
        onToggleLeft={() => setLeftOpen((v) => !v)}
        onToggleRight={() => setRightOpen((v) => !v)}
        onOpenHelp={() => setHelpOpen(true)}
        cameraSnapshotRef={cameraSnapshotRef}
      />

      <main className="flex-1 flex min-h-0 overflow-hidden relative">
        <AnimatePresence initial={false}>
          {leftOpen && (
            <motion.div
              key="left-sidebar"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 'auto', opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="h-full overflow-hidden z-20"
            >
              <LeftSidebar />
            </motion.div>
          )}
        </AnimatePresence>

        <section className="flex-1 min-w-0 h-full relative">
          <AnatomyViewport
            isFullscreen={isFullscreen}
            onToggleFullscreen={() => void toggleFullscreen()}
            cameraSnapshotRef={cameraSnapshotRef}
          />
        </section>

        <AnimatePresence initial={false}>
          {rightOpen && (
            <motion.div
              key="right-sidebar"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 'auto', opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="h-full overflow-hidden z-20"
            >
              <RightSidebar />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <InfoModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <AnnotationModal />
    </div>
  );
}
