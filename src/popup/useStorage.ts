import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_AI_SETTINGS } from '../api/aiClient';
import {
  createKnowledgeItem,
  getAiSettings,
  getKnowledgeItems,
  saveAiSettings,
  saveKnowledgeItem,
} from '../storage/storage';
import type { AiSettings, KnowledgeItem, KnowledgeResult, PageContent } from '../types/knowledge';

export function useKnowledgeLibrary() {
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [savedItemId, setSavedItemId] = useState<string>();
  const [storageError, setStorageError] = useState<string>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void getKnowledgeItems()
      .then(setItems)
      .catch(() => setStorageError('Your saved knowledge could not be loaded.'));
  }, []);

  const saveCapture = useCallback(async (page: PageContent, knowledge: KnowledgeResult) => {
    setSaving(true);
    try {
      const item = createKnowledgeItem(page, knowledge);
      await saveKnowledgeItem(item);
      setItems((current) => [item, ...current].slice(0, 100));
      setSavedItemId(item.id);
      setStorageError(undefined);
      return item;
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : 'This knowledge card could not be saved.');
      return undefined;
    } finally {
      setSaving(false);
    }
  }, []);

  return {
    items,
    savedItemId,
    storageError,
    saving,
    saveCapture,
    resetSaved: () => setSavedItemId(undefined),
  };
}

export function useAiSettings() {
  const [settings, setSettings] = useState<AiSettings>(DEFAULT_AI_SETTINGS);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [settingsError, setSettingsError] = useState<string>();

  useEffect(() => {
    void getAiSettings()
      .then(setSettings)
      .catch(() => setSettingsError('AI settings could not be loaded.'));
  }, []);

  const saveSettings = useCallback(async () => {
    try {
      await saveAiSettings(settings);
      setSettingsSaved(true);
      setSettingsError(undefined);
      window.setTimeout(() => setSettingsSaved(false), 1_600);
    } catch (error) {
      setSettingsSaved(false);
      setSettingsError(error instanceof Error ? error.message : 'AI settings could not be saved.');
    }
  }, [settings]);

  const updateSettings = useCallback((value: AiSettings) => {
    setSettings(value);
    setSettingsSaved(false);
  }, []);

  return { settings, settingsSaved, settingsError, updateSettings, saveSettings };
}
