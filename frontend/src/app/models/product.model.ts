
export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  image: string | null;
  available: boolean;
  categoryId: number;
  category: {
    id: number;
    name: string;
  };
}

export interface ProductsResponse {
  success: boolean;
  count: number;
  products: Product[];
}
