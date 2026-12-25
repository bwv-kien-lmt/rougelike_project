import { playerMaxHp } from './combat';

type RunReward = 'vitality' | 'thunder';
type RunPhase = 'intro' | 'fighting' | 'choice' | 'victory' | 'defeat';

type RunSnapshot = Readonly<{
  room: 1 | 2;
  phase: RunPhase;
  reward: RunReward | null;
  hp: number;
  maxHp: number;
  dashCapacity: 2 | 3;
  choiceId: number;
}>;

const vitalityBonus = 25;

function startRun(choiceId: number): RunSnapshot {
  return Object.freeze({
    room: 1,
    phase: 'intro',
    reward: null,
    hp: playerMaxHp,
    maxHp: playerMaxHp,
    dashCapacity: 2,
    choiceId,
  });
}

export function createRun() {
  let current = startRun(1);

  return {
    status(): RunSnapshot {
      return current;
    },
    begin(): boolean {
      if (current.phase !== 'intro') return false;
      current = Object.freeze({ ...current, phase: 'fighting' });
      return true;
    },
    finish(result: 'cleared' | 'defeat', hp: number): boolean {
      if (current.phase !== 'fighting' || (result !== 'cleared' && result !== 'defeat')) return false;
      if (!Number.isFinite(hp) || hp < 0 || hp > current.maxHp) return false;

      const cleared = result === 'cleared' && hp > 0;
      const clearedPhase = current.room === 1 ? 'choice' : 'victory';
      current = Object.freeze({ ...current, phase: cleared ? clearedPhase : 'defeat', hp });
      return true;
    },
    choose(reward: RunReward, choiceId: number): boolean {
      if (current.phase !== 'choice' || choiceId !== current.choiceId) return false;
      if (reward !== 'vitality' && reward !== 'thunder') return false;

      const bonus = reward === 'vitality' ? vitalityBonus : 0;
      current = Object.freeze({
        ...current,
        room: 2,
        phase: 'intro',
        reward,
        hp: current.hp + bonus,
        maxHp: current.maxHp + bonus,
        dashCapacity: reward === 'thunder' ? 3 : 2,
      });
      return true;
    },
    reset(): void {
      current = startRun(current.choiceId + 1);
    },
  };
}
