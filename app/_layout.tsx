import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import 'react-native-reanimated';
import Toast from 'react-native-toast-message';

import { ProductsProvider, useProductsState } from '@/context/products-context';

function AppNavigator() {
  const { isHydrated } = useProductsState();

  if (!isHydrated) {
    return (
      <View style={styles.splashContainer}>
        <Text style={styles.splashTitle}>Product Uploader</Text>
        <ActivityIndicator size="small" color="#1d4ed8" />
      </View>
    );
  }

  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Product Uploader', headerTitleAlign: 'center' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ProductsProvider>
      <AppNavigator />
      <Toast topOffset={56} />
      <StatusBar style="dark" />
    </ProductsProvider>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#f8fafc',
  },
  splashTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0f172a',
  },
});
