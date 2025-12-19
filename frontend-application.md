# TradeNXT Customer Web Application - Premium Frontend Plan

## Overview
Customer-facing B2B e-commerce web application for TradeNXT platform. Built as a modern, premium React application with role-based access control, real-time order tracking, and seamless integration with the backend API.

## Tech Stack
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite (fast development & build)
- **Styling**: Tailwind CSS 3.4+ with custom design system
- **Typography**: Inter font family (premium, clean)
- **State Management**: Zustand (lightweight, simple)
- **HTTP Client**: Axios with interceptors
- **Routing**: React Router v6
- **Forms**: React Hook Form + Zod validation
- **UI Components**: Headless UI + Radix UI primitives
- **Icons**: Lucide React (consistent, premium icons)
- **Charts**: Recharts with custom styling
- **File Upload**: React Dropzone
- **Date Handling**: date-fns
- **Notifications**: Sonner (modern toast notifications)
- **Analytics**: Google Analytics 4
- **Performance**: Lazy loading for images and components
- **Testing**: Vitest + React Testing Library

## Project Structure
```
tradenxt-web/
├── public/
│   ├── favicon.ico
│   ├── logo.svg
│   └── images/
│       └── placeholder.webp   # Optimized lazy loading placeholder
├── src/
│   ├── components/
│   │   ├── ui/               # Tailwind-based design system
│   │   │   ├── button.tsx    # Premium button variants
│   │   │   ├── card.tsx      # Elegant card components
│   │   │   ├── input.tsx     # Form input components
│   │   │   └── badge.tsx     # Status badges
│   │   ├── layout/           # Layout components
│   │   │   ├── header.tsx    # Premium navigation
│   │   │   ├── sidebar.tsx   # Collapsible sidebar
│   │   │   └── footer.tsx    # Clean footer
│   │   ├── forms/            # Form components
│   │   ├── cards/            # Specialized cards
│   │   │   ├── product-card.tsx
│   │   │   ├── category-card.tsx
│   │   │   └── order-card.tsx
│   │   └── common/           # Shared components
│   ├── pages/
│   │   ├── auth/             # Authentication pages
│   │   ├── dashboard/        # Executive dashboard
│   │   ├── catalog/          # Product catalog
│   │   ├── orders/           # Order management
│   │   ├── profile/          # User management
│   │   └── onboarding/       # Onboarding flow
│   ├── hooks/                # Custom React hooks
│   ├── services/             # API services
│   ├── stores/               # Zustand stores
│   ├── utils/                # Utility functions
│   ├── types/                # TypeScript interfaces
│   ├── lib/                  # Utility libraries
│   │   ├── utils.ts          # Tailwind class utilities
│   │   └── constants.ts      # App constants
│   └── App.tsx
├── tailwind.config.js        # Custom design system
├── package.json
└── vite.config.ts
```

## Premium Design System - Modern B2B Theme

### Tailwind Config (Premium Color Palette)
```javascript
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        // Primary Brand Colors
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe', 
          500: '#0ea5e9',  // Main brand blue
          600: '#0284c7',
          700: '#0369a1',
          900: '#0c4a6e'
        },
        // Neutral Grays (Premium)
        gray: {
          50: '#fafafa',
          100: '#f5f5f5',
          200: '#e5e5e5',
          300: '#d4d4d4',
          400: '#a3a3a3',
          500: '#737373',
          600: '#525252',
          700: '#404040',
          800: '#262626',
          900: '#171717'
        },
        // Status Colors
        success: {
          50: '#f0fdf4',
          500: '#22c55e',
          600: '#16a34a'
        },
        warning: {
          50: '#fffbeb',
          500: '#f59e0b',
          600: '#d97706'
        },
        error: {
          50: '#fef2f2',
          500: '#ef4444',
          600: '#dc2626'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      fontSize: {
        'xs': '0.75rem',
        'sm': '0.875rem', 
        'base': '1rem',
        'lg': '1.125rem',
        'xl': '1.25rem',
        '2xl': '1.5rem',
        '3xl': '1.875rem',
        '4xl': '2.25rem'
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem'
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1rem'
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)',
        'medium': '0 4px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        'strong': '0 10px 40px -10px rgba(0, 0, 0, 0.15)'
      }
    }
  }
}
```

