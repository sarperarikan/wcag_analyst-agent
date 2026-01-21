// WCAG 2.2 Types

export type WCAGLevel = 'A' | 'AA' | 'AAA';
export type WCAGPrinciple = 'Perceivable' | 'Operable' | 'Understandable' | 'Robust';
export type IssueSeverity = 'critical' | 'serious' | 'moderate' | 'minor';

// Page regions for element-level reporting
export type PageRegion = 'header' | 'navigation' | 'main' | 'footer' | 'aside' | 'form' | 'other';

// Disability groups for targeted analysis
export type DisabilityGroup = 'visual' | 'hearing' | 'motor' | 'cognitive';

export interface DisabilityGroupSettings {
    visual: boolean;    // Görme engelliler (ekran okuyucu, renk körlüğü)
    hearing: boolean;   // İşitme engelliler (altyazı, işaret dili)
    motor: boolean;     // Bedensel engelliler (klavye navigasyon)
    cognitive: boolean; // Bilişsel engelliler (basit dil, tutarlılık)
}

export interface WCAGCriterion {
    id: string;
    name: string;
    level: WCAGLevel;
    principle: WCAGPrinciple;
    guideline: string;
    description: string;
    howToFix?: string;
    affectedGroups?: DisabilityGroup[]; // Hangi engel gruplarını etkiliyor
}

export interface AccessibilityIssue {
    id: string;
    criterion: WCAGCriterion;
    severity: IssueSeverity;
    element?: string;
    selector?: string;
    description: string;
    recommendation: string;
    codeSnippet?: string;
    region?: PageRegion;        // Sorun hangi bölgede
    page?: string;              // Hangi sayfada
    affectedGroups?: DisabilityGroup[]; // Hangi engel gruplarını etkiliyor
}

export interface RegionReport {
    region: PageRegion;
    issueCount: number;
    criticalCount: number;
    majorCount: number;
    issues: AccessibilityIssue[];
}

export interface CategoryScore {
    principle: WCAGPrinciple;
    score: number;
    maxScore: number;
    issues: number;
    passed: number;
}

export interface PageReport {
    url: string;
    title: string;
    issueCount: number;
    regions: RegionReport[];
    screenshot?: string;
}

export interface AccessibilityReport {
    id: string;
    url: string;
    timestamp: Date;
    overallScore: number;
    level: WCAGLevel;
    categoryScores: CategoryScore[];
    issues: AccessibilityIssue[];
    passedCriteria: string[];
    summary: string;
    recommendations: string[];
    scanDuration: number;
    modelUsed: string;
    // New fields for detailed reporting
    pagesScanned?: PageReport[];
    regionBreakdown?: RegionReport[];
    disabilityGroupImpact?: {
        visual: { issueCount: number; criticalCount: number };
        hearing: { issueCount: number; criticalCount: number };
        motor: { issueCount: number; criticalCount: number };
        cognitive: { issueCount: number; criticalCount: number };
    };
    roadmap?: RoadmapItem[];
}

export interface RoadmapItem {
    priority: number;
    title: string;
    description: string;
    affectedGroups: DisabilityGroup[];
    estimatedEffort: 'low' | 'medium' | 'high';
    relatedCriteria: string[];
    issueCount: number;
}
