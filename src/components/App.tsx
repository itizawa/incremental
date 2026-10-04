import { useEffect, useState } from 'react';
import { audio } from '../audio/audio';
import { collectData, startRun } from '../game/actions';
import { workOnContract } from '../game/contracts';
import { canPrestige } from '../game/prestige';
import { allScores, averageCoreScore } from '../game/scores';
import type { GameState } from '../game/types';
import type { BgmId } from '../data/sounds';
import { ja } from '../i18n/ja';
import { useDerived, useFormat } from '../store/derived';
import { formatNumber } from '../utils/format';
import { startGame, useGameStore, type DialogId } from '../store/gameStore';
import { BenchmarkList } from './BenchmarkList';
import { ContractPanel } from './ContractPanel';
import { EventDialog } from './dialogs/EventDialog';
import { AchievementsDialog, EndingDialog, HelpDialog, StatsDialog } from './dialogs/InfoDialogs';
import { OfflineDialog } from './dialogs/OfflineDialog';
import { PrestigeDialog } from './dialogs/PrestigeDialog';
import { RankingDialog } from './dialogs/RankingDialog';
import { SettingsDialog } from './dialogs/SettingsDialog';
import { PrestigeCelebration } from './PrestigeCelebration';
import { NewsPanel } from './NewsPanel';
import { ResourcePanel } from './ResourcePanel';
import { Toasts } from './Toasts';
import { TrainingPanel } from './TrainingPanel';
import { TutorialHint } from './TutorialHint';
import { isFeatureVisible } from '../game/tutorial';
import { useSoundEffects } from './useSoundEffects';

type Tab = 'left' | 'center' | 'right';

/** BGM は進行度で切り替える */
function bgmFor(game: GameState): BgmId {
  if (game.persistent.firstAgi) return 'agi';
  return averageCoreScore(allScores(game)) >= 60 ? 'late' : 'normal';
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
}

function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      const store = useGameStore.getState();
      const modalOpen = store.dialog !== null || store.game.pendingEvent !== null;
      if (modalOpen && e.key !== '?') return;
      const k = e.key.toLowerCase();
      if (k === 'c' || (k === ' ' && (e.target as HTMLElement)?.tagName !== 'BUTTON')) {
        e.preventDefault();
        store.act(collectData);
      } else if (k === 't') store.act(startRun);
      else if (k === 'w') store.act(workOnContract);
      else if (k === 'p') store.openDialog('prestige');
      else if (k === 's') store.openDialog('settings');
      else if (k === '?') store.openDialog('help');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

function useTheme() {
  const theme = useGameStore((s) => s.settings.theme);
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
  }, [theme]);
}

function useAudioSettings() {
  const audioSettings = useGameStore((s) => s.settings.audio);
  useEffect(() => {
    audio.configure(audioSettings);
    if (!audioSettings.muted) audio.unlock();
  }, [audioSettings]);
  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);
}

function Dialogs() {
  const dialog = useGameStore((s) => s.dialog);
  return (
    <>
      {dialog === 'settings' && <SettingsDialog />}
      {dialog === 'stats' && <StatsDialog />}
      {dialog === 'achievements' && <AchievementsDialog />}
      {dialog === 'help' && <HelpDialog />}
      {dialog === 'prestige' && <PrestigeDialog />}
      {dialog === 'ranking' && <RankingDialog />}
      <OfflineDialog />
      <EventDialog />
      <EndingDialog />
    </>
  );
}

/** モバイルでは中央タブでも資源が見えるように要約を出す */
function MobileResources() {
  const { game } = useDerived();
  const fmt = useFormat();
  return (
    <div className="mobile-resources" aria-hidden="true">
      <span>💾{formatNumber(game.resources.data, fmt)}</span>
      {isFeatureVisible(game, 'compute') && (
        <span>⚡{formatNumber(game.resources.compute, fmt)}</span>
      )}
      {isFeatureVisible(game, 'funds') && <span>💰{formatNumber(game.resources.funds, fmt)}</span>}
    </div>
  );
}

