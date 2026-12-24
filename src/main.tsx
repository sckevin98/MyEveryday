import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import deDE from '@astryxdesign/core/locales/de-DE.generated.js';
import { Theme } from '@astryxdesign/core/theme';
import './index.css';
import App from './App';
import { keepStorage } from './shared/backup';
import { useColorMode } from './shared/colorMode';
import { appTheme } from './shared/theme';

function Root() {
  const mode = useColorMode();
  return (
    // German locale: number inputs must accept a decimal comma.
    <InternationalizationProvider locale="de-DE" messages={{ 'de-DE': deDE }}>
      <Theme theme={appTheme} mode={mode}>
        {/* HashRouter: GitHub Pages has no SPA fallback, so deep links need the hash. */}
        <HashRouter>
          <App />
        </HashRouter>
      </Theme>
    </InternationalizationProvider>
  );
}

keepStorage();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
