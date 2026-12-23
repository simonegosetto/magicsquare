export type ConfigErrorCode =
  | 'invalid_board_size'
  | 'invalid_rules'
  | 'invalid_level'
  | 'level_not_generable'
  | 'game_not_over';

/** Uso scorretto dell'API o configurazione impossibile. Le mosse rifiutate invece non lanciano errori. */
export class EngineError extends Error {
  constructor(
    readonly code: ConfigErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'EngineError';
  }
}
