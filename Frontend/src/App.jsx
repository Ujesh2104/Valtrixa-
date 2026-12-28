import { useEffect, useRef, useState } from 'react';
import { MotionConfig, useReducedMotion } from 'framer-motion';
import { ReactLenis } from 'lenis/react';
import 'lenis/dist/lenis.css';
import BackgroundCanvas from './components/BackgroundCanvas';
import Darkroom from './components/Darkroom';
import Features from './components/Features';
import FloatingAssistant from './components/FloatingAssistant';
import FocusCursor from './components/FocusCursor';
import FocusReport, { BLUR_STORIES } from './components/FocusReport';
import Footer from './components/Footer';
import Hero from './components/Hero';
import LastShot from './components/LastShot';
import LensLine from './components/LensLine';
import Navbar from './components/Navbar';
import PageTransition from './components/PageTransition';
import Polaroids from './components/Polaroids';
import Preloader from './components/Preloader';
import Sparkles from './components/Sparkles';
import {
  CAROUSEL_SAMPLES,
  analyzeBlur,
  analyzePhoto,
  askAssistant,
  processBlurOperation,
} from './services/api';
import {
  renderDirectionalBlurDataUrl,
  renderRestoredDataUrl,
} from './utils/imageBlur';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const POLAROID_STORIES = BLUR_STORIES.map((story) => ({
  src: story.image,
  number: `#${story.number}`,
  title: story.title,
  line: story.line,
}));

function getRouteFromPath(pathname) {
  if (pathname === '/restore') return 'restore';
  if (pathname === '/analyzer') return 'analyzer';
  if (pathname === '/assistant') return 'assistant';
  return 'home';
}

function buildInitialAnalysis(sample) {
  return {
    isDemo: true,
    label: 'Demo data',
    fileName: sample.title,
    blurScore: sample.blurScore,
    motionAngle: sample.motionAngle,
    motionType: sample.motionType,
    motionLengthPx: sample.motionLengthPx,
    exposure: sample.exposure,
    cameraShake: sample.cameraShake,
    severitySeries: [18, 34, 58, 79, sample.blurScore, Math.max(30, sample.blurScore - 22), 24],
    vectorFlow: [
      { x: 10, y: 38 },
      { x: 35, y: 26 },
      { x: 60, y: 34 },
      { x: 85, y: 18 },
      { x: 112, y: 24 },
    ],
  };
}

