export const cropmarkCodeTheme = {
  name: 'cropmark-ink',
  type: 'dark' as const,
  colors: {
    'editor.background': '#0B0F0E',
    'editor.foreground': '#F4F1E7',
  },
  tokenColors: [
    {
      scope: ['comment', 'punctuation.definition.comment'],
      settings: { foreground: '#8A938D' },
    },
    {
      scope: [
        'keyword',
        'keyword.control',
        'storage',
        'storage.type',
        'storage.modifier',
        'constant.language',
        'support.type.primitive',
      ],
      settings: { foreground: '#FFC83D' },
    },
    {
      scope: ['string', 'string.quoted', 'string.template', 'constant.numeric', 'constant.character'],
      settings: { foreground: '#4CD3A1' },
    },
    {
      scope: [
        'entity.name.tag',
        'support.class.component',
        'entity.name.class',
        'support.type.property-name',
        'entity.other.attribute-name.class.css',
      ],
      settings: { foreground: '#FF7A5C' },
    },
    {
      scope: [
        'entity.other.attribute-name',
        'variable.other.property',
        'variable.other.object.property',
        'variable',
        'support.type.property-name.json',
      ],
      settings: { foreground: '#3AC7F0' },
    },
    {
      scope: ['entity.name.function', 'support.function', 'meta.function-call'],
      settings: { foreground: '#F4F1E7', fontStyle: 'bold' },
    },
    {
      scope: ['punctuation', 'meta.brace', 'keyword.operator'],
      settings: { foreground: '#B9C0BA' },
    },
  ],
};
