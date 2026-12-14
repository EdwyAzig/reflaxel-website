import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/site-fonts.css';
import './styles/tokens.css';
import './styles/globals.css';
import './styles/reflaxel.css';
import './styles/experience.css';
import './styles/marketing.css';
import './styles/marketing-playful.css';
import './styles/marketing-investment.css';
import './styles/websites.css';
import './styles/public-editorial.css';
import './styles/public-stories.css';
import './styles/legal.css';
import { initializeLanguage } from './i18n/core';

initializeLanguage();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
