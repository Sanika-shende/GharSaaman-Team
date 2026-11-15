/**
 * Core data model shared by the web app (2D/3D editors, BOQ, cart) and tests.
 * All lengths are in centimetres. Money is in paise (integer) to avoid float errors.
 */

export interface Vec2 {
  x: number;
  y: number;
}

export type OpeningKind = 'door' | 'window' | 'niche' | 'opening';

/** A cut-out in a wall. `offset` is measured from wall point `a` along the wall. */
export interface Opening {
  id: string;
  kind: OpeningKind;
  offset: number;
  width: number;
  height: number;
  /** Height of the bottom edge above the floor (0 for doors). */
  sill: number;
  /** Door swing side relative to the wall direction: 'left' | 'right'. */
  swing?: 'left' | 'right';
}

export type WallFeatureKind = 'beam' | 'column' | 'switchboard' | 'socket' | 'ac' | 'pipe';

/** Things on a wall that are not openings but matter for design (AI and fit checks). */
export interface WallFeature {
  id: string;
  kind: WallFeatureKind;
  offset: number;
  width: number;
  height: number;
  /** Height of the bottom edge above the floor. */
  elevation: number;
  /** Projection out of the wall in cm (beams, columns, AC). */
  depth?: number;
}

export interface Wall {
  id: string;
  a: Vec2;
  b: Vec2;
  thickness: number;
  height: number;
  /** Human name used in the UI, e.g. "TV wall". */
  name?: string;
  openings: Opening[];
  features: WallFeature[];
  /** True when the height / openings were confirmed by a photo or by the user. */
  verified?: boolean;
}

export type RoomType =
  | 'living'
  | 'dining'
  | 'bedroom'
  | 'kitchen'
  | 'bathroom'
  | 'kids'
  | 'pooja'
  | 'study'
  | 'balcony'
  | 'utility'
  | 'passage'
  | 'other';

export interface Room {
  id: string;
  name: string;
  type: RoomType;
  /** Closed polygon, clockwise or counter-clockwise, no repeated last point. */
  polygon: Vec2[];
  ceilingHeight: number;
}

export interface HomePlan {
  version: 1;
  walls: Wall[];
  rooms: Room[];
  /** Optional scale info when the plan came from an uploaded drawing. */
  source?: { kind: 'upload' | 'drawn' | 'template' | 'scan'; fileUrl?: string; pxPerCm?: number };
}

/** Identifies one surface of a room: a wall, the floor or the ceiling. */
export type SurfaceKey = `wall:${string}` | `floor:${string}` | `ceiling:${string}`;

export type FinishType =
  | 'paint'
  | 'louver'
  | 'panel'
  | 'wallpaper'
  | 'tile'
  | 'stone'
  | 'wood'
  | 'laminate'
  | 'moulding'
  | 'false_ceiling'
  | 'skirting';

/** Partial coverage of a wall, e.g. louvers only behind the TV. */
export interface Coverage {
  offset: number;
  width: number;
  elevation: number;
  height: number;
}

export interface FinishSpec {
  productId: string;
  finishType: FinishType;
  coverage?: Coverage;
  /** Free parameters, e.g. { profile: 'fluted', pattern: 'straight', ceiling: 'cove' }. */
  params?: Record<string, string | number | boolean>;
}

export interface PlacedItem {
  id: string;
  productId: string;
  /** Centre of the footprint in plan coordinates (cm). */
  position: Vec2;
  /** Height of the bottom of the item above the floor (wall-mounted items > 0). */
  elevation: number;
  /** Rotation around the vertical axis in degrees, 0 = facing +y. */
  rotation: number;
  /** Optional colour / variant override chosen by the user. */
  variant?: string;
  locked?: boolean;
  /** Set when the user marks the item as already owned (excluded from cart). */
  owned?: boolean;
}

export type LightingPreset = 'day' | 'golden' | 'night';

export interface RoomDesign {
  roomId: string;
  finishes: Partial<Record<SurfaceKey, FinishSpec>>;
  items: PlacedItem[];
  lighting: { preset: LightingPreset; coveColorK?: number };
  /** Surfaces the user asked to keep unchanged (AI must not redesign them). */
  keep: SurfaceKey[];
  style?: string;
}

export type PriceUnit = 'piece' | 'sqft' | 'panel' | 'litre' | 'box' | 'rft' | 'set';

/** How a finish product converts area into a purchasable quantity. */
export interface CoverageSpec {
  unit: PriceUnit;
  /** Square feet covered by one unit (tile box, litre of paint per coat, roll of wallpaper). */
  sqftPerUnit?: number;
  coats?: number;
  panelWidthCm?: number;
  panelHeightCm?: number;
  wastagePct?: number;
  /** Labour per square foot in paise, added as a separate BOQ line. */
  labourPerSqftPaise?: number;
}

/** The subset of a catalogue product the room model needs. */
export interface ProductLite {
  id: string;
  title: string;
  sellerId: string;
  categorySlug: string;
  kind: 'furniture' | 'decor' | 'lighting' | 'finish';
  pricePaise: number;
  /** Footprint and height in cm. */
  width: number;
  depth: number;
  height: number;
  /** Shape key for the procedural 3D model when no GLB is available. */
  shape: string;
  color: string;
  finishType?: FinishType;
  coverage?: CoverageSpec;
  wallMounted?: boolean;
  styleTags?: string[];
}

export interface BoqLine {
  key: string;
  productId?: string;
  sellerId?: string;
  title: string;
  category: string;
  surface?: SurfaceKey;
  qty: number;
  unit: PriceUnit | 'job';
  unitPricePaise: number;
  amountPaise: number;
  note?: string;
  owned?: boolean;
}

export interface Boq {
  lines: BoqLine[];
  materialsPaise: number;
  labourPaise: number;
  totalPaise: number;
  bySurface: Partial<Record<SurfaceKey, number>>;
}
