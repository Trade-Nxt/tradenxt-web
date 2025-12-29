const express = require('express')
const cors = require('cors')
const app = express()

app.use(cors())
app.use(express.json())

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
    inStock: true,
    images: ['/api/placeholder/300/200'],
    sku: 'ISP-001'
  },
  {
    _id: '2',
    name: 'Commercial LED Lights',
    description: 'Energy-efficient LED lighting solutions',
    basePrice: 99.99,
    customPrice: 89.99,
    category: { _id: 'cat2', name: 'Electronics' },
    inStock: true,
    images: ['/api/placeholder/300/200'],
    sku: 'LED-002'
  },
  {
    _id: '3',
    name: 'Office Furniture Set',
    description: 'Complete office furniture package',
    basePrice: 1499.99,
    customPrice: 1299.99,
    category: { _id: 'cat3', name: 'Furniture' },
    inStock: true,
    images: ['/api/placeholder/300/200'],
    sku: 'OFS-003'
  },
  {
    _id: '4',
    name: 'Power Tools Kit',
    description: 'Professional grade power tools',
    basePrice: 599.99,
    customPrice: 549.99,
    category: { _id: 'cat4', name: 'Tools' },
    inStock: true,
    images: ['/api/placeholder/300/200'],
    sku: 'PTK-004'
  },
  {
    _id: '5',
    name: 'Safety Equipment Bundle',
    description: 'Complete safety gear for industrial work',
    basePrice: 199.99,
    customPrice: 179.99,
    category: { _id: 'cat1', name: 'Industrial' },
    inStock: true,
    images: ['/api/placeholder/300/200'],
    sku: 'SEB-005'
  }
]

// Mock branches data
let branches = [
  {
    _id: '6942558199be39c8e8607dab',
    branchName: 'Main Branch',
    branchCode: 'MB001',
    contactDetails: {
      email: 'main@company.com',
      phone: '+1234567890'
    },
    addresses: {
      billing: {
        city: 'New York',
        state: 'NY'
      }
    },
    isActive: true,
    createdAt: '2024-01-01T00:00:00.000Z'
  },
  {
    _id: '6942558199be39c8e8607dac',
    branchName: 'West Branch',
    branchCode: 'WB002',
    contactDetails: {
      email: 'west@company.com',
      phone: '+1234567891'
    },
    addresses: {
      billing: {
        city: 'Los Angeles',
        state: 'CA'
      }
    },
    isActive: true,
    createdAt: '2024-01-02T00:00:00.000Z'
  },
  {
    _id: '694b9f24eee81828c6939817',
    branchName: 'East Branch',
    branchCode: 'EB003',
    contactDetails: {
      email: 'east@company.com',
      phone: '+1234567892'
    },
    addresses: {
      billing: {
        city: 'Miami',
        state: 'FL'
      }
    },
    isActive: true,
    createdAt: '2024-01-03T00:00:00.000Z'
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

// Branch endpoints
app.get('/api/v1/branches', (req, res) => {
  res.json({ branches })
})

app.delete('/api/v1/branches/:id', (req, res) => {
  const branchId = req.params.id
  const branchIndex = branches.findIndex(b => b._id === branchId)
  
  if (branchIndex === -1) {
    return res.status(404).json({ error: 'Branch not found' })
  }
  
  branches.splice(branchIndex, 1)
  res.json({ message: 'Branch deleted successfully' })
})

app.listen(5000, () => {
  console.log('Backend server running on http://localhost:5000')
})