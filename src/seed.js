import db from './db.js';

const products = [
  'Wireless Mouse',
  'Mechanical Keyboard',
  'HD Monitor',
  'USB-C Hub',
  'Noise Cancelling Headphones',
  'Ergonomic Chair'
];

const firstNames = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Heidi', 'Ivan', 'Judy'];
const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];

function randomDateWithinLast30Days() {
  const now = new Date();
  const past = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const randomTime = past.getTime() + Math.random() * (now.getTime() - past.getTime());
  return new Date(randomTime).toISOString();
}

function seed() {
  // Delete existing orders
  db.exec('DELETE FROM orders');

  const insert = db.prepare('INSERT INTO orders (customer, product, amount, created_at) VALUES (?, ?, ?, ?)');

  for (let i = 0; i < 200; i++) {
    const customer = `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
    const product = products[Math.floor(Math.random() * products.length)];
    const amount = (Math.random() * (200 - 5) + 5).toFixed(2);
    const createdAt = randomDateWithinLast30Days();

    insert.run(customer, product, parseFloat(amount), createdAt);
  }

  console.log('Seeded ~200 orders successfully.');
}

seed();
