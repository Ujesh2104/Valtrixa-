import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { ReactLenis } from 'lenis/react';
import 'lenis/dist/lenis.css';
import { SMOOTH } from './lib/motion';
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
import NavLogo from './components/NavLogo';
import Polaroids from './components/Polaroids';
import Preloader from './components/Preloader';
import Sparkles from './components/Sparkles';
import {
  CAROUSEL_SAMPLES,
  addBlurImage,
  analyzeBlur,
  analyzePhoto,
  askAssistant,
  processBlurOperation,
  restoreImage,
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

function revokeIfBlobUrl(url) {
  if (typeof url === 'string' && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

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
  const lenisRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const [route, setRoute] = useState(() =>
    typeof window !== 'undefined' ? getRouteFromPath(window.location.pathname) : 'home'
  );
  const [showInitialPreloader] = useState(() =>
    typeof window !== 'undefined' ? getRouteFromPath(window.location.pathname) === 'home' : true
  );
  const isInitialRouteRef = useRef(true);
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
  const [processError, setProcessError] = useState('');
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
  const [assistantError, setAssistantError] = useState('');
  const [assistantIsDemo, setAssistantIsDemo] = useState(() => !import.meta.env.VITE_API_URL);
  const [darkroomMessages, setDarkroomMessages] = useState([]);
  const [darkroomIsReplying, setDarkroomIsReplying] = useState(false);
  const [darkroomChatError, setDarkroomChatError] = useState('');
  const [darkroomChatIsDemo, setDarkroomChatIsDemo] = useState(() => !import.meta.env.VITE_API_URL);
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
      revokeIfBlobUrl(uploadedPhoto?.url);
    };
  }, [uploadedPhoto]);

  useEffect(() => {
    return () => {
      revokeIfBlobUrl(processResult?.url);
    };
  }, [processResult]);

  useEffect(() => {
    return () => {
      sessionPhotosRef.current.forEach((item) => {
        if (item.isObjectUrl) revokeIfBlobUrl(item.url);
        revokeIfBlobUrl(item.processedUrl);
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
      revokeIfBlobUrl(uploadedPhoto?.url);
      revokeIfBlobUrl(processResult?.url);
      setUploadedPhoto({ url, file, name: file.name, size: file.size });
      setProcessResult(null);
      setProcessError('');

      try {
        setIsAnalyzing(true);
        if (import.meta.env.VITE_API_URL) {
          const result = await analyzePhoto(file);
          setAnalysis(result);
          setAssistantIsDemo(Boolean(result.isDemo));
          setBlurLength(result.lengthPx || 16);
          setBlurAngle(result.angle || 0);
          setMessages((prev) => [
            ...prev,
            {
              id: `analysis-${Date.now()}`,
              role: 'assistant',
              text:
                result.status === 'sharp'
                  ? `Analyzed "${file.name}": Photo is already sharp (${result.score}/100).`
                  : `Analyzed "${file.name}": ${result.score}/100 ${result.blurType} blur, ~${result.lengthPx}px along ${result.angle}°.`,
            },
          ]);
        } else {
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
        }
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
    if (target?.isObjectUrl) revokeIfBlobUrl(target.url);
    revokeIfBlobUrl(target?.processedUrl);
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
    revokeIfBlobUrl(uploadedPhoto?.url);
    revokeIfBlobUrl(processResult?.url);
    setUploadedPhoto(null);
    setUploadError('');
    setAnalysisError('');
    setProcessError('');
    setProcessResult(null);
    setBlurLength(activeSample.motionLengthPx);
    setBlurAngle(activeSample.motionAngle);
    setAnalysis(buildInitialAnalysis(activeSample));
  };

  const resolveHomeFile = async () => {
    if (uploadedPhoto?.file) return uploadedPhoto.file;
    const res = await fetch(activeSample.image);
    const blob = await res.blob();
    return new File([blob], `${activeSample.id}.jpg`, {
      type: blob.type || 'image/jpeg',
    });
  };

  const handleRunProcess = async () => {
    if (route === 'home') {
      if (isProcessing) return;
      try {
        setProcessError('');
        setIsProcessing(true);
        if (import.meta.env.VITE_API_URL) {
          const targetFile = await resolveHomeFile();
          const result =
            mode === 'add-blur'
              ? await addBlurImage(targetFile, blurAngle, blurLength)
              : await restoreImage(targetFile, { length: blurLength, angle: blurAngle });
          revokeIfBlobUrl(processResult?.url);
          setProcessResult(result);
        } else {
          const result = await processBlurOperation({
            mode,
            length: blurLength,
            angle: blurAngle,
          });
          setProcessResult(result);
        }
      } catch (err) {
        setProcessError(err?.message || 'Could not process image.');
      } finally {
        setIsProcessing(false);
      }
      return;
    }

    if (!activeDarkroomPhoto?.url || activeDarkroomPhoto.isProcessing) return;
    const targetId = activeDarkroomPhoto.id;
    const targetUrl = activeDarkroomPhoto.url;
    const prevProcessedUrl = activeDarkroomPhoto.processedUrl;

    setSessionPhotos((prev) =>
      prev.map((p) =>
        p.id === targetId
          ? { ...p, isProcessing: true, processError: '' }
          : p
      )
    );

    try {
      let result;
      let processedUrl = '';

      if (import.meta.env.VITE_API_URL && activeDarkroomPhoto.file) {
        result =
          mode === 'add-blur'
            ? await addBlurImage(activeDarkroomPhoto.file, blurAngle, blurLength)
            : await restoreImage(activeDarkroomPhoto.file, {
                length: blurLength,
                angle: blurAngle,
              });
        processedUrl = result.url || '';
      } else {
        result = await processBlurOperation({
          mode,
          length: blurLength,
          angle: blurAngle,
        });
        processedUrl =
          mode === 'add-blur'
            ? await renderDirectionalBlurDataUrl(targetUrl, blurLength, blurAngle)
            : activeDarkroomPhoto.analysis?.restoredUrl
            ? await renderRestoredDataUrl(activeDarkroomPhoto.analysis.restoredUrl)
            : '';
      }

      if (prevProcessedUrl && prevProcessedUrl !== processedUrl) {
        revokeIfBlobUrl(prevProcessedUrl);
      }

      setSessionPhotos((prev) =>
        prev.map((p) =>
          p.id === targetId
            ? { ...p, isProcessing: false, processError: '', processResult: result, processedUrl }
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
      const priorHistory = messages.filter((m) => m.id !== 'welcome').slice(-10);
      const userMsg = { id: `u-${Date.now()}`, role: 'user', text: question };
      setAssistantError('');
      setMessages((prev) => [...prev, userMsg]);
      try {
        setIsReplying(true);
        const res = await askAssistant(question, analysis, {
          history: priorHistory,
          image: uploadedPhoto?.file || null,
        });
        setAssistantIsDemo(Boolean(res.isDemo));
        if (res.analysis) setAnalysis(res.analysis);
        setMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: 'assistant', text: res.reply ?? res.answer },
        ]);
      } catch (err) {
        setAssistantError(err?.message || 'Could not reach AI Assistant.');
      } finally {
        setIsReplying(false);
      }
      return;
    }

    if (!activeDarkroomPhoto) {
      const priorHistory = darkroomMessages.slice(-10);
      const userMsg = { id: `u-${Date.now()}`, role: 'user', text: question };
      setDarkroomChatError('');
      setDarkroomMessages((prev) => [...prev, userMsg]);
      try {
        setDarkroomIsReplying(true);
        const res = await askAssistant(question, null, { history: priorHistory });
        setDarkroomChatIsDemo(Boolean(res.isDemo));
        setDarkroomMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: 'assistant', text: res.reply ?? res.answer },
        ]);
      } catch (err) {
        setDarkroomChatError(err?.message || 'Could not reach AI Assistant.');
      } finally {
        setDarkroomIsReplying(false);
      }
      return;
    }

    const targetId = activeDarkroomPhoto.id;
    const targetAnalysis = activeDarkroomPhoto.analysis;
    const targetFile = activeDarkroomPhoto.file || null;
    const priorHistory = (activeDarkroomPhoto.messages || []).slice(-10);
    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: question };

    setSessionPhotos((prev) =>
      prev.map((p) =>
        p.id === targetId
          ? { ...p, messages: [...p.messages, userMsg], isReplying: true, chatError: '' }
          : p
      )
    );

    try {
      const res = await askAssistant(question, targetAnalysis, {
        history: priorHistory,
        image: targetFile,
      });
      setDarkroomChatIsDemo(Boolean(res.isDemo));
      setSessionPhotos((prev) =>
        prev.map((p) =>
          p.id === targetId
            ? {
                ...p,
                isReplying: false,
                chatError: '',
                messages: [
                  ...p.messages,
                  { id: `a-${Date.now()}`, role: 'assistant', text: res.reply ?? res.answer },
                ],
              }
            : p
        )
      );
    } catch (err) {
      const errorMsg = err?.message || 'Could not reach AI Assistant.';
      setSessionPhotos((prev) =>
        prev.map((p) =>
          p.id === targetId ? { ...p, isReplying: false, chatError: errorMsg } : p
        )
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

  const navigateTo = (nextRoute) => {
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
      return;
    }
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextRoute);
  };

  useEffect(() => {
    if (isInitialRouteRef.current) {
      isInitialRouteRef.current = false;
      return;
    }
    if (route !== 'home') {
      setAssistantOpen(false);
    }
  }, [route]);

  const scrollToTopInstant = () => {
    const lenis = lenisRef.current?.lenis;
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  };

  const handlePageExitComplete = () => {
    scrollToTopInstant();
    window.requestAnimationFrame(() => {
      lenisRef.current?.lenis?.scrollTo(0, { immediate: true });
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
          onNavigate={navigateTo}
          onSignInClick={() => navigateTo('restore')}
        />

        {notice && (
          <div className="fixed left-1/2 top-20 z-40 -translate-x-1/2 px-4 text-center">
            <p className="inline-block rounded-full border border-white/10 bg-[#141418] px-4 py-1.5 text-xs text-zinc-300 shadow-lg">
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
            processError={processError}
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
        error={assistantError}
        isDemo={assistantIsDemo}
        onSendMessage={handleSendMessage}
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
      />
    </div>
  );

  const pageContent = inDarkroom ? (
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
      assistantMessages={darkroomMessages}
      assistantIsReplying={darkroomIsReplying}
      assistantError={darkroomChatError}
      assistantIsDemo={darkroomChatIsDemo}
      fileInputRef={fileInputRef}
    />
  ) : prefersReducedMotion ? (
    homePageTree
  ) : (
    <ReactLenis ref={lenisRef} root options={{ lerp: 0.07 }}>
      {homePageTree}
    </ReactLenis>
  );

  return (
    <MotionConfig reducedMotion="user">
      <FocusCursor />
      {showInitialPreloader && <Preloader />}
      <NavLogo route={route} src="/logo.png" />
      <motion.div
        key={`route-line-${route}`}
        aria-hidden="true"
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: 1, opacity: 0 }}
        transition={{ duration: 1, ease: SMOOTH.ease }}
        className="pointer-events-none fixed top-0 left-0 z-[9000] h-[2px] w-full origin-left bg-gradient-to-r from-[#7C3AED] to-[#EC4899]"
      />
      <AnimatePresence mode="wait" onExitComplete={handlePageExitComplete}>
        <motion.div
          key={route}
          initial={{ opacity: 0, y: 32, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1, transitionEnd: { transform: 'none' } }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.7, ease: SMOOTH.ease }}
        >
          {pageContent}
        </motion.div>
      </AnimatePresence>
    </MotionConfig>
  );
}

export default function App() {
  return <AppContent />;
}
