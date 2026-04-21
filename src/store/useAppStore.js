import { create } from 'zustand';

export const useAppStore = create((set, get) => ({
  // Image state
  originalFile: null,
  originalUrl: null,
  processedUrl: null,
  history: [],
  historyIndex: -1,

  // UI state
  activeTool: 'upload',
  isProcessing: false,
  processingLabel: '',
  progress: 0,
  notification: null,

  // Blur region draw mode
  blurMode: false,

  // Settings
  openRouterKey: localStorage.getItem('orKey') || '',
  openRouterModel: localStorage.getItem('orModel') || 'meta-llama/llama-4-maverick:free',

  // Actions
  setOriginalFile: (file) => {
    const url = URL.createObjectURL(file);
    set({
      originalFile: file,
      originalUrl: url,
      processedUrl: url,
      history: [url],
      historyIndex: 0,
      activeTool: 'basic',
      blurMode: false,
    });
  },

  pushHistory: (url) => {
    const { history, historyIndex } = get();
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(url);
    set({ history: newHistory, historyIndex: newHistory.length - 1, processedUrl: url });
  },

  // Revert processedUrl to the original uploaded image
  resetToOriginal: () => {
    const { originalUrl, pushHistory } = get();
    if (originalUrl) pushHistory(originalUrl);
  },

  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      set({ historyIndex: newIndex, processedUrl: history[newIndex] });
    }
  },

  redo: () => {
    const { history, historyIndex } = get();
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      set({ historyIndex: newIndex, processedUrl: history[newIndex] });
    }
  },

  setActiveTool: (tool) => set({ activeTool: tool, blurMode: false }),

  startProcessing: (label = 'Processing...') =>
    set({ isProcessing: true, processingLabel: label, progress: 0 }),

  setProgress: (progress) => set({ progress }),

  stopProcessing: () =>
    set({ isProcessing: false, processingLabel: '', progress: 0 }),

  showNotification: (type, message) => {
    set({ notification: { type, message } });
    setTimeout(() => set({ notification: null }), 3500);
  },

  setBlurMode: (val) => set({ blurMode: val }),

  setOpenRouterKey: (key) => {
    localStorage.setItem('orKey', key);
    set({ openRouterKey: key });
  },

  setOpenRouterModel: (model) => {
    localStorage.setItem('orModel', model);
    set({ openRouterModel: model });
  },
}));