function AppContent() {
  const defaultSample = CAROUSEL_SAMPLES[0];
  const fileInputRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const [route, setRoute] = useState(() =>
    typeof window !== 'undefined' ? getRouteFromPath(window.location.pathname) : 'home'
  );
  const [showInitialPreloader] = useState(() =>
    typeof window !== 'undefined' ? getRouteFromPath(window.location.pathname) === 'home' : true
  );
  const transitioningRef = useRef(false);
  const pendingScrollTargetRef = useRef(null);
  const [activeSample, setActiveSample] = useState(defaultSample);
  const [uploadedPhoto, setUploadedPhoto] = useState(null);
  const [uploadError, setUploadError] = useState('');

  // Darkroom session photo stack (kept in memory only, blob URLs revoked cleanly)
  const [sessionPhotos, setSessionPhotos] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const sessionPhotosRef = useRef([]);
  sessionPhotosRef.current = sessionPhotos;

  const [darkroomStage, setDarkroomStage] = useState(() =>
    route === 'analyzer' ? 'analyzer' : 'restore'
  );
  const [darkroomAssistantOpen, setDarkroomAssistantOpen] = useState(
    () => route === 'assistant'
  );

  const [mode, setMode] = useState('restore');
  const [blurLength, setBlurLength] = useState(defaultSample.motionLengthPx);
  const [blurAngle, setBlurAngle] = useState(defaultSample.motionAngle);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processResult, setProcessResult] = useState(null);

  const [analysis, setAnalysis] = useState(() => buildInitialAnalysis(defaultSample));
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');

  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Loaded ${defaultSample.title} (Demo data): ${defaultSample.blurScore}% blur score along ${defaultSample.motionAngle}° (${defaultSample.motionLengthPx}px). Ask me what this means or upload your own photo.`,
    },
  ]);
  const [isReplying, setIsReplying] = useState(false);
  const [notice, setNotice] = useState('');
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  // Sync browser back/forward navigation with /, /restore, and /analyzer routes
  useEffect(() => {
    const onPopState = () => {
      const next = getRouteFromPath(window.location.pathname);
      setRoute(next);
      if (next === 'restore' || next === 'analyzer') setDarkroomStage(next);
      setDarkroomAssistantOpen(next === 'assistant');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Revoke object URLs on unmount
  useEffect(() => {
    return () => {
      if (uploadedPhoto?.url) {
        URL.revokeObjectURL(uploadedPhoto.url);
      }
    };
  }, [uploadedPhoto]);

  useEffect(() => {
    return () => {
      sessionPhotosRef.current.forEach((item) => {
        if (item.isObjectUrl && item.url) {
          URL.revokeObjectURL(item.url);
        }
      });
    };
  }, []);

  const showQuickNotice = (text) => {
    setNotice(text);
    window.clearTimeout(window.__valtrixaNoticeTimer);
    window.__valtrixaNoticeTimer = window.setTimeout(() => setNotice(''), 3000);
  };

  const handleSelectSample = (sample) => {
    setActiveSample(sample);
    if (!uploadedPhoto) {
      setBlurLength(sample.motionLengthPx);
      setBlurAngle(sample.motionAngle);
      setAnalysis(buildInitialAnalysis(sample));
      setProcessResult(null);
    }
  };

  const activeDarkroomPhoto =
    sessionPhotos.find((p) => p.id === activeSessionId) || null;

  const runDarkroomAnalyze = async (entryId, file) => {
    setSessionPhotos((prev) =>
      prev.map((p) =>
        p.id === entryId
          ? { ...p, isAnalyzing: true, analysisError: '' }
          : p
      )
    );

    try {
      const result = await analyzePhoto(file);
      const introText =
        result.status === 'sharp'
          ? `Analyzed "${file.name}"${result.isDemo ? ' (Demo result)' : ''}: Photo is already sharp (${result.score}/100, ${Math.round(
              result.confidence * 100
            )}% confidence). No restoration needed unless you want to add artistic blur.`
          : `Analyzed "${file.name}"${result.isDemo ? ' (Demo result)' : ''}: ${result.score}/100 ${result.blurType} blur, ~${result.lengthPx}px along ${result.angle}°. Ask me anything about this shot.`;

      setSessionPhotos((prev) =>
        prev.map((p) =>
          p.id === entryId
            ? {
                ...p,
                analysis: result,
                isAnalyzing: false,
                analysisError: '',
                blurAngle: result.angle,
                blurLength: result.lengthPx,
                messages: [
                  {
                    id: `intro-${entryId}-${Date.now()}`,
                    role: 'assistant',
                    text: introText,
                  },
                ],
              }
            : p
        )
      );
      setBlurLength(result.lengthPx);
      setBlurAngle(result.angle);
    } catch (err) {
      setSessionPhotos((prev) =>
        prev.map((p) =>
          p.id === entryId
            ? {
                ...p,
                isAnalyzing: false,
                analysisError: err?.message || 'Failed to analyze image.',
              }
            : p
        )
      );
    }
  };

  const handleFileSelected = async (file) => {
    setUploadError('');
    setAnalysisError('');

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setUploadError('Unsupported file format. Please upload a JPG, PNG, or WebP image.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setUploadError('File exceeds 10 MB limit. Please choose a smaller image.');
      return;
    }

    const url = URL.createObjectURL(file);
    const id = `upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (route === 'home') {
      if (uploadedPhoto?.url) URL.revokeObjectURL(uploadedPhoto.url);
      setUploadedPhoto({ url, name: file.name, size: file.size });
      setProcessResult(null);

      try {
        setIsAnalyzing(true);
        const result = await analyzeBlur({ fileName: file.name, fileSize: file.size });
        setAnalysis(result);
        setBlurLength(result.motionLengthPx);
        setBlurAngle(result.motionAngle);
        setMessages((prev) => [
          ...prev,
          {
            id: `analysis-${Date.now()}`,
            role: 'assistant',
            text: `Analyzed "${file.name}" (Demo data): Blur Score ${result.blurScore}/100, estimated ${result.motionLengthPx}px motion blur at ${result.motionAngle}°.`,
          },
        ]);
      } catch (err) {
        setAnalysisError(err?.message || 'Failed to analyze image.');
      } finally {
        setIsAnalyzing(false);
      }
      return;
    }

    const entry = {
      id,
      url,
      file,
      name: file.name,
      size: file.size,
      isObjectUrl: true,
      analysis: null,
      isAnalyzing: true,
      analysisError: '',
      processResult: null,
      processedUrl: '',
      isProcessing: false,
      processError: '',
      blurAngle,
      blurLength,
      messages: [],
      isReplying: false,
    };
    setSessionPhotos((prev) => [...prev, entry]);
    setActiveSessionId(id);
    await runDarkroomAnalyze(id, file);
  };

  const handleDarkroomSampleSelect = async (sample) => {
    setUploadError('');
    const id = `sample-${sample.id}-${Date.now()}`;
    const placeholderEntry = {
      id,
      url: sample.image,
      file: null,
      name: sample.title,
      size: 1450000,
      isObjectUrl: false,
      analysis: null,
      isAnalyzing: true,
      analysisError: '',
      processResult: null,
      processedUrl: '',
      isProcessing: false,
      processError: '',
      blurAngle: sample.motionAngle,
      blurLength: sample.motionLengthPx,
      messages: [],
      isReplying: false,
    };
    setSessionPhotos((prev) => [...prev, placeholderEntry]);
    setActiveSessionId(id);

    try {
      const res = await fetch(sample.image);
      const blob = await res.blob();
      const sampleFile = new File([blob], `${sample.id}.jpg`, {
        type: blob.type || 'image/jpeg',
      });
      setSessionPhotos((prev) =>
        prev.map((p) => (p.id === id ? { ...p, file: sampleFile, size: sampleFile.size } : p))
      );
      await runDarkroomAnalyze(id, sampleFile);
    } catch {
      const fallbackFile = new File(['sample'], `${sample.id}.jpg`, {
        type: 'image/jpeg',
      });
      setSessionPhotos((prev) =>
        prev.map((p) => (p.id === id ? { ...p, file: fallbackFile } : p))
      );
      await runDarkroomAnalyze(id, fallbackFile);
    }
  };

  const handleSelectSessionPhoto = (id) => {
    const found = sessionPhotos.find((p) => p.id === id);
    if (!found) return;
    setActiveSessionId(id);
    setUploadError('');
    if (found.analysis) {
      setBlurLength(found.analysis.lengthPx);
      setBlurAngle(found.analysis.angle);
    }
  };

  const handleRemoveSessionPhoto = (id) => {
    const target = sessionPhotos.find((p) => p.id === id);
    if (target?.isObjectUrl && target.url) {
      URL.revokeObjectURL(target.url);
    }
    const remaining = sessionPhotos.filter((p) => p.id !== id);
    setSessionPhotos(remaining);
    if (activeSessionId === id) {
      const next = remaining[remaining.length - 1] || null;
      setActiveSessionId(next ? next.id : null);
      if (next?.analysis) {
        setBlurLength(next.analysis.lengthPx);
        setBlurAngle(next.analysis.angle);
      }
    }
  };

  const handleClearUpload = () => {
    if (uploadedPhoto?.url) {
      URL.revokeObjectURL(uploadedPhoto.url);
    }
    setUploadedPhoto(null);
    setUploadError('');
    setAnalysisError('');
    setProcessResult(null);
    setBlurLength(activeSample.motionLengthPx);
    setBlurAngle(activeSample.motionAngle);
    setAnalysis(buildInitialAnalysis(activeSample));
  };

  const handleRunProcess = async () => {
    if (route === 'home') {
      try {
        setIsProcessing(true);
        const result = await processBlurOperation({
          mode,
          length: blurLength,
          angle: blurAngle,
        });
        setProcessResult(result);
      } finally {
        setIsProcessing(false);
      }
      return;
    }

    if (!activeDarkroomPhoto?.url) return;
    const targetId = activeDarkroomPhoto.id;
    const targetUrl = activeDarkroomPhoto.url;

    setSessionPhotos((prev) =>
      prev.map((p) =>
        p.id === targetId
          ? { ...p, isProcessing: true, processError: '' }
          : p
      )
    );

    try {
      const result = await processBlurOperation({
        mode,
        length: blurLength,
        angle: blurAngle,
      });

      const processedUrl =
        mode === 'add-blur'
          ? await renderDirectionalBlurDataUrl(targetUrl, blurLength, blurAngle)
          : activeDarkroomPhoto.analysis?.restoredUrl
          ? await renderRestoredDataUrl(activeDarkroomPhoto.analysis.restoredUrl)
          : '';

      setSessionPhotos((prev) =>
        prev.map((p) =>
          p.id === targetId
            ? { ...p, isProcessing: false, processResult: result, processedUrl }
            : p
        )
      );
    } catch (err) {
      setSessionPhotos((prev) =>
        prev.map((p) =>
          p.id === targetId
            ? {
                ...p,
                isProcessing: false,
                processError: err?.message || 'Could not process image.',
              }
            : p
        )
      );
    }
  };

  const handleSendMessage = async (question) => {
    if (route === 'home') {
      const userMsg = { id: `u-${Date.now()}`, role: 'user', text: question };
      setMessages((prev) => [...prev, userMsg]);
      try {
        setIsReplying(true);
        const res = await askAssistant(question, analysis);
        setMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: 'assistant', text: res.answer },
        ]);
      } finally {
        setIsReplying(false);
      }
      return;
    }

    if (!activeDarkroomPhoto) return;
    const targetId = activeDarkroomPhoto.id;
    const targetAnalysis = activeDarkroomPhoto.analysis;
    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: question };

    setSessionPhotos((prev) =>
      prev.map((p) =>
        p.id === targetId
          ? { ...p, messages: [...p.messages, userMsg], isReplying: true }
          : p
      )
    );

    try {
      const res = await askAssistant(question, targetAnalysis);
      setSessionPhotos((prev) =>
        prev.map((p) =>
          p.id === targetId
            ? {
                ...p,
                isReplying: false,
                messages: [
                  ...p.messages,
                  { id: `a-${Date.now()}`, role: 'assistant', text: res.answer },
                ],
              }
            : p
        )
      );
    } catch {
      setSessionPhotos((prev) =>
        prev.map((p) => (p.id === targetId ? { ...p, isReplying: false } : p))
      );
    }
  };

  const switchDarkroomStage = (nextStage) => {
    setDarkroomStage(nextStage);
    setDarkroomAssistantOpen(false);
    const nextPath = nextStage === 'analyzer' ? '/analyzer' : '/restore';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextStage);
  };

  const toggleDarkroomAssistant = () => {
    setDarkroomAssistantOpen((open) => {
      const nextOpen = !open;
      const nextPath = nextOpen
        ? '/assistant'
        : darkroomStage === 'analyzer'
        ? '/analyzer'
        : '/restore';
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
      setRoute(nextOpen ? 'assistant' : darkroomStage);
      return nextOpen;
    });
  };

  const navigateTo = (nextRoute, scrollTargetId = null) => {
    if (transitioningRef.current) return;
    if (nextRoute === 'restore' || nextRoute === 'analyzer') {
      setDarkroomStage(nextRoute);
      setDarkroomAssistantOpen(false);
    } else if (nextRoute === 'assistant') {
      setDarkroomAssistantOpen(true);
    }
    const nextPath =
      nextRoute === 'restore'
        ? '/restore'
        : nextRoute === 'analyzer'
        ? '/analyzer'
        : nextRoute === 'assistant'
        ? '/assistant'
        : '/';
    if (nextRoute === route && window.location.pathname === nextPath) {
      if (scrollTargetId) {
        document.getElementById(scrollTargetId)?.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
      return;
    }
    pendingScrollTargetRef.current = scrollTargetId;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextRoute);
  };

  const handleRouteRevealed = (nextRoute) => {
    const targetId = pendingScrollTargetRef.current;
    pendingScrollTargetRef.current = null;
    if (nextRoute !== 'home') {
      setAssistantOpen(false);
      window.scrollTo(0, 0);
      return;
    }
    window.requestAnimationFrame(() => {
      if (targetId) {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'auto', block: 'start' });
        } else {
          window.scrollTo(0, 0);
        }
      } else {
        window.scrollTo(0, 0);
      }
    });
  };

  const scrollToReportInstant = () => {
    const el = document.getElementById('focus-report');
    if (el) el.scrollIntoView({ behavior: 'auto', block: 'start' });
  };

  const scrollToAnalyzer = () => {
    scrollToReportInstant();
  };

  const inDarkroom = route !== 'home';

  const homePageTree = (
    <div className="relative min-h-screen overflow-x-clip bg-[#0A0A0A] text-white">
      <LensLine src="/logo.png" />
      <BackgroundCanvas />
      <Sparkles />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar
          onReportClick={scrollToReportInstant}
          onAssistantClick={() => setAssistantOpen(true)}
          onSignInClick={() => navigateTo('restore')}
        />

        {notice && (
          <div className="fixed left-1/2 top-20 z-40 -translate-x-1/2 px-4 text-center">
            <p className="inline-block rounded-full border border-white/10 bg-[#141418]/95 px-4 py-1.5 text-xs text-zinc-300 backdrop-blur-md shadow-lg">
              {notice}
            </p>
          </div>
        )}

        <main className="flex-1">
          <Hero
            onRestoreClick={() => navigateTo('restore')}
            onWatchDemoClick={scrollToAnalyzer}
            onSelectSample={handleSelectSample}
          />

          <Polaroids items={POLAROID_STORIES.slice(0, 4)} />

          <FocusReport
            activeImageSrc={uploadedPhoto?.url || activeSample.image}
            activeImageName={uploadedPhoto?.name || activeSample.title}
            uploadError={uploadError}
            onFileSelected={handleFileSelected}
            onClearUpload={handleClearUpload}
            isCustomUpload={Boolean(uploadedPhoto)}
            mode={mode}
            onModeChange={setMode}
            blurLength={blurLength}
            onBlurLengthChange={setBlurLength}
            blurAngle={blurAngle}
            onBlurAngleChange={setBlurAngle}
            isProcessing={isProcessing}
            processResult={processResult}
            onRunProcess={handleRunProcess}
            analysis={analysis}
            isAnalyzing={isAnalyzing}
            analysisError={analysisError}
            fileInputRef={fileInputRef}
            modalOpen={reportModalOpen}
            onModalOpenChange={setReportModalOpen}
          />

          <Features />

          <LastShot onTry={() => setReportModalOpen(true)} />
        </main>

        <Footer />
      </div>

      <FloatingAssistant
        analysis={analysis}
        messages={messages}
        isReplying={isReplying}
        onSendMessage={handleSendMessage}
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
      />
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <FocusCursor />
      {showInitialPreloader && <Preloader />}
      <PageTransition
        routeKey={inDarkroom ? 'darkroom' : 'home'}
        transitioningRef={transitioningRef}
        onRouteRevealed={handleRouteRevealed}
      >
        {inDarkroom ? (
          <Darkroom
            activeStage={darkroomStage}
            assistantOpen={darkroomAssistantOpen}
            onSelectStage={switchDarkroomStage}
            onToggleAssistant={toggleDarkroomAssistant}
            onCloseAssistant={() => {
              setDarkroomAssistantOpen(false);
              const nextPath = darkroomStage === 'analyzer' ? '/analyzer' : '/restore';
              if (window.location.pathname !== nextPath) {
                window.history.pushState({}, '', nextPath);
              }
              setRoute(darkroomStage);
            }}
            onBackHome={() => navigateTo('home')}
            sessionPhotos={sessionPhotos}
            activePhoto={activeDarkroomPhoto}
            onSelectSessionPhoto={handleSelectSessionPhoto}
            onRemoveSessionPhoto={handleRemoveSessionPhoto}
            uploadError={uploadError}
            onFileSelected={handleFileSelected}
            onSelectSample={handleDarkroomSampleSelect}
            restoreMode={mode}
            onRestoreModeChange={setMode}
            blurAngle={blurAngle}
            onBlurAngleChange={setBlurAngle}
            blurLength={blurLength}
            onBlurLengthChange={setBlurLength}
            onRunProcess={handleRunProcess}
            onRetryAnalyze={(id) => {
              const found = sessionPhotos.find((p) => p.id === id);
              if (found?.file) runDarkroomAnalyze(id, found.file);
            }}
            onSendMessage={handleSendMessage}
            fileInputRef={fileInputRef}
          />
        ) : prefersReducedMotion ? (
          homePageTree
        ) : (
          <ReactLenis root options={{ lerp: 0.08 }}>
            {homePageTree}
          </ReactLenis>
        )}
      </PageTransition>
    </MotionConfig>
  );
}

export default function App() {
  return <AppContent />;
}
