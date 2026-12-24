import type { GameEntity, GameState, GroundPoint } from './contracts';

export type HammerPhase = 'outbound' | 'grounded' | 'returning';

export interface HammerEntity extends GameEntity {
  readonly kind: 'hammer';
  readonly throwId: string;
  readonly landingPoint: GroundPoint;
  phase: HammerPhase;
  phaseStartedAt: number;
}

export interface ElectricFieldEntity extends GameEntity {
  readonly kind: 'electric-field';
  readonly createdAt: number;
  readonly expiresAt: number;
}

export const hammerId = 'mjolnir';

export function getHammer(state: GameState): HammerEntity | undefined {
  const entity = state.entities.get(hammerId);
  return entity?.kind === 'hammer' ? entity as HammerEntity : undefined;
}
