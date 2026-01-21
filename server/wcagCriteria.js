// WCAG 2.2 Criterion Database
// Comprehensive definitions for all testable criteria

export const WCAG_CRITERIA = {
    '1.1.1': {
        id: '1.1.1',
        name: 'Non-text Content',
        level: 'A',
        principle: 'Perceivable',
        guideline: '1.1 Text Alternatives',
        description: 'All non-text content that is presented to the user has a text alternative that serves the equivalent purpose.',
        howToFix: `1. Add descriptive alt text to all images
2. Use alt="" for decorative images
3. Provide text alternatives for charts, graphs, and diagrams
4. Add captions or transcripts for audio/video content`,
        affectedGroups: ['visual'],
        techniques: ['H37', 'H36', 'G94', 'G95'],
        examples: {
            bad: '<img src="logo.png">',
            good: '<img src="logo.png" alt="Company Logo - Acme Corp">'
        }
    },
    '1.3.1': {
        id: '1.3.1',
        name: 'Info and Relationships',
        level: 'A',
        principle: 'Perceivable',
        guideline: '1.3 Adaptable',
        description: 'Information, structure, and relationships conveyed through presentation can be programmatically determined or are available in text.',
        howToFix: `1. Use semantic HTML elements (header, nav, main, footer)
2. Use proper heading hierarchy (h1-h6)
3. Associate form labels with inputs using <label for="">
4. Use <table>, <th>, <td> for tabular data
5. Use lists (ul, ol, dl) for list content`,
        affectedGroups: ['visual', 'cognitive'],
        techniques: ['H42', 'H43', 'H44', 'H48', 'H51'],
        examples: {
            bad: '<div class="heading">Title</div>',
            good: '<h1>Title</h1>'
        }
    },
    '1.4.2': {
        id: '1.4.2',
        name: 'Audio Control',
        level: 'A',
        principle: 'Perceivable',
        guideline: '1.4 Distinguishable',
        description: 'If any audio on a Web page plays automatically for more than 3 seconds, either a mechanism is available to pause or stop the audio, or a mechanism is available to control audio volume independently from the overall system volume level.',
        howToFix: `1. Remove autoplay from audio/video elements
2. Add visible play/pause controls
3. Provide volume controls
4. Keep auto-playing audio under 3 seconds`,
        affectedGroups: ['hearing', 'cognitive'],
        techniques: ['G60', 'G170', 'G171'],
        examples: {
            bad: '<audio src="music.mp3" autoplay loop>',
            good: '<audio src="music.mp3" controls>'
        }
    },
    '1.4.3': {
        id: '1.4.3',
        name: 'Contrast (Minimum)',
        level: 'AA',
        principle: 'Perceivable',
        guideline: '1.4 Distinguishable',
        description: 'The visual presentation of text and images of text has a contrast ratio of at least 4.5:1, except for large text (3:1), incidental text, and logos.',
        howToFix: `1. Use contrast checker tools (WebAIM, Stark)
2. Ensure text has 4.5:1 contrast ratio
3. Large text (18pt+) needs 3:1 minimum
4. Adjust text or background colors
5. Avoid light gray text on white backgrounds`,
        affectedGroups: ['visual'],
        techniques: ['G18', 'G145', 'G174'],
        examples: {
            bad: 'color: #999; background: #fff; /* 2.8:1 ratio */',
            good: 'color: #595959; background: #fff; /* 4.6:1 ratio */'
        }
    },
    '2.1.1': {
        id: '2.1.1',
        name: 'Keyboard',
        level: 'A',
        principle: 'Operable',
        guideline: '2.1 Keyboard Accessible',
        description: 'All functionality of the content is operable through a keyboard interface without requiring specific timings for individual keystrokes.',
        howToFix: `1. Ensure all interactive elements are keyboard accessible
2. Use native HTML elements (button, a, input)
3. Add tabindex="0" to custom interactive elements
4. Implement keyboard event handlers (keydown, keypress)
5. Test with Tab, Enter, Space, Arrow keys`,
        affectedGroups: ['motor', 'visual'],
        techniques: ['G202', 'H91', 'SCR20', 'SCR35'],
        examples: {
            bad: '<div onclick="submit()">Submit</div>',
            good: '<button onclick="submit()">Submit</button>'
        }
    },
    '2.1.2': {
        id: '2.1.2',
        name: 'No Keyboard Trap',
        level: 'A',
        principle: 'Operable',
        guideline: '2.1 Keyboard Accessible',
        description: 'If keyboard focus can be moved to a component of the page using a keyboard interface, then focus can be moved away from that component using only a keyboard interface.',
        howToFix: `1. Implement proper focus management in modals
2. Add Escape key to close dialogs
3. Restore focus when closing overlays
4. Test Tab navigation doesn't get stuck
5. Use focus trap libraries for complex components`,
        affectedGroups: ['motor', 'visual'],
        techniques: ['G21', 'SCR20'],
        examples: {
            bad: '// Modal with no escape mechanism',
            good: '// Modal with Escape key handler and focus restoration'
        }
    },
    '2.4.1': {
        id: '2.4.1',
        name: 'Bypass Blocks',
        level: 'A',
        principle: 'Operable',
        guideline: '2.4 Navigable',
        description: 'A mechanism is available to bypass blocks of content that are repeated on multiple Web pages.',
        howToFix: `1. Add "Skip to main content" link at page top
2. Use proper landmark elements (nav, main, aside)
3. Implement ARIA landmarks
4. Ensure skip link is visible on focus`,
        affectedGroups: ['motor', 'visual'],
        techniques: ['G1', 'G123', 'G124', 'H69'],
        examples: {
            bad: '<!-- No skip link -->',
            good: '<a href="#main" class="skip-link">Skip to main content</a>'
        }
    },
    '2.4.2': {
        id: '2.4.2',
        name: 'Page Titled',
        level: 'A',
        principle: 'Operable',
        guideline: '2.4 Navigable',
        description: 'Web pages have titles that describe topic or purpose.',
        howToFix: `1. Add descriptive <title> to every page
2. Make titles unique for each page
3. Include site name and page name
4. Keep titles concise (50-60 characters)`,
        affectedGroups: ['visual', 'cognitive'],
        techniques: ['G88', 'H25'],
        examples: {
            bad: '<title>Page</title>',
            good: '<title>Contact Us - Acme Corporation</title>'
        }
    },
    '2.4.3': {
        id: '2.4.3',
        name: 'Focus Order',
        level: 'A',
        principle: 'Operable',
        guideline: '2.4 Navigable',
        description: 'If a Web page can be navigated sequentially and the navigation sequences affect meaning or operation, focusable components receive focus in an order that preserves meaning and operability.',
        howToFix: `1. Avoid positive tabindex values (tabindex="1", "2", etc.)
2. Use natural DOM order for tab sequence
3. Test keyboard navigation follows visual flow
4. Reorder DOM elements if needed
5. Use tabindex="-1" only for programmatic focus`,
        affectedGroups: ['motor'],
        techniques: ['G59', 'H4', 'C27', 'SCR26'],
        examples: {
            bad: '<button tabindex="5">Submit</button>',
            good: '<button>Submit</button> <!-- Natural order -->'
        }
    },
    '2.4.4': {
        id: '2.4.4',
        name: 'Link Purpose (In Context)',
        level: 'A',
        principle: 'Operable',
        guideline: '2.4 Navigable',
        description: 'The purpose of each link can be determined from the link text alone or from the link text together with its programmatically determined link context.',
        howToFix: `1. Use descriptive link text (avoid "click here", "read more")
2. Include context in aria-label if needed
3. Make link text unique and meaningful
4. Add aria-describedby for additional context`,
        affectedGroups: ['visual', 'cognitive'],
        techniques: ['G91', 'H30', 'H24', 'ARIA7', 'ARIA8'],
        examples: {
            bad: '<a href="/products">Click here</a>',
            good: '<a href="/products">View our product catalog</a>'
        }
    },
    '2.4.7': {
        id: '2.4.7',
        name: 'Focus Visible',
        level: 'AA',
        principle: 'Operable',
        guideline: '2.4 Navigable',
        description: 'Any keyboard operable user interface has a mode of operation where the keyboard focus indicator is visible.',
        howToFix: `1. Never use outline: none without replacement
2. Add custom focus styles with clear visibility
3. Use :focus-visible for modern browsers
4. Ensure focus indicator has 3:1 contrast ratio
5. Test focus visibility on all interactive elements`,
        affectedGroups: ['motor', 'visual'],
        techniques: ['G149', 'G165', 'G195', 'C15', 'SCR31'],
        examples: {
            bad: 'button { outline: none; }',
            good: 'button:focus { outline: 2px solid #0066cc; outline-offset: 2px; }'
        }
    },
    '3.1.1': {
        id: '3.1.1',
        name: 'Language of Page',
        level: 'A',
        principle: 'Understandable',
        guideline: '3.1 Readable',
        description: 'The default human language of each Web page can be programmatically determined.',
        howToFix: `1. Add lang attribute to <html> element
2. Use valid language codes (en, tr, de, etc.)
3. Update lang for different page languages
4. Use lang attribute on elements with different language`,
        affectedGroups: ['visual', 'cognitive'],
        techniques: ['H57', 'H58'],
        examples: {
            bad: '<html>',
            good: '<html lang="en">'
        }
    },
    '3.2.2': {
        id: '3.2.2',
        name: 'On Input',
        level: 'A',
        principle: 'Understandable',
        guideline: '3.2 Predictable',
        description: 'Changing the setting of any user interface component does not automatically cause a change of context unless the user has been advised of the behavior before using the component.',
        howToFix: `1. Don't auto-submit forms on input change
2. Add explicit submit buttons
3. Warn users before automatic actions
4. Use onChange carefully, prefer onBlur
5. Provide clear instructions for automatic behaviors`,
        affectedGroups: ['cognitive', 'motor'],
        techniques: ['G80', 'G13'],
        examples: {
            bad: '<select onchange="this.form.submit()">',
            good: '<select> + <button type="submit">Go</button>'
        }
    },
    '3.2.5': {
        id: '3.2.5',
        name: 'Change on Request',
        level: 'AAA',
        principle: 'Understandable',
        guideline: '3.2 Predictable',
        description: 'Changes of context are initiated only by user request or a mechanism is available to turn off such changes.',
        howToFix: `1. Require explicit user action for context changes
2. Add confirmation dialogs for major changes
3. Provide settings to disable auto-updates
4. Use user-initiated navigation only`,
        affectedGroups: ['cognitive'],
        techniques: ['G76', 'G110'],
        examples: {
            bad: '// Auto-redirect after 5 seconds',
            good: '<a href="/next">Continue to next page</a>'
        }
    },
    '3.3.1': {
        id: '3.3.1',
        name: 'Error Identification',
        level: 'A',
        principle: 'Understandable',
        guideline: '3.3 Input Assistance',
        description: 'If an input error is automatically detected, the item that is in error is identified and the error is described to the user in text.',
        howToFix: `1. Display clear error messages near form fields
2. Use aria-invalid="true" on error fields
3. Link errors with aria-describedby
4. Provide specific error descriptions
5. Use color AND text/icons for errors`,
        affectedGroups: ['cognitive', 'visual'],
        techniques: ['G83', 'G84', 'G85', 'SCR18', 'ARIA21'],
        examples: {
            bad: '<input type="email" style="border: red">',
            good: '<input type="email" aria-invalid="true" aria-describedby="email-error">\n<span id="email-error">Please enter a valid email address</span>'
        }
    },
    '3.3.2': {
        id: '3.3.2',
        name: 'Labels or Instructions',
        level: 'A',
        principle: 'Understandable',
        guideline: '3.3 Input Assistance',
        description: 'Labels or instructions are provided when content requires user input.',
        howToFix: `1. Add <label> for every form input
2. Use for attribute to associate labels
3. Provide clear instructions for complex inputs
4. Add placeholder text as hints (not replacement for labels)
5. Use aria-label or aria-labelledby when visual labels aren't possible`,
        affectedGroups: ['cognitive', 'visual'],
        techniques: ['G131', 'G89', 'G184', 'H44', 'H71'],
        examples: {
            bad: '<input type="text" placeholder="Name">',
            good: '<label for="name">Full Name:</label>\n<input type="text" id="name" placeholder="e.g. John Smith">'
        }
    },
    '3.3.3': {
        id: '3.3.3',
        name: 'Error Suggestion',
        level: 'AA',
        principle: 'Understandable',
        guideline: '3.3 Input Assistance',
        description: 'If an input error is automatically detected and suggestions for correction are known, then the suggestions are provided to the user, unless it would jeopardize the security or purpose of the content.',
        howToFix: `1. Provide specific correction suggestions
2. Show format examples for invalid input
3. Suggest valid alternatives
4. Use inline validation with helpful hints`,
        affectedGroups: ['cognitive'],
        techniques: ['G83', 'G84', 'G85', 'SCR18'],
        examples: {
            bad: 'Error: Invalid date',
            good: 'Error: Invalid date. Please use format MM/DD/YYYY (e.g. 12/31/2023)'
        }
    },
    '4.1.2': {
        id: '4.1.2',
        name: 'Name, Role, Value',
        level: 'A',
        principle: 'Robust',
        guideline: '4.1 Compatible',
        description: 'For all user interface components, the name and role can be programmatically determined; states, properties, and values that can be set by the user can be programmatically set; and notification of changes to these items is available to user agents, including assistive technologies.',
        howToFix: `1. Use semantic HTML elements when possible
2. Add ARIA roles for custom components
3. Provide accessible names (aria-label, aria-labelledby)
4. Update ARIA states (aria-expanded, aria-checked, aria-selected)
5. Ensure custom controls announce changes`,
        affectedGroups: ['visual', 'motor'],
        techniques: ['G108', 'H91', 'ARIA14', 'ARIA16'],
        examples: {
            bad: '<div onclick="toggle()">Menu</div>',
            good: '<button aria-expanded="false" aria-controls="menu">Menu</button>'
        }
    },
    '1.2.1': {
        id: '1.2.1',
        name: 'Audio-only and Video-only (Prerecorded)',
        level: 'A',
        principle: 'Perceivable',
        guideline: '1.2 Time-based Media',
        description: 'For prerecorded audio-only and prerecorded video-only media, a transcript or audio description is provided.',
        howToFix: '1. Provide a text transcript for audio-only content\n2. Provide a transcript or audio track for video-only content',
        affectedGroups: ['visual', 'hearing']
    },
    '1.4.1': {
        id: '1.4.1',
        name: 'Use of Color',
        level: 'A',
        principle: 'Perceivable',
        guideline: '1.4 Distinguishable',
        description: 'Color is not used as the only visual means of conveying information, indicating an action, prompting a response, or distinguishing a visual element.',
        howToFix: '1. Use text labels or patterns in addition to color\n2. Ensure links are distinguishable by more than color (e.g., underline)',
        affectedGroups: ['visual']
    },
    '2.2.1': {
        id: '2.2.1',
        name: 'Timing Adjustable',
        level: 'A',
        principle: 'Operable',
        guideline: '2.2 Enough Time',
        description: 'For each time limit that is set by the content, the user can turn off, adjust, or extend the limit.',
        howToFix: '1. Allow users to extend or disable time limits\n2. Provide a warning before time expires',
        affectedGroups: ['cognitive', 'motor']
    },
    '2.5.3': {
        id: '2.5.3',
        name: 'Label in Name',
        level: 'A',
        principle: 'Operable',
        guideline: '2.5 Input Modalities',
        description: 'For user interface components with labels that include text or images of text, the name contains the text that is presented visually.',
        howToFix: '1. Ensure the accessible name of a button or link includes its visible text',
        affectedGroups: ['visual', 'motor', 'cognitive']
    },
    '4.1.3': {
        id: '4.1.3',
        name: 'Status Messages',
        level: 'AA',
        principle: 'Robust',
        guideline: '4.1 Compatible',
        description: 'Status messages can be programmatically determined through role or properties such that they can be presented to the user by assistive technologies without receiving focus.',
        howToFix: '1. Use aria-live regions for status updates\n2. Use role="status" or role="alert" appropriately',
        affectedGroups: ['visual']
    }
};

