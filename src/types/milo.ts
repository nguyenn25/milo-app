export type EvolutionForm = 'base' | 'sage' | 'muse' | 'eudaimonia';
export type MiloExpression = 'neutral' | 'happy' | 'sleepy' | 'concerned';
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'lateNight';
export type UserMood = 'calm' | 'anxious' | 'exhausted' | 'lonely' | 'curious';

export interface AristotelianMeters {
  soma: number;   // 0–100: Bodily care, sleep, hydration, screen breaks
  logos: number;  // 0–100: Curiosity, focus, learning, philosophy
  philia: number; // 0–100: Emotional check-ins, social connection
}

export interface MiloState {
  form: EvolutionForm;
  expression: MiloExpression;
  meters: AristotelianMeters;
  createdAt: number;
  lastOpenedAt: number;
  isPro: boolean;          // Unlocked via $2.99 one-time IAP
  pendingEvolution: boolean; // True when 7-day cycle completes while !isPro
}

export interface DialogueEntry {
  id: string;
  text: string;
  forms: EvolutionForm[];
  timesOfDay?: TimeOfDay[];
  moods?: UserMood[];
  proOnly?: boolean;
}