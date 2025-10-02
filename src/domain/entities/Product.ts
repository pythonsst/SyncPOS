export type Product = { 
  id: string; 
  name: string; 
  price: number; 
  categoryId?: string; 
  searchTokens: string[]; 
  updatedAt: number;
  available?: boolean;
  category?: string;
  description?: string;
};
