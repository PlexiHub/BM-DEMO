import { createSeedData } from '../data/mockData.js';

const STORAGE_KEY = 'blooming_mind_clinic_state_v1';

/**
 * Frontend repository layer designed for seamless replacement with REST/GraphQL
 * endpoints when Phase 1 connects to the Blooming Mind backend API.
 */
export const clinicRepository = {
  loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedData();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw);
      // Ensure dates stay fresh if stored seed is from a different calendar day
      const fresh = createSeedData();
      if (!parsed.today || parsed.today !== fresh.today) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
        return fresh;
      }
      return parsed;
    } catch {
      return createSeedData();
    }
  },

  saveState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  },

  resetState() {
    const seed = createSeedData();
    this.saveState(seed);
    return seed;
  },
};
