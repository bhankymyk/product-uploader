import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { memo, useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Toast from 'react-native-toast-message';

import { MAX_PRODUCTS, Product, useProductsActions, useProductsState } from '@/context/products-context';
import { SafeAreaView } from 'react-native-safe-area-context';

type FormState = {
  name: string;
  price: string;
  photoUri: string;
};

type FormErrors = {
  name?: string;
  price?: string;
  photoUri?: string;
};

type ProductFormProps = {
  form: FormState;
  errors: FormErrors;
  helperText: string;
  isLimitReached: boolean;
  onNameChange: (value: string) => void;
  onPriceChange: (value: string) => void;
  onPickImage: () => void;
  onAddProduct: () => void;
};

type ProductCardProps = {
  item: Product;
  onRemove: (id: string) => void;
};

const initialFormState: FormState = {
  name: '',
  price: '',
  photoUri: '',
};

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'NGN',
});

const ProductCard = memo(function ProductCard({ item, onRemove }: ProductCardProps) {
  const handleRemove = useCallback(() => {
    onRemove(item.id);
  }, [item.id, onRemove]);

  return (
    <View style={styles.card}>
      <Image source={{ uri: item.photoUri }} contentFit="cover" style={styles.cardImage} />
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>{item.name}</Text>
        <Text style={styles.cardPrice}>{currencyFormatter.format(item.price)}</Text>
      </View>
      <Pressable onPress={handleRemove} style={styles.removeButton}>
        <Text style={styles.removeButtonText}>Remove</Text>
      </Pressable>
    </View>
  );
});