### Typography System (Inter Font)
```css
/* Premium Typography Classes */
.text-display-2xl { @apply text-4xl font-bold tracking-tight; }
.text-display-xl { @apply text-3xl font-bold tracking-tight; }
.text-display-lg { @apply text-2xl font-semibold tracking-tight; }
.text-heading-lg { @apply text-xl font-semibold; }
.text-heading-md { @apply text-lg font-medium; }
.text-body-lg { @apply text-base font-normal; }
.text-body-md { @apply text-sm font-normal; }
.text-body-sm { @apply text-xs font-normal; }
.text-label-lg { @apply text-sm font-medium; }
.text-label-md { @apply text-xs font-medium; }
```

### Premium Component System

#### Button Component
```typescript
// components/ui/button.tsx
interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}

const buttonVariants = {
  primary: 'bg-primary-500 hover:bg-primary-600 text-white shadow-soft hover:shadow-medium',
  secondary: 'bg-gray-100 hover:bg-gray-200 text-gray-900',
  outline: 'border border-gray-300 hover:bg-gray-50 text-gray-700',
  ghost: 'hover:bg-gray-100 text-gray-700',
  destructive: 'bg-error-500 hover:bg-error-600 text-white'
};

const buttonSizes = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm', 
  lg: 'px-6 py-3 text-base',
  xl: 'px-8 py-4 text-lg'
};
```

#### Card Component
```typescript
// components/ui/card.tsx
interface CardProps {
  className?: string;
  hover?: boolean;
  children: React.ReactNode;
}

const Card = ({ className, hover, children }: CardProps) => (
  <div className={cn(
    'bg-white rounded-xl border border-gray-200 shadow-soft',
    hover && 'hover:shadow-medium hover:-translate-y-1 transition-all duration-300',
    className
  )}>
    {children}
  </div>
);
```

#### Category Card Component
```typescript
// components/cards/category-card.tsx
interface CategoryCardProps {
  category: {
    id: string;
    name: string;
    icon: React.ReactNode;
    productCount: number;
    color?: string;
  };
  onClick: (categoryId: string) => void;
}

const CategoryCard = ({ category, onClick }: CategoryCardProps) => (
  <Card 
    hover
    className="p-6 cursor-pointer group bg-gradient-to-br from-primary-50 to-primary-100 border-primary-200"
    onClick={() => onClick(category.id)}
  >
    <div className="flex flex-col items-center text-center space-y-4">
      <div className="w-16 h-16 bg-primary-500 rounded-2xl flex items-center justify-center text-white group-hover:scale-110 transition-transform duration-300">
        {category.icon}
      </div>
      <div>
        <h3 className="text-heading-md text-gray-900">{category.name}</h3>
        <p className="text-body-sm text-gray-500">{category.productCount} products</p>
      </div>
    </div>
  </Card>
);
```

#### Product Card Component
```typescript
// components/cards/product-card.tsx
interface ProductCardProps {
  product: {
    id: string;
    name: string;
    sku: string;
    price: number;
    image: string;
    inStock: boolean;
  };
}

const ProductCard = ({ product }: ProductCardProps) => (
  <Card hover className="overflow-hidden group">
    <div className="aspect-square bg-gray-50 relative overflow-hidden">
      <img 
        src={product.image} 
        alt={product.name}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />
      {!product.inStock && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
          <span className="text-white font-medium">Out of Stock</span>
        </div>
      )}
    </div>
    <div className="p-4 space-y-2">
      <div className="flex items-start justify-between">
        <h3 className="text-heading-md text-gray-900 line-clamp-2">{product.name}</h3>
      </div>
      <p className="text-body-sm text-gray-500">SKU: {product.sku}</p>
      <div className="flex items-center justify-between pt-2">
        <span className="text-heading-lg text-primary-600">₹{product.price.toLocaleString()}</span>
        <Button size="sm" disabled={!product.inStock}>
          Add to Cart
        </Button>
      </div>
    </div>
  </Card>
);
```

