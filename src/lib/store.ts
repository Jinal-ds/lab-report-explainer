import { AnalysisResult } from './types';

// Use globalThis to survive Next.js hot module reloads in dev mode
// Without this, the Map gets wiped every time Next.js recompiles a module

const globalStore = globalThis as typeof globalThis & {
    __labResultsStore?: Map<string, { data: AnalysisResult; expires: number }>;
};

if (!globalStore.__labResultsStore) {
    globalStore.__labResultsStore = new Map();
}

const results = globalStore.__labResultsStore;

const TTL = 30 * 60 * 1000; // 30 minutes

function cleanup() {
    const now = Date.now();
    const keys = Array.from(results.keys());
    for (const key of keys) {
        const entry = results.get(key);
        if (entry && now > entry.expires) {
            results.delete(key);
        }
    }
}

export function storeResult(result: AnalysisResult): void {
    cleanup();
    results.set(result.id, {
        data: result,
        expires: Date.now() + TTL,
    });
}

export function getResult(id: string): AnalysisResult | null {
    cleanup();
    const entry = results.get(id);
    if (!entry) return null;
    return entry.data;
}

export function deleteResult(id: string): void {
    results.delete(id);
}
