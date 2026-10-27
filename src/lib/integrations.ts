/**
 * Integration points for later stages. Nothing here is connected yet.
 */

export interface AiImageAnalysis {
  model: string;
  detected: string[];
  possibleMismatch: string[];
  confidenceNote: string;
}

/** Stage 2: connect a real image-analysis model. Returns null while unavailable. */
export async function analyzeRiceImage(_photoDataUrl: string): Promise<AiImageAnalysis | null> {
  return null;
}
export const AI_AVAILABLE = false;

/** Stage 2: send hash to a smart contract on an EVM testnet. */
export interface ChainAdapter {
  network: string;
  recordHash(batchId: string, dataHash: string): Promise<{ txHash: string; blockNumber: number }>;
}
export const chainAdapter: ChainAdapter | null = null;