### Responsive Design System
```javascript
// Tailwind Breakpoints (Mobile First)
const breakpoints = {
  sm: '640px',   // Small devices
  md: '768px',   // Medium devices  
  lg: '1024px',  // Large devices
  xl: '1280px',  // Extra large devices
  '2xl': '1536px' // 2X large devices
};
```

### Layout Components
```typescript
// components/layout/header.tsx
const Header = () => (
  <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between h-16">
        <div className="flex items-center space-x-8">
          <Logo className="h-8 w-auto" />
          <nav className="hidden md:flex space-x-6">
            <NavLink href="/catalog">Catalog</NavLink>
            <NavLink href="/orders">Orders</NavLink>
          </nav>
        </div>
        <div className="flex items-center space-x-4">
          <SearchButton />
          <CartButton />
          <UserMenu />
        </div>
      </div>
    </div>
  </header>
);

// components/layout/sidebar.tsx
const Sidebar = () => (
  <aside className="w-64 bg-gray-50 border-r border-gray-200 h-full">
    <div className="p-6 space-y-6">
      <CategoryTree />
      <FilterPanel />
    </div>
  </aside>
);
```

### Premium Layout Strategy
- **Tailwind CSS Grid**: Responsive grid system with custom breakpoints
- **Sticky Navigation**: Glass morphism header with backdrop blur
- **Touch Optimization**: 44px minimum touch targets, gesture-friendly
- **Progressive Enhancement**: Mobile-first with desktop enhancements
- **Performance**: Lazy loading, image optimization, code splitting

## User Roles & Access Control

### Role Hierarchy
1. **Customer Admin** - Full access to customer data and settings
2. **Approver** - Can approve/reject orders within limits
3. **Purchaser** - Can create and manage orders
4. **Viewer** - Read-only access to orders and catalog

### Permission Matrix
```typescript
interface RolePermissions {
  catalog: {
    view: boolean;
    search: boolean;
    viewPrices: boolean;
  };
  orders: {
    create: boolean;
    view: boolean;
    edit: boolean;
    approve: boolean;
    cancel: boolean;
  };
  users: {
    view: boolean;
    create: boolean;
    edit: boolean;
    deactivate: boolean;
  };
  settings: {
    view: boolean;
    edit: boolean;
  };
}
```

## B2B-Specific Features

### Multi-Location Support
- Location-based product catalogs
- Location-specific pricing
- Budget tracking per location
- Delivery address management

### Approval Workflows
- Multi-level approval matrix
- Budget-based approval routing
- Email notifications for approvers
- Approval history tracking

### Bulk Operations
- Bulk product selection
- Bulk add to cart
- Bulk reordering from history
- CSV import for large orders

### Advanced Search & Filtering
- SKU-based search
- Category hierarchy navigation
- Brand and specification filters
- Price range filtering
- Availability status

## Core Features & Pages

### 1. Authentication System
**Pages**: `/login`, `/forgot-password`, `/reset-password`

**Features**:
- JWT-based authentication
- Remember me functionality
- Password strength validation
- Account lockout protection
- Multi-factor authentication (future)

### 2. Dashboard Home (B2B Executive Summary)
**Page**: `/dashboard`

**Features**:
- Executive summary cards (orders, spend, savings)
- Budget utilization with location breakdown
- Recent orders with approval status
- Quick reorder from favorites
- Pending approvals (for approvers)
- Notifications and alerts
- Monthly spend trends

