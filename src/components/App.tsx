import { useState } from 'react';
import { ja } from '../i18n/ja';

type Tab = 'left' | 'center' | 'right';

export function App() {
  const [tab, setTab] = useState<Tab>('center');
  return (
    <div className="app">
      <header className="app-header">
        <h1>{ja.title}</h1>
        <span className="subtitle">{ja.subtitle}</span>
      </header>
      <main className="columns" data-tab={tab}>
        <section className="col col-left" aria-label={ja.panels.resources}>
          <h2>{ja.panels.resources}</h2>
        </section>
        <section className="col col-center" aria-label={ja.panels.training}>
          <h2>{ja.panels.training}</h2>
        </section>
        <section className="col col-right" aria-label={ja.panels.news}>
          <h2>{ja.panels.news}</h2>
        </section>
      </main>
      <nav className="mobile-tabs" aria-label="tabs">
        {(['left', 'center', 'right'] as const).map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t === 'left'
              ? ja.panels.resources
              : t === 'center'
                ? ja.panels.training
                : ja.panels.news}
          </button>
        ))}
      </nav>
    </div>
  );
}
