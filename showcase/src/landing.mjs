import {skinPicker} from './skin-picker.mjs';
const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

const arrow = '<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h10m-4-4 4 4-4 4"/></svg>';

const templates = [
  ['bank', 'elegant', 'light', 'Private bank', 'Balance, cards, transfers, payments'],
  ['landing', 'fintech', 'light', 'Front page', 'Headline, stickers, plans, questions'],
  ['chat', 'future', 'dark', 'Chat', 'Talks, tool steps, approval, code'],
  ['console', 'hud', 'dark', 'Console', 'Cards to choose from, figures, loading'],
  ['widgets', 'nitro', 'dark', 'Widgets', 'A board of small cards, each in its colour'],
  ['settings', 'vintage-cinema', 'light', 'Settings', 'Tabs, fields, errors, switches'],
  ['login', 'fintech', 'dark', 'Sign-in', 'One column, one code'],
];

const features = [
  ['01', 'Forms & controls', 'Type, select and search in native controls.', 'combobox'],
  ['02', 'Dialogs & menus', 'Compose focused interactions with accessible primitives.', 'dialog'],
  ['03', 'Tables & charts', 'Show live values, sort rows and explore data.', 'ranked-table'],
];

export function landing(f) {
  const title = escapeHTML(f.title);
  const pkg = escapeHTML(f.entry);
  return `<div class="kit-landing">
    <section class="kl-hero" aria-labelledby="kl-title">
      <div class="kl-copy">
        <p class="kl-eyebrow"><span aria-hidden="true">⌘</span> NATIVE UI COMPONENTS</p>
        <h1 id="kl-title">${title} Kit<span>.</span></h1>
        <p class="kl-lede">Build dashboards, forms and chat in ${title}. The same components and visual language are available in Solid, Angular and React.</p>
        <div class="kl-actions">
          <a class="kl-primary" href="/components/">Browse components ${arrow}</a>
          <a class="kl-secondary" href="/installation/">Get started</a>
        </div>
        <div class="kl-tools"><p class="kl-package"><span aria-hidden="true">$</span> <code>${pkg}</code></p>${skinPicker()}</div>
      </div>
      <section class="kl-window" aria-label="Dashboard preview">
        <header class="kl-windowbar"><span class="kl-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>UI WORKBENCH</span><span class="kl-window-tag">DEMO</span></header>
        <div class="kl-demo">
          <div class="kl-live-row"><span><i aria-hidden="true"></i> DASHBOARD SAMPLE</span><span>7 DAYS</span></div>
          <div class="kl-balance">
            <div><h2>Portfolio balance</h2><p>$28,570<span>.00</span></p></div>
            <span class="kl-gain">+3.1%</span>
          </div>
          <svg class="kl-graph" viewBox="0 0 480 125" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="kl-area" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="currentColor" stop-opacity=".2"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
            <path class="kl-grid" d="M0 24h480M0 55h480M0 86h480M0 117h480" fill="none" vector-effect="non-scaling-stroke"/>
            <path d="M0 112 32 102 56 105 85 91 113 95 137 74 164 83 192 74 216 85 244 60 270 59 294 43 314 58 340 51 366 32 390 40 410 27 435 33 459 17 480 10V125H0Z" fill="url(#kl-area)"/>
            <path d="M0 112 32 102 56 105 85 91 113 95 137 74 164 83 192 74 216 85 244 60 270 59 294 43 314 58 340 51 366 32 390 40 410 27 435 33 459 17 480 10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          </svg>
          <div class="kl-days" aria-hidden="true"><span>MON</span><span>WED</span><span>FRI</span><span>SUN</span></div>
        </div>
        <details class="kl-native" data-landing-demo>
          <summary>Try the interactive chart <span aria-hidden="true">+</span></summary>
          <div class="kl-native-body">
            <div class="specimen" data-preview data-name="LineChart" aria-busy="true"><noscript><a href="/components/line-chart/">Read the Line Chart documentation</a></noscript></div>
            <code data-usage-code hidden></code>
            <a class="kl-chart-link" href="/components/line-chart/">Line Chart documentation ${arrow}</a>
          </div>
        </details>
      </section>
    </section>
    <section class="kl-feature-section" aria-labelledby="kl-features">
      <div class="kl-section-head"><div><p class="kl-eyebrow">QUICK TOUR</p><h2 id="kl-features">See it in action.</h2></div><a href="/components/">Full catalog ${arrow}</a></div>
      <div class="kl-features">${features.map(([index, label, description, slug]) => `<a href="/components/${slug}/"><span class="kl-feature-index">${index} ${arrow}</span><strong>${label}</strong><span class="kl-feature-description">${description}</span></a>`).join('')}</div>
    </section>
    <section class="kl-feature-section" aria-labelledby="kl-templates">
      <div class="kl-section-head"><div><p class="kl-eyebrow">TEMPLATES</p><h2 id="kl-templates">Whole pages, any style.</h2></div></div>
      <div class="kl-templates">${templates.map(([page, skin, theme, label, description]) => `<a href="/templates/?page=${page}&amp;skin=${skin}&amp;theme=${theme}"><img src="/assets/shots/${page}.webp" width="680" height="450" loading="lazy" alt=""><strong>${label}</strong><span>${description}</span></a>`).join('')}</div>
      ${f.title === 'Solid' ? '' : '<p class="kl-lede">The templates are written in Solid. Every component in them has the same name and look here.</p>'}
    </section>
  </div>`;
}
