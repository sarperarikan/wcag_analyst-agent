
import re
import sys

def audit_buttons(file_path):
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Simple regex to find buttons and anchor tags
    buttons = re.findall(r'<(button|a)[^>]*>', content, re.IGNORECASE)
    
    # Better regex to capture the whole tag
    button_tags = re.finditer(r'<(button|a)([^>]*)>(.*?)</\1>', content, re.DOTALL | re.IGNORECASE)
    
    print(f"Auditing results for {file_path}:\n")
    for match in button_tags:
        tag_type = match.group(1)
        attrs = match.group(2)
        inner_content = match.group(3).strip()
        
        has_label = 'aria-label' in attrs or 'aria-labelledby' in attrs or (inner_content and not inner_content.startswith('<'))
        
        # Check if inner content is just an icon
        is_only_icon = inner_content.startswith('<') and any(icon in inner_content for icon in ['Search', 'Chevron', 'ExternalLink', 'Trash2', 'X', 'Globe', 'Calendar', 'History', 'Info', 'Sparkles', 'Copy', 'Bug'])
        
        if not has_label or is_only_icon:
            if 'aria-label' not in attrs:
                print(f"MISSING LABEL: <{tag_type} {attrs.strip()}>\nInner: {inner_content}\n")

if __name__ == "__main__":
    audit_buttons(r'c:\Users\sarpe\workspace\accessimind-ai-wcag-analist-agent\src\components\report\ReportViewer.tsx')
