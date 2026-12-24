import { Component, type ReactNode } from 'react';
import { L } from '../lib/i18n';

/** Évite l'écran vide si une page plante : message et retour à l'accueil. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="hh-panel mx-auto mt-16 max-w-md p-6 text-center" role="alert" data-testid="error-boundary">
        <p className="font-display text-lg text-ko">{L('Une erreur est survenue', 'Something went wrong')}</p>
        <p className="mt-2 text-sm text-ink-2">{L('Cette page n’a pas pu s’afficher. Tes progrès sont conservés.', 'This page could not be displayed. Your progress is safe.')}</p>
        <a
          href="#/"
          className="hh-btn mt-4"
          onClick={() => {
            this.setState({ failed: false });
          }}
        >
          {L('Retour à l’accueil', 'Back to home')}
        </a>
      </div>
    );
  }
}
