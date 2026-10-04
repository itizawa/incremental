import { ja } from '../i18n/ja';
import { useGameStore } from '../store/gameStore';

export function NewsPanel() {
  const news = useGameStore((s) => s.game.news);
  const log = useGameStore((s) => s.game.log);
  return (
    <>
      <h2 className="visually-hidden">{ja.panels.news}</h2>
      <section aria-labelledby="news-heading">
        <h3 id="news-heading">📰 {ja.sections.news}</h3>
        <div className="ticker" aria-live="polite">
          <p key={news?.time} className="ticker-text">
            {news?.text ?? ja.news.fallback}
          </p>
        </div>
      </section>
      <section aria-labelledby="log-heading">
        <h3 id="log-heading">{ja.sections.log}</h3>
        <ol className="log">
          {log.map((e) => (
            <li key={e.id} className={`log-${e.kind}`}>
              {e.text}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
