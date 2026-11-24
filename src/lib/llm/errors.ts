export class LlmError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LlmError";
  }
}

export class LlmNotConfiguredError extends LlmError {
  constructor() {
    super("LLM provider is not configured.");
    this.name = "LlmNotConfiguredError";
  }
}

export class LlmFirstTokenTimeoutError extends LlmError {
  constructor() {
    super("No token arrived within 8 seconds.");
    this.name = "LlmFirstTokenTimeoutError";
  }
}

export class LlmHttpError extends LlmError {
  readonly status: number;

  constructor(status: number) {
    super(`LLM request failed with status ${status}.`);
    this.name = "LlmHttpError";
    this.status = status;
  }
}
