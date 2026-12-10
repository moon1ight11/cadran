export interface Watch {
    id?: number;
    // Изменяем на массивы для поддержки коллабораций
    brandIds: string[];
    countryIds: string[];
    model: string;
    status: "original" | "replica";
    year: string;
    specs: Spec[];
    photoUrl?: string;
}

export interface Spec {
    id?: number;
    watchId?: number;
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
    prices: WishlistPrice[]; // Было whereToBuy и price, стало массивом
    comment: string;         // Новое поле
    photoUrl: string;
}

export interface CardPreset {
    id?: number;
    name: string;
    widthMm: number;
    heightMm: number;
}