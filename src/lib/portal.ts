/** Adresse du portail des jeux : voisin sur le même hébergement, ou son port de développement en local. */
export const portalUrl = () =>
  /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname) ? `http://${window.location.hostname}:5184/` : new URL('../la-borne/', window.location.href.split('#')[0]).href;
