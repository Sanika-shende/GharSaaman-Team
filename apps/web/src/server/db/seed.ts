/**
 * Demo data: users for every role, three sellers, categories, ~45 products (furniture,
 * decor, lighting and finishes) and a sample 2BHK project with an AI-designed living room.
 * Run with `npm run db:setup`. Safe to re-run: it clears and reloads demo rows.
 */
import { loadEnv } from './env';

loadEnv();

type Kind = 'furniture' | 'decor' | 'lighting' | 'finish';

interface SeedProduct {
  title: string;
  cat: string;
  seller: 'originals' | 'walnut' | 'lights';
  kind: Kind;
  price: number; // rupees
  mrp?: number;
  unit?: string;
  w: number;
  d: number;
  h: number;
  shape: string;
  color: string;
  material?: string;
  finishType?: string;
  coverage?: Record<string, unknown>;
  wallMounted?: boolean;
  tags: string[];
  desc: string;
  variants?: { name: string; hex: string }[];
  stock?: number;
  rating?: [number, number];
}

const P: SeedProduct[] = [
  // ---- Sofas & seating ----
  { title: 'Aranya 3-seater sofa', cat: 'sofas', seller: 'originals', kind: 'furniture', price: 54999, mrp: 69999, w: 220, d: 90, h: 82, shape: 'sofa', color: '#B9A58C', material: 'Linen blend, sheesham frame', tags: ['modern-indian', 'japandi', 'minimal'], desc: 'Deep-seat three-seater in a soft oat linen blend on a solid sheesham frame. Removable covers, high-resilience foam.', variants: [{ name: 'Oat', hex: '#B9A58C' }, { name: 'Sage', hex: '#8FA382' }, { name: 'Charcoal', hex: '#4A4A4A' }], rating: [4.5, 128] },
  { title: 'Rajwada velvet sofa', cat: 'sofas', seller: 'originals', kind: 'furniture', price: 78999, mrp: 92999, w: 230, d: 95, h: 80, shape: 'sofa', color: '#2F4A45', material: 'Velvet, brass legs', tags: ['luxe', 'modern-indian'], desc: 'Channel-tufted emerald velvet sofa with brushed brass legs. A statement piece for luxe living rooms.', variants: [{ name: 'Emerald', hex: '#2F4A45' }, { name: 'Plum', hex: '#4A3B52' }], rating: [4.7, 64] },
  { title: 'Kanso low sofa', cat: 'sofas', seller: 'originals', kind: 'furniture', price: 46999, w: 210, d: 88, h: 72, shape: 'sofa', color: '#D8CDBE', material: 'Cotton bouclé, oak base', tags: ['japandi', 'minimal'], desc: 'Low-slung bouclé sofa on a light oak plinth. Calm, compact and easy to place under windows.', rating: [4.4, 41] },
  { title: 'Saddle leather 2-seater', cat: 'sofas', seller: 'originals', kind: 'furniture', price: 62999, w: 180, d: 88, h: 80, shape: 'sofa', color: '#8B5A3C', material: 'Top-grain leather', tags: ['industrial', 'minimal'], desc: 'Tan top-grain leather two-seater that ages beautifully. Black powder-coated steel frame.', rating: [4.3, 22] },
  { title: 'Cane lounge armchair', cat: 'chairs', seller: 'originals', kind: 'furniture', price: 18999, w: 75, d: 80, h: 85, shape: 'armchair', color: '#C9A36A', material: 'Rattan cane, teak', tags: ['boho', 'modern-indian'], desc: 'Hand-woven cane back and seat in a teak frame, with a loose linen cushion.', rating: [4.6, 93] },
  { title: 'Tan leather lounge chair', cat: 'chairs', seller: 'originals', kind: 'furniture', price: 27999, w: 78, d: 82, h: 78, shape: 'armchair', color: '#A9744F', material: 'Leather, oak', tags: ['minimal', 'industrial', 'japandi'], desc: 'Sling-style lounge chair in vegetable-tanned leather on a solid oak frame.', rating: [4.5, 37] },
  { title: 'Velvet accent chair', cat: 'chairs', seller: 'originals', kind: 'furniture', price: 15999, w: 70, d: 75, h: 80, shape: 'armchair', color: '#B08D57', material: 'Velvet', tags: ['luxe', 'contemporary'], desc: 'Mustard velvet tub chair with a curved back. Seat height 44 cm.', rating: [4.2, 19] },
  { title: 'Oak dining chair', cat: 'chairs', seller: 'originals', kind: 'furniture', price: 6499, w: 46, d: 50, h: 80, shape: 'chair', color: '#C8A27A', material: 'Solid oak', tags: ['japandi', 'minimal'], desc: 'Simple solid-oak chair with a curved backrest. Sold individually.', rating: [4.4, 58] },

  // ---- Tables ----
  { title: 'Marble-top coffee table', cat: 'tables', seller: 'originals', kind: 'furniture', price: 21999, w: 110, d: 60, h: 40, shape: 'coffee_table', color: '#E8E4DE', material: 'Makrana marble, brass', tags: ['luxe', 'modern-indian'], desc: 'Rounded-rectangle Makrana marble top on a brushed brass frame.', rating: [4.6, 71] },
  { title: 'Oak round coffee table', cat: 'tables', seller: 'originals', kind: 'furniture', price: 12999, w: 90, d: 90, h: 38, shape: 'coffee_table', color: '#C8A27A', material: 'Solid oak', tags: ['japandi', 'minimal'], desc: 'Round solid-oak table with a lower shelf.', rating: [4.5, 49] },
  { title: 'Sheesham side table', cat: 'tables', seller: 'originals', kind: 'furniture', price: 4999, w: 45, d: 45, h: 55, shape: 'side_table', color: '#6B4A33', material: 'Sheesham wood', tags: ['modern-indian', 'boho'], desc: 'Compact side table with a drawer. Doubles as a bedside table.', rating: [4.3, 88] },
  { title: 'Six-seater dining table', cat: 'tables', seller: 'originals', kind: 'furniture', price: 39999, w: 180, d: 90, h: 76, shape: 'dining_table', color: '#8A6446', material: 'Acacia wood', tags: ['modern-indian', 'contemporary', 'japandi'], desc: 'Acacia table for six with chamfered edges. Pair with our oak dining chairs.', rating: [4.5, 33] },
  { title: 'Floating study desk', cat: 'tables', seller: 'originals', kind: 'furniture', price: 11999, w: 120, d: 60, h: 75, shape: 'study_desk', color: '#D9C4A3', material: 'Oak veneer', tags: ['minimal', 'japandi', 'contemporary'], desc: 'Desk with cable tray and two drawers, 120 cm wide.', rating: [4.2, 27] },

  // ---- Storage & TV ----
  { title: 'Fluted floating TV unit', cat: 'tv-units', seller: 'walnut', kind: 'furniture', price: 28999, mrp: 34999, w: 180, d: 40, h: 40, shape: 'tv_unit', color: '#5B3A22', material: 'Walnut veneer, fluted shutters', tags: ['modern-indian', 'luxe'], wallMounted: true, desc: 'Wall-hung walnut TV console with fluted shutters and a hidden cable channel.', rating: [4.7, 102] },
  { title: 'Oak low TV console', cat: 'tv-units', seller: 'originals', kind: 'furniture', price: 19999, w: 160, d: 42, h: 48, shape: 'tv_unit', color: '#C8A27A', material: 'Oak veneer', tags: ['japandi', 'minimal'], desc: 'Low console with sliding doors and open shelf.', rating: [4.4, 44] },
  { title: 'Three-door wardrobe', cat: 'storage', seller: 'walnut', kind: 'furniture', price: 64999, w: 150, d: 60, h: 210, shape: 'wardrobe', color: '#E6DED3', material: 'BWP ply, PU finish', tags: ['contemporary', 'minimal', 'modern-indian'], desc: 'Hinged three-door wardrobe with loft, hanging and drawer sections.', rating: [4.3, 18] },
  { title: 'Sideboard cabinet', cat: 'storage', seller: 'walnut', kind: 'furniture', price: 32999, w: 150, d: 45, h: 80, shape: 'cabinet', color: '#5B3A22', material: 'Walnut veneer', tags: ['modern-indian', 'luxe'], desc: 'Four-door sideboard with cane-detail shutters.', rating: [4.5, 21] },
  { title: 'Teak pooja mandir', cat: 'storage', seller: 'walnut', kind: 'furniture', price: 24999, w: 90, d: 45, h: 120, shape: 'pooja_unit', color: '#8C5A2B', material: 'Teak, jaali CNC', tags: ['modern-indian'], desc: 'Floor-standing pooja unit with CNC jaali doors, bell hook and drawer.', rating: [4.8, 56] },

  // ---- Beds ----
  { title: 'Queen bed with upholstered headboard', cat: 'beds', seller: 'originals', kind: 'furniture', price: 42999, w: 165, d: 210, h: 105, shape: 'bed', color: '#BFAE97', material: 'Fabric, sheesham', tags: ['modern-indian', 'contemporary'], desc: 'Queen bed (60×78 in mattress) with hydraulic storage.', rating: [4.5, 77] },
  { title: 'King platform bed', cat: 'beds', seller: 'originals', kind: 'furniture', price: 54999, w: 195, d: 215, h: 95, shape: 'bed', color: '#C8A27A', material: 'Solid oak', tags: ['japandi', 'minimal'], desc: 'Low oak platform bed for a king mattress (72×78 in).', rating: [4.6, 39] },

  // ---- Decor ----
  { title: 'Handwoven jute rug 8×5', cat: 'rugs', seller: 'originals', kind: 'decor', price: 8999, w: 240, d: 160, h: 1, shape: 'rug', color: '#C9B48F', material: 'Jute', tags: ['boho', 'japandi', 'modern-indian'], desc: 'Flat-woven natural jute rug, 8 × 5 ft.', rating: [4.4, 140] },
  { title: 'Ivory wool rug 9×6', cat: 'rugs', seller: 'originals', kind: 'decor', price: 16999, w: 270, d: 180, h: 1, shape: 'rug', color: '#EDE6DA', material: 'Hand-tufted wool', tags: ['minimal', 'luxe', 'contemporary'], desc: 'Hand-tufted ivory wool rug with a subtle loop texture.', rating: [4.6, 61] },
  { title: 'Kilim rug 7×5', cat: 'rugs', seller: 'originals', kind: 'decor', price: 11999, w: 210, d: 150, h: 1, shape: 'rug', color: '#C76B4A', material: 'Wool kilim', tags: ['boho'], desc: 'Terracotta kilim with geometric motifs.', rating: [4.5, 25] },
  { title: 'Fiddle leaf fig (5 ft)', cat: 'plants', seller: 'originals', kind: 'decor', price: 3499, w: 50, d: 50, h: 150, shape: 'plant', color: '#4F7A4A', material: 'Live plant, ceramic pot', tags: ['boho', 'japandi', 'modern-indian', 'minimal', 'contemporary'], desc: 'Five-foot fiddle leaf fig in a matte ceramic planter.', rating: [4.2, 97] },
  { title: 'Areca palm (4 ft)', cat: 'plants', seller: 'originals', kind: 'decor', price: 1899, w: 45, d: 45, h: 120, shape: 'plant', color: '#5E8C52', material: 'Live plant', tags: ['boho', 'contemporary', 'industrial'], desc: 'Air-purifying areca palm in a terracotta pot.', rating: [4.3, 210] },
  { title: 'Abstract canvas set', cat: 'wall-art', seller: 'originals', kind: 'decor', price: 5999, w: 120, d: 4, h: 80, shape: 'wall_art', color: '#C9A36A', material: 'Canvas, oak frame', tags: ['contemporary', 'minimal', 'modern-indian'], wallMounted: true, desc: 'Set of two earthy abstract prints, 60×80 cm each.', rating: [4.4, 33] },
  { title: 'Round brass mirror', cat: 'wall-art', seller: 'originals', kind: 'decor', price: 7499, w: 80, d: 3, h: 80, shape: 'mirror', color: '#B08D57', material: 'Brass frame', tags: ['luxe', 'modern-indian'], wallMounted: true, desc: '80 cm round mirror with a hammered brass frame.', rating: [4.6, 52] },

  // ---- Lighting ----
  { title: 'Arc floor lamp', cat: 'lighting', seller: 'lights', kind: 'lighting', price: 9999, w: 40, d: 40, h: 175, shape: 'floor_lamp', color: '#2B2B2B', material: 'Steel, linen shade', tags: ['contemporary', 'industrial', 'minimal'], desc: 'Matte black arc lamp with a linen drum shade. Warm 2700K.', rating: [4.4, 66] },
  { title: 'Rice-paper floor lamp', cat: 'lighting', seller: 'lights', kind: 'lighting', price: 5499, w: 40, d: 40, h: 150, shape: 'floor_lamp', color: '#F1EADF', material: 'Paper, oak', tags: ['japandi', 'minimal'], desc: 'Soft diffused glow from a hand-made paper shade on an oak tripod.', rating: [4.5, 48] },
  { title: 'Brass dome pendant', cat: 'lighting', seller: 'lights', kind: 'lighting', price: 6999, w: 40, d: 40, h: 35, shape: 'pendant', color: '#B08D57', material: 'Spun brass', tags: ['luxe', 'modern-indian'], desc: 'Spun-brass dome pendant for dining tables. 1.5 m cord.', rating: [4.6, 31] },
  { title: 'Rattan pendant', cat: 'lighting', seller: 'lights', kind: 'lighting', price: 3999, w: 45, d: 45, h: 35, shape: 'pendant', color: '#C9A36A', material: 'Rattan', tags: ['boho', 'japandi'], desc: 'Woven rattan pendant that throws patterned light.', rating: [4.3, 44] },

  // ---- Finishes: walls ----
  { title: 'Walnut fluted louver panel', cat: 'wall-panels', seller: 'walnut', kind: 'finish', price: 850, unit: 'panel', w: 16, d: 2, h: 290, shape: 'finish', color: '#5B3A22', material: 'louver', finishType: 'louver', coverage: { unit: 'panel', panelWidthCm: 16, panelHeightCm: 290, wastagePct: 5, labourPerSqftPaise: 4000 }, tags: ['modern-indian', 'luxe'], desc: 'WPC louver with walnut wood-grain wrap. 16 cm × 9.5 ft per panel, moisture- and termite-proof.', rating: [4.7, 212], stock: 2000 },
  { title: 'Oak fluted louver panel', cat: 'wall-panels', seller: 'walnut', kind: 'finish', price: 820, unit: 'panel', w: 16, d: 2, h: 290, shape: 'finish', color: '#C8A27A', material: 'louver', finishType: 'louver', coverage: { unit: 'panel', panelWidthCm: 16, panelHeightCm: 290, wastagePct: 5, labourPerSqftPaise: 4000 }, tags: ['japandi', 'minimal'], desc: 'Light-oak WPC louvers for calm Japandi walls.', rating: [4.6, 98], stock: 2000 },
  { title: 'Charcoal louver panel', cat: 'wall-panels', seller: 'walnut', kind: 'finish', price: 880, unit: 'panel', w: 16, d: 2, h: 290, shape: 'finish', color: '#2E2E30', material: 'louver', finishType: 'louver', coverage: { unit: 'panel', panelWidthCm: 16, panelHeightCm: 290, wastagePct: 5, labourPerSqftPaise: 4000 }, tags: ['luxe', 'industrial'], desc: 'Matte charcoal louvers. Pair with brass or warm cove light.', rating: [4.6, 77], stock: 2000 },
  { title: 'Sage fluted MDF panel', cat: 'wall-panels', seller: 'walnut', kind: 'finish', price: 1450, unit: 'panel', w: 60, d: 2, h: 240, shape: 'finish', color: '#A3B18A', material: 'panel', finishType: 'panel', coverage: { unit: 'panel', panelWidthCm: 60, panelHeightCm: 240, wastagePct: 5, labourPerSqftPaise: 3500 }, tags: ['contemporary'], desc: 'Pre-painted sage fluted MDF, 2 × 8 ft.', rating: [4.5, 40], stock: 800 },
  { title: 'White PU moulding panel', cat: 'wall-panels', seller: 'walnut', kind: 'finish', price: 1250, unit: 'panel', w: 60, d: 2, h: 240, shape: 'finish', color: '#F3F0EA', material: 'panel', finishType: 'panel', coverage: { unit: 'panel', panelWidthCm: 60, panelHeightCm: 240, wastagePct: 5, labourPerSqftPaise: 3500 }, tags: ['minimal', 'luxe', 'contemporary'], desc: 'Classic box-moulding panel, primed white.', rating: [4.4, 26], stock: 800 },
  { title: 'Statuario marble cladding', cat: 'wall-panels', seller: 'walnut', kind: 'finish', price: 650, unit: 'sqft', w: 60, d: 2, h: 120, shape: 'finish', color: '#ECE9E4', material: 'marble', finishType: 'stone', coverage: { unit: 'sqft', wastagePct: 10, labourPerSqftPaise: 9000 }, tags: ['luxe', 'modern-indian'], desc: 'Book-matched Statuario-look sintered stone for feature walls.', rating: [4.7, 18], stock: 1500 },
  { title: 'Botanical wallpaper', cat: 'wallpaper', seller: 'walnut', kind: 'finish', price: 95, unit: 'sqft', w: 53, d: 0, h: 1000, shape: 'finish', color: '#6E8B6A', material: 'botanical', finishType: 'wallpaper', coverage: { unit: 'sqft', wastagePct: 12, labourPerSqftPaise: 1800 }, tags: ['boho', 'contemporary'], desc: 'Non-woven washable wallpaper with leafy botanical print.', rating: [4.3, 35], stock: 5000 },
  { title: 'Warm white emulsion', cat: 'paint', seller: 'originals', kind: 'finish', price: 450, unit: 'litre', w: 0, d: 0, h: 0, shape: 'finish', color: '#F3ECE2', material: 'paint', finishType: 'paint', coverage: { unit: 'litre', sqftPerUnit: 120, coats: 2, labourPerSqftPaise: 1500 }, tags: ['modern-indian', 'minimal', 'japandi', 'luxe', 'contemporary'], desc: 'Low-VOC matt emulsion. Covers about 120 sq ft per litre per coat.', rating: [4.6, 310], stock: 5000 },
  { title: 'Sage green emulsion', cat: 'paint', seller: 'originals', kind: 'finish', price: 480, unit: 'litre', w: 0, d: 0, h: 0, shape: 'finish', color: '#B7C4A6', material: 'paint', finishType: 'paint', coverage: { unit: 'litre', sqftPerUnit: 120, coats: 2, labourPerSqftPaise: 1500 }, tags: ['contemporary', 'boho'], desc: 'Soft sage matt emulsion.', rating: [4.5, 120], stock: 5000 },
  { title: 'Terracotta emulsion', cat: 'paint', seller: 'originals', kind: 'finish', price: 480, unit: 'litre', w: 0, d: 0, h: 0, shape: 'finish', color: '#C9805F', material: 'paint', finishType: 'paint', coverage: { unit: 'litre', sqftPerUnit: 120, coats: 2, labourPerSqftPaise: 1500 }, tags: ['boho', 'modern-indian'], desc: 'Earthy terracotta matt emulsion.', rating: [4.4, 64], stock: 5000 },
  { title: 'Greige emulsion', cat: 'paint', seller: 'originals', kind: 'finish', price: 450, unit: 'litre', w: 0, d: 0, h: 0, shape: 'finish', color: '#D8D1C7', material: 'paint', finishType: 'paint', coverage: { unit: 'litre', sqftPerUnit: 120, coats: 2, labourPerSqftPaise: 1500 }, tags: ['japandi', 'minimal', 'industrial'], desc: 'Warm grey-beige matt emulsion.', rating: [4.5, 88], stock: 5000 },
  { title: 'Concrete-effect paint', cat: 'paint', seller: 'originals', kind: 'finish', price: 1200, unit: 'litre', w: 0, d: 0, h: 0, shape: 'finish', color: '#8E8E8C', material: 'paint', finishType: 'paint', coverage: { unit: 'litre', sqftPerUnit: 60, coats: 2, labourPerSqftPaise: 3000 }, tags: ['industrial'], desc: 'Textured micro-cement look for industrial walls.', rating: [4.2, 23], stock: 2000 },

  // ---- Finishes: floors ----
  { title: 'Statuario marble-look tile 2×4', cat: 'flooring', seller: 'walnut', kind: 'finish', price: 1800, unit: 'box', w: 60, d: 120, h: 1, shape: 'finish', color: '#EEEBE6', material: 'marble', finishType: 'tile', coverage: { unit: 'box', sqftPerUnit: 15.5, wastagePct: 8, labourPerSqftPaise: 3500 }, tags: ['luxe', 'modern-indian', 'contemporary'], desc: 'Glossy vitrified tile, 60×120 cm. 2 tiles (15.5 sq ft) per box.', rating: [4.6, 190], stock: 3000 },
  { title: 'Matte grey tile 2×2', cat: 'flooring', seller: 'walnut', kind: 'finish', price: 1100, unit: 'box', w: 60, d: 60, h: 1, shape: 'finish', color: '#9B9B98', material: 'tile', finishType: 'tile', coverage: { unit: 'box', sqftPerUnit: 15.5, wastagePct: 8, labourPerSqftPaise: 3000 }, tags: ['industrial', 'minimal', 'contemporary'], desc: 'Anti-skid matte tile, 60×60 cm, 4 per box. Good for kitchens and baths.', rating: [4.4, 140], stock: 3000 },
  { title: 'Engineered oak flooring', cat: 'flooring', seller: 'walnut', kind: 'finish', price: 280, unit: 'sqft', w: 19, d: 190, h: 1, shape: 'finish', color: '#C49A6C', material: 'wood', finishType: 'wood', coverage: { unit: 'sqft', wastagePct: 7, labourPerSqftPaise: 4500 }, tags: ['japandi', 'minimal', 'modern-indian'], desc: '14 mm engineered oak, brushed matt lacquer.', rating: [4.7, 71], stock: 3000 },
  { title: 'Herringbone laminate', cat: 'flooring', seller: 'walnut', kind: 'finish', price: 160, unit: 'sqft', w: 12, d: 60, h: 1, shape: 'finish', color: '#9C6B43', material: 'herringbone', finishType: 'laminate', coverage: { unit: 'sqft', wastagePct: 10, labourPerSqftPaise: 3500 }, tags: ['luxe', 'contemporary', 'industrial'], desc: '8 mm AC4 laminate in a herringbone layout.', rating: [4.4, 54], stock: 3000 },

  // ---- Finishes: ceilings ----
  { title: 'Gypsum cove false ceiling', cat: 'ceilings', seller: 'walnut', kind: 'finish', price: 120, unit: 'sqft', w: 0, d: 0, h: 0, shape: 'finish', color: '#FAF8F4', material: 'cove', finishType: 'false_ceiling', coverage: { unit: 'sqft', wastagePct: 5, labourPerSqftPaise: 6000 }, tags: ['modern-indian', 'contemporary', 'luxe', 'minimal'], desc: 'Perimeter cove with warm LED strip, painted white. Price per sq ft of room.', rating: [4.5, 85], stock: 5000 },
  { title: 'Walnut slat ceiling', cat: 'ceilings', seller: 'walnut', kind: 'finish', price: 380, unit: 'sqft', w: 0, d: 0, h: 0, shape: 'finish', color: '#5B3A22', material: 'slat', finishType: 'false_ceiling', coverage: { unit: 'sqft', wastagePct: 8, labourPerSqftPaise: 7000 }, tags: ['luxe', 'modern-indian', 'japandi'], desc: 'Walnut-finish slats over a central gypsum tray with cove light.', rating: [4.6, 29], stock: 3000 },
  { title: 'Plain gypsum ceiling', cat: 'ceilings', seller: 'walnut', kind: 'finish', price: 85, unit: 'sqft', w: 0, d: 0, h: 0, shape: 'finish', color: '#FFFFFF', material: 'plain', finishType: 'false_ceiling', coverage: { unit: 'sqft', wastagePct: 5, labourPerSqftPaise: 5000 }, tags: ['minimal', 'industrial', 'japandi', 'boho'], desc: 'Flat gypsum ceiling with recessed downlights.', rating: [4.3, 47], stock: 5000 },
];

