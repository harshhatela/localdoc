import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider } from '@/store/appStore';
import { App } from '@/app/App';
import { TooltipProvider } from '@/components/ui/tooltip';
import { registerSW } from 'virtual:pwa-register';
import '@/styles/index.css';

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TooltipProvider>
      <AppProvider>
        <App />
      </AppProvider>
    </TooltipProvider>
  </StrictMode>,
);
