import { createContext, useContext } from 'react';

export const FeedbackCaptureContext = createContext({
  enabled: false,
  currentView: 'general',
  captureTarget: () => {},
});

export const useFeedbackCapture = () => useContext(FeedbackCaptureContext);

export const buildFeedbackTarget = ({
  id,
  kind = 'element',
  label,
  screen,
  source = 'developer-long-press',
} = {}) => ({
  id: id || `${kind}:${label || 'unknown'}`,
  kind,
  label: String(label || id || kind || 'Element').trim(),
  screen: screen || 'general',
  source,
  capturedAt: Date.now(),
});
