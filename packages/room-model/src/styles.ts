export interface StylePreset {
  slug: string;
  name: string;
  blurb: string;
  palette: string[];
  /** Tags matched against product.styleTags when the designer picks products. */
  tags: string[];
  prompt: string;
  negative: string;
}

export const STYLES: StylePreset[] = [
  {
    slug: 'modern-indian',
    name: 'Modern Indian',
    blurb: 'Walnut, brass, warm whites and handloom textures',
    palette: ['#5B3A22', '#C9A36A', '#F3ECE2', '#8C4A2F', '#2E2A26'],
    tags: ['modern-indian', 'warm', 'walnut', 'brass'],
    prompt: 'modern indian living room, walnut fluted louvers, brass accents, handloom cushions, warm white walls, marble floor, cove lighting, photorealistic interior photography',
    negative: 'cluttered, distorted, low quality, cartoon, text, watermark',
  },
  {
    slug: 'japandi',
    name: 'Japandi',
    blurb: 'Light oak, linen, low furniture, calm',
    palette: ['#D8C3A5', '#EAE0D5', '#8E8D8A', '#5E503F', '#F6F3EE'],
    tags: ['japandi', 'oak', 'minimal', 'light'],
    prompt: 'japandi interior, light oak slats, linen sofa, low wooden coffee table, paper lamp, neutral palette, soft daylight, photorealistic',
    negative: 'clutter, bright colours, low quality, text',
  },
  {
    slug: 'luxe',
    name: 'Luxe',
    blurb: 'Charcoal, velvet, marble and gold',
    palette: ['#2B2B2B', '#B08D57', '#E6E1DA', '#4A3B52', '#0F0F0F'],
    tags: ['luxe', 'charcoal', 'marble', 'velvet'],
    prompt: 'luxury living room, charcoal louvered wall, velvet sofa, marble coffee table, gold accents, chevron parquet, dramatic lighting, photorealistic',
    negative: 'cheap, plastic, low quality, text',
  },
  {
    slug: 'minimal',
    name: 'Warm minimal',
    blurb: 'Few pieces, oak, tan leather and plaster white',
    palette: ['#F2EEE9', '#C8A27A', '#9C6B43', '#3A3A3A', '#FFFFFF'],
    tags: ['minimal', 'oak', 'leather'],
    prompt: 'warm minimal living room, plaster white walls, oak floor, tan leather lounge chair, simple sofa, big window light, photorealistic',
    negative: 'clutter, ornate, low quality, text',
  },
  {
    slug: 'boho',
    name: 'Boho',
    blurb: 'Rattan, plants, patterned rugs, terracotta',
    palette: ['#C76B4A', '#E9C46A', '#8AB17D', '#F4E9DC', '#6B4F3A'],
    tags: ['boho', 'rattan', 'plants', 'terracotta'],
    prompt: 'boho living room, rattan chairs, many plants, kilim rug, terracotta walls, macrame, warm sunlight, photorealistic',
    negative: 'sterile, low quality, text',
  },
  {
    slug: 'contemporary',
    name: 'Contemporary',
    blurb: 'Grey, sage and clean panelling',
    palette: ['#A3B18A', '#DAD7CD', '#588157', '#344E41', '#F8F9FA'],
    tags: ['contemporary', 'sage', 'panel'],
    prompt: 'contemporary living room, sage green wall panelling, grey sofa, art wall, matte black lights, photorealistic',
    negative: 'low quality, text',
  },
  {
    slug: 'industrial',
    name: 'Industrial',
    blurb: 'Concrete, black metal and leather',
    palette: ['#6C6C6C', '#2F2F2F', '#A0522D', '#D9D9D9', '#1B1B1B'],
    tags: ['industrial', 'concrete', 'metal', 'leather'],
    prompt: 'industrial loft living room, concrete wall, black metal shelves, brown leather sofa, edison bulbs, photorealistic',
    negative: 'low quality, text',
  },
];

export const styleBySlug = (slug?: string) => STYLES.find((s) => s.slug === slug) ?? STYLES[0];

export const ROOM_TYPES: { value: string; label: string }[] = [
  { value: 'living', label: 'Living room' },
  { value: 'dining', label: 'Dining' },
  { value: 'bedroom', label: 'Bedroom' },
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'bathroom', label: 'Bathroom' },
  { value: 'kids', label: 'Kids room' },
  { value: 'pooja', label: 'Pooja room' },
  { value: 'study', label: 'Study' },
  { value: 'balcony', label: 'Balcony' },
  { value: 'utility', label: 'Utility' },
  { value: 'passage', label: 'Passage' },
  { value: 'other', label: 'Other' },
];
