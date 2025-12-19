export const seedData = {
  users: [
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
  ],

  products: [
    {
      id: '1',
      name: 'Industrial Steel Pipes',
      description: 'High-quality steel pipes for industrial use',
      price: 299.99,
      category: 'Industrial',
      stock: 150,
      image: '/api/placeholder/300/200',
      sku: 'ISP-001'
    },
    {
      id: '2',
      name: 'Commercial LED Lights',
      description: 'Energy-efficient LED lighting solutions',
      price: 89.99,
      category: 'Electronics',
      stock: 75,
      image: '/api/placeholder/300/200',
      sku: 'LED-002'
    },
    {
      id: '3',
      name: 'Office Furniture Set',
      description: 'Complete office furniture package',
      price: 1299.99,
      category: 'Furniture',
      stock: 25,
      image: '/api/placeholder/300/200',
      sku: 'OFS-003'
    }
  ],

  categories: [
    { id: '1', name: 'Industrial', count: 45 },
    { id: '2', name: 'Electronics', count: 32 },
    { id: '3', name: 'Furniture', count: 18 },
    { id: '4', name: 'Tools', count: 67 }
  ],

  orders: [
    {
      id: '1',
      customerId: 'customer-1',
      status: 'delivered',
      total: 599.98,
      items: [
        { productId: '1', quantity: 2, price: 299.99 }
      ],
      createdAt: '2024-01-15T10:30:00Z'
    }
  ]
}