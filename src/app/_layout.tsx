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
import { isComplete } from '@/components/questions/profile';
import { loadProfile } from '@/components/questions/profile-store';
import { QuestionsScreen } from '@/components/questions/questions-screen';

/**
 * While HUMA is being built, the whole onboarding plays every time the app opens, and the
 * questions can be skipped.
 * Set to false before release.
 */
const REPLAY_ONBOARDING = true;

SplashScreen.preventAutoHideAsync();

const hideSplash = () => {
  SplashScreen.hideAsync();
};

/**
 * Once replay is off, the opening plays on every install and update, the body story only on a new
 * install, and the questions until they have been answered.
 */
type Stage = 'checking' | 'opening' | 'body' | 'questions' | 'app';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [stage, setStage] = useState<Stage>('checking');
  const [bodyDue, setBodyDue] = useState(false);
  const [questionsDue, setQuestionsDue] = useState(false);
  // Whatever comes after the opening waits underneath it, so the light can clear to reveal it.
  const [nextMounted, setNextMounted] = useState(false);

  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    // If storage can't be read, go straight to the app rather than block it.
    Promise.all([shouldShowOpening(), shouldShowBody(), loadProfile().then((p) => !isComplete(p))])
      .then((due) => {
        const [opening, body, questions] = REPLAY_ONBOARDING ? [true, true, true] : due;
        setBodyDue(body);
        setQuestionsDue(questions);
        setStage(opening ? 'opening' : body ? 'body' : questions ? 'questions' : 'app');
      })
      .catch(() => setStage('app'));
  }, []);

  useEffect(() => {
    if (stage === 'app') hideSplash();
  }, [stage]);

  if (stage === 'checking') return null;

  const afterBody: Stage = questionsDue ? 'questions' : 'app';
  const afterOpening: Stage = bodyDue ? 'body' : afterBody;
  // Each stage is mounted early, underneath the one before it.
  const next = stage === 'opening' ? (nextMounted ? afterOpening : null) : stage === 'body' ? afterBody : 'app';
  const shows = (which: Stage) => stage === which || next === which;

  return (
    <View style={styles.root}>
      {shows('app') && (
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <AppTabs />
        </ThemeProvider>
      )}
      {shows('questions') && (
        <QuestionsScreen
          active={stage === 'questions'}
          onReady={stage === 'questions' ? hideSplash : undefined}
          onDone={() => setStage('app')}
          onSkip={REPLAY_ONBOARDING ? () => setStage('app') : undefined}
        />
      )}
      {shows('body') && (
        <BodyScreen
          active={stage === 'body' || clearing}
          onReady={stage === 'body' ? hideSplash : undefined}
          onDone={() => {
            setStage(afterBody);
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
            setStage(afterOpening);
            markOpeningSeen().catch(() => {});
          }}
          onSkip={() => {
            setStage(afterBody);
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
