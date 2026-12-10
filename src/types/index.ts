export interface Watch {
    id?: number;
    brandIds: string[];
    countryIds: string[];
    model: string;
    status: "original" | "replica";
    year: string;
    specs: Spec[];
    photoUrl?: string;
}

export interface Spec {
    key: string;
    value: string;
    printOrder: number;
}

export interface WishlistPrice {
    where: string;
    price: string;
}

export interface WishlistItem {
    id?: number;
    title: string;
    prices: WishlistPrice[];
    comment: string;
    photoUrl: string;
}

export interface CardPreset {
    id?: number;
    name: string;
    widthMm: number;
    heightMm: number;
}