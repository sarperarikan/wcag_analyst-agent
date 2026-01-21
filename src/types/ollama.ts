// Ollama API Types

export interface OllamaModel {
    name: string;
    model: string;
    modified_at: string;
    size: number;
    digest: string;
    details?: {
        parent_model?: string;
        format?: string;
        family?: string;
        families?: string[];
        parameter_size?: string;
        quantization_level?: string;
    };
}

export interface OllamaModelsResponse {
    models: OllamaModel[];
}

export interface OllamaGenerateRequest {
    model: string;
    prompt: string;
    stream?: boolean;
    options?: {
        temperature?: number;
        top_p?: number;
        top_k?: number;
        num_predict?: number;
    };
    system?: string;
    format?: 'json';
}

export interface OllamaGenerateResponse {
    model: string;
    created_at: string;
    response: string;
    done: boolean;
    context?: number[];
    total_duration?: number;
    load_duration?: number;
    prompt_eval_count?: number;
    prompt_eval_duration?: number;
    eval_count?: number;
    eval_duration?: number;
}

import type { DisabilityGroupSettings } from './wcag';

export interface OllamaSettings {
    baseUrl: string;
    selectedModel: string;
    temperature: number;
    maxTokens: number;
}

export interface ScanSettings {
    disabilityGroups: DisabilityGroupSettings;
    includeRegionAnalysis: boolean;
    generateRoadmap: boolean;
    maxPagesToScan: number;
    wcagVersion: '2.1' | '2.2';
}

export interface AppSettings extends OllamaSettings {
    scan: ScanSettings;
}