### 3. Product Catalog (Dynamic Customer-Specific)
**Pages**: `/catalog`, `/catalog/category/:id`, `/product/:id`

**Features**:
- Dynamic category navigation based on customer contract
- Customer-specific product catalog visibility
- SKU-based search for quick reordering
- Product comparison (up to 4 items)
- Bulk selection with quantity input
- Favorites list for frequently ordered items
- Role-based price visibility
- Stock status indicators

**Dynamic Category System**:
- Categories loaded from customer's assigned catalog
- Only contracted products visible to customer
- Category hierarchy based on customer's business needs
- Flexible category structure (not limited to office supplies)
- Admin-configurable category assignments per customer

**Components**:
```typescript
// ProductGrid.tsx
// ProductCard.tsx
// ProductDetails.tsx
// CategorySidebar.tsx
// SearchFilters.tsx
// ProductComparison.tsx
```

**Search & Filter Options**:
- Category hierarchy
- Brand filtering
- Price range
- Specifications
- Availability status
- Sort by: price, name, popularity

### 4. Shopping Cart & Checkout
**Pages**: `/cart`, `/checkout`

**Features**:
- Cart persistence
- Quantity validation (min/max order qty)
- Real-time price calculation
- GST breakdown
- Delivery address selection
- PO number upload
- Order notes

### 5. Order Management
**Pages**: `/orders`, `/orders/:id`

**Features**:
- Order listing with filters
- Order status tracking
- Approval workflow visualization
- Document uploads
- Order history
- Reorder functionality
- Export to PDF/Excel
### 6. User Profile & Settings
**Pages**: `/profile`, `/settings`

**Features**:
- Profile information management
- Password change
- Notification preferences
- Location access management
- Download order history

**Components**:
```typescript
// ProfileForm.tsx
// PasswordChangeForm.tsx
// NotificationSettings.tsx
// LocationAccess.tsx
```

### 7. Customer Onboarding (Admin Only)
**Pages**: `/onboarding`

**Features**:
- Step-by-step onboarding wizard
- Document upload
- User creation
- Location setup
- Catalog assignment

**Components**:
```typescript
// OnboardingWizard.tsx
// StepIndicator.tsx
// DocumentUpload.tsx
// UserCreationForm.tsx
```

## State Management Architecture

### Zustand Stores

```typescript
// authStore.ts
interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (credentials: LoginData) => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
}

// catalogStore.ts (Dynamic Customer Catalog)
interface CatalogState {
  categories: Category[];
  products: Product[];
  customerCatalog: CustomerCatalog | null;
  filters: FilterState;
  searchQuery: string;
  setCustomerCatalog: (catalog: CustomerCatalog) => void;
  fetchCustomerCategories: () => Promise<void>;
  fetchCustomerProducts: (categoryId?: string) => Promise<void>;
  setFilters: (filters: FilterState) => void;
  setSearchQuery: (query: string) => void;
}

interface CustomerCatalog {
  id: string;
  customerId: string;
  name: string;
  type: 'full_catalog' | 'restricted' | 'custom';
  categories: CategoryAssignment[];
  products: ProductAssignment[];
}

interface CategoryAssignment {
  categoryId: string;
  isEnabled: boolean;
  displayOrder: number;
  customName?: string;
  locationIds?: string[];
}

// cartStore.ts
interface CartState {
  items: CartItem[];
  addItem: (product: Product, quantity: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  getTotalAmount: () => number;
}

// catalogStore.ts
interface CatalogState {
  products: Product[];
  categories: Category[];
  filters: FilterState;
  searchQuery: string;
  setFilters: (filters: FilterState) => void;
  setSearchQuery: (query: string) => void;
  fetchProducts: () => Promise<void>;
}

// orderStore.ts
interface OrderState {
  orders: Order[];
  currentOrder: Order | null;
  fetchOrders: () => Promise<void>;
  createOrder: (orderData: CreateOrderData) => Promise<void>;
  approveOrder: (orderId: string, comments?: string) => Promise<void>;
}
```

