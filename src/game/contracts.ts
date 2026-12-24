export type GroundPoint = Readonly<{ x: number; z: number }>;
export type EntityId = string;
export type EntityKind = 'player' | 'target' | 'charger' | 'shooter' | 'boss' | 'obstacle' | 'projectile' | 'effect' | 'hammer' |
  'electric-field' | 'special-landing';

export interface GameEntity {
  readonly id: EntityId;
  readonly kind: EntityKind;
  position: GroundPoint;
  radius: number;
  facing: number;
  slowUntil?: number; // Simulation seconds. Movement receivers choose their slow speed.
  electrifiedUntil?: number; // Simulation seconds. Used by views.
  // Damage receivers use 1 when the entity has no modifier.
  readonly damageTakenMultiplier?: number;
}

export interface GameState {
  readonly entities: Map<EntityId, GameEntity>;
  readonly paused: boolean;
  readonly aim: GroundPoint | null;
  readonly tick: number;
  readonly timeSeconds: number;
}

export type HitArea =
  | { shape: 'circle'; center: GroundPoint; radius: number }
  | { shape: 'capsule'; from: GroundPoint; to: GroundPoint; radius: number };

export interface Attack {
  readonly id: string;
  readonly sourceId: EntityId;
  readonly targetId?: EntityId; // Restrict an area attack to one receiver after selecting its zone.
  readonly area: HitArea;
  readonly damage: number;
  readonly impact: 'light' | 'heavy';
  readonly delivery?: 'thrown-hammer';
  readonly stunSeconds?: number;
}

export type GameCommand =
  | { type: 'move'; direction: GroundPoint }
  | { type: 'dash' }
  | { type: 'primary'; phase: 'pressed' | 'cancelled'; aim: GroundPoint | null }
  | { type: 'primary'; phase: 'released'; aim: GroundPoint | null; gesture: 'tap' | 'hold' }
  | { type: 'secondary'; aim: GroundPoint | null }
  | { type: 'attack'; attack: Attack }
  | { type: 'attack-ended'; attackId: string };

export type GameEvent =
  | { type: 'input-cancelled' }
  | { type: 'dash-started'; entityId: EntityId }
  | { type: 'dash-ended'; entityId: EntityId }
  | { type: 'hit'; attackId: string; sourceId: EntityId; targetId: EntityId; damage: number;
      impact: Attack['impact']; stunSeconds: number }
  | { type: 'entity-defeated'; entityId: EntityId };

export interface GameContext {
  readonly state: GameState;
  dispatch(command: GameCommand): void;
  emit(event: GameEvent): void;
}

export interface GameModule {
  reset?(context: GameContext): void;
  command?(command: GameCommand, context: GameContext): void;
  step?(dt: number, context: GameContext): void;
  event?(event: GameEvent, context: GameContext): void;
}
