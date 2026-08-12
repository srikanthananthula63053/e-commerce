// Generates a placeholder product image locally as an inline SVG data URI: a solid
// category-colored card with a category icon and the product's name. This replaced
// two external photo services that both proved unreliable in practice —
// picsum.photos returned category-blind random photos (a book showing a city
// skyline), and loremflickr.com returned hard 500 errors for some keywords
// ("grocery") and low-quality mismatched photos for others ("book"). A locally
// generated SVG has no network dependency at all, so it can never 404/500, rate
// limit, or return the wrong thing — the tradeoff is a placeholder card, not a
// real photo, which isn't available without licensed product photography anyway.
interface CategoryStyle {
  color: string;
  icon: string;
}

const CATEGORY_STYLE: Record<string, CategoryStyle> = {
  Phones: { color: '#2563eb', icon: '📱' },
  Earbuds: { color: '#7c3aed', icon: '🎧' },
  Laptops: { color: '#0f172a', icon: '💻' },
  'Beauty & Personal Care': { color: '#db2777', icon: '💄' },
  Groceries: { color: '#16a34a', icon: '🛒' },
  Books: { color: '#b45309', icon: '📚' },
  Men: { color: '#334155', icon: '👔' },
  Women: { color: '#be185d', icon: '👗' },
  'Home & Kitchen': { color: '#ea580c', icon: '🍳' },
  'Sports & Outdoors': { color: '#059669', icon: '⚽' },
};
const DEFAULT_STYLE: CategoryStyle = { color: '#475569', icon: '📦' };

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// SVG has no built-in text wrapping — break the name into lines of roughly N
// characters at word boundaries, capped at 3 lines with an ellipsis if longer.
function wrapText(text: string, maxCharsPerLine = 18, maxLines = 3): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxCharsPerLine && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
    if (lines.length === maxLines) break;
  }
  if (lines.length < maxLines && current) lines.push(current);

  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, maxCharsPerLine - 1)}…`;
  }

  return lines;
}

export function buildProductImageUrl(categoryName: string, productName: string): string {
  const { color, icon } = CATEGORY_STYLE[categoryName] ?? DEFAULT_STYLE;
  const lines = wrapText(productName);
  const lineHeight = 42;
  const firstLineY = 430 - ((lines.length - 1) * lineHeight) / 2;

  const textLines = lines
    .map(
      (line, i) => `<tspan x="400" y="${firstLineY + i * lineHeight}">${escapeXml(line)}</tspan>`,
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
<rect width="800" height="800" fill="${color}"/>
<text x="400" y="320" font-size="140" text-anchor="middle" dominant-baseline="middle">${icon}</text>
<text font-family="system-ui, sans-serif" font-size="36" font-weight="600" fill="#ffffff" text-anchor="middle">${textLines}</text>
</svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
