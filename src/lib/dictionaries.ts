import brandsData from "../data/brands.json";
import countriesData from "../data/countries.json";

export interface Brand {
    id: string;
    name: string;
    svg: string;
}

export interface Country {
    id: string;
    name: string;
    svg: string;
}

export const brands: Brand[] = brandsData;
export const countries: Country[] = countriesData;

export function getBrandById(id: string): Brand | undefined {
    return brands.find((b) => b.id === id);
}

export function getCountryById(id: string): Country | undefined {
    return countries.find((c) => c.id === id);
}

// Картинки лежат в public/, поэтому пути абсолютные — работают и в dev, и в собранном приложении
export function brandLogoUrl(brand: Brand | undefined): string | undefined {
    return brand?.svg ? `/brands/${brand.svg}` : undefined;
}

export function countryFlagUrl(country: Country | undefined): string | undefined {
    return country?.svg ? `/flags/${country.svg}` : undefined;
}