export type PrintJob = { id:string; orderId:string; type:"receipt"|"kitchen"|"bar"; priority:1|2|3; status:"queued"|"printing"|"done"|"error"; attempts:number; lastError?:string; createdAt:number };
export interface PrinterPort {
  enqueue(job: Omit<PrintJob,"id"|"status"|"attempts"|"createdAt">): Promise<string>;
  start(): void;
  onChange(cb: ()=>void): () => void;
}
