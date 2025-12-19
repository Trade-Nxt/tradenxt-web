const express = require('express')
const cors = require('cors')
const app = express()

app.use(cors())
app.use(express.json())
app.use(express.static('public'))

// Mock users from seedData
const users = [
  {
    id: '1',
    email: 'admin@tradenxt.com',
    password: 'admin123',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    customerId: 'customer-1'
  },
  {
    id: '2',
    email: 'buyer@company.com',
    password: 'buyer123',
    firstName: 'John',
    lastName: 'Buyer',
    role: 'buyer',
    customerId: 'customer-2'
  }
]

// Mock products data
const products = [
  {
    _id: '1',
    name: 'Industrial Steel Pipes',
    description: 'High-quality steel pipes for industrial use',
    basePrice: 349.99,
    customPrice: 299.99,
    category: { _id: 'cat1', name: 'Industrial' },
    gstRate: 5,
    inStock: true,
    images: ['data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjNEE1NTY4Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtc2l6ZT0iMTYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIiBmaWxsPSJ3aGl0ZSI+U3RlZWwgUGlwZXM8L3RleHQ+PC9zdmc+'],
    sku: 'ISP-001'
  },
  {
    _id: '2',
    name: 'Commercial LED Lights',
    description: 'Energy-efficient LED lighting solutions',
    basePrice: 99.99,
    customPrice: 89.99,
    category: { _id: 'cat2', name: 'Electronics' },
    gstRate: 18,
    inStock: true,
    images: ['data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMkQzNzQ4Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtc2l6ZT0iMTYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIiBmaWxsPSJ3aGl0ZSI+TEVEIExpZ2h0czwvdGV4dD48L3N2Zz4='],
    sku: 'LED-002'
  },
  {
    _id: '3',
    name: 'Office Furniture Set',
    description: 'Complete office furniture package',
    basePrice: 1499.99,
    customPrice: 1299.99,
    category: { _id: 'cat3', name: 'Furniture' },
    gstRate: 5,
    inStock: true,
    images: ['data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMkI2Q0IwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtc2l6ZT0iMTYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIiBmaWxsPSJ3aGl0ZSI+T2ZmaWNlIEZ1cm5pdHVyZTwvdGV4dD48L3N2Zz4='],
    sku: 'OFS-003'
  },
  {
    _id: '4',
    name: 'Power Tools Kit',
    description: 'Professional grade power tools',
    basePrice: 599.99,
    customPrice: 549.99,
    category: { _id: 'cat4', name: 'Tools' },
    gstRate: 5,
    inStock: true,
    images: ['data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjQzUzMDMwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtc2l6ZT0iMTYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIiBmaWxsPSJ3aGl0ZSI+UG93ZXIgVG9vbHM8L3RleHQ+PC9zdmc+'],
    sku: 'PTK-004'
  },
  {
    _id: '5',
    name: 'Safety Equipment Bundle',
    description: 'Complete safety gear for industrial work',
    basePrice: 199.99,
    customPrice: 179.99,
    category: { _id: 'cat1', name: 'Industrial' },
    gstRate: 5,
    inStock: true,
    images: ['data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMzhBMTY5Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtc2l6ZT0iMTYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIiBmaWxsPSJ3aGl0ZSI+U2FmZXR5IEVxdWlwbWVudDwvdGV4dD48L3N2Zz4='],
    sku: 'SEB-005'
  }
]

app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body
  
  const user = users.find(u => u.email === email && u.password === password)
  
  if (user) {
    const { password: _, ...userWithoutPassword } = user
    res.json({
      data: {
        user: userWithoutPassword,
        accessToken: `jwt-token-${user.id}`
      }
    })
  } else {
    res.status(401).json({ error: 'Invalid credentials' })
  }
})

// Products endpoint
app.get('/api/v1/catalog/products', (req, res) => {
  res.json({
    products: products,
    total: products.length
  })
})

// Single product endpoint
app.get('/api/v1/catalog/products/:id', (req, res) => {
  const product = products.find(p => p._id === req.params.id)
  if (product) {
    res.json({ product })
  } else {
    res.status(404).json({ error: 'Product not found' })
  }
})

app.listen(5000, () => {
  console.log('Backend server running on http://localhost:5000')
})