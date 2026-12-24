import type { Attack, GameEntity } from './contracts';

export const targetFlashSeconds = 0.22;

export interface PracticeTarget extends GameEntity {
  readonly kind: 'target';
  readonly practice: {
    readonly maxHp: number;
    readonly hitAttackIds: Set<Attack['id']>;
    hp: number;
    stunUntil: number;
    interruptUntil: number;
    respawnAt: number;
    flash: { impact: Attack['impact']; until: number } | null;
  };
}

export function isPracticeTarget(entity: Readonly<GameEntity>): entity is Readonly<PracticeTarget> {
  return entity.kind === 'target' && 'practice' in entity;
}
