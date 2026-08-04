import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { navigationRef } from './navigation/navigationRef';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { ThemeProvider } from './theme/ThemeProvider';
import { RootNavigator } from './navigation/RootNavigator';
import { linking } from './navigation/linking';
import { useUIStore } from './store/ui.store';
import { Toast } from './components/ui';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StyleSheet, View } from 'react-native';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 30_000 },
    mutations: { retry: 0 },
  },
});

function ToastContainer() {
  const toastQueue = useUIStore((s) => s.toastQueue);
  if (!toastQueue.length) return null;
  const toast = toastQueue[0];
  return <Toast message={toast.message} type={toast.type} />;
}

export default function App() {
  const themeMode = useUIStore((s) => s.themeMode);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <QueryClientProvider client={queryClient}>
            <ThemeProvider mode={themeMode}>
              <NavigationContainer ref={navigationRef} linking={linking}>
                <BottomSheetModalProvider>
                  <RootNavigator />
                  <ToastContainer />
                </BottomSheetModalProvider>
              </NavigationContainer>
            </ThemeProvider>
          </QueryClientProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
