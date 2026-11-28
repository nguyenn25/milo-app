import AsyncStorage from '@react-native-async-storage/async-storage';
import dialogueData from '../data/dialogue.json';
import {
  DialogueEntry,
  EvolutionForm,
  MiloExpression,
  MiloState,
  TimeOfDay,
  UserMood,
} from '../types/milo';

const STORAGE_KEY = 'milo.state.v1';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const DECAY_PER_HOUR = 1.2;

export const INITIAL_MILO_STATE: MiloState = {
  form: 'base',
  expression: 'neutral',
  meters: { soma: 65, logos: 65, philia: 65 },
  createdAt: Date.now(),
  lastOpenedAt: Date.now(),
  isPro: false,
  pendingEvolution: false,
};

export function getTimeOfDay(date = new Date()): TimeOfDay {
  const hour = date.getHours();
  if (hour >= 0 && hour < 5) return 'lateNight';
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

function clamp(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

/** Evaluates which Aristotelian evolution Milo earns after 7 days */
export function computeTargetEvolution(state: MiloState): EvolutionForm {
  const { soma, logos, philia } = state.meters;
  const values = [soma, logos, philia];
  const min = Math.min(...values);
  const max = Math.max(...values);

  // Balanced high care unlocks Eudaimonia
  if (min >= 70 && max - min <= 15) return 'eudaimonia';
  if (logos >= philia && logos >= soma) return 'sage';
  if (philia > logos) return 'muse';
  return 'base';
}

/** Runs on app launch to apply offline decay and check evolution readiness */
export async function hydrateMiloState(): Promise<MiloState> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  const now = Date.now();
  const base: MiloState = raw ? JSON.parse(raw) : { ...INITIAL_MILO_STATE, createdAt: now, lastOpenedAt: now };

  const elapsedHours = Math.max(0, (now - base.lastOpenedAt) / (1000 * 60 * 60));
  const decay = elapsedHours * DECAY_PER_HOUR;

  const updated: MiloState = {
    ...base,
    lastOpenedAt: now,
    meters: {
      soma: clamp(base.meters.soma - decay),
      logos: clamp(base.meters.logos - decay),
      philia: clamp(base.meters.philia - decay),
    },
  };

  // Automatic expression from device clock or low meters
  const timeOfDay = getTimeOfDay();
  const avgMeter = (updated.meters.soma + updated.meters.logos + updated.meters.philia) / 3;

  if (timeOfDay === 'lateNight') {
    updated.expression = 'sleepy';
  } else if (avgMeter < 35) {
    updated.expression = 'concerned';
  } else {
    updated.expression = 'neutral';
  }

  // Check 7-day evolution milestone
  if (now - updated.createdAt >= SEVEN_DAYS_MS && updated.form === 'base') {
    const target = computeTargetEvolution(updated);
    if (target !== 'base') {
      if (updated.isPro) {
        updated.form = target;
        updated.pendingEvolution = false;
      } else {
        // Free user hits the evolution paywall hook
        updated.pendingEvolution = true;
      }
    }
  }

  await saveMiloState(updated);
  return updated;
}

export async function saveMiloState(state: MiloState): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/** Handles user mood check-ins and feeds Aristotelian meters */
export function applyMoodCheckIn(
  state: MiloState,
  mood: UserMood
): { nextState: MiloState; dialogue: string } {
  const timeOfDay = getTimeOfDay();
  let expression: MiloExpression = 'happy';
  const meters = { ...state.meters };

  if (mood === 'exhausted') {
    expression = 'sleepy';
    meters.soma = clamp(meters.soma + 12);
  } else if (mood === 'anxious' || mood === 'lonely') {
    expression = 'concerned';
    meters.philia = clamp(meters.philia + 14);
  } else if (mood === 'curious') {
    expression = 'happy';
    meters.logos = clamp(meters.logos + 14);
  } else {
    expression = 'happy';
    meters.philia = clamp(meters.philia + 8);
    meters.soma = clamp(meters.soma + 6);
  }

  const nextState: MiloState = { ...state, expression, meters, lastOpenedAt: Date.now() };
  const dialogue = pickDialogue(nextState, timeOfDay, mood);
  return { nextState, dialogue };
}

/** Selects the best matching offline line */
export function pickDialogue(
  state: MiloState,
  timeOfDay: TimeOfDay,
  mood?: UserMood
): string {
  const pool = (dialogueData as DialogueEntry[]).filter(
    (item) => item.forms.includes(state.form) && (!item.proOnly || state.isPro)
  );

  const scored = pool.map((item) => {
    let score = 1;
    if (item.timesOfDay?.includes(timeOfDay)) score += 3;
    if (mood && item.moods?.includes(mood)) score += 4;
    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const topScore = scored[0]?.score ?? 1;
  const bestMatches = scored.filter((s) => s.score === topScore);
  const chosen = bestMatches[Math.floor(Math.random() * bestMatches.length)];

  return chosen?.item.text ?? "I'm right here with you.";
}

/** Unlocks Milo Pro ($2.99 IAP callback) and triggers any pending evolution */
export async function unlockMiloPro(state: MiloState): Promise<MiloState> {
  const target = computeTargetEvolution(state);
  const nextState: MiloState = {
    ...state,
    isPro: true,
    pendingEvolution: false,
    form: state.pendingEvolution && target !== 'base' ? target : state.form,
  };
  await saveMiloState(nextState);
  return nextState;
}