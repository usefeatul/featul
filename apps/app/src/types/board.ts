/** Public board identity; BoardSettings adds default flag and description. */

export interface Board {
    id: string;
    name: string;
    slug: string;
    isPublic?: boolean;
    isVisible?: boolean;
}

export interface BoardSettings extends Board {
    description?: string;
    isDefault?: boolean;
}
