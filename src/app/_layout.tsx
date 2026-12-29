import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { BodyScreen } from '@/components/body/body-screen';
import { markBodySeen, shouldShowBody } from '@/components/body/body-seen';
import { OpeningScreen } from '@/components/opening/opening-screen';
import { markOpeningSeen, shouldShowOpening } from '@/components/opening/opening-seen';

/**
 * While HUMA is being built, the whole onboarding plays every time the app opens.
 * Set to false before release.
 */
const REPLAY_ONBOARDING = true;

SplashScreen.preventAutoHideAsync();

const hideSplash = () => {
  SplashScreen.hideAsync();
};

/** Once replay is off, the opening plays on every install and update; the body story only on a new install. */
type Stage = 'checking' | 'opening' | 'body' | 'app';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [stage, setStage] = useState<Stage>('checking');
  const [bodyDue, setBodyDue] = useState(false);
  // Whatever comes after the opening waits underneath it, so the light can clear to reveal it.
  const [nextMounted, setNextMounted] = useState(false);

  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    // If storage can't be read, go straight to the app rather than block it.
    Promise.all([shouldShowOpening(), shouldShowBody()])
      .then((due) => {
        const [opening, body] = REPLAY_ONBOARDING ? [true, true] : due;
        setBodyDue(body);
        setStage(opening ? 'opening' : body ? 'body' : 'app');
      })
      .catch(() => setStage('app'));
  }, []);

  useEffect(() => {
    if (stage === 'app') hideSplash();
  }, [stage]);

  if (stage === 'checking') return null;

  const showBody = bodyDue && (stage === 'body' || (stage === 'opening' && nextMounted));
  const showApp = stage === 'app' || stage === 'body' || (nextMounted && !bodyDue);

  return (
    <View style={styles.root}>
      {showApp && (
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <AppTabs />
        </ThemeProvider>
      )}
      {showBody && (
        <BodyScreen
          active={stage === 'body' || clearing}
          onReady={stage === 'body' ? hideSplash : undefined}
          onDone={() => {
            setStage('app');
            markBodySeen().catch(() => {});
          }}
        />
      )}
      {stage === 'opening' && (
        <OpeningScreen
          onReady={hideSplash}
          onSettled={() => setNextMounted(true)}
          onClearing={() => setClearing(true)}
          onDone={() => {
            setStage(bodyDue ? 'body' : 'app');
            markOpeningSeen().catch(() => {});
          }}
          onSkip={() => {
            setStage('app');
            Promise.all([markOpeningSeen(), markBodySeen()]).catch(() => {});
          }}
        />
      )}
      <StatusBar style={stage === 'app' ? 'auto' : 'dark'} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
});
