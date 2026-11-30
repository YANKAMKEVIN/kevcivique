import '@fontsource/fraunces/latin-600.css';
import '@fontsource/fraunces/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './site.css';

// Une seule question de la FAQ ouverte à la fois : plus lisible sur mobile.
document.querySelectorAll<HTMLDetailsElement>('#faq details').forEach((d, _, tous) => {
  d.addEventListener('toggle', () => { if (d.open) tous.forEach((x) => { if (x !== d) x.open = false; }); });
});