const CATS: [string, string, string, string | null][] = [
  // slug, name, kind, parent
  ['furniture', 'Furniture', 'furniture', null],
  ['sofas', 'Sofas', 'furniture', 'furniture'],
  ['chairs', 'Chairs & armchairs', 'furniture', 'furniture'],
  ['tables', 'Tables', 'furniture', 'furniture'],
  ['beds', 'Beds', 'furniture', 'furniture'],
  ['storage', 'Storage & pooja', 'furniture', 'furniture'],
  ['tv-units', 'TV units', 'furniture', 'furniture'],
  ['decor', 'Decor', 'decor', null],
  ['rugs', 'Rugs', 'decor', 'decor'],
  ['plants', 'Plants', 'decor', 'decor'],
  ['wall-art', 'Wall art & mirrors', 'decor', 'decor'],
  ['lighting', 'Lighting', 'lighting', null],
  ['finishes', 'Walls, floors & ceilings', 'finish', null],
  ['wall-panels', 'Wall panels & louvers', 'finish', 'finishes'],
  ['paint', 'Paint', 'finish', 'finishes'],
  ['wallpaper', 'Wallpaper', 'finish', 'finishes'],
  ['flooring', 'Flooring & tiles', 'finish', 'finishes'],
  ['ceilings', 'False ceilings', 'finish', 'finishes'],
];

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

