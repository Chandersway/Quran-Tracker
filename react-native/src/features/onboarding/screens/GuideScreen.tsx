import React from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStack } from '../../../app/navigation/types';
import { OnboardingFlow } from '../components/OnboardingFlow';

/** The introduction as a help page: opens at a chosen step and never changes saved progress. */
export function GuideScreen({ route, navigation }: NativeStackScreenProps<RootStack, 'Guide'>) {
  return (
    <OnboardingFlow
      replay
      initialStep={route.params?.step}
      onClose={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Main'))}
    />
  );
}
