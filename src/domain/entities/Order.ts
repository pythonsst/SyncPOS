export type OrderStatus = "pending"|"preparing"|"ready"|"completed";
export type OrderItem = { productId:string; qty:number; price:number };
export type Order = { id:string; items:OrderItem[]; total:number; status:OrderStatus; updatedAt:number };
