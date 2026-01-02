export const seedData = {
  users: [
    {
      id: '1',
      email: 'john@gmail.com',
      password: 'john@gmail.com',
      firstName: 'John',
      lastName: 'Admin',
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
    // Industrial Category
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
      name: 'Heavy Duty Conveyor Belt',
      description: 'Durable conveyor belt for manufacturing',
      price: 1599.99,
      category: 'Industrial',
      stock: 45,
      image: '/api/placeholder/300/200',
      sku: 'HDB-002'
    },
    {
      id: '3',
      name: 'Industrial Welding Machine',
      description: 'Professional grade welding equipment',
      price: 2499.99,
      category: 'Industrial',
      stock: 12,
      image: '/api/placeholder/300/200',
      sku: 'IWM-003'
    },
    // Electronics Category
    {
      id: '4',
      name: 'Commercial LED Lights',
      description: 'Energy-efficient LED lighting solutions',
      price: 89.99,
      category: 'Electronics',
      stock: 75,
      image: '/api/placeholder/300/200',
      sku: 'LED-004'
    },
    {
      id: '5',
      name: 'Security Camera System',
      description: '8-channel HD security camera system',
      price: 799.99,
      category: 'Electronics',
      stock: 28,
      image: '/api/placeholder/300/200',
      sku: 'SCS-005'
    },
    {
      id: '6',
      name: 'Network Switch 24-Port',
      description: 'Managed Gigabit Ethernet switch',
      price: 349.99,
      category: 'Electronics',
      stock: 35,
      image: '/api/placeholder/300/200',
      sku: 'NSW-006'
    },
    // Furniture Category
    {
      id: '7',
      name: 'Office Furniture Set',
      description: 'Complete office furniture package',
      price: 1299.99,
      category: 'Furniture',
      stock: 25,
      image: '/api/placeholder/300/200',
      sku: 'OFS-007'
    },
    {
      id: '8',
      name: 'Executive Conference Table',
      description: 'Premium wooden conference table for 12 people',
      price: 2199.99,
      category: 'Furniture',
      stock: 8,
      image: '/api/placeholder/300/200',
      sku: 'ECT-008'
    },
    {
      id: '9',
      name: 'Ergonomic Office Chairs',
      description: 'Set of 6 ergonomic office chairs',
      price: 899.99,
      category: 'Furniture',
      stock: 42,
      image: '/api/placeholder/300/200',
      sku: 'EOC-009'
    },
    // Tools Category
    {
      id: '10',
      name: 'Professional Tool Kit',
      description: '150-piece professional mechanic tool set',
      price: 449.99,
      category: 'Tools',
      stock: 67,
      image: '/api/placeholder/300/200',
      sku: 'PTK-010'
    },
    {
      id: '11',
      name: 'Cordless Drill Set',
      description: 'Heavy-duty cordless drill with accessories',
      price: 199.99,
      category: 'Tools',
      stock: 89,
      image: '/api/placeholder/300/200',
      sku: 'CDS-011'
    },
    {
      id: '12',
      name: 'Hydraulic Jack Set',
      description: '3-ton hydraulic floor jack with stands',
      price: 329.99,
      category: 'Tools',
      stock: 23,
      image: '/api/placeholder/300/200',
      sku: 'HJS-012'
    },
    // Safety Equipment Category
    {
      id: '13',
      name: 'Safety Helmet Pack',
      description: 'Pack of 10 industrial safety helmets',
      price: 149.99,
      category: 'Safety',
      stock: 156,
      image: '/api/placeholder/300/200',
      sku: 'SHP-013'
    },
    {
      id: '14',
      name: 'Fire Extinguisher Set',
      description: 'Set of 4 ABC dry chemical fire extinguishers',
      price: 299.99,
      category: 'Safety',
      stock: 78,
      image: '/api/placeholder/300/200',
      sku: 'FES-014'
    },
    {
      id: '15',
      name: 'First Aid Station',
      description: 'Complete workplace first aid station',
      price: 189.99,
      category: 'Safety',
      stock: 34,
      image: '/api/placeholder/300/200',
      sku: 'FAS-015'
    }
  ],

  categories: [
    { id: '1', name: 'Industrial', count: 3 },
    { id: '2', name: 'Electronics', count: 3 },
    { id: '3', name: 'Furniture', count: 3 },
    { id: '4', name: 'Tools', count: 3 },
    { id: '5', name: 'Safety', count: 3 }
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