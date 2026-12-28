import { parseSizes } from "./sizes";

export type Stocked = { inStock: boolean; sizes: string; soldOutSizes: string };

export const soldSizes = (p: Stocked) => parseSizes(p.soldOutSizes);
export const availableSizes = (p: Stocked) => { const sold = soldSizes(p); return parseSizes(p.sizes).filter((s) => !sold.includes(s)); };
/** "אזל" של כל המוצר גובר; מוצר שכל מידותיו אזלו נחשב אזל. */
export const isAvailable = (p: Stocked) => p.inStock && (!parseSizes(p.sizes).length || availableSizes(p).length > 0);
