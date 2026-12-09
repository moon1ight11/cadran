export interface Watch {
    id?: number;
    brandId: string;
    countryId: string;
    model: string;
    status: "original" | "replica";
    year: string;
    specs: Spec[];
}

export interface Spec {
    id?: number;
    watchId?: number;
    key: string;
    value: string;
    printOrder: number;
}