import { ja } from '../i18n/ja';

const PLAY_URL = '/play/';

export function Landing() {
  const t = ja.landing;
  return (
    <main className="lp">
      <section className="lp-section lp-hero">
        <div className="lp-hero-icon" aria-hidden="true">
          🤖
        </div>
        <h1>{ja.title}</h1>
        <p className="lp-sub">{ja.subtitle}</p>
        <p>{t.heroLead}</p>
        <a className="lp-cta" href={PLAY_URL}>
          {t.play}
        </a>
      </section>
      <section className="lp-section" aria-labelledby="lp-features">
        <h2 id="lp-features">{t.featuresTitle}</h2>
        <ul className="lp-grid">
          {t.features.map((f) => (
            <li className="lp-card" key={f.title}>
              <h3>
                <span aria-hidden="true">{f.icon} </span>
                {f.title}
              </h3>
              <p>{f.body}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="lp-section" aria-labelledby="lp-screen">
        <h2 id="lp-screen">{t.screenTitle}</h2>
        <div className="lp-card" role="img" aria-label={t.screenTitle}>
          {t.screenBenchmarks.map((b) => (
            <div key={b.name}>
              <b>{b.name}</b>
              <div className="lp-bar">
                <i style={{ width: `${b.percent}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="lp-section lp-final">
        <h2>{t.finalTitle}</h2>
        <a className="lp-cta" href={PLAY_URL}>
          {t.finalPlay}
        </a>
      </section>
      <footer className="lp-footer">{t.parodyNote}</footer>
    </main>
  );
}
