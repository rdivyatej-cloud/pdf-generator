import db from './db.js';

export function getReportData() {
  const totalOrdersResult = db.prepare('SELECT COUNT(*) as total FROM orders').get();
  
  const totalRevenueResult = db.prepare('SELECT SUM(amount) as revenue FROM orders').get();
  
  const topProducts = db.prepare(`
    SELECT product, SUM(amount) as revenue 
    FROM orders 
    GROUP BY product 
    ORDER BY revenue DESC 
    LIMIT 5
  `).all();
  
  // Orders per day for the last 7 days
  const ordersPerDay = db.prepare(`
    SELECT date(created_at) as day, COUNT(*) as count 
    FROM orders 
    WHERE created_at >= date('now', '-7 days')
    GROUP BY day 
    ORDER BY day ASC
  `).all();

  const allOrders = db.prepare(`
    SELECT id, customer, product, amount, date(created_at) as date
    FROM orders
    ORDER BY created_at DESC
  `).all();

  return {
    totalOrders: totalOrdersResult.total,
    totalRevenue: totalRevenueResult.revenue || 0,
    topProducts,
    ordersPerDay,
    allOrders
  };
}
