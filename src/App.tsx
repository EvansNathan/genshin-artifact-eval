import { useRef, useState } from 'react';
import type { Artifact } from './types/artifact';
import type { BuildProfile } from './types/build';
import type { EvaluationResult } from './types/evaluation';
import { useProfiles } from './store/profiles';
import { evaluateArtifact } from './lib/scorer';
import { parseGOOD, type ImportResult } from './lib/goodImporter';
import ArtifactForm from './components/ArtifactForm';
import EvalResult from './components/EvalResult';
import ProfileEditor from './components/ProfileEditor';
import UpgradeScanner from './components/UpgradeScanner';

type EditorMode = { mode: 'create' } | { mode: 'edit'; profile: BuildProfile } | null;

export default function App() {
  const { profiles, addProfile, updateProfile, deleteProfile } = useProfiles();
  const [selectedProfileId, setSelectedProfileId] = useState<string>(profiles[0]?.id ?? '');
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [editorMode, setEditorMode] = useState<EditorMode>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedProfile = profiles.find(p => p.id === selectedProfileId) ?? profiles[0];

  function handleArtifact(artifact: Artifact) {
    if (!selectedProfile) return;
    setResult(evaluateArtifact(artifact, selectedProfile));
  }

  function handleSave(profile: BuildProfile) {
    if (editorMode?.mode === 'edit') {
      updateProfile(profile);
    } else {
      addProfile(profile);
      setSelectedProfileId(profile.id);
    }
    setEditorMode(null);
  }

  function handleDelete(id: string) {
    deleteProfile(id);
    setSelectedProfileId(profiles.find(p => p.id !== id)?.id ?? '');
    setResult(null);
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!fileInputRef.current) return;
    fileInputRef.current.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const json = JSON.parse(ev.target?.result as string);
        const parsed = parseGOOD(json);
        if (parsed.artifacts.length === 0) {
          setImportError(parsed.warnings[0] ?? 'No artifacts found in file.');
          setImportResult(null);
        } else {
          setImportResult(parsed);
          setImportError(null);
        }
      } catch {
        setImportError('Could not parse file — make sure it is a valid JSON export.');
        setImportResult(null);
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Genshin Artifact Evaluator</h1>
      </header>

      <main className="app-main">
        <div className="profile-selector">
          <label>Build Profile</label>
          <div className="profile-selector-row">
            <select
              value={selectedProfileId}
              onChange={e => {
                setSelectedProfileId(e.target.value);
                setResult(null);
              }}
            >
              <optgroup label="Characters">
                {profiles.filter(p => !p.isCustom).map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </optgroup>
              {profiles.some(p => p.isCustom) && (
                <optgroup label="Custom">
                  {profiles.filter(p => p.isCustom).map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </optgroup>
              )}
            </select>
            <button
              className="btn-secondary btn-small"
              onClick={() => setEditorMode({ mode: 'create' })}
            >
              + New
            </button>
            {selectedProfile?.isCustom && (
              <>
                <button
                  className="btn-secondary btn-small"
                  onClick={() => setEditorMode({ mode: 'edit', profile: selectedProfile })}
                >
                  Edit
                </button>
                <button
                  className="btn-danger btn-small"
                  onClick={() => handleDelete(selectedProfile.id)}
                >
                  Delete
                </button>
              </>
            )}
            <div className="import-divider" />
            <button
              className="btn-secondary btn-small"
              onClick={() => fileInputRef.current?.click()}
              title="Import a GOOD-format JSON from Inventory Kamera"
            >
              Import Inventory
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
          </div>
          {selectedProfile?.notes && (
            <p className="profile-notes">{selectedProfile.notes}</p>
          )}
          {importError && <p className="form-error" style={{ marginTop: '0.5rem' }}>{importError}</p>}
        </div>

        <div className="panels">
          <ArtifactForm onSubmit={handleArtifact} />
          {result && <EvalResult result={result} />}
        </div>

        {importResult && selectedProfile && (
          <UpgradeScanner
            importResult={importResult}
            profile={selectedProfile}
            onClear={() => setImportResult(null)}
            onLinkCharacter={loc => {
              if (selectedProfile.isCustom) {
                updateProfile({ ...selectedProfile, equippedLocation: loc });
              }
            }}
          />
        )}
      </main>

      {editorMode && (
        <ProfileEditor
          initial={editorMode.mode === 'edit' ? editorMode.profile : undefined}
          onSave={handleSave}
          onClose={() => setEditorMode(null)}
        />
      )}
    </div>
  );
}
