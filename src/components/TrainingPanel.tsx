import { benchmarkById } from '../data/benchmarks';
import { modelSizeById, modelSizes, recipeById, recipes } from '../data/training';
import { collectData, selectModel, selectRecipe, setAutomation, startRun } from '../game/actions';
import { clickAmount } from '../game/economy';
import { isAutomationActive } from '../game/modifiers';
import { averageCoreScore } from '../game/scores';
import {
  canAffordRun,
  failChance,
  isModelUnlocked,
  isRecipeAvailable,
  runCost,
} from '../game/training';
import type { AutomationFlag, BenchmarkId } from '../game/types';
import { ja } from '../i18n/ja';
import { useDerived, useFormat } from '../store/derived';
import { useGameStore } from '../store/gameStore';
import { formatNumber } from '../utils/format';
import { ModelAvatar } from './ModelAvatar';
import { playSe } from '../audio/audio';
import { isFeatureVisible } from '../game/tutorial';

const TOGGLEABLE: AutomationFlag[] = ['autoRun', 'autoModel', 'autoRecipe', 'autoBuy'];

export function TrainingPanel() {
  const { game, mods, scores, rates } = useDerived();
  const fmt = useFormat();
  const act = useGameStore((s) => s.act);
  const cost = runCost(game, game.selectedModel, mods);
  const affordable = canAffordRun(game, game.selectedModel, mods);
  const run = game.run;
  const runModel = run ? modelSizeById[run.modelSize] : null;
  const progress = run ? run.elapsed / run.duration : 0;
  const remaining = run ? (run.duration - run.elapsed) / mods.runSpeedMult : 0;
  const autoRun = isAutomationActive(game, mods, 'autoRun');
  const ownedToggles = TOGGLEABLE.filter((f) => mods.owned.has(f));
  const showTraining = isFeatureVisible(game, 'training');
  const showRecipe = isFeatureVisible(game, 'recipe');
  const unlockedModels = modelSizes.filter((m) => isModelUnlocked(game, m));

  return (
    <section className="training" aria-labelledby={showTraining ? 'training-heading' : undefined}>
      <div className="training-top">
        <ModelAvatar score={averageCoreScore(scores)} training={!!run} />
        <div className="collect">
          <button
            className="collect-button"
            onClick={() => {
              act(collectData);
              playSe('click');
            }}
            title={ja.actions.collectHint}
          >
            💾 {ja.actions.collect}
            <small>+{formatNumber(clickAmount(mods, rates), fmt)}</small>
          </button>
        </div>
      </div>

      {showTraining && (
        <>
          <h3 id="training-heading">{ja.sections.training}</h3>
          <div className="training-controls">
            {unlockedModels.length > 1 && (
              <label>
                {ja.training.model}
                <select
                  value={game.selectedModel}
                  onChange={(e) => act((s) => selectModel(s, e.target.value))}
                >
                  {unlockedModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}({m.params})
                    </option>
                  ))}
                </select>
              </label>
            )}
            {showRecipe && (
              <label>
                {ja.training.recipe}
                <select
                  value={game.selectedRecipe}
                  onChange={(e) => act((s) => selectRecipe(s, e.target.value))}
                >
                  {recipes
                    .filter((r) => isRecipeAvailable(r.id, mods))
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
          </div>
          {showRecipe && (
            <p className="muted small">{recipeById[game.selectedRecipe]?.description}</p>
          )}
          <p className="small">
            {ja.training.cost}: 💾{formatNumber(cost.data, fmt)} ⚡{formatNumber(cost.compute, fmt)}{' '}
            ・ {ja.training.duration}{' '}
            {ja.training.seconds(modelSizeById[game.selectedModel].duration / mods.runSpeedMult)} ・{' '}
            {ja.training.failChance} {(failChance(mods) * 100).toFixed(0)}%
          </p>
          <button
            className="primary start-run"
            disabled={!!run || !affordable}
            onClick={() => {
              act(startRun);
              playSe('click');
            }}
          >
            {run ? ja.actions.running : ja.actions.startRun}
          </button>

          <div
            className="progress"
            role="progressbar"
            aria-label={ja.sections.training}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <div className="progress-fill" style={{ width: `${progress * 100}%` }} />
            <span className="progress-label">
              {run && runModel
                ? `${runModel.name} / ${recipeById[run.recipe].name} ・ ${ja.training.seconds(remaining)}`
                : autoRun
                  ? ja.training.autoWaiting
                  : ''}
            </span>
          </div>

          {game.lastRun ? (
            <div className="last-run" aria-live="polite">
              <strong>{ja.training.lastRun}:</strong>{' '}
              {game.lastRun.success ? `✅ ${ja.training.success}` : `💥 ${ja.training.failed}`}
              <ul className="gains">
                {(Object.entries(game.lastRun.scoreGains) as [BenchmarkId, number][])
                  .filter(([, v]) => v > 0.005)
                  .map(([id, v]) => (
                    <li key={id}>
                      {benchmarkById[id].icon} +{v.toFixed(2)}
                    </li>
                  ))}
              </ul>
            </div>
          ) : (
            <p className="muted small">{ja.training.noRunYet}</p>
          )}

          {ownedToggles.length > 0 && (
            <fieldset className="automation">
              <legend>{ja.sections.automation}</legend>
              {ownedToggles.map((f) => (
                <label key={f} className="toggle">
                  <input
                    type="checkbox"
                    checked={!game.disabledAutomation[f]}
                    onChange={(e) => act((s) => setAutomation(s, f, e.target.checked))}
                  />
                  {ja.automation[f]}
                </label>
              ))}
            </fieldset>
          )}
        </>
      )}
    </section>
  );
}
