import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { BuildProfile } from '../types/build';
import { CHARACTER_PROFILES } from '../data/characters';

const STORAGE_KEY = 'gae_custom_profiles';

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
    return raw ? (JSON.parse(raw) as BuildProfile[]) : [];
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
    setCustomProfiles(prev => [...prev, { ...profile, isCustom: true }]);
  }, []);

  const updateProfile = useCallback((profile: BuildProfile) => {
    setCustomProfiles(prev => prev.map(p => (p.id === profile.id ? profile : p)));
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