const ProductForm = memo(function ProductForm({
  form,
  errors,
  helperText,
  isLimitReached,
  onNameChange,
  onPriceChange,
  onPickImage,
  onAddProduct,
}: ProductFormProps) {
  return (
    <View style={styles.formWrapper}>
      <Text style={styles.heading}>Upload Products</Text>
      <Text style={[styles.helperText, isLimitReached && styles.helperTextWarning]}>{helperText}</Text>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Product Name</Text>
        <TextInput
          style={[styles.input, errors.name && styles.inputError]}
          placeholder="e.g. Wireless Headphones"
          placeholderTextColor="#6b7280"
          value={form.name}
          onChangeText={onNameChange}
        />
        {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Price</Text>
        <TextInput
          style={[styles.input, errors.price && styles.inputError]}
          placeholder="e.g. 500"
          placeholderTextColor="#6b7280"
          keyboardType="decimal-pad"
          value={form.price}
          onChangeText={onPriceChange}
        />
        {errors.price ? <Text style={styles.errorText}>{errors.price}</Text> : null}
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Image</Text>
        <Pressable onPress={onPickImage} style={[styles.photoPicker, errors.photoUri && styles.inputError]}>
          {form.photoUri ? (
            <Image source={{ uri: form.photoUri }} contentFit="cover" style={styles.previewImage} />
          ) : (
            <Text style={styles.photoPickerText}>Tap to choose image</Text>
          )}
        </Pressable>
        {errors.photoUri ? <Text style={styles.errorText}>{errors.photoUri}</Text> : null}
      </View>

      <Pressable
        onPress={onAddProduct}
        disabled={isLimitReached}
        style={[styles.addButton, isLimitReached && styles.addButtonDisabled]}>
        <Text style={styles.addButtonText}>Add Product</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Products</Text>
    </View>
  );
});

export default function HomeScreen() {
  const { products, isLimitReached, remainingSlots } = useProductsState();
  const { addProduct, removeProduct } = useProductsActions();

  const [form, setForm] = useState<FormState>(initialFormState);
  const [errors, setErrors] = useState<FormErrors>({});

  const helperText = useMemo(() => {
    if (isLimitReached) {
      return `Product limit reached (${MAX_PRODUCTS}/${MAX_PRODUCTS}). Remove one to add another.`;
    }

    return `${products.length}/${MAX_PRODUCTS} added • ${remainingSlots} slot${remainingSlots === 1 ? '' : 's'} left`;
  }, [isLimitReached, products.length, remainingSlots]);

  const showToast = useCallback((message: string, type: 'success' | 'error') => {
    Toast.show({
      type,
      text1: message,
      position: 'top',
      visibilityTime: 2500,
      autoHide: true,
    });
  }, []);

  const setField = useCallback(<K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => {
      if (prev[field] === value) {
        return prev;
      }

      return { ...prev, [field]: value };
    });

    setErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }

      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const onNameChange = useCallback((value: string) => setField('name', value), [setField]);
  const onPriceChange = useCallback(
    (value: string) => {
      const cleaned = value.replace(/[^0-9.]/g, '');
      const [whole = '', ...decimals] = cleaned.split('.');
      const normalizedValue = decimals.length > 0 ? `${whole}.${decimals.join('')}` : whole;
      setField('price', normalizedValue);
    },
    [setField],
  );

  const pickImage = useCallback(async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      showToast('Please allow gallery access to choose a product photo.', 'error');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setField('photoUri', result.assets[0].uri);
    }
  }, [setField, showToast]);

  const validateForm = useCallback(() => {
    const nextErrors: FormErrors = {};
    const trimmedName = form.name.trim();
    const parsedPrice = Number(form.price);

    if (!trimmedName) {
      nextErrors.name = 'Product name is required.';
    }

    if (!form.price.trim()) {
      nextErrors.price = 'Price is required.';
    } else if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      nextErrors.price = 'Price must be a valid number greater than 0.';
    }

    if (!form.photoUri) {
      nextErrors.photoUri = 'Product photo is required.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return null;
    }

    return {
      name: trimmedName,
      price: parsedPrice,
      photoUri: form.photoUri,
    };
  }, [form.name, form.photoUri, form.price]);

  const handleAddProduct = useCallback(() => {
    if (isLimitReached) {
      showToast(`You can only upload up to ${MAX_PRODUCTS} products.`, 'error');
      return;
    }

    const validated = validateForm();

    if (!validated) {
      return;
    }

    const result = addProduct(validated);

    if (!result.success && result.reason === 'limit_reached') {
      showToast(`You can only upload up to ${MAX_PRODUCTS} products.`, 'error');
      return;
    }

    setForm(initialFormState);
    setErrors({});
    Keyboard.dismiss();
    showToast('Product uploaded successfully.', 'success');

    if (products.length + 1 === MAX_PRODUCTS) {
      showToast(`You have reached the ${MAX_PRODUCTS} product limit.`, 'error');
    }
  }, [addProduct, isLimitReached, products.length, showToast, validateForm]);

  const handleRemoveProduct = useCallback(
    (id: string) => {
      removeProduct(id);
      showToast('Product removed successfully.', 'success');
    },
    [removeProduct, showToast],
  );

  const renderProduct = useCallback(
    ({ item }: { item: Product }) => <ProductCard item={item} onRemove={handleRemoveProduct} />,
    [handleRemoveProduct],
  );

  const listHeaderComponent = useMemo(
    () => (
      <ProductForm
        form={form}
        errors={errors}
        helperText={helperText}
        isLimitReached={isLimitReached}
        onNameChange={onNameChange}
        onPriceChange={onPriceChange}
        onPickImage={pickImage}
        onAddProduct={handleAddProduct}
      />
    ),
    [errors, form, handleAddProduct, helperText, isLimitReached, onNameChange, onPriceChange, pickImage],
  );

  const emptyComponent = useMemo(
    () => (
      <View style={styles.emptyState}>
        <Text style={styles.emptyStateText}>No products added yet.</Text>
      </View>
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        renderItem={renderProduct}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={listHeaderComponent}
        ListEmptyComponent={emptyComponent}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  formWrapper: {
    gap: 12,
    paddingTop: 12,
    paddingBottom: 20,
  },
  heading: {
    fontSize: 30,
    fontWeight: '700',
    color: '#0f172a',
  },
  helperText: {
    color: '#334155',
    fontSize: 14,
  },
  helperTextWarning: {
    color: '#9a3412',
    fontWeight: '600',
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontSize: 15,
  },
  inputError: {
    borderColor: '#dc2626',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 12,
  },
  photoPicker: {
    height: 170,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#94a3b8',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  photoPickerText: {
    color: '#334155',
    fontSize: 14,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  addButton: {
    backgroundColor: '#1d4ed8',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 2,
  },
  addButtonDisabled: {
    backgroundColor: '#94a3b8',
  },
  addButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
  sectionTitle: {
    marginTop: 8,
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  emptyState: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingVertical: 18,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  emptyStateText: {
    color: '#475569',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: 190,
    backgroundColor: '#e2e8f0',
  },
  cardContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 3,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  cardPrice: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '600',
  },
  removeButton: {
    alignSelf: 'flex-end',
    marginRight: 12,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#fee2e2',
  },
  removeButtonText: {
    color: '#b91c1c',
    fontWeight: '600',
  },
});
