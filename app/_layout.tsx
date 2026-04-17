import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { ProductsProvider } from '@/context/products-context';

export default function RootLayout() {
  return (
    <ProductsProvider>
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Product Uploader' }} />
      </Stack>
      <StatusBar style="dark" />
    </ProductsProvider>
  );
}
