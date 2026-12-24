import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { BRAND } from './lib/brand';
import { getLang, L } from './lib/i18n';
import { startLive } from './lib/live';
import { applyTheme } from './lib/theme';
import { healStale, warm } from './lib/page';

healStale('hh:heal');
warm();
applyTheme();
startLive();
document.documentElement.lang = getLang();
document.title = `${BRAND} : ${L('devine les 1 025 Pokémon', 'guess all 1,025 Pokémon')}`;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
