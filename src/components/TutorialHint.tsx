import { tutorialSteps } from '../data/tutorial';
import { currentTutorialStep, skipTutorial } from '../game/tutorial';
import { ja } from '../i18n/ja';
import { useGameStore } from '../store/gameStore';

/** 次にやることを1つずつ案内する */
export function TutorialHint() {
  const step = useGameStore((s) => currentTutorialStep(s.game));
  const act = useGameStore((s) => s.act);
  if (!step) return null;
  const index = tutorialSteps.indexOf(step) + 1;
  return (
    <aside className="tutorial" aria-labelledby="tutorial-heading">
      <div className="tutorial-head">
        <h3 id="tutorial-heading">
          📖 {ja.tutorial.title}{' '}
          <small className="muted">{ja.tutorial.progress(index, tutorialSteps.length)}</small>
        </h3>
        <button
          className="link-button small"
          onClick={() => act(skipTutorial)}
          title={ja.tutorial.skipHint}
        >
          {ja.tutorial.skip}
        </button>
      </div>
      <p aria-live="polite">{step.hint}</p>
    </aside>
  );
}
