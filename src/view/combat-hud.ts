import { getCombatHealth, playerMaxHp } from '../game/combat';
import type { GameState } from '../game/contracts';
import type { Shooter } from '../game/shooter';
import type { ChargerEntity } from '../modules/charger';
import type { PlayerEntity } from '../modules/player';
import { playerHurt } from './impact';

export interface CombatWarning {
  text: string;
  phase: 'preparing' | 'locked' | 'active';
}

const warningPriority = { preparing: 1, locked: 2, active: 3 };
const chargerWarnings = {
  windup: { text: 'Húc Giáp đang lấy đà', phase: 'preparing' },
  locked: { text: 'Húc Giáp đã khóa hướng', phase: 'locked' },
  charging: { text: 'Húc Giáp đang húc', phase: 'active' },
} satisfies Record<string, CombatWarning>;
const shooterWarnings = {
  aiming: { text: 'Gai Nhãn đang ngắm', phase: 'preparing' },
  locked: { text: 'Gai Nhãn đã khóa hướng', phase: 'locked' },
  volley: { text: 'Gai Nhãn đang bắn', phase: 'active' },
} satisfies Record<string, CombatWarning>;

function getWarning(state: GameState, extra?: CombatWarning) {
  let warning = extra;
  for (const enemy of state.entities.values()) {
    let candidate: CombatWarning | undefined;
    if (enemy.kind === 'charger') {
      const phase = (enemy as ChargerEntity).phase.kind;
      if (phase === 'windup' || phase === 'locked' || phase === 'charging') candidate = chargerWarnings[phase];
    } else if (enemy.kind === 'shooter') {
      const { phase } = enemy as Shooter;
      if (phase === 'aiming' || phase === 'locked' || phase === 'volley') candidate = shooterWarnings[phase];
    }
    if (candidate && (!warning || warningPriority[candidate.phase] > warningPriority[warning.phase])) warning = candidate;
  }
  return warning;
}

const damageFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

export function createCombatHud(hud: HTMLElement) {
  const hpBar = hud.querySelector<HTMLProgressElement>('#hp-bar')!;
  const hpReadout = hud.querySelector<HTMLOutputElement>('#hp-readout')!;
  const hpPanel = hud.querySelector<HTMLElement>('.hud-health')!;
  const hurtReadout = hud.querySelector<HTMLOutputElement>('#hurt-readout')!;
  const warningReadout = hud.querySelector<HTMLOutputElement>('#combat-warning')!;

  return {
    update(player: PlayerEntity, state: GameState, extraWarning?: CombatWarning) {
      const health = getCombatHealth(player);
      const max = health?.maxHp ?? playerMaxHp;
      const hp = health?.hp ?? max;
      if (hpBar.max !== max) hpBar.max = max;
      if (hpBar.value !== hp) hpBar.value = hp;
      const hpText = `${Math.ceil(hp)}/${max} HP`;
      if (hpReadout.value !== hpText) hpReadout.value = hpText;
      const hurt = playerHurt(player, state.timeSeconds);
      const damage = hurt ? `−${damageFormat.format(hurt.damage)} HP` : '';
      if (hurtReadout.value !== damage) hurtReadout.value = damage;
      hpPanel.toggleAttribute('data-hurt', !!hurt);
      const warning = getWarning(state, extraWarning);
      const text = warning?.text ?? 'Chưa có đòn báo trước';
      if (warningReadout.value !== text) warningReadout.value = text;
      const phase = warning?.phase ?? '';
      if (warningReadout.dataset.phase !== phase) warningReadout.dataset.phase = phase;
    },
  };
}