## API Integration

### Service Layer
```typescript
// api/auth.service.ts
export const authService = {
  login: (credentials: LoginData) => api.post('/auth/login', credentials),
  logout: () => api.post('/auth/logout'),
  refreshToken: () => api.post('/auth/refresh-token'),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
};

// api/catalog.service.ts
export const catalogService = {
  getProducts: (params: ProductFilters) => api.get('/products', { params }),
  getProduct: (id: string) => api.get(`/products/${id}`),
  getCategories: () => api.get('/categories'),
  searchProducts: (query: string) => api.get(`/products/search?q=${query}`),
};

// api/order.service.ts
export const orderService = {
  getOrders: (params: OrderFilters) => api.get('/orders', { params }),
  getOrder: (id: string) => api.get(`/orders/${id}`),
  createOrder: (data: CreateOrderData) => api.post('/orders', data),
  approveOrder: (id: string, data: ApprovalData) => api.put(`/orders/${id}/approve`, data),
};
```

### HTTP Interceptors
```typescript
// Request interceptor for auth token
api.interceptors.request.use((config) => {
  const token = authStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await authStore.getState().refreshToken();
      return api.request(error.config);
    }
    return Promise.reject(error);
  }
);
```

## UI/UX Design System

### Color Palette
```css
:root {
  /* Primary Colors */
  --primary-50: #eff6ff;
  --primary-500: #3b82f6;
  --primary-600: #2563eb;
  --primary-700: #1d4ed8;

  /* Secondary Colors */
  --secondary-50: #f8fafc;
  --secondary-500: #64748b;
  --secondary-600: #475569;

  /* Status Colors */
  --success-500: #10b981;
  --warning-500: #f59e0b;
  --error-500: #ef4444;
  --info-500: #06b6d4;
}
```

### Typography Scale
```css
.text-xs { font-size: 0.75rem; }
.text-sm { font-size: 0.875rem; }
.text-base { font-size: 1rem; }
.text-lg { font-size: 1.125rem; }
.text-xl { font-size: 1.25rem; }
.text-2xl { font-size: 1.5rem; }
.text-3xl { font-size: 1.875rem; }
```

### Component Library
```typescript
// Button variants
type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

// Input components
interface InputProps {
  label?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}

// Card component
interface CardProps {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}
```

## Responsive Design

### Breakpoints
```css
/* Mobile First Approach */
sm: 640px   /* Small devices */
md: 768px   /* Medium devices */
lg: 1024px  /* Large devices */
xl: 1280px  /* Extra large devices */
2xl: 1536px /* 2X large devices */
```

### Layout Strategy
- Mobile-first responsive design
- Collapsible sidebar navigation
- Touch-friendly interface elements
- Optimized for tablet usage
- Progressive web app capabilities

## Performance Optimization
## Development Phases

## Phase 1: Foundation & Setup (Week 1-2) - DETAILED

### 1.1 Project Initialization
```bash
# Create Vite React TypeScript project
npm create vite@latest tradenxt-web -- --template react-ts
cd tradenxt-web
npm install

# Install core dependencies
npm install tailwindcss @tailwindcss/forms @tailwindcss/typography tailwindcss-animate
npm install @headlessui/react @radix-ui/react-dialog @radix-ui/react-dropdown-menu
npm install lucide-react clsx tailwind-merge
npm install react-router-dom react-hook-form @hookform/resolvers zod
npm install axios zustand
npm install sonner react-dropzone date-fns
npm install recharts

# Dev dependencies
npm install -D @types/node autoprefixer postcss
npm install -D vitest @testing-library/react @testing-library/jest-dom
```

