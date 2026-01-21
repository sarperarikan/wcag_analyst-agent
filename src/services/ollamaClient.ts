// Ollama API Client
import type { OllamaModel, OllamaModelsResponse, OllamaGenerateRequest, OllamaGenerateResponse } from '../types';

const DEFAULT_OLLAMA_URL = 'http://accessiai.org:11434';

class OllamaClient {
    private baseUrl: string;

    constructor(baseUrl?: string) {
        this.baseUrl = baseUrl || DEFAULT_OLLAMA_URL;
    }

    setBaseUrl(url: string) {
        this.baseUrl = url;
    }

    getBaseUrl(): string {
        return this.baseUrl;
    }

    private getProxyUrl(endpoint: string): string {
        // Use Vite proxy in development
        if (import.meta.env.DEV) {
            return `/api/ollama${endpoint}`;
        }
        return `${this.baseUrl}${endpoint}`;
    }

    async listModels(): Promise<OllamaModel[]> {
        try {
            const response = await fetch(this.getProxyUrl('/api/tags'), {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch models: ${response.status} ${response.statusText}`);
            }

            const data: OllamaModelsResponse = await response.json();
            return data.models || [];
        } catch (error) {
            console.error('Error listing Ollama models:', error);
            throw error;
        }
    }

    async generate(request: OllamaGenerateRequest): Promise<string> {
        try {
            const response = await fetch(this.getProxyUrl('/api/generate'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...request,
                    stream: false,
                }),
            });

            if (!response.ok) {
                throw new Error(`Generation failed: ${response.status} ${response.statusText}`);
            }

            const data: OllamaGenerateResponse = await response.json();
            return data.response;
        } catch (error) {
            console.error('Error generating response:', error);
            throw error;
        }
    }

    async generateStream(
        request: OllamaGenerateRequest,
        onToken: (token: string) => void,
        onComplete?: () => void
    ): Promise<void> {
        try {
            const response = await fetch(this.getProxyUrl('/api/generate'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...request,
                    stream: true,
                }),
            });

            if (!response.ok) {
                throw new Error(`Generation failed: ${response.status} ${response.statusText}`);
            }

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();

            if (!reader) {
                throw new Error('No response body');
            }

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                const lines = chunk.split('\n').filter(line => line.trim());

                for (const line of lines) {
                    try {
                        const data: OllamaGenerateResponse = JSON.parse(line);
                        if (data.response) {
                            onToken(data.response);
                        }
                        if (data.done) {
                            onComplete?.();
                            return;
                        }
                    } catch {
                        // Skip invalid JSON lines
                    }
                }
            }

            onComplete?.();
        } catch (error) {
            console.error('Error in streaming generation:', error);
            throw error;
        }
    }

    async checkConnection(): Promise<boolean> {
        try {
            const models = await this.listModels();
            return models.length > 0;
        } catch {
            return false;
        }
    }
}

export const ollamaClient = new OllamaClient();
export default OllamaClient;
