// Storage Utilities - Compression, Safe Storage, and Quota Management
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import type { AccessibilityReport, PageReport } from '../types';

// Maximum number of reports to keep in storage
export const MAX_STORED_REPORTS = 20;

// Storage key
export const STORAGE_KEY = 'accessimind-storage';

/**
 * Compress a string using LZ-String UTF16 compression
 */
export function compressData(data: string): string {
    try {
        return compressToUTF16(data);
    } catch {
        console.warn('[Storage] Compression failed, using raw data');
        return data;
    }
}

/**
 * Decompress a string using LZ-String UTF16 decompression
 */
export function decompressData(data: string): string | null {
    try {
        // Check if data is compressed (LZ-String UTF16 starts with specific chars)
        const decompressed = decompressFromUTF16(data);
        // If decompression returns null, it might be uncompressed JSON
        if (decompressed === null) {
            // Try parsing as plain JSON
            JSON.parse(data);
            return data;
        }
        return decompressed;
    } catch {
        // If all fails, return original data
        return data;
    }
}

/**
 * Get current localStorage usage statistics
 */
export function getStorageUsage(): { used: number; total: number; percentage: number } {
    let used = 0;
    try {
        for (const key in localStorage) {
            if (Object.prototype.hasOwnProperty.call(localStorage, key)) {
                used += localStorage.getItem(key)?.length || 0;
            }
        }
    } catch {
        // Ignore errors
    }
    
    // Most browsers have ~5MB limit (5 * 1024 * 1024 characters)
    const total = 5 * 1024 * 1024;
    return {
        used,
        total,
        percentage: Math.round((used / total) * 100)
    };
}

/**
 * Strip heavy data (screenshots) from reports before storage
 */
export function stripHeavyData(report: AccessibilityReport): AccessibilityReport {
    return {
        ...report,
        pagesScanned: report.pagesScanned?.map((page: PageReport) => ({
            ...page,
            screenshot: undefined // Remove base64 screenshots
        }))
    };
}

/**
 * Prune old reports using LRU (Least Recently Used) strategy
 * Keeps the most recent reports up to maxCount
 */
export function pruneOldReports<T extends { timestamp: Date | string }>(
    reports: T[], 
    maxCount: number = MAX_STORED_REPORTS
): T[] {
    if (reports.length <= maxCount) return reports;
    
    // Sort by timestamp descending (newest first) and keep only maxCount
    return [...reports]
        .sort((a, b) => {
            const dateA = new Date(a.timestamp).getTime();
            const dateB = new Date(b.timestamp).getTime();
            return dateB - dateA;
        })
        .slice(0, maxCount);
}

/**
 * Safely set an item in localStorage with quota error handling
 * Returns true if successful, false if quota exceeded
 */
export function safeStorageSet(key: string, value: string): boolean {
    try {
        localStorage.setItem(key, value);
        return true;
    } catch (e) {
        if (e instanceof DOMException && 
            (e.name === 'QuotaExceededError' || e.code === 22)) {
            console.warn('[Storage] Quota exceeded, attempting cleanup...');
            return false;
        }
        throw e;
    }
}

/**
 * Create a custom Zustand storage adapter with compression and quota handling
 */
export function createCompressedStorage() {
    return {
        getItem: (name: string): string | null => {
            try {
                const data = localStorage.getItem(name);
                if (!data) return null;
                
                const decompressed = decompressData(data);
                return decompressed;
            } catch (e) {
                console.error('[Storage] Error reading from storage:', e);
                return null;
            }
        },
        
        setItem: (name: string, value: string): void => {
            try {
                // First, try to compress and store
                const compressed = compressData(value);
                
                if (!safeStorageSet(name, compressed)) {
                    // Quota exceeded - parse, prune reports, and retry
                    console.warn('[Storage] Attempting to prune old reports...');
                    
                    try {
                        const parsed = JSON.parse(value);
                        if (parsed.state?.reports) {
                            // Remove oldest reports
                            parsed.state.reports = pruneOldReports(
                                parsed.state.reports, 
                                Math.max(5, MAX_STORED_REPORTS - 5) // Keep fewer reports
                            );
                            
                            const prunedValue = JSON.stringify(parsed);
                            const prunedCompressed = compressData(prunedValue);
                            
                            if (!safeStorageSet(name, prunedCompressed)) {
                                // Still failing - clear all reports
                                console.warn('[Storage] Still over quota, clearing all reports');
                                parsed.state.reports = [];
                                const clearedValue = JSON.stringify(parsed);
                                const clearedCompressed = compressData(clearedValue);
                                safeStorageSet(name, clearedCompressed);
                            }
                        }
                    } catch (parseError) {
                        console.error('[Storage] Failed to parse and prune:', parseError);
                        // Last resort: clear the storage key
                        localStorage.removeItem(name);
                    }
                }
            } catch (e) {
                console.error('[Storage] Error writing to storage:', e);
            }
        },
        
        removeItem: (name: string): void => {
            try {
                localStorage.removeItem(name);
            } catch (e) {
                console.error('[Storage] Error removing from storage:', e);
            }
        }
    };
}
