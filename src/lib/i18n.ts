import { useEffect, useState } from 'react';

export type Lang = 'fr' | 'en';
const KEY = 'hh:lang';
let lang: Lang = (localStorage.getItem(KEY) as Lang) === 'en' ? 'en' : 'fr';
const listeners = new Set<(l: Lang) => void>();

export function getLang(): Lang {
  return lang;
}

export function setLang(l: Lang) {
  if (l === lang) return;
  lang = l;
  localStorage.setItem(KEY, l);
  document.documentElement.lang = l;
  listeners.forEach((fn) => fn(l));
  // Les textes sont évalués au chargement des modules : un rechargement applique la langue partout.
  window.location.reload();
}

export function onLangChange(fn: (l: Lang) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Texte bilingue : L('Bonjour', 'Hello'). L'application est remontée à chaque changement de langue. */
export function L(fr: string, en: string): string {
  return lang === 'en' ? en : fr;
}

export function locale(): string {
  return lang === 'en' ? 'en-US' : 'fr-FR';
}

export function useLang(): Lang {
  const [l, setL] = useState(lang);
  useEffect(() => onLangChange(setL), []);
  return l;
}

/** Deux-points et pourcentage : espace avant en français, rien en anglais. */
export const COLON = L(' : ', ': ');
export const PCT = L(' %', '%');
