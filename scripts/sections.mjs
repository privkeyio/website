// The parts of index.html that assets/js/main.js builds from DATA.
export const SECTIONS = ['services-list', 'products', 'contributions-stat', 'contributions-list', 'highlights', 'team'];

export function fillSections(html, contents) {
    SECTIONS.forEach((id, i) => {
        // The closing tag is found by its indentation, which nested tags never share.
        const block = new RegExp(`^( *)(<(\\w+)[^>]* id="${id}"[^>]*>)(?:.*</\\3>$|[^]*?\\n\\1</\\3>$)`, 'm');
        if (!block.test(html)) throw new Error(`#${id} not found in index.html`);
        // One item per line keeps diffs readable.
        const lines = contents[i].replace(/\s*\n\s*/g, '').trim().replace(/(<\/(?:article|details|div|li)>)(?=<(?:article|details|div|li)\b)/g, '$1\n');
        html = html.replace(block, (_, indent, open, tag) => lines.includes('\n') ? `${indent}${open}\n${lines}\n${indent}</${tag}>` : `${indent}${open}${lines}</${tag}>`);
    });
    return html;
}

// With the sections emptied, only the script can fill them.
export const emptySections = html => fillSections(html, SECTIONS.map(() => ''));
