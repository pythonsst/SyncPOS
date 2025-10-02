import type { AppError } from "@/shared/types/common";

/**
 * Utility functions for consistent error handling
 */

export class AppErrorClass extends Error implements AppError {
  public readonly code: string;
  public readonly timestamp: number;
  public readonly context?: Record<string, unknown>;

  constructor(
    code: string, 
    message: string, 
    context?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.timestamp = Date.now();
    this.context = context;
  }
}

/**
 * Creates a standardized application error
 */
export function createAppError(
  code: string, 
  message: string, 
  context?: Record<string, unknown>
): AppErrorClass {
  return new AppErrorClass(code, message, context);
}

/**
 * Safely handles async operations with error catching
 */
export async function safeAsync<T>(
  operation: () => Promise<T>,
  fallback?: T,
  errorCode?: string
): Promise<T | undefined> {
  try {
    return await operation();
  } catch (error) {
    const appError = createAppError(
      errorCode || 'UNKNOWN_ERROR',
      error instanceof Error ? error.message : 'Unknown error occurred',
      { originalError: error }
    );
    
    console.error('Safe async operation failed:', appError);
    return fallback;
  }
}

/**
 * Wraps a function with error boundary
 */
export function withErrorBoundary<T extends (...args: any[]) => any>(
  fn: T,
  errorCode: string
): T {
  return ((...args: Parameters<T>) => {
    try {
      const result = fn(...args);
      
      // Handle async functions
      if (result instanceof Promise) {
        return result.catch(error => {
          const appError = createAppError(
            errorCode,
            error instanceof Error ? error.message : 'Async operation failed',
            { args, originalError: error }
          );
          console.error('Function with error boundary failed:', appError);
          throw appError;
        });
      }
      
      return result;
    } catch (error) {
      const appError = createAppError(
        errorCode,
        error instanceof Error ? error.message : 'Function execution failed',
        { args, originalError: error }
      );
      console.error('Function with error boundary failed:', appError);
      throw appError;
    }
  }) as T;
}

/**
 * Validates required fields and throws descriptive errors
 */
export function validateRequired<T>(
  obj: T,
  requiredFields: (keyof T)[],
  errorCode = 'VALIDATION_ERROR'
): void {
  const missingFields = requiredFields.filter(field => 
    obj[field] === null || obj[field] === undefined || obj[field] === ''
  );
  
  if (missingFields.length > 0) {
    throw createAppError(
      errorCode,
      `Missing required fields: ${missingFields.join(', ')}`,
      { missingFields, providedObject: obj }
    );
  }
}

/**
 * Retry mechanism with exponential backoff
 */
export async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  baseDelay = 1000,
  errorCode = 'RETRY_FAILED'
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown error');
      
      if (attempt === maxRetries) {
        throw createAppError(
          errorCode,
          `Operation failed after ${maxRetries + 1} attempts: ${lastError.message}`,
          { attempts: attempt + 1, originalError: lastError }
        );
      }
      
      // Exponential backoff delay
      const delay = baseDelay * Math.pow(2, attempt);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError!;
}
