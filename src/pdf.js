import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function generatePdf(reportData, outputPath) {
  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Sales Report</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        h1, h2 { color: #333; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        
        /* Print specific styles for page breaks */
        @media print {
          table { page-break-inside: auto; }
          tr { break-inside: avoid; page-break-inside: avoid; }
          thead { display: table-header-group; }
          tfoot { display: table-footer-group; }
        }
      </style>
    </head>
    <body>
      <h1>Sales Report</h1>
      <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
      
      <p><strong>Total Orders:</strong> ${reportData.totalOrders}</p>
      <p><strong>Total Revenue:</strong> $${reportData.totalRevenue.toFixed(2)}</p>

      <h2>Top 5 Products by Revenue</h2>
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th>Revenue</th>
          </tr>
        </thead>
        <tbody>
          ${reportData.topProducts.map(p => `
            <tr>
              <td>${p.product}</td>
              <td>$${p.revenue.toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <h2>Orders Per Day (Last 7 Days)</h2>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Orders</th>
          </tr>
        </thead>
        <tbody>
          ${reportData.ordersPerDay.map(d => `
            <tr>
              <td>${d.day}</td>
              <td>${d.count}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <h2>All Orders</h2>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Date</th>
            <th>Customer</th>
            <th>Product</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          ${reportData.allOrders.map(o => `
            <tr>
              <td>${o.id}</td>
              <td>${o.date}</td>
              <td>${o.customer}</td>
              <td>${o.product}</td>
              <td>$${o.amount.toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </body>
    </html>
  `;

  // Ensure reports directory exists
  const reportsDir = path.dirname(outputPath);
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  await page.setContent(html, { waitUntil: 'networkidle' });
  
  await page.pdf({
    path: outputPath,
    format: 'A4',
    printBackground: true
  });

  await browser.close();
}
