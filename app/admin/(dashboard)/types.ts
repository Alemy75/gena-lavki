export type Category = {
  id: number;
  name: string;
  sortOrder: number;
};

export type CatalogItemImage = {
  id: number;
  catalogItemId: number;
  url: string;
  sortOrder: number;
};

export type CatalogItemColor = {
  id: number;
  catalogItemId: number;
  url: string;
  sortOrder: number;
};

export type CatalogItem = {
  id: number;
  name: string;
  description: string;
  specs: string;
  image: string;
  createdAt: string;
  categoryId: number | null;
  category: { id: number; name: string } | null;
  images?: CatalogItemImage[];
  colors?: CatalogItemColor[];
};

export type SocialLink = {
  id: number;
  label: string;
  url: string;
  icon: string;
  sortOrder: number;
};

export type PageEntry = {
  id: number;
  slug: string;
  title: string;
  content?: string;
  updatedAt: string;
};
