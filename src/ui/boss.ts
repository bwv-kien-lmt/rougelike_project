import { bossBreakRatio, bossMaxHp, bossName, getBoss } from '../game/boss';
import type { BossAttack, BossPose, BossResult } from '../game/boss';
import { getCombatHealth, playerMaxHp } from '../game/combat';
import type { GameState } from '../game/contracts';
import { getPlayer } from '../modules/player';
import './boss.css';

const attackNames: Record<BossAttack, string> = {
  charge: 'Húc lưỡi hái',
  fissures: 'Nứt liên tiếp',
  quake: 'Bổ chấn động',
};

function write(node: HTMLElement, value: string) {
  if (node.textContent !== value) node.textContent = value;
}

function describe(pose: BossPose) {
  if (pose.exposedCore) return 'Lộ lõi · Áp sát phản công';
  if (pose.interruptible) return 'Lấy đà · Có thể ngắt';
  if (pose.stage === 'breaking') return 'Vỡ giáp';
  if (pose.stage === 'staggered') return 'Đã ngắt đòn';
  if (pose.stage === 'defeated') return 'Đã hạ gục';
  if (pose.attack) return attackNames[pose.attack] + (pose.guarded ? ' · Giáp chống choáng' : '');
  return 'Áp sát';
}

export function bossOverlay(result: BossResult, tick: number, hp: number, energy: number) {
  if (result === 'victory') return {
    title: 'Đã hạ Varkha', detail: `Keneji còn ${hp} HP và ${energy} năng lượng.`,
    primary: 'Tái đấu', status: 'Chiến thắng',
  };
  if (result === 'defeat') return {
    title: 'Keneji đã gục', detail: 'Né ngang vệt húc, chạy khỏi từng vòng nứt rồi chờ lõi mở sau sóng chấn động.',
    primary: 'Tái đấu', status: 'Thất bại',
  };
  if (tick === 0) return {
    title: bossName,
    detail: 'Né ngang khi vệt húc đỏ, chạy qua các dấu nứt và đứng ngoài vòng sóng hoặc Dash xuyên mép sóng. ' +
      'Phản công khi lõi mở. Giáp vỡ ở 50% máu và cú húc có thêm đòn nổ trễ.',
    primary: 'Bắt đầu', status: 'Sẵn sàng',
  };
  return {
    title: 'Tạm dừng · Varkha', detail: 'Tiếp tục từ thời điểm đã dừng hoặc nhấn R để dựng lại trận.',
    primary: 'Tiếp tục', status: 'Tạm dừng',
  };
}

export function mountBossHud(viewport: HTMLElement) {
  document.body.dataset.encounter = 'boss';
  document.title = 'Keneji · Varkha';
  document.querySelector<HTMLElement>('#arena-mode')!.textContent = 'Varkha · Trận trùm';
  const stage = viewport.closest<HTMLElement>('.stage')!;
  stage.setAttribute('aria-label', 'Trận Varkha 3D');
  document.querySelector<HTMLElement>('#training-tip')!.hidden = true;

  const guide = document.createElement('section');
  guide.className = 'tip boss-guide';
  guide.innerHTML = `<h3>Cách né đòn</h3>
    <ul>
      <li><strong>Húc.</strong> Dải xanh đứt nét có thể ngắt bằng Dash Strike. Khi đỏ, né ngang. Pha 2 nổ trễ ở điểm dừng.</li>
      <li><strong>Nứt.</strong> Rời từng vòng tím trước khi vòng trong co hết.</li>
      <li><strong>Bổ.</strong> Ra ngoài vành vàng hoặc Dash xuyên mép sóng. Lõi xanh lộ ra sau sóng.</li>
    </ul>`;
  document.querySelector<HTMLElement>('.modes')!.after(document.querySelector<HTMLElement>('.actions')!, guide);

  const hud = document.createElement('section');
  hud.className = 'boss-hud';
  hud.setAttribute('aria-labelledby', 'boss-hud-name');
  hud.innerHTML = `
    <div class="boss-hud-heading">
      <h2 id="boss-hud-name">${bossName}</h2>
      <output class="boss-hud-phase">Pha 1 · Giáp nguyên</output>
    </div>
    <div class="boss-hud-track" style="--boss-threshold:${(1 - bossBreakRatio) * 100}%">
      <progress aria-label="Máu Varkha" aria-description="Vỡ giáp ở mốc 50 phần trăm" max="${bossMaxHp}" value="${bossMaxHp}"></progress>
      <span aria-hidden="true" class="boss-hud-threshold"></span>
    </div>
    <div class="boss-hud-detail">
      <output class="boss-hud-health">Varkha ${bossMaxHp}/${bossMaxHp} HP</output>
      <output class="boss-hud-action">Áp sát</output>
    </div>
    <div class="boss-player-health">
      <progress aria-label="Máu Keneji" max="${playerMaxHp}" value="${playerMaxHp}"></progress>
      <output>Keneji ${playerMaxHp}/${playerMaxHp} HP</output>
    </div>`;
  viewport.before(hud);
  const phase = hud.querySelector<HTMLOutputElement>('.boss-hud-phase')!;
  const bossHp = hud.querySelector<HTMLOutputElement>('.boss-hud-health')!;
  const action = hud.querySelector<HTMLOutputElement>('.boss-hud-action')!;
  const bossBar = hud.querySelector<HTMLProgressElement>('.boss-hud-track progress')!;
  const playerHp = hud.querySelector<HTMLOutputElement>('.boss-player-health output')!;
  const playerBar = hud.querySelector<HTMLProgressElement>('.boss-player-health progress')!;

  return {
    update(state: GameState) {
      const boss = getBoss(state);
      const health = getCombatHealth(boss);
      const player = getCombatHealth(getPlayer(state));
      if (!boss || !health || !player) return;
      const { pose } = boss;
      const phaseText = String(pose.phase);
      if (hud.dataset.phase !== phaseText) hud.dataset.phase = phaseText;
      hud.toggleAttribute('data-opening', pose.exposedCore || pose.interruptible);
      write(phase, pose.phase === 1 ? 'Pha 1 · Giáp nguyên' : 'Pha 2 · Giáp vỡ');
      write(action, describe(pose));
      write(bossHp, `Varkha ${Math.ceil(health.hp)}/${health.maxHp} HP`);
      write(playerHp, `Keneji ${Math.ceil(player.hp)}/${player.maxHp} HP`);
      if (bossBar.value !== health.hp) bossBar.value = health.hp;
      if (playerBar.value !== player.hp) playerBar.value = player.hp;
    },
  };
}