// Mapping of criteria to affected disability groups
export const criteriaToGroups = {
    '1.1.1': ['visual'],
    '1.3.1': ['visual', 'cognitive'],
    '1.4.2': ['hearing', 'cognitive'],
    '1.4.3': ['visual'],
    '2.1.1': ['motor', 'visual'],
    '2.1.2': ['motor', 'visual'],
    '2.4.1': ['motor', 'visual'],
    '2.4.2': ['visual', 'cognitive'],
    '2.4.3': ['motor'],
    '2.4.4': ['visual', 'cognitive'],
    '2.4.7': ['motor', 'visual'],
    '3.1.1': ['visual', 'cognitive'],
    '3.2.2': ['cognitive', 'motor'],
    '3.2.5': ['cognitive'],
    '3.3.1': ['cognitive', 'visual'],
    '3.3.2': ['cognitive', 'visual'],
    '3.3.3': ['cognitive'],
    '4.1.2': ['visual', 'motor'],
    '1.2.1': ['visual', 'hearing'],
    '1.4.1': ['visual'],
    '2.2.1': ['cognitive', 'motor'],
    '2.5.3': ['visual', 'motor', 'cognitive'],
    '4.1.3': ['visual'],
};

// Severity weights for scoring
export const SEVERITY_WEIGHTS = {
    critical: 10,
    serious: 5,
    moderate: 2,
    minor: 1
};