### 1.2 Tailwind CSS Configuration
```javascript
// tailwind.config.js
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          900: '#0c4a6e'
        },
        gray: {
          50: '#fafafa',
          100: '#f5f5f5',
          200: '#e5e5e5',
          300: '#d4d4d4',
          400: '#a3a3a3',
          500: '#737373',
          600: '#525252',
          700: '#404040',
          800: '#262626',
          900: '#171717'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)',
        'medium': '0 4px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
      }
    }
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
    require('tailwindcss-animate')
  ]
}
```

### 1.3 Core UI Components
```typescript
// src/lib/utils.ts
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// src/components/ui/button.tsx
import { cn } from '@/lib/utils'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive'
  size?: 'sm' | 'md' | 'lg'
}

const Button = ({ className, variant = 'primary', size = 'md', ...props }: ButtonProps) => {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
        'disabled:pointer-events-none disabled:opacity-50',
        {
          'bg-primary-500 text-white hover:bg-primary-600 shadow-soft': variant === 'primary',
          'bg-gray-100 text-gray-900 hover:bg-gray-200': variant === 'secondary',
          'border border-gray-300 bg-white hover:bg-gray-50': variant === 'outline',
          'hover:bg-gray-100 text-gray-700': variant === 'ghost',
          'bg-red-500 text-white hover:bg-red-600': variant === 'destructive'
        },
        {
          'h-8 px-3 text-sm': size === 'sm',
          'h-10 px-4 text-sm': size === 'md',
          'h-12 px-6 text-base': size === 'lg'
        },
        className
      )}
      {...props}
    />
  )
}

// src/components/ui/card.tsx
interface CardProps {
  className?: string
  children: React.ReactNode
}

const Card = ({ className, children }: CardProps) => (
  <div className={cn('rounded-xl border border-gray-200 bg-white shadow-soft', className)}>
    {children}
  </div>
)

const CardHeader = ({ className, children }: CardProps) => (
  <div className={cn('flex flex-col space-y-1.5 p-6', className)}>
    {children}
  </div>
)

const CardContent = ({ className, children }: CardProps) => (
  <div className={cn('p-6 pt-0', className)}>
    {children}
  </div>
)
```

### 1.4 Routing Setup
```typescript
// src/App.tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider } from './contexts/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import LoginPage from './pages/auth/LoginPage'
import DashboardPage from './pages/dashboard/DashboardPage'
import Layout from './components/layout/Layout'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-gray-50">
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Routes>
                      <Route path="/dashboard" element={<DashboardPage />} />
                      {/* More routes will be added in Phase 2 */}
                    </Routes>
                  </Layout>
                </ProtectedRoute>
              }
            />
          </Routes>
        </div>
        <Toaster position="top-right" />
      </AuthProvider>
    </BrowserRouter>
  )
}
```

### 1.5 Authentication System
```typescript
// src/stores/authStore.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authService } from '@/services/auth.service'

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  customerId: string
}

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  refreshToken: () => Promise<void>
}

export const useAuthStore = create<AuthState>()(n  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      
      login: async (email: string, password: string) => {
        try {
          const response = await authService.login({ email, password })
          set({
            user: response.data.user,
            token: response.data.token,
            isAuthenticated: true
          })
        } catch (error) {
          throw error
        }
      },
      
      logout: () => {
        set({ user: null, token: null, isAuthenticated: false })
      },
      
      refreshToken: async () => {
        try {
          const response = await authService.refreshToken()
          set({ token: response.data.token })
        } catch (error) {
          get().logout()
        }
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ token: state.token, user: state.user })
    }
  )
)
```

### 1.6 API Service Layer
```typescript
// src/services/api.ts
import axios from 'axios'
import { useAuthStore } from '@/stores/authStore'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  timeout: 10000
})

// Request interceptor
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const authStore = useAuthStore.getState()
      try {
        await authStore.refreshToken()
        return api.request(error.config)
      } catch {
        authStore.logout()
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api

// src/services/auth.service.ts
import api from './api'

export const authService = {
  login: (credentials: { email: string; password: string }) =>
    api.post('/auth/login', credentials),
  
  logout: () => api.post('/auth/logout'),
  
  refreshToken: () => api.post('/auth/refresh-token'),
  
  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email })
}
```

