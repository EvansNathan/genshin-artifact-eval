import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { BuildProfile, SubstatTiers, SubstatWeights } from '../types/build';
import type { Substat } from '../types/artifact';
import { CHARACTER_PROFILES, TIER_WEIGHTS, tiersToWeights } from '../data/characters';

const STORAGE_KEY = 'gae_custom_profiles';

/**
 * Migrates a stored profile to the current shape. Pre-tier customs only had
 * `substatWeights`; reconstruct `substatTiers` by bucketing weights against the
 * tier cutoffs so saved builds survive the upgrade.
 */
function migrateProfile(p: BuildProfile): BuildProfile {
  if (p.substatTiers) {
    // Already current — but keep weights in sync with tiers as the source of truth.
    return { ...p, substatWeights: tiersToWeights(p.substatTiers) };
  }
  const weights: SubstatWeights = p.substatWeights ?? {};
  const tiers: SubstatTiers = { ideal: [], good: [], minor: [] };
  for (const [stat, w] of Object.entries(weights) as [Substat, number][]) {
    if (w >= TIER_WEIGHTS.ideal - 0.15) tiers.ideal.push(stat);
    else if (w >= TIER_WEIGHTS.good - 0.15) tiers.good.push(stat);
    else if (w > 0) tiers.minor.push(stat);
  }
  return { ...p, substatTiers: tiers, substatWeights: tiersToWeights(tiers) };
}

interface ProfilesContextValue {
  /** All available profiles: presets first, then user customs */
  profiles: BuildProfile[];
  customProfiles: BuildProfile[];
  addProfile: (profile: BuildProfile) => void;
  updateProfile: (profile: BuildProfile) => void;
  deleteProfile: (id: string) => void;
}

const ProfilesContext = createContext<ProfilesContextValue | null>(null);

function loadCustomProfiles(): BuildProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as BuildProfile[]).map(migrateProfile);
  } catch {
    return [];
  }
}

export function ProfilesProvider({ children }: { children: ReactNode }) {
  const [customProfiles, setCustomProfiles] = useState<BuildProfile[]>(loadCustomProfiles);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customProfiles));
  }, [customProfiles]);

  const addProfile = useCallback((profile: BuildProfile) => {
    const synced = { ...profile, isCustom: true, substatWeights: tiersToWeights(profile.substatTiers) };
    setCustomProfiles(prev => [...prev, synced]);
  }, []);

  const updateProfile = useCallback((profile: BuildProfile) => {
    const synced = { ...profile, substatWeights: tiersToWeights(profile.substatTiers) };
    setCustomProfiles(prev => prev.map(p => (p.id === profile.id ? synced : p)));
  }, []);

  const deleteProfile = useCallback((id: string) => {
    setCustomProfiles(prev => prev.filter(p => p.id !== id));
  }, []);

  const profiles = [...CHARACTER_PROFILES, ...customProfiles];

  return (
    <ProfilesContext.Provider value={{ profiles, customProfiles, addProfile, updateProfile, deleteProfile }}>
      {children}
    </ProfilesContext.Provider>
  );
}

export function useProfiles(): ProfilesContextValue {
  const ctx = useContext(ProfilesContext);
  if (!ctx) throw new Error('useProfiles must be used within ProfilesProvider');
  return ctx;
}
