import type { Product } from "../../domain/entities/Product";

export interface ProductSearchOptions {
  query?: string;
  category?: string;
  limit?: number;
  offset?: number;
  sortBy?: 'name' | 'price' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ProductSearchResult {
  products: Product[];
  total: number;
  hasMore: boolean;
  page: number;
  pageSize: number;
}

export interface ProductRepo {
  get(id:string): Promise<Product|undefined>;
  search(query:string, limit?:number): Promise<Product[]>;
  searchPaginated(options: ProductSearchOptions): Promise<ProductSearchResult>;
  getByCategory(category: string, limit?: number, offset?: number): Promise<Product[]>;
  count(): Promise<number>;
  countByCategory(category: string): Promise<number>;
}
