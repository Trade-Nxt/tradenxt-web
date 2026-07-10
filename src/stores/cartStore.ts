import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { useAuthStore } from './authStore'

interface CartItem {
  _id: string
  name: string
  sku: string
  customPrice: number
  gstRate: number
  unit: string
  minOrderQty: number
  quantity: number
  image?: string
  brand?: string
  description?: string
  category?: string
  mrp?: number
}

interface CartState {
  items: CartItem[]
  addItem: (product: any, quantity: number) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  getSubtotal: () => number
  getTax: () => number
  getGrandTotal: () => number
  getTotalItems: () => number
}

const getCartKey = () => {
  const userId = useAuthStore.getState().user?.id
  return `cart-storage-${userId || 'guest'}`
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product, quantity) => {
        const items = get().items
        const existingItem = items.find(item => item._id === product._id)

        if (existingItem) {
          set({
            items: items.map(item =>
              item._id === product._id
                ? { ...item, quantity: item.quantity + quantity }
                : item
            )
          })
        } else {
          set({
            items: [...items, {
              _id: product._id,
              name: product.name,
              sku: product.sku || 'N/A',
              customPrice: product.customPrice || product.pricing?.basePrice || 0,
              gstRate: product.gstRate || product.pricing?.gstRate || 18,
              unit: product.unit || product.inventory?.unit || 'pcs',
              minOrderQty: product.minOrderQty || product.inventory?.minOrderQty || 1,
              quantity: Math.max(quantity, product.minOrderQty || product.inventory?.minOrderQty || 1),
              image: product.images?.[0]?.url || product.images?.[0],
              brand: product.brand || '',
              description: product.description || '',
              category: typeof product.category === 'string' ? product.category : (product.category?.level2SubCategory || product.category?.level1MainCategory || product.categoryId?.level2SubCategory || ''),
              mrp: product.mrp || product.pricing?.mrp || product.pricing?.basePrice || 0
            }]
          })
        }
      },

      removeItem: (productId) => {
        set({ items: get().items.filter(item => item._id !== productId) })
      },

      updateQuantity: (productId, quantity) => {
        set({
          items: get().items.map(item =>
            item._id === productId ? { ...item, quantity: Math.max(1, quantity) } : item
          )
        })
      },

      clearCart: () => {
        set({ items: [] })
      },

      getSubtotal: () => {
        return get().items.reduce((sum, item) => sum + ((item.customPrice || 0) * item.quantity), 0)
      },

      getTax: () => {
        return get().items.reduce((sum, item) => 
          sum + ((item.customPrice || 0) * item.quantity * (item.gstRate || 0) / 100), 0
        )
      },

      getGrandTotal: () => {
        return get().getSubtotal() + get().getTax()
      },

      getTotalItems: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0)
      }
    }),
    {
      name: 'cart-storage',
      storage: createJSONStorage(() => ({
        getItem: () => localStorage.getItem(getCartKey()),
        setItem: (_name, value) => localStorage.setItem(getCartKey(), value),
        removeItem: () => localStorage.removeItem(getCartKey())
      }))
    }
  )
)

// When user changes (login/logout), rehydrate cart from the new user's storage
useAuthStore.subscribe((state, prevState) => {
  if (state.user?.id !== prevState.user?.id) {
    useCartStore.persist.rehydrate()
  }
})
