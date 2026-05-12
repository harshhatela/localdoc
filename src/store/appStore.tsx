/**
 * Lightweight app state management via React context.
 * Avoids prop drilling for commonly shared state.
 */

import { createContext, useContext, useReducer, useCallback, type ReactNode } from 'react';
import type { AppView, AppSettings, DeviceCapabilities } from '@/shared/types';
import { DEFAULT_SETTINGS } from '@/shared/types';

// ---- State ----

interface AppState {
  view: AppView;
  sidebarOpen: boolean;
  activeConversationId: string | null;
  activeWorkspaceId: string;
  settings: AppSettings;
  capabilities: DeviceCapabilities | null;
  sdkReady: boolean;
  sdkError: string | null;
  online: boolean;
}

const initialState: AppState = {
  view: 'chat',
  sidebarOpen: true,
  activeConversationId: null,
  activeWorkspaceId: 'default',
  settings: DEFAULT_SETTINGS,
  capabilities: null,
  sdkReady: false,
  sdkError: null,
  online: navigator.onLine,
};

// ---- Actions ----

type AppAction =
  | { type: 'SET_VIEW'; view: AppView }
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'SET_SIDEBAR'; open: boolean }
  | { type: 'SET_CONVERSATION'; id: string | null }
  | { type: 'SET_WORKSPACE'; id: string }
  | { type: 'SET_SETTINGS'; settings: Partial<AppSettings> }
  | { type: 'SET_CAPABILITIES'; capabilities: DeviceCapabilities }
  | { type: 'SET_SDK_READY' }
  | { type: 'SET_SDK_ERROR'; error: string }
  | { type: 'SET_ONLINE'; online: boolean };

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_VIEW':
      return { ...state, view: action.view };
    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen };
    case 'SET_SIDEBAR':
      return { ...state, sidebarOpen: action.open };
    case 'SET_CONVERSATION':
      return { ...state, activeConversationId: action.id };
    case 'SET_WORKSPACE':
      return { ...state, activeWorkspaceId: action.id, activeConversationId: null };
    case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.settings } };
    case 'SET_CAPABILITIES':
      return { ...state, capabilities: action.capabilities };
    case 'SET_SDK_READY':
      return { ...state, sdkReady: true };
    case 'SET_SDK_ERROR':
      return { ...state, sdkError: action.error };
    case 'SET_ONLINE':
      return { ...state, online: action.online };
    default:
      return state;
  }
}

// ---- Context ----

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  setView: (view: AppView) => void;
  toggleSidebar: () => void;
  setConversation: (id: string | null) => void;
  setWorkspace: (id: string) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const setView = useCallback((view: AppView) => dispatch({ type: 'SET_VIEW', view }), []);
  const toggleSidebar = useCallback(() => dispatch({ type: 'TOGGLE_SIDEBAR' }), []);
  const setConversation = useCallback((id: string | null) => dispatch({ type: 'SET_CONVERSATION', id }), []);
  const setWorkspace = useCallback((id: string) => dispatch({ type: 'SET_WORKSPACE', id }), []);
  const updateSettings = useCallback((s: Partial<AppSettings>) => dispatch({ type: 'SET_SETTINGS', settings: s }), []);

  return (
    <AppContext.Provider value={{ state, dispatch, setView, toggleSidebar, setConversation, setWorkspace, updateSettings }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
