export interface AppErrorOptions {
  code?: string;
  statusCode?: number;
  recoverable?: boolean;
  toolName?: string;
}

export class AppError extends Error {
  readonly code: string;
  readonly statusCode: number;
  readonly recoverable: boolean;
  readonly toolName?: string;

  constructor(message: string, options: AppErrorOptions = {}) {
    super(message);
    this.name = new.target.name;
    this.code = options.code ?? "APP_ERROR";
    this.statusCode = options.statusCode ?? 500;
    this.recoverable = options.recoverable ?? false;
    this.toolName = options.toolName;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class MissingConfigError extends AppError {
  constructor(message: string, toolName?: string) {
    super(message, {
      code: "MISSING_CONFIG",
      statusCode: 500,
      recoverable: false,
      toolName,
    });
  }
}

export class ValidationError extends AppError {
  constructor(message: string, toolName?: string) {
    super(message, {
      code: "VALIDATION_ERROR",
      statusCode: 400,
      recoverable: true,
      toolName,
    });
  }
}

export class ToolTimeoutError extends AppError {
  constructor(message: string, toolName?: string) {
    super(message, {
      code: "TOOL_TIMEOUT",
      statusCode: 504,
      recoverable: true,
      toolName,
    });
  }
}

export class EmptyResultError extends AppError {
  constructor(message: string, toolName?: string) {
    super(message, {
      code: "EMPTY_RESULT",
      statusCode: 404,
      recoverable: true,
      toolName,
    });
  }
}

export class RateLimitError extends AppError {
  constructor(message: string, toolName?: string) {
    super(message, {
      code: "RATE_LIMIT",
      statusCode: 429,
      recoverable: true,
      toolName,
    });
  }
}

export class ConfirmationSecurityError extends AppError {
  constructor(message: string, toolName?: string) {
    super(message, {
      code: "CONFIRMATION_SECURITY_ERROR",
      statusCode: 403,
      recoverable: false,
      toolName,
    });
  }
}

export interface SafeErrorPayload {
  code: string;
  message: string;
  statusCode: number;
  recoverable: boolean;
}

export function toSafeErrorPayload(err: unknown): SafeErrorPayload {
  if (err instanceof AppError) {
    return {
      code: err.code,
      message: err.message,
      statusCode: err.statusCode,
      recoverable: err.recoverable,
    };
  }

  return {
    code: "INTERNAL_ERROR",
    message: "An unexpected internal error occurred.",
    statusCode: 500,
    recoverable: false,
  };
}
