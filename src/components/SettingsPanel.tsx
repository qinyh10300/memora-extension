import type { AiSettings } from '../types/knowledge';
import { ArrowLeftIcon } from './Icons';

interface SettingsPanelProps {
  settings: AiSettings;
  saved: boolean;
  error?: string;
  onChange: (settings: AiSettings) => void;
  onSave: () => void;
  onBack: () => void;
}

export function SettingsPanel({ settings, saved, error, onChange, onSave, onBack }: SettingsPanelProps) {
  const update = <Key extends keyof AiSettings>(key: Key, value: AiSettings[Key]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <section className="settings-panel">
      <button className="back-button" onClick={onBack}><ArrowLeftIcon />Back</button>
      <div className="section-heading">
        <span className="eyebrow">Configuration</span>
        <h1>AI provider</h1>
        <p>Use the local preview or connect any OpenAI-compatible endpoint.</p>
      </div>

      <div className="field-group">
        <label htmlFor="provider">Provider</label>
        <select
          id="provider"
          value={settings.provider}
          onChange={(event) => update('provider', event.target.value as AiSettings['provider'])}
        >
          <option value="mock">Mock — no API key</option>
          <option value="openai-compatible">OpenAI Compatible</option>
        </select>
      </div>

      {settings.provider === 'openai-compatible' ? (
        <>
          <div className="field-group">
            <label htmlFor="base-url">Base URL</label>
            <input id="base-url" type="url" value={settings.baseUrl} onChange={(event) => update('baseUrl', event.target.value)} placeholder="https://api.openai.com/v1" />
          </div>
          <div className="field-group">
            <label htmlFor="model">Model</label>
            <input id="model" value={settings.model} onChange={(event) => update('model', event.target.value)} placeholder="gpt-4o-mini" />
          </div>
          <div className="field-group">
            <label htmlFor="api-key">API key</label>
            <input id="api-key" type="password" value={settings.apiKey} onChange={(event) => update('apiKey', event.target.value)} placeholder="sk-…" autoComplete="off" />
            <small>Stored only in this browser profile.</small>
          </div>
        </>
      ) : (
        <div className="info-box">Mock mode makes no network requests. It creates a deterministic local preview from the page text.</div>
      )}

      {error ? <div className="error-box" role="alert"><strong>Settings unavailable</strong><p>{error}</p></div> : null}
      <button className="primary-button" onClick={onSave}>{saved ? 'Settings saved' : 'Save settings'}</button>
    </section>
  );
}