### 1.7 Environment Configuration
```bash
# .env
VITE_API_BASE_URL=http://localhost:3000/api
VITE_APP_VERSION=1.0.0
VITE_ENABLE_ANALYTICS=false
```

### Phase 1 Deliverables:
- [x] Vite + React + TypeScript project setup
- [x] Tailwind CSS with premium design system
- [x] Core UI components (Button, Card, Input)
- [x] React Router with protected routes
- [x] Zustand authentication store
- [x] Axios API service with interceptors
- [x] Basic login page with modern UI
- [x] Layout structure
- [x] Environment configuration

### Phase 1 Review Checklist:
1. ✅ Project builds without errors
2. ✅ Tailwind CSS properly configured
3. ✅ Authentication flow works
4. ✅ API integration setup
5. ✅ Responsive design foundation
6. ✅ TypeScript types defined
7. ✅ Error handling implemented

**Ready for Phase 2 Review? Please confirm before proceeding to Phase 2: Core Features.**

### Phase 2: Core Features (Week 3-4) - PENDING REVIEW
- [ ] Dashboard with executive summary
- [ ] Dynamic customer catalog system
- [ ] Product grid with lazy loading
- [ ] Shopping cart with persistence
- [ ] Basic order creation flow
- [ ] User profile management

### Phase 3: Advanced Features (Week 5-6)
- [ ] Order management & tracking
- [ ] Approval workflow UI
- [ ] Document upload system
- [ ] Advanced filtering & sorting
- [ ] Bulk operations

### Phase 4: Polish & Optimization (Week 7-8)
- [ ] Performance optimization
- [ ] Mobile responsiveness
- [ ] Accessibility improvements
- [ ] Error handling & loading states
- [ ] Testing & bug fixes

## Key Differentiators for B2B Office Supplies

### 1. Dynamic Catalog Features
- **Customer-Specific Categories**: Dynamic categories based on customer contracts
- **Flexible Product Range**: Not limited to office supplies - any B2B products
- **Contract-Based Visibility**: Only show products customer has access to
- **Custom Category Names**: Customer-specific category naming
- **Multi-Location**: Support for companies with multiple office locations

### 2. Business Process Integration
- **Approval Workflows**: Built-in approval matrix for corporate purchasing
- **Budget Controls**: Real-time budget tracking and enforcement
- **Purchase Orders**: PO number integration and document management
- **Vendor Management**: Support for multiple suppliers per category

### 3. User Experience Optimization
- **Quick Reordering**: SKU-based search for repeat purchases
- **Favorites Management**: Save frequently ordered office supplies
- **Bulk Operations**: Select and order multiple items efficiently
- **Mobile Optimization**: Responsive design for on-the-go ordering

### 4. Performance & Scalability
- **Lazy Loading**: Optimized for large product catalogs
- **Caching Strategy**: Fast loading of frequently accessed items
- **Progressive Web App**: Offline browsing capabilities
- **Analytics Integration**: Track usage patterns and optimize inventory

## Implementation Priority

### High Priority (MVP)
1. Authentication & role-based access
2. Dynamic customer-specific catalog system
3. Category management with customer assignments
3. Shopping cart & checkout with PO support
4. Basic order management
5. Budget tracking

### Medium Priority
1. Approval workflows
2. Advanced search & filtering
3. Bulk operations
4. Document management
5. Reporting & analytics

### Low Priority (Future)
1. Mobile app
2. AI recommendations
3. Voice ordering
4. Advanced integrations
5. Augmented reality features

This premium frontend plan provides a comprehensive roadmap for building a modern, scalable, and user-friendly B2B e-commerce web application with dynamic customer-specific catalogs, focusing on premium design, performance, and flexible corporate purchasing workflows that adapt to any industry or product type based on customer contracts.