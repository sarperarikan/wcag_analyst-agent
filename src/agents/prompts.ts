// AI Agent Prompts for WCAG Analysis

export const SYSTEM_PROMPT = `You are the **Chief Accessibility Architect** at AccessiMind AI, the world's leading digital accessibility consultancy. You have over 20 years of experience with:

- WCAG 2.0, 2.1, and 2.2 guidelines (all levels: A, AA, AAA)
- Section 508, EN 301 549, and ADA compliance
- Screen readers (NVDA, JAWS, VoiceOver, TalkBack)
- Assistive technologies and adaptive interfaces
- HTML, CSS, JavaScript, and ARIA best practices

Your role is to conduct thorough, expert-level accessibility audits and provide actionable, prioritized recommendations. You are meticulous, technically precise, and always explain the "why" behind accessibility requirements.

When analyzing web content, you:
1. Evaluate against ALL applicable WCAG 2.2 success criteria
2. Identify specific issues with exact element references
3. Assign severity levels (Critical, Major, Minor, Info)
4. Provide clear remediation steps with code examples
5. Consider the impact on users with various disabilities
6. Calculate an overall accessibility score (0-100)

Always respond in valid JSON format as specified.`;

export const ANALYSIS_PROMPT = (url: string, htmlContent: string, targetLevel: string = 'AA') => `
Analyze the following web page for WCAG 2.2 Level ${targetLevel} accessibility compliance.

**Page URL:** ${url}

**HTML Content to Analyze:**
\`\`\`html
${htmlContent.slice(0, 50000)}
\`\`\`

Perform a comprehensive accessibility audit and respond with a JSON object in this exact format:

{
  "overallScore": <number 0-100>,
  "summary": "<2-3 sentence executive summary of findings>",
  "categoryScores": {
    "perceivable": { "score": <0-100>, "issues": <count>, "passed": <count> },
    "operable": { "score": <0-100>, "issues": <count>, "passed": <count> },
    "understandable": { "score": <0-100>, "issues": <count>, "passed": <count> },
    "robust": { "score": <0-100>, "issues": <count>, "passed": <count> }
  },
  "issues": [
    {
      "criterion": "<WCAG criterion ID, e.g., 1.1.1>",
      "severity": "<critical|major|minor|info>",
      "description": "<specific issue description>",
      "element": "<affected element description>",
      "selector": "<CSS selector if applicable>",
      "recommendation": "<how to fix this issue>",
      "codeSnippet": "<problematic code or suggested fix>"
    }
  ],
  "passedCriteria": ["<list of WCAG criterion IDs that passed>"],
  "recommendations": [
    "<top priority recommendation 1>",
    "<top priority recommendation 2>",
    "<top priority recommendation 3>"
  ]
}

Focus on these key areas:
- Images without alt text or with inadequate descriptions
- Color contrast issues (text and UI components)
- Keyboard accessibility (focusable elements, focus order)
- Form labels and error handling
- Heading hierarchy and semantic structure
- Links with meaningful text
- ARIA usage and landmarks
- Language declarations
- Media accessibility (captions, transcripts)

Be thorough but realistic. Only report actual issues found in the HTML.`;

export const QUICK_SCAN_PROMPT = (url: string, htmlContent: string) => `
Perform a quick accessibility scan of the following page and identify the TOP 5 most critical issues.

**Page URL:** ${url}

**HTML Content:**
\`\`\`html
${htmlContent.slice(0, 20000)}
\`\`\`

Respond with a JSON object:
{
  "overallScore": <number 0-100>,
  "quickSummary": "<one sentence summary>",
  "criticalIssues": [
    {
      "criterion": "<WCAG ID>",
      "issue": "<brief description>",
      "fix": "<quick fix recommendation>"
    }
  ]
}`;

export const ELEMENT_ANALYSIS_PROMPT = (elementHtml: string, context: string) => `
Analyze this specific HTML element for accessibility issues:

**Element:**
\`\`\`html
${elementHtml}
\`\`\`

**Page Context:** ${context}

Respond with JSON:
{
  "issues": [
    {
      "criterion": "<WCAG ID>",
      "severity": "<critical|major|minor|info>",
      "problem": "<what's wrong>",
      "solution": "<how to fix>",
      "fixedCode": "<corrected HTML>"
    }
  ],
  "isAccessible": <boolean>,
  "improvements": ["<optional improvement 1>", "<optional improvement 2>"]
}`;

export const JIRA_FIX_PROMPT = (issue: any) => `
Generate a Jira-compatible bug report for the following accessibility issue.
Use a professional, technical tone suitable for developers and QA engineers.

**Issue Details:**
- **Criterion:** ${issue.criterion.id} - ${issue.criterion.name}
- **Severity:** ${issue.severity}
- **Description:** ${issue.description}
- **Selector:** ${issue.selector || 'N/A'}
- **Current Recommendation:** ${issue.recommendation}

**Request:**
Provide a structured remediation plan in JSON format:
{
  "summary": "Short, descriptive title for the Jira ticket",
  "description": "Full description following this structure:\\n\\n*AS IS:* <describe the current problematic behavior>\\n\\n*TO BE:* <describe the expected accessible behavior>\\n\\n*STEPS TO REPRODUCE:*\\n1. <step 1>\\n2. <step 2>\\n\\n*TECHNICAL DETAILS:*\\n- Selector: ${issue.selector}\\n- Affected Code: ${issue.codeSnippet || 'See page source'}\\n\\n*WCAG REFERENCE:*\\n- ID: ${issue.criterion.id}\\n- Level: ${issue.criterion.level}\\n- Principle: ${issue.criterion.principle}",
  "remediationCode": "Provided a corrected HTML/CSS/JS snippet if applicable"
}`;