async function main() {
  const { db, schema, client } = await import('./index');
  const rm = await import('@gs/room-model');
  if (process.argv.includes('--if-empty')) {
    const r = await client.execute('SELECT count(*) AS n FROM products');
    if (Number(r.rows[0].n) > 0) {
      console.log('Database already has products; skipping demo seed.');
      return;
    }
  }
  await client.execute('PRAGMA foreign_keys = OFF');
  for (const t of [
    'return_requests', 'payouts', 'payments', 'order_items', 'shipments', 'orders', 'cart_items', 'carts', 'wishlist_items', 'reviews',
    'comments', 'design_snapshots', 'designs', 'proposals', 'projects', 'clients', 'ai_jobs', 'products', 'categories', 'sellers',
    'addresses', 'otps', 'uploads', 'users',
  ]) {
    await client.execute(`DELETE FROM ${t}`);
  }
  await client.execute('PRAGMA foreign_keys = ON');

  const [admin, sellerUser, seller2User, seller3User, designer, customer] = await db
    .insert(schema.users)
    .values([
      { id: '96f3c0a59f4742e9b84917e6', phone: '9999999999', name: 'Admin', role: 'ADMIN' },
      { id: '0d8e78673ec64cb28b48141f', phone: '9888888888', name: 'Rohit (GharSaaman Originals)', role: 'SELLER' },
      { phone: '9888888881', name: 'Walnut & Co.', role: 'SELLER' },
      { phone: '9888888882', name: 'Jaipur Lights', role: 'SELLER' },
      { id: '4c36f84fc7714bf9ba524793', phone: '9777777777', name: 'Meera Interiors', role: 'DESIGNER', email: 'meera@example.com' },
      { id: '606fcf0bdafa42f88eb4f85b', phone: '9666666666', name: 'Priya Sharma', role: 'CUSTOMER', email: 'priya@example.com' },
    ])
    .returning();
  void admin;

  const [originals, walnut, lights] = await db
    .insert(schema.sellers)
    .values([
      { userId: sellerUser.id, businessName: 'GharSaaman Originals', gstin: '29ABCDE1234F1Z5', pickupPincode: '560038', pickupAddress: 'Indiranagar, Bengaluru', status: 'APPROVED', commissionPct: 10 },
      { userId: seller2User.id, businessName: 'Walnut & Co. Interiors', gstin: '27ABCDE1234F1Z9', pickupPincode: '400013', pickupAddress: 'Lower Parel, Mumbai', status: 'APPROVED', commissionPct: 12 },
      { userId: seller3User.id, businessName: 'Jaipur Lights', gstin: '08ABCDE1234F1Z2', pickupPincode: '302001', pickupAddress: 'MI Road, Jaipur', status: 'APPROVED', commissionPct: 12 },
    ])
    .returning();
  const sellerIds = { originals: originals.id, walnut: walnut.id, lights: lights.id };

  const catIds: Record<string, string> = {};
  let sort = 0;
  for (const [slug, name, kind, parent] of CATS) {
    const [c] = await db
      .insert(schema.categories)
      .values({ slug, name, kind, sort: sort++, parentId: parent ? catIds[parent] : null })
      .returning();
    catIds[slug] = c.id;
  }

  const productRows = await db
    .insert(schema.products)
    .values(
      P.map((p) => ({
        slug: slugify(p.title),
        title: p.title,
        description: p.desc,
        brand: p.seller === 'originals' ? 'GharSaaman' : p.seller === 'walnut' ? 'Walnut & Co.' : 'Jaipur Lights',
        sellerId: sellerIds[p.seller],
        categoryId: catIds[p.cat],
        kind: p.kind,
        pricePaise: p.price * 100,
        mrpPaise: (p.mrp ?? Math.round(p.price * 1.15)) * 100,
        unit: p.unit ?? 'piece',
        width: p.w,
        depth: p.d,
        height: p.h,
        shape: p.shape,
        color: p.color,
        variants: JSON.stringify(p.variants ?? []),
        material: p.material ?? null,
        finishType: p.finishType ?? null,
        coverage: p.coverage ? JSON.stringify(p.coverage) : null,
        wallMounted: !!p.wallMounted,
        stock: p.stock ?? 25,
        leadTimeDays: p.kind === 'finish' ? 4 : 7,
        status: 'APPROVED' as const,
        styleTags: p.tags.join(','),
        ratingAvg: p.rating?.[0] ?? 0,
        ratingCount: p.rating?.[1] ?? 0,
      })),
    )
    .returning();

  // A pending product so the admin approval queue has something in it.
  await db.insert(schema.products).values({
    slug: 'terrazzo-side-table',
    title: 'Terrazzo side table',
    description: 'Cast terrazzo side table, 45 cm.',
    sellerId: originals.id,
    categoryId: catIds.tables,
    kind: 'furniture',
    pricePaise: 899900,
    mrpPaise: 999900,
    width: 45,
    depth: 45,
    height: 50,
    shape: 'side_table',
    color: '#D9D2C5',
    stock: 10,
    status: 'PENDING',
    styleTags: 'contemporary,minimal',
  });

  // Reviews from the demo customer on a few products.
  const bySlug = new Map(productRows.map((p) => [p.slug, p]));
  await db.insert(schema.reviews).values([
    { userId: customer.id, productId: bySlug.get('aranya-3-seater-sofa')!.id, rating: 5, title: 'Looks exactly like the 3D preview', body: 'Placed it in the AI design first, checked the 60 cm walkway, then ordered. Fits perfectly.', verified: true },
    { userId: customer.id, productId: bySlug.get('walnut-fluted-louver-panel')!.id, rating: 5, title: 'Quantity was spot on', body: 'The BOQ said 17 panels for my TV wall. We used 16 and had one spare.', verified: true },
    { userId: designer.id, productId: bySlug.get('walnut-fluted-louver-panel')!.id, rating: 4, body: 'Good finish, consistent grain. Use the matching end-cap profile.', verified: false },
  ]);

  await db.insert(schema.addresses).values({
    userId: customer.id,
    name: 'Priya Sharma',
    phone: '9666666666',
    line1: 'Flat 1204, Prestige Lakeside',
    line2: 'Varthur Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560087',
    isDefault: true,
  });

  // Demo project with an AI-designed living room.
  const plan = rm.twoBhkPlan();
  const living = plan.rooms.find((r) => r.type === 'living')!;
  const lite = productRows.map((p) => ({
    id: p.id,
    title: p.title,
    sellerId: p.sellerId,
    categorySlug: Object.entries(catIds).find(([, v]) => v === p.categoryId)?.[0] ?? '',
    kind: p.kind,
    pricePaise: p.pricePaise,
    width: p.width,
    depth: p.depth,
    height: p.height,
    shape: p.shape,
    color: p.color,
    finishType: (p.finishType ?? undefined) as never,
    coverage: p.coverage ? JSON.parse(p.coverage) : undefined,
    wallMounted: p.wallMounted,
    styleTags: p.styleTags.split(','),
  }));
  const design = rm.autoDesign({ plan, roomId: living.id, products: lite, style: 'modern-indian', budget: 'mid' });
  const [project] = await db
    .insert(schema.projects)
    .values({ ownerId: customer.id, name: 'Whitefield 2BHK', plan: JSON.stringify(plan) })
    .returning();
  await db.insert(schema.designs).values({ projectId: project.id, roomId: living.id, name: 'Living room – Modern Indian', scene: JSON.stringify(design), shareToken: 'demo-living' });

  const bed = plan.rooms.find((r) => r.name === 'Bedroom 1')!;
  const bedDesign = rm.autoDesign({ plan, roomId: bed.id, products: lite, style: 'japandi', budget: 'mid' });
  await db.insert(schema.designs).values({ projectId: project.id, roomId: bed.id, name: 'Bedroom 1 – Japandi', scene: JSON.stringify(bedDesign) });

  // Designer workspace: a client with a project.
  const [cl] = await db.insert(schema.clients).values({ designerId: designer.id, name: 'Anil & Kavya Rao', phone: '9555555555', notes: '3BHK in HSR, budget ₹8L, wants pooja corner.' }).returning();
  const plan2 = rm.singleRoomPlan(420, 380, 'living', 'Living room');
  const [p2] = await db.insert(schema.projects).values({ ownerId: designer.id, name: 'Rao residence – living', plan: JSON.stringify(plan2), clientId: cl.id }).returning();
  const d2 = rm.autoDesign({ plan: plan2, roomId: plan2.rooms[0].id, products: lite, style: 'luxe', budget: 'premium' });
  await db.insert(schema.designs).values({ projectId: p2.id, roomId: plan2.rooms[0].id, name: 'Option A – Luxe', scene: JSON.stringify(d2) });

  console.log(`Seeded ${productRows.length + 1} products, ${CATS.length} categories, 6 users.`);
  console.log('Log in with any of these numbers (the OTP is shown on screen in dev):');
  console.log('  Customer 9666666666 · Designer 9777777777 · Seller 9888888888 · Admin 9999999999');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
