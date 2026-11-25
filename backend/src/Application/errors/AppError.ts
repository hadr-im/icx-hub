/*
  An error the client is meant to see. Anything else that reaches a
  controller is treated as a 500 and its message is not exposed.
*/
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
