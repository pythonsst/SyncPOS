import { db } from "./db";
import type { Product } from "../../domain/entities/Product";
import type { ProductRepo, ProductSearchOptions, ProductSearchResult } from "../../application/ports/ProductRepo";

export const DexieProductRepo: ProductRepo = {
  get: (id) => db.products.get(id),
  
  async search(q: string, limit = 100): Promise<Product[]> {
    const k = q.trim().toLowerCase();
    if (!k) return db.products.limit(limit).toArray();
    return (await db.products.toArray()).filter(p => p.name.toLowerCase().includes(k) || p.id.toLowerCase().includes(k)).slice(0, limit);
  },

  async searchPaginated(options: ProductSearchOptions): Promise<ProductSearchResult> {
    const {
      query = '',
      category,
      limit = 20,
      offset = 0,
      sortBy = 'name',
      sortOrder = 'asc'
    } = options;

    const page = Math.floor(offset / limit) + 1;
    let collection = db.products.orderBy(sortBy);
    
    // Apply sorting
    if (sortOrder === 'desc') {
      collection = collection.reverse();
    }

    // Apply filters
    let filteredCollection = collection;
    
    if (category && category !== 'All Menu') {
      filteredCollection = collection.filter(p => 
        p.category === category || p.categoryId === category.toLowerCase()
      );
    }

    if (query.trim()) {
      const searchTerm = query.trim().toLowerCase();
      filteredCollection = filteredCollection.filter(p => {
        // Use searchTokens for efficient searching
        return p.searchTokens?.some(token => token.includes(searchTerm)) ||
               p.name.toLowerCase().includes(searchTerm) ||
               p.id.toLowerCase().includes(searchTerm);
      });
    }

    // Get total count for pagination
    const total = await filteredCollection.count();
    
    // Get paginated results
    const products = await filteredCollection.offset(offset).limit(limit).toArray();
    
    return {
      products,
      total,
      hasMore: offset + limit < total,
      page,
      pageSize: limit
    };
  },

  async getByCategory(category: string, limit = 100, offset = 0): Promise<Product[]> {
    if (category === 'All Menu') {
      return db.products.offset(offset).limit(limit).toArray();
    }
    
    return db.products
      .filter(p => p.category === category || p.categoryId === category.toLowerCase())
      .offset(offset)
      .limit(limit)
      .toArray();
  },

  async count(): Promise<number> {
    return db.products.count();
  },

  async countByCategory(category: string): Promise<number> {
    if (category === 'All Menu') {
      return db.products.count();
    }
    
    return db.products
      .filter(p => p.category === category || p.categoryId === category.toLowerCase())
      .count();
  }
};
