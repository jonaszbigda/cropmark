export interface AttrDoc {
  name: string;
  type: string;
  default: string;
  description: string;
}

export interface SlotDoc {
  name: string;
  description: string;
}

export interface EventDoc {
  name: string;
  detail: string;
  description: string;
}

export const CATEGORIES = [
  { id: 'surface', label: 'Surface' },
  { id: 'actions', label: 'Actions' },
  { id: 'display', label: 'Display' },
  { id: 'feedback', label: 'Feedback' },
  { id: 'forms', label: 'Forms' },
  { id: 'navigation', label: 'Navigation' },
  { id: 'overlays', label: 'Overlays' },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];

export interface ComponentDoc {
  slug: string;
  name: string;
  tag: string;
  category: CategoryId;
  summary: string;
  example: string;
  exampleLang?: 'html' | 'js';
  attrs: AttrDoc[];
  slots: SlotDoc[];
  events: EventDoc[];
  methods?: { name: string; signature: string; description: string }[];
  parts: string[];
  keyboard: string[];
  notes: string[];
}

export const COMPONENTS: ComponentDoc[] = [
  {
    slug: 'tile',
    name: 'Tile',
    tag: '<cm-tile>',
    category: 'surface',
    summary: 'The base surface. A flat colour block with a 0px radius that inherits its tone, or sets one of its own.',
    example: `<cm-tile tone="grass" class="stat-sample">
  <cm-stat value="48" label="shows on the bill" size="xl"></cm-stat>
  <p>Every surface starts here.</p>
</cm-tile>

<cm-tile variant="quiet" href="/docs">
  Quiet tiles can be links.
</cm-tile>

<cm-cropmarks>
  <cm-tile tone="ink">Crop marks are opt-in.</cm-tile>
</cm-cropmarks>`,
    attrs: [
      { name: 'tone', type: 'ink | paper | grass | cobalt | sky | sun | clay | plum', default: 'inherited', description: 'Applies a colour block. Omit it to inherit the nearest tone.' },
      { name: 'variant', type: '"solid" | "quiet"', default: '"solid"', description: 'Solid uses the tone background; quiet uses its tinted companion.' },
      { name: 'href', type: 'string', default: '—', description: 'Renders the surface as a link that fills the whole tile.' },
      { name: 'target', type: 'string', default: '—', description: 'Link target. Passed to the inner anchor.' },
      { name: 'rel', type: 'string', default: '—', description: 'Link relationship. Defaults to noopener noreferrer for _blank.' },
      { name: 'download', type: 'string', default: '—', description: 'Marks the link as a download.' },
    ],
    slots: [{ name: 'default', description: 'Any content. It inherits the tone text colour.' }],
    events: [],
    parts: ['surface'],
    keyboard: ['With href, the surface is a single anchor and behaves like a native link: Tab to focus, Enter to follow.'],
    notes: ['Tone is inherited: a tile inside a data-tone="grass" section starts green until you give it another tone.', 'Outlines are off by default. Set --cm-edge: 2px on :root for all tiles and toasts, or inline on one tile for a single outline.', 'Need crop marks? Wrap a tile in <cm-cropmarks>; nothing is marked unless you ask.', 'Set --cm-gradient to any CSS gradient (inline or through a class) to paint the tile with it; the flat tone colour stays underneath for fallbacks and hover tints.', 'Override breathing room per instance with --cm-tile-pad.'],
  },
  {
    slug: 'divider',
    name: 'Divider',
    tag: '<cm-divider>',
    category: 'surface',
    summary: 'A flat rule between blocks with an optional uppercase label. Horizontal or vertical, always currentColor and zero radius.',
    example: `<cm-divider></cm-divider>

<cm-divider label="Or continue with"></cm-divider>

<div class="toolbar-row">
  <cm-button variant="quiet">Bold</cm-button>
  <cm-divider orientation="vertical"></cm-divider>
  <cm-button variant="quiet">Italic</cm-button>
</div>`,
    attrs: [
      { name: 'orientation', type: '"horizontal" | "vertical"', default: '"horizontal"', description: 'Rule direction. Vertical rules stretch to the height of a flex row.' },
      { name: 'label', type: 'string', default: '—', description: 'Optional label splitting the rule in two. Also used as the separator accessible name.' },
    ],
    slots: [],
    events: [],
    parts: ['base', 'line', 'label'],
    keyboard: ['Non-interactive. Exposed as role="separator" with aria-orientation; the label names it.'],
    notes: ['The rule uses currentColor, so it adapts to the current tone. Thickness follows --cm-divider-edge (default 2px); set it to 0px to remove the line.', 'A labelled divider splits into two line segments around the muted uppercase label. Vertical labels run vertically.', 'Vertical dividers need a height: they stretch inside flex rows or use a block-size on the element, with a 2rem minimum.'],
  },
  {
    slug: 'button',
    name: 'Button',
    tag: '<cm-button>',
    category: 'actions',
    summary: 'A square action. Solid buttons invert the current tone, so the same component stays legible on every colour block.',
    example: `<cm-button variant="solid">Ship it</cm-button>
<cm-button variant="outline">Cancel</cm-button>
<cm-button variant="accent">Publish</cm-button>
<cm-button variant="danger">Delete</cm-button>

<cm-button variant="outline" icon-only label="Open docs" href="/docs">
  <svg slot="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
    <path d="M6 18 18 6M8 6h10v10"></path>
  </svg>
</cm-button>`,
    attrs: [
      { name: 'variant', type: '"solid" | "outline" | "quiet" | "accent" | "danger"', default: '"solid"', description: 'Visual weight. Solid inverts the tone; accent uses the semantic action colour.' },
      { name: 'size', type: '"sm" | "md" | "lg"', default: '"md"', description: 'Height 36, 44 or 52px.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the action.' },
      { name: 'type', type: '"button" | "submit" | "reset"', default: '"button"', description: 'Inside a form, submit and reset call requestSubmit() / reset() through ElementInternals.' },
      { name: 'href', type: 'string', default: '—', description: 'Renders an anchor instead of a button.' },
      { name: 'target / rel / download', type: 'string', default: '—', description: 'Standard anchor attributes when href is set.' },
      { name: 'icon-only', type: 'boolean', default: 'false', description: 'Makes the button a square. Always pair it with label.' },
      { name: 'label', type: 'string', default: '—', description: 'Accessible name, required when icon-only.' },
    ],
    slots: [
      { name: 'default', description: 'Button text or other content.' },
      { name: 'icon', description: 'Optional leading icon. Size it with width/height; it inherits currentColor.' },
    ],
    events: [],
    parts: ['base'],
    keyboard: ['Native button or anchor behaviour: Tab to focus, Enter / Space to activate.'],
    notes: ['The host is inline-block and the inner action fills its width. Set a width on cm-button for full-width buttons.', 'Target size is 44px for md and lg; sm (36px) is for dense desktop toolbars.', 'Combine icon-only with variant="quiet" for a background-free icon action: transparent at rest, with the tone quiet surface on hover.', 'Filled variants (solid, accent, danger) paint --cm-gradient over their background when it is set on the button or inherited.'],
  },
  {
    slug: 'split-button',
    name: 'Split button',
    tag: '<cm-split-button>',
    category: 'actions',
    summary: 'A primary action paired with a hard-edged chevron menu in the top layer. One event reports both the primary click and menu selections.',
    example: `<cm-split-button label="Export programme" value="export" variant="solid">
  <button type="button" data-value="csv">CSV line-up</button>
  <button type="button" data-value="json">JSON timetable</button>
  <hr role="separator" />
  <button type="button" data-value="pdf">Pocket guide PDF</button>
</cm-split-button>

<script type="module">
  const split = document.querySelector('cm-split-button');
  split.addEventListener('cm-split-button-action', (event) => {
    const { source, value } = event.detail; // 'primary' | 'menu'
    console.log(source, value);
  });
</script>`,
    attrs: [
      { name: 'label', type: 'string', default: '""', description: 'Primary button text and the menu accessible name.' },
      { name: 'value', type: 'string', default: '""', description: 'Primary action value in cm-split-button-action; falls back to label when omitted.' },
      { name: 'variant', type: '"solid" | "outline" | "accent"', default: '"solid"', description: 'Shared style for both buttons. Solid inverts the current tone.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables both buttons and closes an open menu.' },
      { name: 'open', type: 'boolean (property only)', default: 'false', description: 'Current menu open state. Use show() and close().' },
    ],
    slots: [{ name: 'default', description: 'Buttons or links become menuitems. They receive role="menuitem" and tabindex="-1"; hr or [role="separator"] divides groups.' }],
    events: [{ name: 'cm-split-button-action', detail: '{ source: "primary" | "menu", value: string, item: HTMLElement | null }', description: 'Fires on primary click or when a menu item is activated. item is the menuitem element for menu actions and null for primary.' }],
    methods: [
      { name: 'show(focus?)', signature: "(focus?: 'first' | 'last') => Promise<void>", description: 'Opens the menu and focuses the first or last enabled item.' },
      { name: 'close(refocusTrigger?)', signature: '(refocusTrigger?: boolean) => void', description: 'Closes the menu and optionally returns focus to the chevron button.' },
    ],
    parts: ['base', 'primary', 'toggle', 'panel'],
    keyboard: ['Tab reaches the primary button, then the 44px chevron button.', 'Enter or Space on the primary button fires the primary action. Arrow Down or Arrow Up on either button opens the menu and focuses the first or last item.', 'In the menu, arrows cycle items, Home / End jump to the ends, and typing letters jumps by label. Enter or Space activates the item.', 'Escape closes and returns focus to the chevron; Tab closes and moves on.'],
    notes: ['The primary button emits value from the component value attribute or its label. Menu items use data-value, a value attribute or their text content.', 'The menu panel opens in the browser top layer aligned to the right edge of the group and flips above when there is no room. Its frame follows --cm-menu-edge (default 2px).', 'The panel accepts --cm-gradient; solid and accent variants also paint --cm-gradient on the two trigger buttons.', 'Importing cropmark/split-button registers only cm-split-button — it does not pull in cm-menu or cm-button.'],
  },
  {
    slug: 'segmented',
    name: 'Segmented',
    tag: '<cm-segmented>',
    category: 'actions',
    summary: 'A flat segmented control or toggle group. Single-select behaves like a radio group; add multiple for independent square toggles.',
    example: `<cm-segmented label="Programme view" name="view" value="lineup">
  <button slot="segment" type="button" data-value="lineup">Line-up</button>
  <button slot="segment" type="button" data-value="stages">Stages</button>
  <button slot="segment" type="button" data-value="map" disabled>Map</button>
</cm-segmented>

<cm-segmented label="Stages" value="main,harbour" multiple>
  <button slot="segment" type="button" data-value="main">Main Stage</button>
  <button slot="segment" type="button" data-value="harbour">Harbour</button>
  <button slot="segment" type="button" data-value="chapel">Chapel</button>
</cm-segmented>

<script type="module">
  document.querySelector('cm-segmented').addEventListener('cm-segment-change', (event) => {
    console.log(event.detail); // { value: 'stages', values: ['stages'] }
  });
</script>`,
    attrs: [
      { name: 'label', type: 'string', default: '""', description: 'Accessible name for the radiogroup or group.' },
      { name: 'value', type: 'string', default: '""', description: 'Selected value. In multiple mode, a comma-separated list such as "main,harbour".' },
      { name: 'name', type: 'string', default: '""', description: 'Form field name. The control is form-associated and submits its value with native forms.' },
      { name: 'multiple', type: 'boolean', default: 'false', description: 'Independent toggle buttons instead of single radio selection.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables every segment and removes the group from the tab order.' },
      { name: 'size', type: '"sm" | "md" | "lg"', default: '"md"', description: 'Height 36, 44 or 52px.' },
    ],
    slots: [
      { name: 'segment', description: 'Buttons with slot="segment". data-value (or value) names each option, falling back to its position. The component supplies role, aria-checked / aria-pressed and tabindex; disabled segments are skipped.' },
    ],
    events: [
      { name: 'cm-segment-change', detail: '{ value: string, values: string[] }', description: 'Fires when the selection changes. value is the normalized string; values lists the selected values in DOM order. Native input and change events also fire.' },
    ],
    parts: ['base'],
    keyboard: [
      'Single-select: Tab enters and leaves the group as one stop. Arrow keys move focus and selection; Home / End jump to the first and last enabled segment; disabled segments are skipped.',
      'Multiple: each enabled segment is a tab stop. Enter or Space toggles it; arrow keys and Home / End move focus without toggling.',
    ],
    notes: [
      'Single-select uses role="radiogroup" with role="radio" children. Multiple uses role="group" with aria-pressed toggle buttons.',
      'Form-associated: set name and value; form.reset() restores the initial selection and browser form state is restored on back navigation. In single mode an unset or invalid value falls back to the first enabled segment; multiple mode filters unknown entries and normalizes to DOM order.',
      'Selected segments invert the current tone using the strong pair; unselected segments sit on the tone quiet surface with --cm-gutter between them. Selected segments accept --cm-gradient.',
      'Use cm-segmented for compact view switches and filter groups, and cm-tabs when each segment should reveal its own content panel.',
    ],
  },
  {
    slug: 'chip',
    name: 'Chip',
    tag: '<cm-chip>',
    category: 'display',
    summary: 'A compact rectangular tag for filters, selections or metadata, with an optional square remove button. Sentence-case Archivo, 0px corners.',
    example: `<cm-chip>Festival</cm-chip>
<cm-chip variant="solid" tone="grass">On sale</cm-chip>
<cm-chip variant="outline">Main Stage</cm-chip>
<cm-chip removable>Harbour</cm-chip>

<script type="module">
  const chip = document.querySelector('cm-chip[removable]');
  chip.addEventListener('cm-chip-remove', (event) => {
    console.log(event.detail.chip);
  });
</script>`,
    attrs: [
      { name: 'variant', type: '"solid" | "quiet" | "outline"', default: '"quiet"', description: 'Solid inverts the current tone; quiet sits on its tint; outline draws a 2px frame.' },
      { name: 'removable', type: 'boolean', default: 'false', description: 'Adds a square remove button that fires cm-chip-remove and removes the chip unless the event is canceled.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the remove button and dims the chip.' },
      { name: 'remove-label', type: 'string', default: '"Remove " + chip text', description: 'Accessible name for the remove button. Defaults to Remove followed by the chip text.' },
      { name: 'tone', type: 'tone name', default: 'inherited', description: 'Any palette tone or custom.' },
    ],
    slots: [{ name: 'default', description: 'Short label text, or a small inline icon plus text.' }],
    events: [
      { name: 'cm-chip-remove', detail: '{ chip: CmChip }', description: 'Cancelable event fired before a removable chip removes itself. Call preventDefault() to keep it.' },
    ],
    methods: [
      { name: 'dismiss()', signature: '() => void', description: 'Fires cm-chip-remove and removes the chip unless the event is prevented.' },
    ],
    parts: ['base', 'label', 'remove'],
    keyboard: [
      'Without removable it is non-interactive.',
      'With removable, Tab reaches the remove button; Enter or Space dismisses the chip. Disabled chips skip the button.',
    ],
    notes: [
      'Chips are sentence-case Archivo at 13px; badges stay uppercase and static. Use badges for status labels and chips for tags, filters or selections you might remove.',
      'The remove button stops its click from bubbling, so a removable chip can sit inside a clickable tile or card without triggering the outer action.',
      'Solid chips paint --cm-gradient over their background when one is set. Corners stay at 0px in every variant.',
      'A canceled cm-chip-remove event leaves the chip in place, so an application can confirm or animate the removal first.',
    ],
  },
  {
    slug: 'badge',
    name: 'Badge',
    tag: '<cm-badge>',
    category: 'display',
    summary: 'A compact, rectangular label. No pill shape, no icon soup. It uses the current tone or one you set directly.',
    example: `<cm-badge>Stable</cm-badge>
<cm-badge variant="quiet">4px gutter</cm-badge>
<cm-badge variant="outline" tone="grass">Grass</cm-badge>
<cm-badge tone="sun">Sun</cm-badge>`,
    attrs: [
      { name: 'variant', type: '"solid" | "quiet" | "outline"', default: '"solid"', description: 'Solid inverts the current tone; quiet sits on its tint; outline draws a 2px frame.' },
      { name: 'tone', type: 'tone name', default: 'inherited', description: 'Any palette tone.' },
    ],
    slots: [{ name: 'default', description: 'Short label text.' }],
    events: [],
    parts: ['base'],
    keyboard: ['Non-interactive.'],
    notes: ['Uppercase Archivo, 11px, 2px border. Keep labels to a few words.', 'Solid badges paint --cm-gradient over their background when one is set.'],
  },
  {
    slug: 'avatar',
    name: 'Avatar',
    tag: '<cm-avatar>',
    category: 'display',
    summary: 'A flat, square identity block. A photo when provided, initials when not, always 0px radius and always inside the current tone.',
    example: `<cm-avatar name="Mara Vane" tone="cobalt"></cm-avatar>
<cm-avatar name="Osei & The Quiet" tone="sun" size="lg"></cm-avatar>
<cm-avatar src="/favicon.svg" alt="Cropmark mark" size="md"></cm-avatar>`,
    attrs: [
      { name: 'src', type: 'string', default: '—', description: 'Image URL. Falls back to initials if the image fails to load.' },
      { name: 'alt', type: 'string', default: '—', description: 'Accessible name. An explicit empty alt marks the avatar decorative.' },
      { name: 'name', type: 'string', default: '—', description: 'Person or act name. Supplies the accessible name when alt is omitted and derives initials.' },
      { name: 'size', type: '"sm" | "md" | "lg"', default: '"md"', description: 'Square 32, 44 or 64px. Override with --cm-avatar-size.' },
      { name: 'tone', type: 'tone name', default: 'inherited', description: 'Any palette tone or custom. Uses the tone quiet surface and quiet foreground.' },
    ],
    slots: [],
    events: [],
    parts: ['base', 'image', 'initials'],
    keyboard: ['Non-interactive.'],
    notes: ['Initials come from the first and last words of name or alt; a single word uses its first two characters.', 'A broken image falls back to initials without leaving a blank box.', 'The block uses the current tone quiet surface, paints --cm-gradient when set, and has no outline or radius.', 'Pass alt="" explicitly when the avatar is decorative; it is then hidden from assistive tech.'],
  },
  {
    slug: 'kbd',
    name: 'Kbd',
    tag: '<cm-kbd>',
    category: 'display',
    summary: 'A flat keyboard key hint in Archivo. Quiet by default or outlined, sized for inline shortcuts and chords.',
    example: `<p>Open search with <cm-kbd>Ctrl</cm-kbd> + <cm-kbd>K</cm-kbd>.</p>
<p><cm-kbd variant="outline">Esc</cm-kbd> closes the dialog.</p>
<p><cm-kbd>↑</cm-kbd> <cm-kbd>↓</cm-kbd> move through the line-up.</p>`,
    attrs: [
      { name: 'variant', type: '"quiet" | "outline"', default: '"quiet"', description: 'Quiet sits on the tone quiet surface; outline draws a 2px currentColor frame on a transparent fill.' },
      { name: 'tone', type: 'tone name', default: 'inherited', description: 'Any palette tone or custom; inherits the nearest tone automatically.' },
    ],
    slots: [{ name: 'default', description: 'Key label or symbol, for example Ctrl, Esc, K or ↑.' }],
    events: [],
    parts: ['base'],
    keyboard: ['Non-interactive.'],
    notes: ['Keys use Archivo at 12px with a 24px minimum square; IBM Plex Mono stays reserved for code.', 'Compose several cm-kbd elements with a plain plus sign between them for chords.', 'The quiet surface accepts --cm-gradient. Both variants inherit the current tone foreground.'],
  },
  {
    slug: 'code-block',
    name: 'Code block',
    tag: '<cm-code-block>',
    category: 'display',
    summary: 'A flat monospaced source panel with an optional label, line numbers and copy action. Square, tone-aware and free of highlighter dependencies.',
    example: `<cm-code-block
  label="HTML"
  line-numbers
  code="&lt;cm-tile tone=&quot;grass&quot;&gt;
  &lt;cm-stat value=&quot;48&quot; label=&quot;shows on the bill&quot;&gt;&lt;/cm-stat&gt;
&lt;/cm-tile&gt;"
></cm-code-block>`,
    attrs: [
      { name: 'code', type: 'string', default: '""', description: 'Source text rendered in the monospaced panel. Set it as a property for multi-line code, or escape angle brackets in the attribute.' },
      { name: 'label', type: 'string', default: '"Code"', description: 'Uppercase caption in the header bar.' },
      { name: 'line-numbers', type: 'boolean', default: 'false', description: 'Renders a muted line-number gutter beside the code. Copy still copies the raw source.' },
      { name: 'no-copy', type: 'boolean', default: 'false', description: 'Hides the copy button in the header.' },
    ],
    slots: [],
    events: [
      { name: 'cm-code-copy', detail: '{ code: string; copied: boolean }', description: 'Fires after the copy action runs, whether it succeeded or not.' },
    ],
    methods: [
      { name: 'copy()', signature: '() => Promise<boolean>', description: 'Copies the source to the clipboard and resolves to true on success.' },
    ],
    parts: ['frame', 'bar', 'label', 'copy', 'scroller', 'pre', 'code'],
    keyboard: ['The source pane is a focusable scroll region so arrow keys can scroll long lines without trapping focus.', 'Tab reaches the copy button; Enter or Space activates it. The label changes to Copied and is announced politely.'],
    notes: ['No highlighter is bundled. The panel uses IBM Plex Mono and inherits the current tone; override --cm-code-block-bg and --cm-code-block-fg for a fixed palette.', 'The frame follows --cm-code-block-edge (default 2px), and the surface accepts --cm-gradient.', 'Copy uses the clipboard API with an execCommand fallback. Listen for cm-code-copy to confirm or log copies in your app.', 'For syntax-highlighted documentation, render highlighted HTML from your build pipeline (as this site does) and use cm-code-block for plain snippets, install commands and configuration examples.'],
  },
  {
    slug: 'stat',
    name: 'Stat',
    tag: '<cm-stat>',
    category: 'display',
    summary: 'A big number and a small label. The quickest way to make a tile feel like an editorial data block.',
    example: `<cm-tile tone="ink" class="stat-sample">
  <cm-stat value="11,454" label="tickets gone" size="xl" note="92% of the 12,450-capacity site."></cm-stat>
</cm-tile>`,
    attrs: [
      { name: 'value', type: 'string', default: '""', description: 'The number, already formatted.' },
      { name: 'label', type: 'string', default: '""', description: 'Uppercase mono caption.' },
      { name: 'note', type: 'string', default: '—', description: 'Optional explanatory sentence in muted body text.' },
      { name: 'size', type: '"md" | "lg" | "xl"', default: '"md"', description: 'Fluid display size.' },
      { name: 'gradient', type: 'boolean', default: 'false', description: 'Clips --cm-gradient to the value text.' },
    ],
    slots: [
      { name: 'value', description: 'Replaces value with custom markup.' },
      { name: 'label', description: 'Replaces label with custom markup.' },
    ],
    events: [],
    parts: ['base', 'value', 'label', 'note'],
    keyboard: ['Non-interactive.'],
    notes: ['Uses tabular, lining numerals so numbers keep their column width.', 'Place inside a tile to give it a surface; alone it is purely typographic.', 'Add the gradient attribute with --cm-gradient to fill the number with a gradient. It falls back to the current text colour when no gradient is defined.'],
  },
  {
    slug: 'progress',
    name: 'Progress',
    tag: '<cm-progress>',
    category: 'display',
    summary: 'A single flat progress line: one quiet track, one filled bar. No segments, no pill ends, no stripes.',
    example: `<cm-progress value="68" label="Tickets sold: 68 percent"></cm-progress>

<cm-tile tone="cobalt">
  <cm-progress value="92" label="Site capacity: 92 percent"></cm-progress>
</cm-tile>`,
    attrs: [
      { name: 'value', type: 'number', default: '0', description: 'Current value, clamped between 0 and max.' },
      { name: 'max', type: 'number', default: '100', description: 'Upper bound.' },
      { name: 'label', type: 'string', default: '—', description: 'Accessible name for the progressbar.' },
    ],
    slots: [],
    events: [],
    parts: ['base', 'fill'],
    keyboard: ['Non-interactive. Exposed as role="progressbar" with aria-valuemin, aria-valuemax and aria-valuenow.'],
    notes: ['The filled line uses the current tone foreground; the track is a 6px line in its quiet colour.', 'Width is simply value ÷ max. There are no segment options and no indeterminate state.', 'Set --cm-gradient on the progress element to fill the bar with a gradient.'],
  },
  {
    slug: 'sparkline',
    name: 'Sparkline',
    tag: '<cm-sparkline>',
    category: 'display',
    summary: 'A small flat inline chart. A square-capped line or square bars in currentColor, scaled automatically and labelled for assistive tech.',
    example: `<cm-sparkline id="sales-trend" label="Ticket sales trend"></cm-sparkline>

<cm-sparkline id="sales-bars" variant="bars" label="Ticket sales by day"></cm-sparkline>

<script type="module">
  document.querySelector('#sales-trend').values = [12, 18, 9, 24, 21, 28];
  document.querySelector('#sales-bars').values = [12, 18, 9, 24, 21, 28];
</script>`,
    attrs: [
      { name: 'values (property)', type: 'number[]', default: '[]', description: 'Data points in order. Non-finite entries are ignored.' },
      { name: 'variant', type: '"line" | "bars"', default: '"line"', description: 'Polyline scaled to the data range, or square bars from a zero baseline.' },
      { name: 'label', type: 'string', default: '""', description: 'Accessible name. When present the SVG is role="img"; when omitted it is aria-hidden and decorative.' },
      { name: 'width', type: 'CSS length', default: '"100%"', description: 'Chart frame width.' },
      { name: 'height', type: 'CSS length', default: '"40px"', description: 'Chart frame height.' },
    ],
    slots: [],
    events: [],
    parts: ['frame', 'base', 'line', 'bar'],
    keyboard: ['Non-interactive.'],
    notes: ['Line variant scales to the data min/max with a flat baseline for a single value. Bars always scale from zero, including negative values below the baseline.', 'The SVG uses preserveAspectRatio="none" while stroke width is kept constant by vector-effect; tune the line with --cm-sparkline-stroke (default 2px).', 'Drawing uses currentColor, so the sparkline inherits the current tone or any colour set on it. Corners and caps stay square; there are no gradients or shadows.', 'Set values as a property after the element is defined; the chart re-renders whenever the array is reassigned.'],
  },
  {
    slug: 'bar-chart',
    name: 'Bar chart',
    tag: '<cm-bar-chart>',
    category: 'display',
    summary: 'A flat HTML bar chart, vertical or horizontal. Per-bar tones, a zero baseline, value labels and a screen-reader data list come built in.',
    example: `<cm-bar-chart id="shows-by-stage" label="Shows by stage"></cm-bar-chart>

<script type="module">
  const chart = document.querySelector('#shows-by-stage');
  chart.data = [
    { label: 'Main Stage', value: 18, tone: 'cobalt' },
    { label: 'Harbour', value: 12, tone: 'grass' },
    { label: 'Chapel', value: 9, tone: 'sun' },
  ];
</script>`,
    attrs: [
      { name: 'data (property)', type: 'BarChartDatum[]', default: '[]', description: 'Bars as { label, value, tone? }. Tone is a palette name; omit it for the current foreground.' },
      { name: 'orientation', type: '"vertical" | "horizontal"', default: '"vertical"', description: 'Chart direction.' },
      { name: 'label', type: 'string', default: '""', description: 'Accessible name for the chart group.' },
      { name: 'max', type: 'number', default: '—', description: 'Optional upper bound. Used when it is at least as large as the largest data value.' },
      { name: 'suffix', type: 'string', default: '""', description: 'Appended to visible value labels and the hidden data list, for example "%".' },
      { name: 'hide-values', type: 'boolean', default: 'false', description: 'Hides the visible value labels; the hidden data list still carries the values.' },
      { name: 'empty', type: 'string', default: '"No data."', description: 'Message shown when data is empty.' },
    ],
    slots: [],
    events: [],
    parts: ['base', 'plot', 'track', 'bar', 'value', 'label', 'data', 'empty'],
    keyboard: ['Non-interactive.'],
    notes: ['The domain always includes zero, so bar lengths stay honest; negative values extend below or left of the zero baseline.', 'The visual chart is aria-hidden. A visually hidden list carries each label and formatted value, and the group is named by label.', 'Per-bar tones map to the raw palette tokens, so bars stay legible in any tone context. Untoned bars use the current foreground and accept --cm-gradient.', 'Sizing tokens: --cm-bar-chart-height (180px), --cm-bar-chart-gap (8px vertical / 6px horizontal), --cm-bar-chart-rule (2px baseline), --cm-bar-chart-label-width (7rem) and --cm-bar-chart-row (28px).', 'Values round to at most two decimals. Bars, tracks and labels all have 0px corners; tracks sit on the tone quiet surface.'],
  },
  {
    slug: 'heatmap',
    name: 'Heatmap',
    tag: '<cm-heatmap>',
    category: 'display',
    summary: 'A matrix of flat square cells shaded in stepped mixes of the current tone. A visually hidden table mirrors every value for assistive tech.',
    example: `<cm-heatmap id="late-room-activity" label="Late Room activity by hour" columns="7"></cm-heatmap>

<script type="module">
  document.querySelector('#late-room-activity').values = [
    0, 2, 4, 1, 3, 5, 0,
    2, 5, 3, 4, 1, 2, 0,
  ];
</script>`,
    attrs: [
      { name: 'values (property)', type: 'number[]', default: '[]', description: 'Values filled left to right, row by row. Negative or invalid entries are treated as zero.' },
      { name: 'columns', type: 'number', default: '7', description: 'Number of cells per row; values wrap into further rows.' },
      { name: 'label', type: 'string', default: '""', description: 'Accessible group name and caption for the hidden data table.' },
      { name: 'max', type: 'number', default: '—', description: 'Optional scale maximum. Used when at least as large as the data maximum.' },
      { name: 'levels', type: 'number', default: '4', description: 'Number of discrete shade steps between quiet and the full tone foreground.' },
      { name: 'empty', type: 'string', default: '"No data."', description: 'Message shown when values is empty.' },
    ],
    slots: [],
    events: [],
    parts: ['base', 'grid', 'cell', 'empty'],
    keyboard: ['Non-interactive.'],
    notes: ['Zero cells use the tone quiet surface. Positive cells quantise into levels and mix the current tone foreground over its background with color-mix, so the map adapts to every tone and theme.', 'The grid is aria-hidden. A visually hidden semantic table with a caption, row headers and every value mirrors the data for screen readers.', 'Cell size and spacing follow --cm-heatmap-cell (default 16px) and --cm-heatmap-gap (default 2px); cells stay square with 0px radius.', 'Values are laid out row-major with columns cells per row. Reassign values or columns to update the map.'],
  },
  {
    slug: 'stacked-bar',
    name: 'Stacked bar',
    tag: '<cm-stacked-bar>',
    category: 'display',
    summary: 'A single flat composition bar with square segments and a segmented legend. An optional total leaves the remainder of the track quiet.',
    example: `<cm-stacked-bar id="ticket-mix" label="Ticket mix"></cm-stacked-bar>

<script type="module">
  const bar = document.querySelector('#ticket-mix');
  bar.data = [
    { label: 'Main Stage', value: 50, tone: 'cobalt' },
    { label: 'Harbour', value: 30, tone: 'grass' },
    { label: 'Chapel', value: 20, tone: 'sun' },
  ];
</script>`,
    attrs: [
      { name: 'data (property)', type: 'StackedBarSegment[]', default: '[]', description: 'Segments as { label, value, tone? }. Omit tone to cycle through the palette.' },
      { name: 'label', type: 'string', default: '""', description: 'Accessible name for the composition group.' },
      { name: 'total', type: 'number', default: '—', description: 'Optional denominator. When larger than the segment sum the remaining track stays quiet; values are never compressed below their sum.' },
      { name: 'suffix', type: 'string', default: '""', description: 'Appended to legend values and the hidden data list.' },
      { name: 'hide-legend', type: 'boolean', default: 'false', description: 'Hides the visible legend; the hidden data list still carries the labels and values.' },
      { name: 'empty', type: 'string', default: '"No data."', description: 'Message shown when data is empty.' },
    ],
    slots: [],
    events: [],
    parts: ['base', 'bar', 'segment', 'legend', 'data', 'empty'],
    keyboard: ['Non-interactive.'],
    notes: ['Values are clamped to zero or above. Segments sit contiguously in a track on the tone quiet surface; the bar height follows --cm-stacked-bar-height (default 16px).', 'Tones use the raw palette tokens; custom uses --cm-custom-bg when set. With no tone, segments cycle through cobalt, grass, sun, clay, plum and sky.', 'The visual bar and legend are aria-hidden. A visually hidden list mirrors each label and formatted value, and the group is named by label.', 'Segments and the track all keep 0px radius; segments are flat colour blocks without gradients.'],
  },
  {
    slug: 'table',
    name: 'Table',
    tag: '<cm-table>',
    category: 'display',
    summary: 'A flat data table rendered as a real semantic table inside shadow DOM. Columns and rows are plain properties; sorting and custom cell rendering are built in.',
    example: `import 'cropmark/table';

const table = document.querySelector('cm-table');

table.columns = [
  { key: 'time', heading: 'Time', width: '84px' },
  { key: 'artist', heading: 'Artist', sortable: true },
  { key: 'stage', heading: 'Stage' },
  {
    key: 'status',
    heading: 'Status',
    render: (row, value) => {
      const badge = document.createElement('cm-badge');
      badge.setAttribute('tone', value === 'Sold out' ? 'clay' : 'grass');
      badge.setAttribute('variant', 'quiet');
      badge.textContent = String(value);
      return badge;
    },
  },
];

table.rows = [
  { time: '18:00', artist: 'Mara Vane', stage: 'Main Stage', status: 'Sold out' },
  { time: '19:30', artist: 'Kite Theory', stage: 'Harbour', status: 'On sale' },
  { time: '20:15', artist: 'Osei & The Quiet', stage: 'Main Stage', status: 'On sale' },
];

table.addEventListener('cm-table-sort', (event) => {
  console.log(event.detail); // { key: 'artist', direction: 'ascending' }
});`,
    exampleLang: 'js',
    attrs: [
      { name: 'columns (property)', type: 'TableColumn[]', default: '[]', description: 'Column definitions: key, heading, align, width, sortable, render(row, value) and sortValue(row).' },
      { name: 'rows (property)', type: 'TableRow[]', default: '[]', description: 'Row objects keyed by column key. Assign a new array to update the table.' },
      { name: 'caption', type: 'string', default: '—', description: 'Visible caption above the table. Also names the table for assistive tech.' },
      { name: 'label', type: 'string', default: '—', description: 'Accessible name when there is no caption; labels the scrollable region.' },
      { name: 'empty', type: 'string', default: '"No rows."', description: 'Text shown when rows is empty.' },
    ],
    slots: [],
    events: [
      { name: 'cm-table-sort', detail: '{ key: string, direction: "ascending" | "descending" | "none" }', description: 'Fires when a sortable column button changes the sort.' },
    ],
    parts: ['wrapper', 'table', 'caption', 'thead', 'tbody', 'header', 'row', 'cell', 'sort', 'empty'],
    keyboard: ['Sortable column headers are native buttons: Tab to focus; Enter or Space cycles ascending → descending → none.', 'The wrapper is a focusable scroll region, so wide tables scroll horizontally with arrow keys once focused.'],
    notes: ['The table renders real <table>, <thead>, <tbody>, <th scope="col"> and <td> elements inside shadow DOM — semantic table markup without a data-grid dependency.', 'columns and rows are properties rather than attributes so render functions and rich row objects stay in JavaScript. Set them after selecting the element.', 'Built-in sorting is stable and numeric-aware. Use sortValue(row) for custom ordering and render(row, value) to return a string, Lit template or DOM node such as <cm-badge>.', 'The top rules follow --cm-table-edge (default 2px). Set --cm-table-min-width (default 560px) on an instance to change when the wrapper scrolls horizontally.'],
  },
  {
    slug: 'callout',
    name: 'Callout',
    tag: '<cm-callout>',
    category: 'feedback',
    summary: 'An inline flat notice block for persistent information. Tones, icons and an optional dismiss button, without the overlay machinery of a toast.',
    example: `<cm-callout heading="Line-up saved" tone="grass">
  The late addition is live on the programme.
</cm-callout>

<cm-callout tone="sun" dismissible>
  <strong>Tickets are low.</strong> Fewer than 40 remain for the late room.
</cm-callout>

<cm-callout variant="solid" tone="cobalt" icon="info">
  Solid callouts accept --cm-gradient like other filled surfaces.
</cm-callout>`,
    attrs: [
      { name: 'heading', type: 'string', default: '—', description: 'Optional bold heading above the body content.' },
      { name: 'tone', type: 'ink | paper | grass | cobalt | sky | sun | clay | plum | custom', default: 'inherited', description: 'Applies a tone context. Omit it to inherit the nearest tone.' },
      { name: 'variant', type: '"quiet" | "solid"', default: '"quiet"', description: 'Quiet sits on the tone tint; solid uses the tone background and accepts --cm-gradient.' },
      { name: 'icon', type: 'icon name', default: 'by tone', description: 'Overrides the default status icon (grass = check, sun = warning, clay = alert, others = info).' },
      { name: 'dismissible', type: 'boolean', default: 'false', description: 'Adds a square close button that removes the callout and fires cm-callout-dismiss.' },
    ],
    slots: [{ name: 'default', description: 'Body content. Inline text, strong, links or short paragraphs.' }],
    events: [{ name: 'cm-callout-dismiss', detail: '{ callout: CmCallout }', description: 'Fires before a dismissible callout removes itself.' }],
    methods: [{ name: 'dismiss()', signature: '() => void', description: 'Fires cm-callout-dismiss and removes the element from the DOM.' }],
    parts: ['base', 'icon', 'content', 'heading', 'body', 'close'],
    keyboard: ['Without dismissible it is non-interactive.', 'With dismissible, Tab reaches the close button; Enter or Space dismisses it.'],
    notes: ['Quiet is the default: it uses the tone quiet surface, so it reads as a calm inline note inside a tile or band.', 'The left rule is controlled by --cm-callout-edge (default 4px). Set it to 0px for a borderless block, or tune --cm-callout-edge-color.', 'Clay and sun use role="alert"; the rest use role="status".', 'The solid variant paints --cm-gradient over its tone background. Quiet callouts stay flat.'],
  },
  {
    slug: 'skeleton',
    name: 'Skeleton',
    tag: '<cm-skeleton>',
    category: 'feedback',
    summary: 'A flat loading placeholder block. Single bars or stacked text lines, quiet by default and hard-blinking instead of shimmering.',
    example: `<cm-skeleton width="60%" height="1.25rem" label="Loading line-up"></cm-skeleton>

<cm-skeleton lines="3" width="80%"></cm-skeleton>

<cm-skeleton width="120px" height="120px"></cm-skeleton>`,
    attrs: [
      { name: 'width', type: 'CSS length', default: '"100%"', description: 'Inline size of the placeholder block.' },
      { name: 'height', type: 'CSS length', default: '"0.875rem"', description: 'Block size of each bar.' },
      { name: 'lines', type: 'number', default: '1', description: 'Number of stacked bars. With more than one line the last bar is 60% wide.' },
      { name: 'label', type: 'string', default: '—', description: 'Turns the block into role="status" with aria-busy="true" and this accessible label.' },
    ],
    slots: [],
    events: [],
    parts: ['base', 'bar'],
    keyboard: ['Non-interactive.'],
    notes: ['Without label the skeleton is role="presentation" and aria-hidden="true" so assistive tech is not told about visual noise. With label it becomes a role="status" live block with aria-busy="true".', 'Bars use the current tone quiet surface and accept --cm-gradient. Corners stay at 0px; there is no shimmer gradient.', 'The hard blink alternates opacity with a step timing function (--cm-skeleton-dur, default 1100ms). prefers-reduced-motion stops it.', 'Line spacing follows --cm-skeleton-gap (default 8px).'],
  },
  {
    slug: 'spinner',
    name: 'Spinner',
    tag: '<cm-spinner>',
    category: 'feedback',
    summary: 'A compact four-square loading indicator. Hard-stepping blocks in currentColor — no rotation, no pill shapes, no gradient.',
    example: `<cm-spinner size="sm"></cm-spinner>
<cm-spinner label="Saving changes"></cm-spinner>

<cm-tile tone="ink">
  <cm-spinner size="lg" label="Loading line-up"></cm-spinner>
</cm-tile>`,
    attrs: [
      { name: 'size', type: '"sm" | "md" | "lg"', default: '"md"', description: 'Frame 16, 24 or 36px. Override with --cm-spinner-size.' },
      { name: 'label', type: 'string', default: '—', description: 'Turns the spinner into role="status" with aria-busy="true" and this accessible label.' },
    ],
    slots: [],
    events: [],
    parts: ['base', 'cell'],
    keyboard: ['Non-interactive.'],
    notes: [
      'Without label the spinner is role="presentation" and aria-hidden="true". With label it becomes a role="status" live block announcing the busy state.',
      'The four square cells use currentColor and a hard step blink (800ms, steps(1), 200ms staggered delays) that keeps 0px corners. prefers-reduced-motion stops the animation and leaves a static checkerboard.',
      'Use cm-skeleton for layout placeholders, cm-progress for determinate work and cm-spinner for compact busy states like buttons or inline saves.',
      'The spinner sits inline with vertical-align: middle, so it can lead a button label or a status line. Size it with --cm-spinner-size or the size attribute.',
    ],
  },
  {
    slug: 'empty',
    name: 'Empty state',
    tag: '<cm-empty>',
    category: 'feedback',
    summary: 'A centred flat block for empty lists, no-results states and first-run screens. A square icon mark, heading, copy and an optional action slot.',
    example: `<cm-empty heading="No shows match that stage" icon="search">
  <p>Try another filter or clear the stage selection.</p>
  <cm-button slot="action" variant="solid">Clear filter</cm-button>
</cm-empty>

<cm-tile tone="ink">
  <cm-empty heading="The late room is quiet" icon="calendar" variant="solid">
    New additions appear here as they are confirmed.
  </cm-empty>
</cm-tile>`,
    attrs: [
      { name: 'heading', type: 'string', default: '—', description: 'Title above the body copy. Omit it for a copy-only state.' },
      { name: 'icon', type: 'icon name', default: '"layers"', description: 'Built-in icon drawn in the 48px square mark. Replace it with the icon slot.' },
      { name: 'variant', type: '"quiet" | "solid"', default: '"quiet"', description: 'Quiet sits on the tone tint; solid uses the tone background and accepts --cm-gradient.' },
      { name: 'tone', type: 'tone name', default: 'inherited', description: 'Any palette tone or custom.' },
    ],
    slots: [
      { name: 'default', description: 'Body copy, short paragraphs or a small list.' },
      { name: 'icon', description: 'Custom mark content replacing the built-in icon. It sits inside the 48px square.' },
      { name: 'action', description: 'Action buttons or links. The row only takes space when content is assigned.' },
    ],
    events: [],
    parts: ['base', 'icon', 'heading', 'body', 'action'],
    keyboard: ['Non-interactive itself; controls in the action slot keep their native focus order and keyboard behaviour.'],
    notes: [
      'Quiet is the default and uses the tone quiet surface. Solid uses the tone background and paints --cm-gradient over it.',
      'The icon mark is a 48px square in the tone strong colours and is decorative (aria-hidden="true"); the icon slot is hidden from assistive tech too.',
      'Heading is rendered as a paragraph so the block fits any outline level. Put a heading element outside if you need a specific level.',
      'Padding follows --cm-empty-pad. The body copy is capped at 46ch and the heading at 24ch for readable line lengths.',
    ],
  },
  {
    slug: 'input',
    name: 'Input',
    tag: '<cm-input>',
    category: 'forms',
    summary: 'A form-associated text field with its label, hint and error built in. The label can never be forgotten.',
    example: `<form>
  <cm-input
    label="Work email"
    name="email"
    type="email"
    placeholder="you@studio.com"
    required
    hint="Only used for the demo."
  ></cm-input>
  <cm-button type="submit" variant="solid">Subscribe</cm-button>
</form>`,
    attrs: [
      { name: 'label', type: 'string', default: '—', description: 'Visible label rendered above the control.' },
      { name: 'aria-label', type: 'string', default: '—', description: 'Accessible name when no visible label is shown.' },
      { name: 'name / value', type: 'string', default: '""', description: 'Form field name and current value.' },
      { name: 'type', type: 'text | email | password | search | tel | url | number', default: '"text"', description: 'Native input type.' },
      { name: 'hint / error', type: 'string', default: '—', description: 'Helper text or an error message with an alert icon. Error takes priority.' },
      { name: 'placeholder / autocomplete / inputmode', type: 'string', default: '—', description: 'Passed to the native input.' },
      { name: 'disabled / required / readonly', type: 'boolean', default: 'false', description: 'Native constraint flags.' },
      { name: 'min / max / step / pattern / minlength / maxlength', type: 'string | number', default: '—', description: 'Native validation and length constraints.' },
    ],
    slots: [],
    events: [
      { name: 'input', detail: 'Event', description: 'Fires on every edit. Bubbles and crosses the shadow boundary.' },
      { name: 'change', detail: 'Event', description: 'Fires when the value is committed.' },
    ],
    methods: [
      { name: 'checkValidity()', signature: '() => boolean', description: 'Updates validity and returns whether the field is valid.' },
      { name: 'reportValidity()', signature: '() => boolean', description: 'Shows the browser validation bubble anchored to the control.' },
    ],
    parts: ['field', 'label', 'control', 'hint', 'error'],
    keyboard: ['Standard text input keys. Tab moves focus; the focus outline is a 2px square ring.'],
    notes: ['Form-associated through ElementInternals: it submits with a surrounding form, supports required, and resets with form.reset().', 'Set error="…" to show an error state. The error is linked with aria-describedby and aria-invalid.'],
  },
  {
    slug: 'number-input',
    name: 'Number input',
    tag: '<cm-number-input>',
    category: 'forms',
    summary: 'A form-associated numeric field with square minus and plus buttons. Native typing and arrow keys, clamped steppers and range validation built in.',
    example: `<form>
  <cm-number-input
    label="Ticket limit"
    name="limit"
    value="4"
    min="1"
    max="10"
    step="1"
    hint="Between 1 and 10 tickets."
  ></cm-number-input>
  <cm-button variant="solid" type="submit">Save limit</cm-button>
</form>`,
    attrs: [
      { name: 'label / aria-label', type: 'string', default: '—', description: 'Visible label above the control, or an accessible name when no label is shown.' },
      { name: 'name / value', type: 'string / number | null', default: '"" / null', description: 'Form field name and numeric value. Clearing the field sets value to null and removes the attribute.' },
      { name: 'min / max', type: 'number', default: '—', description: 'Lower and upper bounds. Steppers clamp to them and out-of-range values fail validation.' },
      { name: 'step', type: 'number', default: '1', description: 'Positive step size; decimal values are supported.' },
      { name: 'placeholder', type: 'string', default: '—', description: 'Hint shown while the field is empty.' },
      { name: 'hint / error', type: 'string', default: '—', description: 'Helper text or an error message with an alert icon. Error takes priority.' },
      { name: 'disabled / required / readonly', type: 'boolean', default: 'false', description: 'Native-equivalent states. Readonly also disables the steppers.' },
    ],
    slots: [],
    events: [
      { name: 'input', detail: 'Event', description: 'Fires on typing and when a stepper changes the value. Bubbles and crosses the shadow boundary.' },
      { name: 'change', detail: 'Event', description: 'Fires when the value is committed, including stepper presses.' },
    ],
    methods: [
      { name: 'stepUp()', signature: '() => void', description: 'Adds one step, clamps to max and emits input + change.' },
      { name: 'stepDown()', signature: '() => void', description: 'Subtracts one step, clamps to min and emits input + change.' },
      { name: 'checkValidity()', signature: '() => boolean', description: 'Updates validity and returns whether the field is valid.' },
      { name: 'reportValidity()', signature: '() => boolean', description: 'Shows validation feedback anchored to the input.' },
    ],
    parts: ['field', 'label', 'control', 'decrement', 'input', 'increment', 'hint', 'error'],
    keyboard: ['Tab moves between the decrement button, the input and the increment button.', 'The native number input handles typing and Arrow Up / Arrow Down stepping; Home / End and text editing keys stay native.', 'Enter or Space activates a focused stepper button when the bounds allow it.'],
    notes: ['Form-associated through ElementInternals: it submits the numeric string, supports required, resets with form.reset() and participates in validation.', 'Steppers clamp to min and max and disable at the bounds. From an empty field, decrement and increment start at the nearest bound (or 0).', 'Validation reports valueMissing, rangeUnderflow and rangeOverflow, plus any custom error attribute.', 'The native number spinners are hidden; the 44px square steppers replace them. The whole control shares one 2px focus ring.'],
  },
  {
    slug: 'checkbox',
    name: 'Checkbox',
    tag: '<cm-checkbox>',
    category: 'forms',
    summary: 'A 24px square checkbox with a built-in label and hint. Form-associated, keyboard-native, no custom key handling.',
    example: `<cm-checkbox checked label="Snap to grid"></cm-checkbox>

<cm-checkbox
  required
  name="terms"
  label="I understand that corners are permanent."
  hint="Required before publishing."
></cm-checkbox>`,
    attrs: [
      { name: 'label', type: 'string', default: '—', description: 'Label text. The default slot can replace it.' },
      { name: 'hint', type: 'string', default: '—', description: 'Muted helper text under the label.' },
      { name: 'name / value', type: 'string', default: '"on"', description: 'Form field name and submitted value.' },
      { name: 'checked / disabled / required', type: 'boolean', default: 'false', description: 'Native-equivalent states.' },
    ],
    slots: [{ name: 'default', description: 'Replaces the label text.' }],
    events: [{ name: 'change', detail: 'Event', description: 'Fires after the checked state changes.' }],
    methods: [
      { name: 'checkValidity()', signature: '() => boolean', description: 'Checks required state.' },
      { name: 'reportValidity()', signature: '() => boolean', description: 'Shows validation feedback.' },
    ],
    parts: ['base', 'control', 'hint'],
    keyboard: ['Space toggles when focused. The whole label is a click target.'],
    notes: ['The checked state reflects to the host attribute and submits the value when checked.'],
  },
  {
    slug: 'switch',
    name: 'Switch',
    tag: '<cm-switch>',
    category: 'forms',
    summary: 'A square on/off control. The track and thumb are rectangles; no pill, no bounce, just a 90ms snap.',
    example: `<cm-switch checked label="Density"></cm-switch>
<cm-switch label="Motion" hint="Turn off for reduced movement."></cm-switch>`,
    attrs: [
      { name: 'label', type: 'string', default: '—', description: 'Label text. The default slot can replace it.' },
      { name: 'hint', type: 'string', default: '—', description: 'Muted helper text under the label.' },
      { name: 'name / value', type: 'string', default: '"on"', description: 'Form field name and submitted value.' },
      { name: 'checked / disabled', type: 'boolean', default: 'false', description: 'Native-equivalent states.' },
    ],
    slots: [{ name: 'default', description: 'Replaces the label text.' }],
    events: [{ name: 'change', detail: 'Event', description: 'Fires after the checked state changes.' }],
    parts: ['base', 'control', 'hint'],
    keyboard: ['Space toggles when focused. Exposed to assistive tech as role="switch".'],
    notes: ['Form-associated; submits value when checked.', 'Movement is removed under prefers-reduced-motion.'],
  },
  {
    slug: 'select',
    name: 'Select',
    tag: '<cm-select>',
    category: 'forms',
    summary: 'A form-associated select with a flat top-layer listbox instead of the OS popup. Options are plain native option elements.',
    example: `<cm-select label="Stage" name="stage" placeholder="Choose a stage" required>
  <option value="main">Main Stage</option>
  <option value="harbour">Harbour</option>
  <option value="chapel">Chapel</option>
  <option value="warehouse">Warehouse</option>
  <option value="garden">Garden</option>
  <option value="late">Late Room</option>
</cm-select>

<cm-select label="Day" name="day" value="Day 2" hint="The programme runs across three days.">
  <option value="Day 2">Day 2 · Saturday</option>
  <option value="Day 3">Day 3 · Sunday</option>
</cm-select>`,
    attrs: [
      { name: 'label', type: 'string', default: '—', description: 'Visible label rendered above the control.' },
      { name: 'aria-label', type: 'string', default: '—', description: 'Accessible name when no visible label is shown.' },
      { name: 'name / value', type: 'string', default: '""', description: 'Form field name and current value.' },
      { name: 'placeholder', type: 'string', default: '"Select an option"', description: 'Text shown when no option is selected.' },
      { name: 'hint / error', type: 'string', default: '—', description: 'Helper text or an error message with an alert icon. Error takes priority.' },
      { name: 'disabled / required', type: 'boolean', default: 'false', description: 'Native-equivalent states.' },
    ],
    slots: [{ name: 'default', description: 'Native <option> children (and optional <optgroup> elements). They are the source of truth.' }],
    events: [
      { name: 'input', detail: 'Event', description: 'Fires when the selected option changes.' },
      { name: 'change', detail: 'Event', description: 'Fires after the selected option is committed.' },
    ],
    methods: [
      { name: 'show()', signature: '() => void', description: 'Opens the listbox at the current selection or first enabled option.' },
      { name: 'close(refocus?)', signature: '(refocus?: boolean) => void', description: 'Closes the listbox and optionally returns focus to the trigger.' },
      { name: 'checkValidity()', signature: '() => boolean', description: 'Updates validity and returns whether the field is valid.' },
      { name: 'reportValidity()', signature: '() => boolean', description: 'Shows the browser validation bubble anchored to the control.' },
    ],
    parts: ['field', 'label', 'control', 'panel', 'option', 'hint', 'error'],
    keyboard: ['Enter, Space, Arrow Down or Arrow Up opens the listbox.', 'Arrow keys move the active option; Home and End jump to the ends; typing letters jumps by label.', 'Enter or Space selects the active option; Escape closes and returns focus; Tab closes and moves on.'],
    notes: ['Form-associated through ElementInternals: it submits with a surrounding form, supports required, resets with form.reset() and participates in validation.', 'The panel opens in the browser top layer like the menu, so it never gets clipped by a tile or dialog. Its frame follows --cm-select-edge (default 2px).', 'Use show() and close() from script if you need to drive it. The active option is announced through aria-activedescendant.'],
  },
  {
    slug: 'radio-group',
    name: 'Radio group',
    tag: '<cm-radio-group>',
    category: 'forms',
    summary: 'A form-associated radio group built from square cm-radio options. One value submits; arrow keys move and select together.',
    example: `<cm-radio-group label="Ticket type" name="ticket" value="standard" required hint="Prices include the booking fee.">
  <cm-radio value="standard" label="Standard"></cm-radio>
  <cm-radio value="concession" label="Concession" hint="Valid ID required at the gate."></cm-radio>
  <cm-radio value="vip" label="VIP"></cm-radio>
</cm-radio-group>`,
    attrs: [
      { name: 'label / aria-label', type: 'string', default: '—', description: 'On cm-radio-group: visible group label or accessible name.' },
      { name: 'name / value', type: 'string', default: '""', description: 'On cm-radio-group: form field name and selected value.' },
      { name: 'hint / error', type: 'string', default: '—', description: 'On cm-radio-group: helper text or error message.' },
      { name: 'disabled / required', type: 'boolean', default: 'false', description: 'On cm-radio-group: disables every option or requires a selection.' },
      { name: 'value', type: 'string', default: '""', description: 'On cm-radio: the value submitted when this option is selected.' },
      { name: 'label / hint', type: 'string', default: '—', description: 'On cm-radio: visible option label and optional hint.' },
      { name: 'disabled / checked', type: 'boolean', default: 'false', description: 'On cm-radio: disable a single option or preselect it.' },
    ],
    slots: [
      { name: 'default', description: 'On cm-radio-group: cm-radio children.' },
      { name: 'default (cm-radio)', description: 'Replaces the option label text.' },
    ],
    events: [
      { name: 'input', detail: 'Event', description: 'Fires on the group when the selected value changes.' },
      { name: 'change', detail: 'Event', description: 'Fires on the group after a selection is committed.' },
    ],
    methods: [
      { name: 'checkValidity()', signature: '() => boolean', description: 'Updates validity and returns whether the group is valid.' },
      { name: 'reportValidity()', signature: '() => boolean', description: 'Shows validation feedback for a required group.' },
    ],
    parts: ['field', 'label', 'group', 'hint', 'error', 'base', 'control'],
    keyboard: ['Tab enters the group at the checked option, or the first enabled option if none is checked.', 'Arrow keys move to and select the previous or next enabled option; Home and End jump to the ends.', 'Space selects the focused option.'],
    notes: ['The entry cropmark/radio-group registers both cm-radio-group and cm-radio.', 'The group owns the form value, validation, reset and events. Individual cm-radio elements do not submit on their own.', 'The indicator is a 24px square with a 12px inner block — no circles, matching the checkbox and switch.', 'Disabling the group disables every child option without overwriting a child option’s own disabled state.'],
  },
  {
    slug: 'textarea',
    name: 'Textarea',
    tag: '<cm-textarea>',
    category: 'forms',
    summary: 'A form-associated multiline field that mirrors cm-input: label, hint, error and native validation built in.',
    example: `<form>
  <cm-textarea
    label="Programme notes"
    name="notes"
    rows="4"
    placeholder="Anything we should know?"
    hint="Optional. Only used for this demo."
  ></cm-textarea>
  <cm-button variant="solid" type="submit">Send notes</cm-button>
</form>`,
    attrs: [
      { name: 'label', type: 'string', default: '—', description: 'Visible label rendered above the control.' },
      { name: 'aria-label', type: 'string', default: '—', description: 'Accessible name when no visible label is shown.' },
      { name: 'name / value', type: 'string', default: '""', description: 'Form field name and current value.' },
      { name: 'hint / error', type: 'string', default: '—', description: 'Helper text or an error message with an alert icon. Error takes priority.' },
      { name: 'placeholder / autocomplete', type: 'string', default: '—', description: 'Passed to the native textarea.' },
      { name: 'rows', type: 'number', default: '4', description: 'Visible number of text lines.' },
      { name: 'disabled / required / readonly', type: 'boolean', default: 'false', description: 'Native constraint flags.' },
      { name: 'minlength / maxlength', type: 'number', default: '—', description: 'Native length constraints.' },
    ],
    slots: [],
    events: [
      { name: 'input', detail: 'Event', description: 'Fires on every edit. Bubbles and crosses the shadow boundary.' },
      { name: 'change', detail: 'Event', description: 'Fires when the value is committed.' },
    ],
    methods: [
      { name: 'checkValidity()', signature: '() => boolean', description: 'Updates validity and returns whether the field is valid.' },
      { name: 'reportValidity()', signature: '() => boolean', description: 'Shows the browser validation bubble anchored to the control.' },
    ],
    parts: ['field', 'label', 'control', 'hint', 'error'],
    keyboard: ['Standard textarea keys: Enter inserts a newline, Tab moves focus.', 'The focus outline is a 2px square ring.'],
    notes: ['Form-associated through ElementInternals: it submits with a surrounding form, supports required, and resets with form.reset().', 'Vertical resize is enabled by default; disabled textareas cannot be resized.', 'Set error="…" to show an error state linked with aria-describedby and aria-invalid.'],
  },
  {
    slug: 'file-upload',
    name: 'File upload',
    tag: '<cm-file-upload>',
    category: 'forms',
    summary: 'A flat dropzone and removable file list built over a native file input. Click, keyboard, drag/drop, accept filtering and form submission all come together.',
    example: `<form>
  <cm-file-upload
    label="Press kit"
    name="press"
    accept="image/*,.pdf"
    multiple
    required
    hint="Images or PDFs. Submitted as File entries."
  ></cm-file-upload>
  <cm-button variant="solid" type="submit">Upload files</cm-button>
</form>`,
    attrs: [
      { name: 'label / aria-label', type: 'string', default: '—', description: 'Visible label above the dropzone, or an accessible name when no label is shown.' },
      { name: 'name', type: 'string', default: '""', description: 'Form field name used for the File entries submitted from the field.' },
      { name: 'accept', type: 'string', default: '—', description: 'Comma-separated MIME types and .extensions. Passed to the file input and applied to dropped files.' },
      { name: 'multiple', type: 'boolean', default: 'false', description: 'Allows several files. Without it a new choice replaces the current file.' },
      { name: 'disabled / required', type: 'boolean', default: 'false', description: 'Native-equivalent states.' },
      { name: 'hint / error', type: 'string', default: '—', description: 'Helper text or an error message with an alert icon. Error takes priority.' },
      { name: 'files (property)', type: 'File[]', default: '[]', description: 'The selected files. Assigning an array or calling addFiles() updates the list and form value.' },
    ],
    slots: [],
    events: [
      { name: 'input', detail: 'Event', description: 'Fires when files are added or removed. Bubbles and crosses the shadow boundary.' },
      { name: 'change', detail: 'Event', description: 'Fires when the selection is committed.' },
    ],
    methods: [
      { name: 'addFiles(files)', signature: '(files: File[]) => void', description: 'Adds files (or replaces the current file in single mode), applies accept filtering and emits input + change.' },
      { name: 'clear()', signature: '() => void', description: 'Removes every selected file without emitting events.' },
      { name: 'checkValidity()', signature: '() => boolean', description: 'Updates validity and returns whether the field is valid.' },
      { name: 'reportValidity()', signature: '() => boolean', description: 'Shows validation feedback anchored to the file input.' },
    ],
    parts: ['field', 'label', 'dropzone', 'prompt', 'trigger', 'meta', 'input', 'list', 'item', 'filename', 'filesize', 'remove', 'hint', 'error'],
    keyboard: ['The native file input covers the dropzone: Tab focuses it, Enter or Space opens the picker, and focus draws the 2px ring around the dropzone.', 'Each remove button is a 44px square in the tab order with an accessible name; activating it removes the file and returns focus to the picker.'],
    notes: ['Form-associated through ElementInternals: selected files are submitted as FormData File entries under name, required validation fails while empty, and form.reset() clears the list.', 'The native input value resets after reading so choosing the same file again still fires change.', 'In multiple mode new files append and duplicates (same name, size and lastModified) are skipped. In single mode the latest file replaces the old one.', 'The accept filter applies to drag/drop as well as the native picker. The dropzone uses the current tone and highlights while dragging.'],
  },
  {
    slug: 'slider',
    name: 'Slider',
    tag: '<cm-slider>',
    category: 'forms',
    summary: 'A form-associated range slider with a flat 6px track, square thumb and a live value readout.',
    example: `<form>
  <cm-slider
    label="Stage capacity"
    name="capacity"
    value="68"
    min="0"
    max="100"
    step="1"
    suffix="%"
    hint="How full should the stage be?"
  ></cm-slider>
  <cm-button variant="solid" type="submit">Save capacity</cm-button>
</form>`,
    attrs: [
      { name: 'name / value', type: 'string / number', default: '"" / 0', description: 'Form field name and current value, clamped between min and max.' },
      { name: 'min / max / step', type: 'number', default: '0 / 100 / 1', description: 'Native range bounds and step size.' },
      { name: 'label / aria-label', type: 'string', default: '—', description: 'Visible label rendered above the control, or an accessible name when no label is shown.' },
      { name: 'suffix', type: 'string', default: '""', description: 'Appended to the live value readout, for example "%" or " seats".' },
      { name: 'hint / error', type: 'string', default: '—', description: 'Helper text or an error message with an alert icon. Error takes priority.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the slider.' },
    ],
    slots: [],
    events: [
      { name: 'input', detail: 'Event', description: 'Fires continuously as the value changes. Bubbles and crosses the shadow boundary.' },
      { name: 'change', detail: 'Event', description: 'Fires when the value is committed.' },
    ],
    methods: [
      { name: 'checkValidity()', signature: '() => boolean', description: 'Updates validity and returns whether the field is valid.' },
      { name: 'reportValidity()', signature: '() => boolean', description: 'Shows the browser validation bubble anchored to the control.' },
    ],
    parts: ['field', 'label', 'value', 'control', 'hint', 'error'],
    keyboard: ['Native range keys: Arrow Left or Down decreases by step; Arrow Right or Up increases by step.', 'Home and End jump to min and max; Page Up and Page Down move in larger steps.', 'Tab moves focus; the focus ring is a 2px square outline around the control.'],
    notes: ['Form-associated through ElementInternals: it submits its value with a surrounding form, resets with form.reset() and participates in validation.', 'Value is clamped between min and max, including when set programmatically.', 'The track fill is a hard two-colour stop over the quiet track — a functional meter, not the opt-in decorative gradient. Error state turns the fill clay.', 'The thumb is a 20px square with a 2px surface-coloured border so it stays legible on the 6px track.'],
  },
  {
    slug: 'combobox',
    name: 'Combobox',
    tag: '<cm-combobox>',
    category: 'forms',
    summary: 'A form-associated, editable single-select. Native options are the source of truth; typing filters a flat top-layer listbox and Enter commits the active option.',
    example: `<cm-combobox
  label="Stage"
  name="stage"
  placeholder="Search stages"
  hint="Type to filter, then press Enter to select."
>
  <option value="main">Main Stage</option>
  <option value="harbour">Harbour</option>
  <option value="chapel">Chapel</option>
  <option value="warehouse">Warehouse</option>
  <option value="garden">Garden</option>
  <option value="late">Late Room</option>
</cm-combobox>`,
    attrs: [
      { name: 'label / aria-label', type: 'string', default: '—', description: 'Visible label above the control, or an accessible name when no visible label is shown.' },
      { name: 'name / value', type: 'string', default: '""', description: 'Form field name and committed option value.' },
      { name: 'placeholder', type: 'string', default: '"Search options"', description: 'Hint shown while the input is empty.' },
      { name: 'empty', type: 'string', default: '"No matches."', description: 'Message shown in the listbox when no option matches the typed query.' },
      { name: 'allow-custom', type: 'boolean', default: 'false', description: 'Lets typed text that matches no option become the submitted value. Off: the field is select-only.' },
      { name: 'hint / error', type: 'string', default: '—', description: 'Helper text or an error message with an alert icon. Error takes priority.' },
      { name: 'disabled / required', type: 'boolean', default: 'false', description: 'Native-equivalent states.' },
    ],
    slots: [{ name: 'default', description: 'Native <option> children (and optional <optgroup> elements). They are the source of truth.' }],
    events: [
      { name: 'input', detail: 'Event', description: 'Fires while typing and when a selection changes. Bubbles and crosses the shadow boundary.' },
      { name: 'change', detail: 'Event', description: 'Fires after a selection is committed, or after custom text is committed on blur / Enter.' },
    ],
    methods: [
      { name: 'show()', signature: '() => Promise<void>', description: 'Opens the listbox with all options and focuses the input.' },
      { name: 'close(refocus?)', signature: '(refocus?: boolean) => void', description: 'Closes the listbox and optionally returns focus to the input.' },
      { name: 'checkValidity()', signature: '() => boolean', description: 'Updates validity and returns whether the field is valid.' },
      { name: 'reportValidity()', signature: '() => boolean', description: 'Shows validation feedback anchored to the input.' },
    ],
    parts: ['field', 'label', 'control', 'chevron', 'panel', 'option', 'empty', 'hint', 'error'],
    keyboard: ['Typing filters options by label; Arrow Down / Arrow Up open the listbox and move the active option; Alt + Arrow Down opens every option.', 'Enter selects the active option, or commits typed text with allow-custom. Escape closes and restores the committed label.', 'Tab closes the listbox and moves focus on. Home / End and text-editing keys stay native to the input.'],
    notes: ['Form-associated through ElementInternals: it submits the committed value, supports required, resets with form.reset() and participates in validation.', 'By default typing only filters; value changes when an option is chosen. Add allow-custom to submit arbitrary typed text as the value.', 'The listbox opens in the browser top layer like cm-select. Its frame follows --cm-select-edge (default 2px), and its surface accepts --cm-gradient.', 'Use cm-combobox for searchable selection with a few dozen options; a shorter cm-select list is simpler when there is nothing to search.'],
  },
  {
    slug: 'tag-input',
    name: 'Tag input',
    tag: '<cm-tag-input>',
    category: 'forms',
    summary: 'A form-associated multi-select and tag field. Pick several options, remove tags from the keyboard, or allow custom typed tags; value is comma-separated.',
    example: `<cm-tag-input
  label="Stages"
  name="stages"
  value="main,harbour"
  hint="Pick one or more stages, or type to filter."
>
  <option value="main">Main Stage</option>
  <option value="harbour">Harbour</option>
  <option value="chapel">Chapel</option>
  <option value="warehouse">Warehouse</option>
</cm-tag-input>

<cm-tag-input
  label="Acts"
  name="acts"
  allow-custom
  placeholder="Type an act and press Enter"
></cm-tag-input>`,
    attrs: [
      { name: 'label / aria-label', type: 'string', default: '—', description: 'Visible label above the control, or an accessible name when no label is shown.' },
      { name: 'name / value', type: 'string', default: '""', description: 'Form field name and comma-separated selected values. Values cannot contain commas.' },
      { name: 'placeholder', type: 'string', default: '"Add a tag"', description: 'Hint shown in the input while no tags are selected.' },
      { name: 'empty', type: 'string', default: '"No matches."', description: 'Message shown when the typed query matches no option.' },
      { name: 'allow-custom', type: 'boolean', default: 'false', description: 'Lets typed text that matches no option become a tag. Off: only listed options can be added.' },
      { name: 'hint / error', type: 'string', default: '—', description: 'Helper text or an error message with an alert icon. Error takes priority.' },
      { name: 'disabled / required', type: 'boolean', default: 'false', description: 'Required means at least one tag must be present.' },
    ],
    slots: [{ name: 'default', description: 'Native <option> children (and optional <optgroup> elements) used as suggestions and display labels.' }],
    events: [
      { name: 'cm-tag-change', detail: '{ value: string; values: string[] }', description: 'Fires when tags are added or removed, with the selected values as an array.' },
      { name: 'input', detail: 'Event', description: 'Native-style event fired when tag selection changes.' },
      { name: 'change', detail: 'Event', description: 'Native-style event fired after a tag is added or removed.' },
    ],
    methods: [
      { name: 'show()', signature: '() => void', description: 'Opens the suggestion list and focuses the input.' },
      { name: 'close(refocus?)', signature: '(refocus?: boolean) => void', description: 'Closes the listbox, clears the typed query and optionally refocuses the input.' },
      { name: 'checkValidity()', signature: '() => boolean', description: 'Updates validity and returns whether the field is valid.' },
      { name: 'reportValidity()', signature: '() => boolean', description: 'Shows validation feedback anchored to the input.' },
    ],
    parts: ['field', 'label', 'control', 'tag', 'remove', 'input', 'panel', 'option', 'empty', 'hint', 'error'],
    keyboard: ['Typing filters suggestions; Arrow Down / Arrow Up open and move through the active option; Enter toggles it.', 'Comma adds the typed text as a tag when allow-custom is set. With an empty input, Backspace removes the last tag.', 'Each tag has a focusable remove button with an accessible Remove label. Escape closes the listbox and clears the query; Tab moves focus on. Home / End jump to the first or last suggestion.'],
    notes: ['Form-associated through ElementInternals: submits a comma-separated value, supports required, resets with form.reset() and participates in validation.', 'Native <option> children are the source of truth. Selected order is preserved as tags are added, and duplicate values are ignored.', 'The listbox opens in the browser top layer and follows --cm-select-edge (default 2px). Options show a check mark for selected tags; the surface accepts --cm-gradient.', 'Use cm-tag-input for several selections from one list. Use cm-select or cm-combobox when exactly one choice is required.'],
  },
  {
    slug: 'date-picker',
    name: 'Date picker',
    tag: '<cm-date-picker>',
    category: 'forms',
    summary: 'A form-associated ISO date field with a top-layer calendar. The entry registers both cm-date-picker and the reusable cm-calendar grid.',
    example: `<cm-date-picker
  label="Programme date"
  name="date"
  value="2026-12-18"
  min="2026-12-01"
  max="2027-12-31"
  hint="Value is formatted as YYYY-MM-DD."
></cm-date-picker>

<!-- The calendar is usable on its own too. -->
<cm-calendar value="2026-12-18" week-start="1" label="Programme date"></cm-calendar>`,
    attrs: [
      { name: 'label / aria-label', type: 'string', default: '—', description: 'Visible label above the trigger, or an accessible name when no label is shown.' },
      { name: 'name / value', type: 'string', default: '""', description: 'Form field name and ISO date value (YYYY-MM-DD). Invalid strings display as empty.' },
      { name: 'min / max', type: 'string', default: '—', description: 'ISO date bounds. Out-of-range days are disabled and navigation stops at the bound month.' },
      { name: 'placeholder', type: 'string', default: '"Select a date"', description: 'Trigger text when no date is selected.' },
      { name: 'hint / error', type: 'string', default: '—', description: 'Helper text or an error message with an alert icon. Error takes priority.' },
      { name: 'disabled / required', type: 'boolean', default: 'false', description: 'Native-equivalent states.' },
      { name: 'value / min / max (cm-calendar)', type: 'string', default: '"" / — / —', description: 'On standalone cm-calendar: selected ISO date and bounds.' },
      { name: 'month (cm-calendar)', type: 'string', default: 'current or value month', description: 'Visible month as YYYY-MM.' },
      { name: 'week-start (cm-calendar)', type: 'number', default: '1', description: '0 for Sunday, 1 for Monday.' },
    ],
    slots: [],
    events: [
      { name: 'input', detail: 'Event', description: 'On cm-date-picker: fires when the selected date changes.' },
      { name: 'change', detail: 'Event', description: 'On cm-date-picker: fires after the selected date is committed.' },
      { name: 'cm-calendar-select', detail: '{ value: string }', description: 'On cm-calendar: fires when a day is selected, including clicks and Enter / Space.' },
      { name: 'cm-calendar-month-change', detail: '{ month: string }', description: 'On cm-calendar: fires when the visible month changes through navigation.' },
    ],
    methods: [
      { name: 'show()', signature: '() => Promise<void>', description: 'On cm-date-picker: opens the calendar panel and focuses the selected day (or today).' },
      { name: 'close(refocus?)', signature: '(refocus?: boolean) => void', description: 'On cm-date-picker: closes the panel and optionally returns focus to the trigger.' },
      { name: 'focusDate(iso?)', signature: '(iso?: string) => Promise<void>', description: 'On cm-calendar: focuses a given ISO day, or the selected / first enabled day.' },
      { name: 'checkValidity()', signature: '() => boolean', description: 'On cm-date-picker: updates validity and returns whether the field is valid.' },
      { name: 'reportValidity()', signature: '() => boolean', description: 'On cm-date-picker: shows validation feedback anchored to the trigger.' },
    ],
    parts: ['field', 'label', 'control', 'panel', 'hint', 'error', 'base', 'head', 'nav', 'month', 'grid', 'weekday', 'day'],
    keyboard: ['On the trigger: Enter, Space or Arrow Down opens the calendar; Escape closes and returns focus to the trigger.', 'In cm-calendar: Arrow keys move by day or week; Home / End jump to the ends of the week; Page Up / Page Down change month; Shift + Page Up / Page Down change year.', 'Enter or Space selects the focused day. The calendar uses a roving tabindex so Tab enters on one day and leaves the grid in one stop.'],
    notes: ['Form-associated through ElementInternals: it submits the ISO string, supports required, resets with form.reset() and participates in validation.', 'The entry cropmark/date-picker registers both cm-date-picker and cm-calendar. cm-calendar is usable on its own with the same keyboard model.', 'Dates use local calendar components, not UTC parsing, so a YYYY-MM-DD value stays on the same day in every timezone.', 'The panel opens in the browser top layer; its frame follows --cm-popover-edge (default 2px) and its surface accepts --cm-gradient. cm-calendar uses the tone tokens and --cm-calendar-cell (default 40px) for day sizing.', 'Today is underlined with aria-current="date"; the selected day uses the tone strong inverted pair and aria-selected on its grid cell.'],
  },
  {
    slug: 'date-range',
    name: 'Date range',
    tag: '<cm-date-range>',
    category: 'forms',
    summary: 'A form-associated ISO date range with two linked top-layer calendars. Start and end dates stay ordered, submit as a pair, and share the calendar keyboard model.',
    example: `<cm-date-range
  label="Festival stay"
  name="stay"
  start="2026-12-18"
  end="2026-12-22"
  min="2026-12-01"
  max="2027-12-31"
  hint="Pick a start day, then an end day."
></cm-date-range>`,
    attrs: [
      { name: 'label / aria-label', type: 'string', default: '—', description: 'Visible label above the trigger, or an accessible name when no label is shown.' },
      { name: 'name', type: 'string', default: '""', description: 'Form field prefix. Values are submitted under name-start and name-end (or range-start / range-end without a name).' },
      { name: 'start / end', type: 'string', default: '""', description: 'ISO dates (YYYY-MM-DD). Reflected to attributes.' },
      { name: 'min / max', type: 'string', default: '—', description: 'ISO date bounds. Out-of-range days are disabled and navigation stops at the bound month.' },
      { name: 'week-start', type: 'number', default: '1', description: '0 for Sunday, 1 for Monday.' },
      { name: 'placeholder', type: 'string', default: '"Select dates"', description: 'Trigger text when neither date is set.' },
      { name: 'hint / error', type: 'string', default: '—', description: 'Helper text or an error message with an alert icon. Error takes priority.' },
      { name: 'disabled / required', type: 'boolean', default: 'false', description: 'Required means both start and end are chosen.' },
    ],
    slots: [],
    events: [
      { name: 'input', detail: 'Event', description: 'Fires when start or end changes.' },
      { name: 'change', detail: 'Event', description: 'Fires after a range change is committed.' },
    ],
    methods: [
      { name: 'show()', signature: '() => Promise<void>', description: 'Opens the panel and focuses the selected start day (or today).' },
      { name: 'close(refocus?)', signature: '(refocus?: boolean) => void', description: 'Closes the panel and optionally returns focus to the trigger.' },
      { name: 'clear()', signature: '() => void', description: 'Clears start and end without emitting events.' },
      { name: 'checkValidity()', signature: '() => boolean', description: 'Updates validity and returns whether the range is valid.' },
      { name: 'reportValidity()', signature: '() => boolean', description: 'Shows validation feedback anchored to the trigger.' },
    ],
    parts: ['field', 'label', 'control', 'panel', 'calendars', 'pane', 'pane-label', 'hint', 'error', 'base', 'head', 'nav', 'month', 'grid', 'weekday', 'day'],
    keyboard: ['On the trigger: Enter, Space or Arrow Down opens the panel; Escape closes and returns focus to the trigger.', 'Both calendars use the cm-calendar grid keyboard model: arrows move by day/week, Home / End jump within the week, Page Up / Page Down change month, Shift + Page Up / Page Down change year, Enter or Space selects.', 'Tab moves between the start calendar, end calendar and panel controls.'],
    notes: ['Form-associated through ElementInternals: with name="stay" it contributes stay-start and stay-end as FormData entries, supports required, resets with form.reset() and participates in validation.', 'The entry cropmark/date-range registers cm-date-range and cm-calendar; it does not pull in cm-date-picker.', 'Picking a start keeps the panel open and raises the end calendar minimum to that day. Picking an end closes the panel and returns focus to the trigger.', 'Choosing a start later than the current end clears the end so the range never reverses. Picking an end before any start sets it as the start instead.', 'Validation reports valueMissing when required with a missing half, and rejects an end before the start. The panel frame follows --cm-popover-edge and the panel accepts --cm-gradient.'],
  },
  {
    slug: 'time-picker',
    name: 'Time picker',
    tag: '<cm-time-picker>',
    category: 'forms',
    summary: 'A form-associated 24-hour time field with a flat top-layer listbox. Values are HH:MM strings; step controls the minute interval offered in the panel.',
    example: `<cm-time-picker
  label="Doors"
  name="doors"
  value="19:30"
  min="09:00"
  max="23:45"
  step="15"
  hint="24-hour HH:MM. Step controls the list."
></cm-time-picker>`,
    attrs: [
      { name: 'label / aria-label', type: 'string', default: '—', description: 'Visible label above the control, or an accessible name when no label is shown.' },
      { name: 'name / value', type: 'string', default: '""', description: 'Form field name and 24-hour HH:MM value.' },
      { name: 'min / max', type: 'string', default: '—', description: 'Optional HH:MM bounds. Out-of-range options are omitted and the value is validated against them.' },
      { name: 'step', type: 'number', default: '15', description: 'Minute interval between generated options, clamped to 1–60. A current value that falls off the grid is still included.' },
      { name: 'placeholder', type: 'string', default: '"Select a time"', description: 'Trigger text when no value is set.' },
      { name: 'empty', type: 'string', default: '"No times available."', description: 'Message shown when min and max leave no selectable options.' },
      { name: 'hint / error', type: 'string', default: '—', description: 'Helper text or an error message with an alert icon. Error takes priority.' },
      { name: 'disabled / required', type: 'boolean', default: 'false', description: 'Native-equivalent states.' },
    ],
    slots: [],
    events: [
      { name: 'input', detail: 'Event', description: 'Fires when a time is selected.' },
      { name: 'change', detail: 'Event', description: 'Fires after a time selection is committed.' },
    ],
    methods: [
      { name: 'show()', signature: '() => void', description: 'Opens the listbox on the selected time or the first option.' },
      { name: 'close(refocus?)', signature: '(refocus?: boolean) => void', description: 'Closes the listbox and optionally returns focus to the trigger.' },
      { name: 'checkValidity()', signature: '() => boolean', description: 'Updates validity and returns whether the field is valid.' },
      { name: 'reportValidity()', signature: '() => boolean', description: 'Shows validation feedback anchored to the trigger.' },
    ],
    parts: ['field', 'label', 'control', 'value', 'panel', 'option', 'empty', 'hint', 'error'],
    keyboard: ['Enter, Space or Arrow Down on the trigger opens the listbox; Arrow Down / Arrow Up move the active option; Home / End jump to the first or last time.', 'Enter or Space selects the active time and returns focus to the trigger. Escape closes without changing the value.', 'Tab closes the listbox and moves focus on. The trigger exposes the list state through aria-expanded and aria-activedescendant.'],
    notes: ['Form-associated through ElementInternals: it submits its HH:MM value, supports required, resets with form.reset() and participates in validation.', 'Validation reports valueMissing, badInput, rangeUnderflow and rangeOverflow. Selection in the panel is limited to options between min and max so the common path stays valid.', 'The listbox opens in the browser top layer and follows --cm-popover-edge (default 2px); its surface accepts --cm-gradient.', 'Use cm-date-picker or cm-date-range for calendar dates; pair a date picker with cm-time-picker when you need an arrival time.'],
  },
  {
    slug: 'breadcrumbs',
    name: 'Breadcrumbs',
    tag: '<cm-breadcrumbs>',
    category: 'navigation',
    summary: 'An accessible breadcrumb trail built from cm-breadcrumb items. Slash separators sit between items and the current item is marked for assistive tech.',
    example: `<cm-breadcrumbs label="Breadcrumb">
  <cm-breadcrumb href="/">Home</cm-breadcrumb>
  <cm-breadcrumb href="/docs">Docs</cm-breadcrumb>
  <cm-breadcrumb href="/docs/components">Components</cm-breadcrumb>
  <cm-breadcrumb current>Breadcrumbs</cm-breadcrumb>
</cm-breadcrumbs>`,
    attrs: [
      { name: 'label', type: 'string', default: '"Breadcrumb"', description: 'On cm-breadcrumbs: accessible label for the nav landmark.' },
      { name: 'href', type: 'string', default: '—', description: 'On cm-breadcrumb: link target. Renders an anchor unless the item is current.' },
      { name: 'current', type: 'boolean', default: 'false', description: 'On cm-breadcrumb: marks the current page with aria-current="page" and renders plain text.' },
    ],
    slots: [
      { name: 'default (cm-breadcrumbs)', description: 'cm-breadcrumb children.' },
      { name: 'default (cm-breadcrumb)', description: 'The item label text or inline content.' },
    ],
    events: [],
    parts: ['base', 'list', 'link', 'current', 'separator'],
    keyboard: ['Links use native anchor behaviour: Tab to focus, Enter to follow.', 'The current item is plain text and not focusable.'],
    notes: ['The entry cropmark/breadcrumbs registers both cm-breadcrumbs and cm-breadcrumb.', 'The trail is a labelled navigation landmark; links keep native anchor semantics, the current item is plain text with aria-current="page", and separators are aria-hidden with the last one hidden.', 'It inherits the current tone: links use currentColor, hover/focus use --cm-tone-focus and the slash separator uses --cm-tone-muted.'],
  },
  {
    slug: 'tabs',
    name: 'Tabs',
    tag: '<cm-tabs>',
    category: 'navigation',
    summary: 'Segmented tabs made from flat tiles. Slotted buttons become tabs, slotted sections become panels; roles and roving tabindex are managed for you.',
    example: `<cm-tabs value="fri" label="Festival days">
  <button slot="tab" type="button" data-value="fri">Friday</button>
  <button slot="tab" type="button" data-value="sat">Saturday</button>

  <div slot="panel" data-value="fri">…</div>
  <div slot="panel" data-value="sat">…</div>
</cm-tabs>`,
    attrs: [
      { name: 'value', type: 'string', default: 'first tab', description: 'Value of the active tab. Reflects to the attribute.' },
      { name: 'label', type: 'string', default: '—', description: 'Accessible name for the tablist.' },
    ],
    slots: [
      { name: 'tab', description: 'Buttons or links with data-value. Use type="button".' },
      { name: 'panel', description: 'Panel elements with matching data-value.' },
    ],
    events: [{ name: 'cm-tab-change', detail: '{ value: string }', description: 'Fires when the selected tab changes.' }],
    parts: ['base', 'tablist', 'panels'],
    keyboard: ['Arrow Left / Right (or Up / Down) moves to the previous or next enabled tab and selects it.', 'Home and End jump to the first and last enabled tab.', 'Tab moves focus from the active tab into the active panel.'],
    notes: ['Inactive panels are hidden and removed from the tab order.', 'Selected tabs invert to the tone strong colour; unselected tabs sit on the tone quiet colour.'],
  },
  {
    slug: 'accordion',
    name: 'Accordion',
    tag: '<cm-accordion>',
    category: 'navigation',
    summary: 'A tight stack of collapsible tiles. Single-open by default, with native button semantics and optional arrow-key navigation.',
    example: `<cm-accordion>
  <cm-accordion-item heading="What is Cropmark?" open>
    A small set of square, flat web components.
  </cm-accordion-item>
  <cm-accordion-item heading="Can I use it anywhere?">
    Yes. It is framework-agnostic and ESM-only.
  </cm-accordion-item>
</cm-accordion>`,
    attrs: [
      { name: 'multiple', type: 'boolean', default: 'false', description: 'On <cm-accordion>. Allow more than one item to stay open.' },
      { name: 'label', type: 'string', default: '—', description: 'Optional accessible label for the stack.' },
      { name: 'heading', type: 'string', default: '—', description: 'On <cm-accordion-item>. Trigger text; also available as the heading slot.' },
      { name: 'open', type: 'boolean', default: 'false', description: 'On <cm-accordion-item>. Expands the panel.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'On <cm-accordion-item>. Disables its trigger.' },
    ],
    slots: [
      { name: 'default', description: 'Item body content.' },
      { name: 'heading', description: 'On cm-accordion-item: custom trigger content.' },
    ],
    events: [{ name: 'cm-accordion-toggle', detail: '{ open: boolean, item: CmAccordionItem }', description: 'Bubbles from the item that was toggled.' }],
    parts: ['base', 'heading', 'trigger', 'panel'],
    keyboard: ['Enter or Space toggles the focused item.', 'Arrow Up / Down moves between enabled item headers; Home / End jump to the ends.'],
    notes: ['The item exports as CmAccordionItem from cropmark/accordion; importing the entry registers both elements.', 'Closed panels are inert, so links inside them cannot be tabbed to.', 'The open item gets a bottom rule controlled by --cm-accordion-edge (default 3px). Set it to 0px to remove the rule.'],
  },
  {
    slug: 'menu',
    name: 'Menu',
    tag: '<cm-menu>',
    category: 'navigation',
    summary: 'A menu button with a hard-edged popover panel. The panel opens in the browser top layer, so it never gets clipped by a tile or dialog.',
    example: `<cm-menu label="Export programme" data-menu-toast="Programme export queued">
  <button type="button" data-value="CSV line-up">CSV line-up</button>
  <button type="button" data-value="JSON timetable">JSON timetable</button>
  <hr role="separator">
  <button type="button" disabled>Sync to festival app (offline)</button>
</cm-menu>`,
    attrs: [
      { name: 'label', type: 'string', default: '—', description: 'Trigger text and accessible name for the menu.' },
      { name: 'variant', type: '"solid" | "outline" | "accent"', default: '"solid"', description: 'Trigger style. Solid is flat and inverts the current tone; outline adds a 2px border; accent uses the action colour.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the trigger and closes an open menu.' },
      { name: 'open', type: 'boolean (property only)', default: 'false', description: 'Current open state. Use show() and close() to change it.' },
    ],
    slots: [
      { name: 'default', description: 'Buttons or links. They receive role="menuitem" and tabindex="-1".' },
      { name: 'trigger', description: 'Optional content that replaces the visible trigger label.' },
    ],
    events: [{ name: 'cm-menu-select', detail: '{ value: string, item: HTMLElement }', description: 'Fires when a menuitem is activated. value comes from data-value, value, or the item text.' }],
    methods: [
      { name: 'show(focus?)', signature: "(focus?: 'first' | 'last') => Promise<void>", description: 'Opens the menu and focuses the first or last enabled item.' },
      { name: 'close(refocus?)', signature: '(refocusTrigger?: boolean) => void', description: 'Closes the menu and optionally returns focus to the trigger.' },
    ],
    parts: ['trigger', 'panel'],
    keyboard: ['Enter, Space or Arrow Down on the trigger opens the menu and focuses the first item; Arrow Up focuses the last.', 'Arrow Up / Down cycles items; Home / End jump to the ends; typing letters jumps by label.', 'Escape closes and returns focus to the trigger. Tab closes and moves on.'],
    notes: ['Separators: use role="separator" on an hr or a div.', 'The popover API is required for top-layer placement; without it the panel falls back to a fixed-position panel.', 'The panel border is controlled by --cm-menu-edge (default 2px). Set it to 0px if you want no outline and are placing the menu over a contrasting surface.', 'The panel and the solid / accent triggers paint --cm-gradient when one is set on them.'],
  },
  {
    slug: 'pagination',
    name: 'Pagination',
    tag: '<cm-pagination>',
    category: 'navigation',
    summary: 'Square page navigation with previous / next controls, compact ellipses for long ranges and a cm-page-change event.',
    example: `<cm-pagination id="lineup-pages" page="1" pages="8" label="Line-up pages"></cm-pagination>

<script type="module">
  const pagination = document.querySelector('#lineup-pages');
  pagination.addEventListener('cm-page-change', (event) => {
    console.log(event.detail); // { page: 2, previousPage: 1 }
  });
</script>`,
    attrs: [
      { name: 'page', type: 'number', default: '1', description: 'Current page (1-based). Clamped between 1 and pages and reflected to the attribute.' },
      { name: 'pages', type: 'number', default: '1', description: 'Total number of pages.' },
      { name: 'label', type: 'string', default: '"Pagination"', description: 'Accessible label for the nav landmark.' },
    ],
    slots: [],
    events: [
      { name: 'cm-page-change', detail: '{ page: number, previousPage: number }', description: 'Fires when the user selects a different page.' },
    ],
    parts: ['base', 'prev', 'next', 'button', 'current', 'ellipsis'],
    keyboard: ['Native buttons: Tab moves focus; Enter or Space activates the focused page, previous or next button.', 'Previous and next are disabled at the first and last page.'],
    notes: ['Page numbers collapse into ellipses when there are more than seven pages, always keeping the first, last, current page and its immediate neighbours.', 'Setting page programmatically clamps it into range and does not fire cm-page-change; only user activation emits the event.', 'Page buttons and arrows are at least 44×44px; the current page uses the tone strong inverted pair.'],
  },
  {
    slug: 'dialog',
    name: 'Dialog',
    tag: '<cm-dialog>',
    category: 'overlays',
    summary: 'A square modal built on the native dialog element. The browser traps focus, handles Escape, and puts it in the top layer; Cropmark supplies the rectangle.',
    example: `<cm-button variant="solid" data-open-dialog="my-dialog">Add a late act</cm-button>

<cm-dialog id="my-dialog" heading="Add a late act" eyebrow="Programme">
  <p>Modal content goes here.</p>
  <div slot="footer">
    <cm-button variant="outline" data-close-dialog>Cancel</cm-button>
    <cm-button variant="solid" data-close-dialog>Add to line-up</cm-button>
  </div>
</cm-dialog>`,
    attrs: [
      { name: 'open', type: 'boolean', default: 'false', description: 'Shows or hides the modal. Reflects to the attribute.' },
      { name: 'heading', type: 'string', default: '""', description: 'Dialog title, also used as the accessible name.' },
      { name: 'eyebrow', type: 'string', default: '—', description: 'Small mono label above the title.' },
      { name: 'size', type: '"sm" | "md" | "lg"', default: '"md"', description: 'Panel width 420, 580 or 800px, capped to the viewport.' },
    ],
    slots: [
      { name: 'default', description: 'Body content.' },
      { name: 'footer', description: 'Action buttons. They sit in a 4px-gutter row on the right.' },
    ],
    events: [
      { name: 'cm-dialog-open', detail: '{}', description: 'Fires after the native modal opens.' },
      { name: 'cm-dialog-close', detail: '{ returnValue: string }', description: 'Fires after the native dialog closes, however it was closed.' },
    ],
    methods: [
      { name: 'show()', signature: '() => Promise<void>', description: 'Opens the modal and resolves once the opening update has rendered.' },
      { name: 'close(returnValue?)', signature: '(returnValue?: string) => void', description: 'Closes the modal.' },
    ],
    parts: ['dialog', 'panel', 'title', 'close', 'body', 'footer'],
    keyboard: ['Escape closes the dialog.', 'Tab and Shift+Tab stay inside the modal while open; focus returns to the trigger afterwards.'],
    notes: ['Clicking the backdrop closes the dialog. Page scrolling is locked while it is open.', 'The signature top rule is controlled by --cm-dialog-edge (default 6px). Set it to 0px, or tune the width, per dialog or on :root.', 'Autofocus the first useful control by putting native autofocus on a slotted element if needed.', 'The dialog surface accepts --cm-gradient; the top rule stays flat.'],
  },
  {
    slug: 'tooltip',
    name: 'Tooltip',
    tag: '<cm-tooltip>',
    category: 'overlays',
    summary: 'A compact, top-layer hint for icon buttons and unfamiliar controls. Hover opens after 350ms; keyboard focus opens immediately.',
    example: `<cm-tooltip text="Copy the command">
  <button class="demo-icon-btn" type="button" aria-label="Copy the command">
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M8 8h12v12H8zM16 8V4H4v12h4"></path>
    </svg>
  </button>
</cm-tooltip>`,
    attrs: [
      { name: 'text', type: 'string', default: '""', description: 'Tooltip content. Plain text only.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Prevents the tooltip from opening.' },
    ],
    slots: [{ name: 'default', description: 'One focusable element, preferably a native button or link.' }],
    events: [],
    parts: ['tooltip'],
    keyboard: ['Focus shows the tooltip immediately; blur hides it.', 'Escape hides the tooltip.'],
    notes: ['Adds the tooltip id to the first slotted element’s aria-describedby and restores any previous value on disconnect.', 'Touch devices do not show hover tooltips; do not put essential information in them.'],
  },
  {
    slug: 'toast',
    name: 'Toast',
    tag: '<cm-toast>',
    category: 'overlays',
    summary: 'Flat notification tiles that stack from the bottom-left. No outline by default; call toast() and a toaster is created if one does not exist.',
    example: `import { toast } from 'cropmark/toast';

toast({
  heading: 'Late addition saved',
  message: 'Added to the Saturday line-up.',
  tone: 'grass',
});

// Persistent until dismissed:
toast({ heading: 'Box office offline', message: 'Tickets are queued.', tone: 'clay', duration: 0 });`,
    attrs: [
      { name: 'heading / message', type: 'string', default: '""', description: 'Title and body of the notification.' },
      { name: 'tone', type: 'ink | paper | grass | cobalt | sun | clay | plum', default: '"ink"', description: 'Colour block. clay and sun use role="alert"; the rest use role="status".' },
      { name: 'duration', type: 'number', default: '5000', description: 'Milliseconds before auto-dismiss. 0 keeps the toast until dismissed.' },
      { name: 'icon', type: 'icon name', default: 'by tone', description: 'Overrides the status icon.' },
    ],
    slots: [{ name: 'default', description: 'Extra content inside a directly authored cm-toast.' }],
    events: [{ name: 'cm-toast-dismiss', detail: '{ toast: CmToast }', description: 'Fires when a toast is dismissed before removing itself.' }],
    methods: [
      { name: 'toast(options)', signature: '(ToastOptions | string) => { element, dismiss }', description: 'Helper exported from cropmark/toast. Creates the toaster on demand.' },
      { name: 'dismiss()', signature: '() => void', description: 'On the element returned by toast(), or on CmToast, removes it immediately.' },
    ],
    parts: ['base', 'status', 'heading', 'message', 'close'],
    keyboard: ['The close button is a 30px square in the tab order; hover or focus pauses the auto-dismiss timer.'],
    notes: ['The timer pauses on pointer hover and while focus is inside the toast, and resumes where it left off.', 'The toaster sits bottom-left with 8–12px viewport margin and a 4px gap between toasts.', 'Toasts have no outline by default. Set --cm-edge: 2px on the toast (or on :root for tiles and toasts together) to bring one back.', 'The toast tile accepts --cm-gradient; status icons and the timer stay flat.'],
  },
  {
    slug: 'popover',
    name: 'Popover',
    tag: '<cm-popover>',
    category: 'overlays',
    summary: 'A trigger button with a hard-edged, non-modal top-layer panel for arbitrary content — filters, short forms or small detail cards. Never clipped by a tile or dialog.',
    example: `<cm-popover label="Filters" variant="outline" placement="bottom-start">
  <p><strong>Filter the line-up</strong></p>
  <label>
    <input type="checkbox" checked /> Main Stage
  </label>
  <label>
    <input type="checkbox" /> Harbour
  </label>
</cm-popover>`,
    attrs: [
      { name: 'label', type: 'string', default: '""', description: 'Trigger text and accessible name for the panel.' },
      { name: 'variant', type: '"solid" | "outline" | "accent"', default: '"solid"', description: 'Trigger style. Solid inverts the current tone; accent uses the action colour.' },
      { name: 'placement', type: '"bottom-start" | "bottom-end" | "top-start" | "top-end"', default: '"bottom-start"', description: 'Preferred horizontal alignment below the trigger. It flips above when there is no room.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the trigger and closes an open panel.' },
      { name: 'open', type: 'boolean (property only)', default: 'false', description: 'Current open state. Use show(), close() or toggle().' },
    ],
    slots: [{ name: 'default', description: 'Panel content. Buttons, fields, links and text keep their native behaviour and focus order.' }],
    events: [{ name: 'cm-popover-toggle', detail: '{ open: boolean }', description: 'Fires when the panel opens or closes, including programmatic show() / close().' }],
    methods: [
      { name: 'show(focusFirst?)', signature: '(focusFirst?: boolean) => Promise<void>', description: 'Opens the panel. By default focuses its first focusable control (or the panel itself).' },
      { name: 'close(refocusTrigger?)', signature: '(refocusTrigger?: boolean) => void', description: 'Closes the panel and optionally returns focus to the trigger.' },
      { name: 'toggle()', signature: '() => void', description: 'Opens or closes the panel.' },
    ],
    parts: ['trigger', 'panel'],
    keyboard: ['Enter, Space or Arrow Down on the trigger opens the panel and moves focus into it.', 'Escape closes the panel and returns focus to the trigger. Tab moves through panel content; leaving the panel or clicking outside closes it.'],
    notes: ['Non-modal: unlike cm-dialog and cm-drawer it does not trap focus or lock page scroll, so it suits filters and small forms.', 'The panel is a role="dialog" labelled by label and opens in the browser top layer. Its frame follows --cm-popover-edge (default 2px).', 'The panel surface accepts --cm-gradient; solid and accent triggers paint --cm-gradient on the trigger too.', 'The panel is at least 260px wide and capped at 360px and the viewport; it scrolls inside when content is taller than the viewport.'],
  },
  {
    slug: 'drawer',
    name: 'Drawer',
    tag: '<cm-drawer>',
    category: 'overlays',
    summary: 'An edge-anchored modal panel built on the native dialog element. Native focus trapping, Escape, backdrop and top layer; Cropmark supplies the rectangle and the side rule.',
    example: `<cm-button variant="solid" data-open-drawer="filters-drawer">Open filters</cm-button>

<cm-drawer id="filters-drawer" heading="Filter the line-up" eyebrow="PROGRAMME / FILTERS" side="right" size="md">
  <p>Put forms, navigation or detail content here. The body scrolls independently.</p>
  <div slot="footer">
    <cm-button variant="quiet" data-close-drawer>Cancel</cm-button>
    <cm-button variant="solid" data-close-drawer>Apply filters</cm-button>
  </div>
</cm-drawer>`,
    attrs: [
      { name: 'open', type: 'boolean', default: 'false', description: 'Shows or hides the drawer. Reflects to the attribute.' },
      { name: 'heading', type: 'string', default: '""', description: 'Drawer title, also used as the accessible name.' },
      { name: 'eyebrow', type: 'string', default: '—', description: 'Small uppercase label above the title.' },
      { name: 'side', type: '"right" | "left" | "top" | "bottom"', default: '"right"', description: 'Edge the drawer slides from and anchors to.' },
      { name: 'size', type: '"sm" | "md" | "lg"', default: '"md"', description: 'Width for left/right (320, 420, 560px) or height for top/bottom (220, 320, 480px), capped to the viewport.' },
    ],
    slots: [
      { name: 'default', description: 'Scrollable body content.' },
      { name: 'footer', description: 'Action buttons. They sit in a 4px-gutter row on the right.' },
    ],
    events: [
      { name: 'cm-drawer-open', detail: '{}', description: 'Fires after the native modal opens.' },
      { name: 'cm-drawer-close', detail: '{ returnValue: string }', description: 'Fires after the native dialog closes, however it was closed.' },
    ],
    methods: [
      { name: 'show()', signature: '() => Promise<void>', description: 'Opens the drawer and resolves once the opening update has rendered.' },
      { name: 'close(returnValue?)', signature: '(returnValue?: string) => void', description: 'Closes the drawer.' },
    ],
    parts: ['dialog', 'panel', 'title', 'close', 'body', 'footer'],
    keyboard: ['Escape closes the drawer.', 'Tab and Shift+Tab stay inside the modal while open; focus returns to the trigger afterwards.', 'The close button is a 44px square in the tab order.'],
    notes: ['Built on the native <dialog> element with showModal(), so focus trapping, Escape, the top layer and scroll locking match cm-dialog.', 'Clicking the backdrop closes the drawer. Page scrolling is locked while it is open.', 'The edge facing the page is controlled by --cm-drawer-edge (default 4px). Set it to 0px for no rule; the rule uses the current tone foreground.', 'The drawer surface accepts --cm-gradient; the edge rule stays flat.', 'Use a drawer for larger side tasks or mobile navigation; prefer cm-dialog for centred decisions and cm-popover for lightweight non-modal content.'],
  },
];

export function getComponent(slug: string): ComponentDoc | undefined {
  return COMPONENTS.find((component) => component.slug === slug);
}

export function categoryLabel(id: CategoryId): string {
  return CATEGORIES.find((category) => category.id === id)?.label ?? id;
}

export function componentNumber(slug: string): string {
  const index = COMPONENTS.findIndex((component) => component.slug === slug);
  return String(index + 1).padStart(2, '0');
}