function Header() {
  const { game, scores } = useDerived();
  const openDialog = useGameStore((s) => s.openDialog);
  const prestigeReady = canPrestige(scores);
  const muted = useGameStore((s) => s.settings.audio.muted);
  const setSettings = useGameStore((s) => s.setSettings);
  const audioSettings = useGameStore((s) => s.settings.audio);
  const menus = isFeatureVisible(game, 'menus');
  // 世代交代は解放されるまで出さない(2世代目以降は常に表示)
  const showPrestige = game.unlocks.includes('prestige') || game.persistent.generation > 1;
  const buttons: [DialogId, string, string][] = [
    ...(menus
      ? ([
          ['stats', '📊', ja.header.stats],
          ['achievements', '🏅', ja.header.achievements],
          ['ranking', '🏆', ja.header.ranking],
        ] as [DialogId, string, string][])
      : []),
    ['settings', '⚙️', ja.header.settings],
    ['help', '❓', ja.header.help],
  ];
  return (
    <header className="app-header">
      <div className="title">
        <h1>{ja.title}</h1>
        <span className="subtitle">{ja.subtitle}</span>
      </div>
      <div className="header-status">
        <span className="pill">{ja.header.generation(game.persistent.generation)}</span>
        {game.persistent.firstAgi && <span className="pill agi">🤖 {ja.header.agiReached}</span>}
        {showPrestige && (
          <button
            className={`pill-button${prestigeReady ? ' ready' : ''}`}
            onClick={() => openDialog('prestige')}
          >
            🌅 {ja.header.prestige}
          </button>
        )}
      </div>
      <MobileResources />
      <nav className="header-buttons" aria-label="menu">
        <button
          className="icon-button"
          aria-pressed={!muted}
          aria-label={ja.settings.mute}
          title={ja.settings.mute}
          onClick={() => setSettings({ audio: { ...audioSettings, muted: !muted } })}
        >
          {muted ? '🔇' : '🔊'}
        </button>
        {buttons.map(([id, icon, label]) => (
          <button
            key={id}
            className="icon-button"
            onClick={() => openDialog(id)}
            aria-label={label}
            title={label}
          >
            <span aria-hidden="true">{icon}</span>
            <span className="button-label">{label}</span>
          </button>
        ))}
      </nav>
    </header>
  );
}

function CenterBenchmarks() {
  const visible = useGameStore((s) => isFeatureVisible(s.game, 'benchmarks'));
  return visible ? <BenchmarkList /> : null;
}

export function App() {
  const [tab, setTab] = useState<Tab>('center');
  useEffect(() => startGame(), []);
  useKeyboardShortcuts();
  useTheme();
  useAudioSettings();
  useSoundEffects();

  const bgm = useGameStore((s) => bgmFor(s.game));
  useEffect(() => audio.setBgm(bgm), [bgm]);

  const tabs: [Tab, string][] = [
    ['left', ja.panels.resources],
    ['center', ja.panels.training],
    ['right', ja.panels.news],
  ];

  return (
    <div className="app">
      <Header />
      <main className="columns" data-tab={tab}>
        <section className="col col-left" aria-label={ja.panels.resources}>
          <ResourcePanel />
        </section>
        <section className="col col-center" aria-label={ja.panels.training}>
          <TutorialHint />
          <TrainingPanel />
          <ContractPanel />
          <CenterBenchmarks />
        </section>
        <section className="col col-right" aria-label={ja.panels.news}>
          <NewsPanel />
        </section>
      </main>
      <nav className="mobile-tabs" aria-label="tabs">
        {tabs.map(([t, label]) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {label}
          </button>
        ))}
      </nav>
      <Toasts />
      <Dialogs />
      <PrestigeCelebration />
    </div>
  );
}
