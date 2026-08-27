import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import db from './db.js';
import { getReportData } from './report.js';
import { generatePdf } from './pdf.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, '..');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/reports', async (req, res) => {
  try {
    const force = req.body?.force === true;
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Check for idempotency
    if (!force) {
      const existing = db.prepare(`
        SELECT id, path 
        FROM reports 
        WHERE date(created_at) = ?
        ORDER BY id DESC LIMIT 1
      `).get(todayStr);

      if (existing) {
        return res.status(200).json({
          id: existing.id,
          file: `/reports/${existing.id}/file`
        });
      }
    }

    const reportData = getReportData();
    const timestamp = Date.now();
    const relativePath = `reports/report-${timestamp}.pdf`;
    const absolutePath = path.join(projectRoot, relativePath);

    await generatePdf(reportData, absolutePath);

    const insertResult = db.prepare('INSERT INTO reports (path, created_at) VALUES (?, datetime(\'now\'))').run(relativePath);
    const newId = insertResult.lastInsertRowid;

    res.status(201).json({
      id: newId,
      file: `/reports/${newId}/file`
    });

  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({ error: 'Internal server error during PDF generation' });
  }
});

app.get('/reports/:id', (req, res) => {
  try {
    const { id } = req.params;
    const report = db.prepare('SELECT id, path, created_at FROM reports WHERE id = ?').get(id);
    
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    res.json({
      id: report.id,
      created_at: report.created_at,
      file: `/reports/${report.id}/file`
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/reports/:id/file', (req, res) => {
  try {
    const { id } = req.params;
    const report = db.prepare('SELECT path FROM reports WHERE id = ?').get(id);
    
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const absolutePath = path.join(projectRoot, report.path);
    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({ error: 'PDF file not found on disk' });
    }

    res.sendFile(absolutePath);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
setInterval(() => {}, 1000 * 60 * 60);