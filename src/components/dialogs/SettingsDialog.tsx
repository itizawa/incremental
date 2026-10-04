import { useState } from 'react';
import { ja } from '../../i18n/ja';
import { useGameStore } from '../../store/gameStore';
import type { Theme } from '../../store/settings';
import type { NumberFormat } from '../../utils/format';
import { Modal } from '../Modal';

export function SettingsDialog() {
  const settings = useGameStore((s) => s.settings);
  const setSettings = useGameStore((s) => s.setSettings);
  const openDialog = useGameStore((s) => s.openDialog);
  const save = useGameStore((s) => s.save);
  const exportString = useGameStore((s) => s.exportString);
  const importString = useGameStore((s) => s.importString);
  const resetAll = useGameStore((s) => s.resetAll);
  const recovered = useGameStore((s) => s.recovered);
  const [exported, setExported] = useState('');
  const [importText, setImportText] = useState('');
  const [message, setMessage] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const close = () => openDialog(null);

  return (
    <Modal title={`⚙️ ${ja.settings.title}`} onClose={close}>
      {recovered && <p className="notice">{ja.settings.recovered}</p>}
      <fieldset>
        <legend>{ja.settings.numberFormat}</legend>
        {(['short', 'scientific'] as NumberFormat[]).map((f) => (
          <label key={f} className="radio">
            <input
              type="radio"
              name="numberFormat"
              checked={settings.numberFormat === f}
              onChange={() => setSettings({ numberFormat: f })}
            />
            {ja.settings[f]}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>{ja.settings.theme}</legend>
        {(
          [
            ['system', ja.settings.themeSystem],
            ['light', ja.settings.themeLight],
            ['dark', ja.settings.themeDark],
          ] as [Theme, string][]
        ).map(([t, label]) => (
          <label key={t} className="radio">
            <input
              type="radio"
              name="theme"
              checked={settings.theme === t}
              onChange={() => setSettings({ theme: t })}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>{ja.settings.audio}</legend>
        <label className="toggle">
          <input
            type="checkbox"
            checked={settings.audio.muted}
            onChange={(e) => setSettings({ audio: { ...settings.audio, muted: e.target.checked } })}
          />
          {ja.settings.mute}
        </label>
        <label className="slider">
          {ja.settings.bgmVolume}
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.audio.bgmVolume}
            onChange={(e) =>
              setSettings({ audio: { ...settings.audio, bgmVolume: Number(e.target.value) } })
            }
          />
        </label>
        <label className="slider">
          {ja.settings.seVolume}
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.audio.seVolume}
            onChange={(e) =>
              setSettings({ audio: { ...settings.audio, seVolume: Number(e.target.value) } })
            }
          />
        </label>
      </fieldset>
      <label className="toggle">
        <input
          type="checkbox"
          checked={settings.offlineNotify}
          onChange={(e) => setSettings({ offlineNotify: e.target.checked })}
        />
        {ja.settings.offlineNotify}
      </label>

      <fieldset>
        <legend>{ja.settings.save}</legend>
        <div className="choices">
          <button
            onClick={() => {
              save();
              setMessage(ja.settings.saved);
            }}
          >
            {ja.settings.saveNow}
          </button>
          <button onClick={() => setExported(exportString())}>{ja.settings.export}</button>
        </div>
        {exported && (
          <>
            <p className="small muted">{ja.settings.exportHint}</p>
            <textarea readOnly value={exported} rows={3} aria-label={ja.settings.export} />
            <button
              onClick={() => {
                void navigator.clipboard?.writeText(exported);
                setMessage(ja.settings.copied);
              }}
            >
              {ja.settings.copy}
            </button>
          </>
        )}
        <textarea
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder={ja.settings.importPlaceholder}
          rows={3}
          aria-label={ja.settings.import}
        />
        <button
          disabled={!importText.trim()}
          onClick={() => {
            const ok = importString(importText);
            setMessage(ok ? ja.settings.importOk : ja.settings.importFailed);
            if (ok) setImportText('');
          }}
        >
          {ja.settings.import}
        </button>
        {message && (
          <p className="small" role="status">
            {message}
          </p>
        )}
      </fieldset>

      <fieldset className="danger-zone">
        <legend>{ja.settings.reset}</legend>
        {confirmReset ? (
          <>
            <p>{ja.settings.resetConfirm}</p>
            <div className="choices">
              <button className="danger" onClick={resetAll}>
                {ja.settings.resetConfirmButton}
              </button>
              <button onClick={() => setConfirmReset(false)}>{ja.actions.cancel}</button>
            </div>
          </>
        ) : (
          <button className="danger" onClick={() => setConfirmReset(true)}>
            {ja.settings.reset}…
          </button>
        )}
      </fieldset>
    </Modal>
  );
}
