
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface OrderItemRequest {
  productId: number;
  quantity: number;
}

export interface CreateOrderRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  governorate: string;
  postalCode: string;
  paymentMethod: string;
  items: OrderItemRequest[];
}

export interface CreateOrderResponse {
  success: boolean;
  message: string;
  order: {
    id: number;
    total: number;
    status: string;
    createdAt: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private http = inject(HttpClient);

  private apiUrl = 'http://localhost:5000/api/orders';

  createOrder(
    orderData: CreateOrderRequest
  ): Observable<CreateOrderResponse> {
    return this.http.post<CreateOrderResponse>(
      this.apiUrl,
      orderData
    );
  }
}
