import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  ImageSourcePropType,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  applyMoodCheckIn,
  hydrateMiloState,
  saveMiloState,
  unlockMiloPro,
} from './src/state/miloMachine';
import { MiloState, UserMood } from './src/types/milo';

// Map your cut-out transparent PNGs here
const SPRITES: Record<string, ImageSourcePropType> = {
  base_neutral: require('./assets/milo/base_neutral.png'),
  base_happy: require('./assets/milo/base_happy.png'),
  base_sleepy: require('./assets/milo/base_sleepy.png'),
  base_concerned: require('./assets/milo/base_concerned.png'),
  // Fallback to neutral if an evolved form doesn't have custom expressions yet
  sage_neutral: require('./assets/milo/sage_neutral.png'),
  muse_neutral: require('./assets/milo/muse_neutral.png'),
  eudaimonia_neutral: require('./assets/milo/eudaimonia_neutral.png'),
};

function getSprite(form: string, expression: string): ImageSourcePropType {
  return SPRITES[`${form}_${expression}`] ?? SPRITES[`${form}_neutral`] ?? SPRITES.base_neutral;
}

const MOODS: { label: string; value: UserMood }[] = [
  { label: 'Calm', value: 'calm' },
  { label: 'Lonely', value: 'lonely' },
  { label: 'Anxious', value: 'anxious' },
  { label: 'Tired', value: 'exhausted' },
  { label: 'Curious', value: 'curious' },
];

export default function App() {
  const [milo, setMilo] = useState<MiloState | null>(null);
  const [line, setLine] = useState('Loading resonance...');
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    hydrateMiloState().then((loaded) => {
      setMilo(loaded);
      setLine("Welcome back. How is your mind and energy feeling right now?");
    });

    // Gentle idle hover loop
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -8, duration: 2200, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 2200, useNativeDriver: true }),
      ])
    ).start();
  }, [floatAnim]);

  if (!milo) return null;

  const handleMoodPress = async (mood: UserMood) => {
    const { nextState, dialogue } = applyMoodCheckIn(milo, mood);
    setMilo(nextState);
    setLine(dialogue);
    await saveMiloState(nextState);
  };

  const handleProUnlock = async () => {
    // Wire this button to expo-iap / Google Play Billing for your $2.99 SKU
    const upgraded = await unlockMiloPro(milo);
    setMilo(upgraded);
    setLine('Pro resonance unlocked. All Aristotelian evolution forms are now active.');
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Aristotelian Meters */}
      <View style={styles.meterRow}>
        <Text style={styles.meter}>Soma: {milo.meters.soma}%</Text>
        <Text style={styles.meter}>Logos: {milo.meters.logos}%</Text>
        <Text style={styles.meter}>Philia: {milo.meters.philia}%</Text>
      </View>

      {/* Evolution Ready Banner (Monetization Hook) */}
      {!milo.isPro && milo.pendingEvolution && (
        <TouchableOpacity style={styles.proBanner} onPress={handleProUnlock}>
          <Text style={styles.proText}>
            Milo is ready to evolve! Unlock Milo Pro ($2.99 one-time)
          </Text>
        </TouchableOpacity>
      )}

      {/* Animated Sprite */}
      <Animated.View style={{ transform: [{ translateY: floatAnim }] }}>
        <Image source={getSprite(milo.form, milo.expression)} style={styles.sprite} />
      </Animated.View>

      {/* Dialogue Box */}
      <View style={styles.dialogueBox}>
        <Text style={styles.formBadge}>MILO // {milo.form.toUpperCase()}</Text>
        <Text style={styles.dialogueText}>{line}</Text>
      </View>

      {/* Mood Check-In Buttons */}
      <View style={styles.moodRow}>
        {MOODS.map((m) => (
          <TouchableOpacity
            key={m.value}
            style={styles.moodBtn}
            onPress={() => handleMoodPress(m.value)}
          >
            <Text style={styles.moodBtnText}>{m.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#12131A', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
  meterRow: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', paddingTop: 12 },
  meter: { color: '#C7C9E2', fontSize: 13, fontWeight: '600' },
  proBanner: { backgroundColor: '#6C5CE7', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12 },
  proText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  sprite: { width: 280, height: 320, resizeMode: 'contain' },
  dialogueBox: { width: '100%', backgroundColor: '#1C1E2B', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#2E3248' },
  formBadge: { color: '#A29BFE', fontSize: 11, fontWeight: '700', marginBottom: 6, letterSpacing: 1 },
  dialogueText: { color: '#F1F2F6', fontSize: 15, lineHeight: 22 },
  moodRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingBottom: 10 },
  moodBtn: { backgroundColor: '#252838', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 20 },
  moodBtnText: { color: '#DFE6E9', fontSize: 13, fontWeight: '600' },
});