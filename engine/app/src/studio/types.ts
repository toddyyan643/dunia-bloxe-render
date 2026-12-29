import type { Kind } from "@/anim/character";
import type { LocSpec } from "./locations";

export const POSES = ["Berdiri", "Pegang Properti", "Berkacak Pinggang", "Melambai", "Waspada", "Berjalan", "Berpikir"] as const;
export const EXPRESSIONS = ["Netral", "Senyum", "Tertawa", "Marah", "Terkejut", "Cemas", "Serius", "Licik", "Bicara"] as const;
export const RATIOS = [
  { name: "16:9 Film", css: "16 / 9" },
  { name: "2.39:1 Sinema", css: "2.39 / 1" },
  { name: "9:16 Shorts", css: "9 / 16" },
  { name: "1:1", css: "1 / 1" },
] as const;

export interface DressItem {
  id: string;
  finish: number;
}

export interface StudioState {
  orig: Kind | null; // karakter asli (tidak diubah)
  hair: number; // 0..999
  skin: number;
  eye: number;
  body: number;
  acc: number;
  prof: number; // -1 = tanpa seragam
  hat: boolean;
  pose: number;
  expr: number;
  extras: boolean;
  loc: LocSpec;
  hold: string; // id properti yang dipegang ("" = otomatis dari profesi)
  dress: DressItem[];
  showProfProps: boolean;
  rotate: boolean;
  ratio: number;
  story: number; // -1 = tidak ada
}

export const DEFAULT_STATE: StudioState = {
  orig: null,
  hair: 2,
  skin: 1,
  eye: 0,
  body: 0,
  acc: 0,
  prof: -1,
  hat: true,
  pose: 0,
  expr: 1,
  extras: false,
  loc: { type: 0, theme: 1, view: "ext" },
  hold: "",
  dress: [],
  showProfProps: true,
  rotate: false,
  ratio: 0,
  story: -1,
};
