import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from 'react';

export const MAX_PRODUCTS = 5;
const STORAGE_KEY = 'uploader_products_v1';

export type Product = {
  id: string;
  name: string;
  price: number;
  photoUri: string;
};

type AddProductInput = Omit<Product, 'id'>;

type ProductsState = {
  products: Product[];
};

type AddResult = {
  success: boolean;
  reason?: 'limit_reached';
};

type ProductsStateValue = {
  products: Product[];
  isHydrated: boolean;
  isLimitReached: boolean;
  remainingSlots: number;
};

type ProductsActionsValue = {
  addProduct: (payload: AddProductInput) => AddResult;
  removeProduct: (productId: string) => void;
};

type ProductsContextValue = ProductsStateValue & ProductsActionsValue;

type ProductsAction =
  | { type: 'ADD_PRODUCT'; payload: AddProductInput }
  | { type: 'REMOVE_PRODUCT'; payload: { productId: string } }
  | { type: 'HYDRATE'; payload: { products: Product[] } };

const initialState: ProductsState = {
  products: [],
};

function isValidProduct(value: unknown): value is Product {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const parsedproduct = value as Product;

  return (
    typeof parsedproduct.id === 'string' &&
    typeof parsedproduct.name === 'string' &&
    typeof parsedproduct.price === 'number' &&
    Number.isFinite(parsedproduct.price) &&
    typeof parsedproduct.photoUri === 'string'
  );
}

function sanitizeProducts(value: unknown): Product[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(isValidProduct).slice(0, MAX_PRODUCTS);
}

function productsReducer(state: ProductsState, action: ProductsAction): ProductsState {
  switch (action.type) {
    case 'ADD_PRODUCT': {
      if (state.products.length >= MAX_PRODUCTS) {
        return state;
      }

      const newProduct: Product = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        ...action.payload,
      };

      return {
        ...state,
        products: [newProduct, ...state.products],
      };
    }
    case 'REMOVE_PRODUCT': {
      return {
        ...state,
        products: state.products.filter((item) => item.id !== action.payload.productId),
      };
    }
    case 'HYDRATE': {
      return {
        ...state,
        products: action.payload.products,
      };
    }
    default:
      return state;
  }
}

const ProductsStateContext = createContext<ProductsStateValue | null>(null);
const ProductsActionsContext = createContext<ProductsActionsValue | null>(null);

export function ProductsProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(productsReducer, initialState);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function hydrateProducts() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);

        if (raw) {
          const parsed = JSON.parse(raw);
          const products = sanitizeProducts(parsed);

          if (isMounted) {
            dispatch({ type: 'HYDRATE', payload: { products } });
          }
        }
      } catch {
        if (isMounted) {
          dispatch({ type: 'HYDRATE', payload: { products: [] } });
        }
      } finally {
        if (isMounted) {
          setIsHydrated(true);
        }
      }
    }

    hydrateProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state.products)).catch(() => {
    });
  }, [isHydrated, state.products]);

  const addProduct = useCallback(
    (payload: AddProductInput): AddResult => {
      if (state.products.length >= MAX_PRODUCTS) {
        return { success: false, reason: 'limit_reached' };
      }

      dispatch({ type: 'ADD_PRODUCT', payload });
      return { success: true };
    },
    [state.products.length],
  );

  const removeProduct = useCallback((productId: string) => {
    dispatch({ type: 'REMOVE_PRODUCT', payload: { productId } });
  }, []);

  const stateValue = useMemo<ProductsStateValue>(() => {
    const isLimitReached = state.products.length >= MAX_PRODUCTS;

    return {
      products: state.products,
      isHydrated,
      isLimitReached,
      remainingSlots: Math.max(MAX_PRODUCTS - state.products.length, 0),
    };
  }, [isHydrated, state.products]);

  const actionsValue = useMemo<ProductsActionsValue>(
    () => ({
      addProduct,
      removeProduct,
    }),
    [addProduct, removeProduct],
  );

  return (
    <ProductsActionsContext.Provider value={actionsValue}>
      <ProductsStateContext.Provider value={stateValue}>{children}</ProductsStateContext.Provider>
    </ProductsActionsContext.Provider>
  );
}

export function useProductsState() {
  const context = useContext(ProductsStateContext);

  if (!context) {
    throw new Error('useProductsState must be used within a ProductsProvider');
  }

  return context;
}

export function useProductsActions() {
  const context = useContext(ProductsActionsContext);

  if (!context) {
    throw new Error('useProductsActions must be used within a ProductsProvider');
  }

  return context;
}

export function useProducts(): ProductsContextValue {
  return {
    ...useProductsState(),
    ...useProductsActions(),
  };
}
