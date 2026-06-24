import { useRef, useState } from 'react';
import type { Artifact, ArtifactSlot } from './types/artifact';
import type { BuildProfile } from './types/build';
import type { EvaluationResult } from './types/evaluation';
import { useProfiles } from './store/profiles';
import { evaluateArtifact } from './lib/scorer';
import { parseGOOD, type ImportResult } from './lib/goodImporter';
import ArtifactForm from './components/ArtifactForm';
import EvalResult from './components/EvalResult';
import ProfileEditor from './components/ProfileEditor';
import ProfileSummary from './components/ProfileSummary';
import RollTracker from './components/RollTracker';
import UpgradeScanner from './components/UpgradeScanner';

type EditorMode = { mode: 'create' } | { mode: 'edit'; profile: BuildProfile } | null;

/**
 * A Roll Mode session: a working copy of a scanned artifact + the equipped piece
 * to beat. `history` is the stack of prior artifact states (most recent last) so
 * each logged roll can be undone.
 */
type RollSession = { artifact: Artifact; equipped: Artifact | null; history: Artifact[] };

export default function App() {
  const { profiles, addProfile, updateProfile, deleteProfile } = useProfiles();
  const [selectedProfileId, setSelectedProfileId] = useState<string>(profiles[0]?.id ?? '');
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [rollSession, setRollSession] = useState<RollSession | null>(null);
  // Pieces the user has committed as "equipped" this session (e.g. after rolling
  // one up in Roll Mode). Overrides the scan's auto-detected loadout per slot.
  // Session-scoped — cleared on re-import, profile switch, or delete.
  const [manualEquipped, setManualEquipped] = useState<Partial<Record<ArtifactSlot, Artifact>>>({});
  const [editorMode, setEditorMode] = useState<EditorMode>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedProfile = profiles.find(p => p.id === selectedProfileId) ?? profiles[0];

  function handleArtifact(artifact: Artifact) {
    if (!selectedProfile) return;
    setResult(evaluateArtifact(artifact, selectedProfile));
  }

  // Start a Roll Mode session from a scanned candidate. The working artifact is a
  // copy so logging rolls doesn't mutate the imported inventory.
  function startRoll(artifact: Artifact, equipped: Artifact | null) {
    const copy = { ...artifact, substats: artifact.substats.map(s => ({ ...s })) };
    setRollSession({ artifact: copy, equipped, history: [] });
  }

  // Log a roll: push the current artifact onto history, then set the new one.
  function rollArtifact(next: Artifact) {
    setRollSession(s => (s ? { ...s, artifact: next, history: [...s.history, s.artifact] } : s));
  }

  // Undo the last logged roll by popping history back into the working artifact.
  function undoRoll() {
    setRollSession(s => {
      if (!s || s.history.length === 0) return s;
      const history = s.history.slice();
      const prev = history.pop()!;
      return { ...s, artifact: prev, history };
    });
  }

  // Commit the just-rolled piece as the equipped piece for its slot, then close
  // Roll Mode. The scanner re-ranks that slot's candidates against the new bar.
  function equipPiece(artifact: Artifact) {
    setManualEquipped(prev => ({ ...prev, [artifact.slot]: artifact }));
    setRollSession(null);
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
    setRollSession(null);
    setManualEquipped({});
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
          setManualEquipped({}); // fresh scan supersedes manual equips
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
                setRollSession(null);
                setManualEquipped({});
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
          {selectedProfile && <ProfileSummary profile={selectedProfile} />}
          {importError && <p className="form-error" style={{ marginTop: '0.5rem' }}>{importError}</p>}
        </div>

        {rollSession && selectedProfile && (
          <RollTracker
            artifact={rollSession.artifact}
            equipped={rollSession.equipped}
            profile={selectedProfile}
            canUndo={rollSession.history.length > 0}
            onRoll={rollArtifact}
            onUndo={undoRoll}
            onEquip={equipPiece}
            onClose={() => setRollSession(null)}
          />
        )}

        <div className="panels">
          <ArtifactForm onSubmit={handleArtifact} />
          <div className="result-column">
            {result && <EvalResult result={result} />}
          </div>
        </div>

        {importResult && selectedProfile && (
          <UpgradeScanner
            importResult={importResult}
            profile={selectedProfile}
            manualEquipped={manualEquipped}
            onClear={() => setImportResult(null)}
            onRollThis={startRoll}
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
