import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';

let db = null;

/**
 * Initialize the database lazily to ensure app paths are ready
 */
function ensureDb() {
    if (db) return db;

    try {
        // 1. Determine the best directory for reports
        // For Portable apps, we want it next to the EXE, not in the temp extraction folder
        let baseDir = app.isPackaged ? path.dirname(app.getPath('exe')) : process.cwd();

        // Check if we are running as a portable executable (Win)
        if (process.env.PORTABLE_EXECUTABLE_DIR) {
            baseDir = process.env.PORTABLE_EXECUTABLE_DIR;
            console.log(`[Database] Detected Portable environment, using: ${baseDir}`);
        }

        let reportsDir = path.join(baseDir, 'reports');

        // 2. Check if we can write to this directory
        try {
            if (!fs.existsSync(reportsDir)) {
                fs.mkdirSync(reportsDir, { recursive: true });
            }
            // Test write permission
            const testFile = path.join(reportsDir, '.write_test');
            fs.writeFileSync(testFile, 'test');
            fs.unlinkSync(testFile);
        } catch (dirError) {
            console.warn(`[Database] Cannot write to ${reportsDir}, falling back to userData:`, dirError);
            reportsDir = path.join(app.getPath('userData'), 'reports');
            if (!fs.existsSync(reportsDir)) {
                fs.mkdirSync(reportsDir, { recursive: true });
            }
        }

        const dbPath = path.join(reportsDir, 'accessibility_reports.sqlite');
        console.log(`[Database] Path resolved to: ${dbPath}`);

        db = new Database(dbPath);

        // Initialize table
        db.exec(`
          CREATE TABLE IF NOT EXISTS reports (
            id TEXT PRIMARY KEY,
            url TEXT NOT NULL,
            timestamp TEXT NOT NULL,
            overallScore INTEGER,
            data TEXT NOT NULL
          )
        `);

        return db;
    } catch (err) {
        console.error('[Database] Critical initialization error:', err);
        throw err;
    }
}

export const dbService = {
    /**
     * Save a report to SQLite
     */
    saveReport(report) {
        try {
            const database = ensureDb();
            const stmt = database.prepare('INSERT OR REPLACE INTO reports (id, url, timestamp, overallScore, data) VALUES (?, ?, ?, ?, ?)');
            stmt.run(
                report.id,
                report.url,
                new Date(report.timestamp).toISOString(),
                report.overallScore,
                JSON.stringify(report)
            );
            return true;
        } catch (err) {
            console.error('[Database] Save failed:', err);
            return false;
        }
    },

    /**
     * Load all reports
     */
    getAllReports() {
        try {
            const database = ensureDb();
            const rows = database.prepare('SELECT data FROM reports ORDER BY timestamp DESC').all();
            return rows.map(row => JSON.parse(row.data));
        } catch (err) {
            console.error('[Database] Load failed:', err);
            return [];
        }
    },

    /**
     * Delete a report
     */
    deleteReport(id) {
        try {
            const database = ensureDb();
            const stmt = database.prepare('DELETE FROM reports WHERE id = ?');
            stmt.run(id);
            return true;
        } catch (err) {
            console.error('[Database] Delete failed:', err);
            return false;
        }
    },

    /**
     * Clear all reports
     */
    clearAll() {
        try {
            const database = ensureDb();
            database.prepare('DELETE FROM reports').run();
            return true;
        } catch (err) {
            console.error('[Database] Clear failed:', err);
            return false;
        }
    }
};

export default dbService;
