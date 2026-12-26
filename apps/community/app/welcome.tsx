import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Checkbox, LegalLinkText, Rise } from '../src/components';
import { EventArt, PrimaryButton } from '../src/components/events';
import { useWelcomeStore } from '../src/store/welcomeStore';
import { ActivityColor, MINIMUM_USER_AGE, Poster } from '../src/types';
import { COLORS, FONTS } from '../src/constants/theme';

// The six flag colors, each as the kind of night it stands for in the app
const POSTERS: Array<{
  id: string;
  color: ActivityColor;
  icon: string;
  poster: Poster;
  tilt: string;
  lift: number;
}> = [
  {
    id: 'dancing',
    color: 'red',
    icon: 'music',
    poster: { layout: 'rays', turn: 0.6 },
    tilt: '-7deg',
    lift: 10,
  },
  {
    id: 'drag',
    color: 'orange',
    icon: 'sparkles',
    poster: { layout: 'confetti', turn: 0.14 },
    tilt: '4deg',
    lift: 0,
  },
  {
    id: 'bears',
    color: 'yellow',
    icon: 'paw',
    poster: { layout: 'arches', turn: 0.65 },
    tilt: '-3deg',
    lift: 14,
  },
  {
    id: 'books',
    color: 'green',
    icon: 'book',
    poster: { layout: 'orbit', turn: 0.72 },
    tilt: '5deg',
    lift: 4,
  },
  {
    id: 'karaoke',
    color: 'blue',
    icon: 'mic',
    poster: { layout: 'confetti', turn: 0.52 },
    tilt: '-5deg',
    lift: 12,
  },
  {
    id: 'drinks',
    color: 'violet',
    icon: 'glass',
    poster: { layout: 'rays', turn: 0.28 },
    tilt: '6deg',
    lift: 0,
  },
];

/** Shown once, the first time the app opens on a device */
export default function WelcomeScreen() {
  const router = useRouter();
  const confirm = useWelcomeStore((state) => state.confirm);
  const [isAdult, setIsAdult] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const handleContinue = async () => {
    if (!isAdult) {
      setError(`Community is for people aged ${MINIMUM_USER_AGE} and over.`);
      return;
    }
    await confirm();
    router.replace('/(tabs)/whats-on');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <View style={styles.posters} accessibilityElementsHidden importantForAccessibility="no">
            {POSTERS.map((poster, index) => (
              <Rise
                key={poster.id}
                delay={index * 70}
                style={[styles.posterSlot, { marginTop: poster.lift }]}
              >
                <View style={[styles.poster, { transform: [{ rotate: poster.tilt }] }]}>
                  <EventArt
                    eventId={poster.id}
                    poster={poster.poster}
                    color={poster.color}
                    icon={poster.icon}
                    size="thumb"
                  />
                </View>
              </Rise>
            ))}
          </View>

          <Text style={styles.name}>Community</Text>
          <Text style={styles.heading}>Find somewhere to go.</Text>
          <Text style={styles.text}>
            Pick what you're up for, see what's on near you, and go. No account needed.
          </Text>

          <View style={styles.form}>
            <Checkbox
              label={`I am ${MINIMUM_USER_AGE} or older`}
              checked={isAdult}
              onChange={(checked) => {
                setIsAdult(checked);
                setError(undefined);
              }}
              error={error}
            />
            <PrimaryButton title="Continue" onPress={handleContinue} />
          </View>

          <Text style={styles.terms}>
            By continuing, you agree to our <LegalLinkText document="terms" /> and{' '}
            <LegalLinkText document="privacy" />.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  inner: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  posters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 6,
    marginBottom: 28,
    // Tilted corners reach a little past their slots
    paddingHorizontal: 4,
  },
  posterSlot: {
    width: '31%',
  },
  poster: {
    aspectRatio: 1,
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: COLORS.surface,
    shadowColor: '#1B1B2F',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
  name: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  heading: {
    fontFamily: FONTS.black,
    fontSize: 38,
    lineHeight: 42,
    letterSpacing: -0.8,
    color: COLORS.text,
    marginBottom: 12,
  },
  text: {
    fontFamily: FONTS.regular,
    fontSize: 17,
    lineHeight: 25,
    color: COLORS.textSecondary,
  },
  form: {
    marginTop: 32,
    gap: 8,
  },
  terms: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 22,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 20,
  },
});
