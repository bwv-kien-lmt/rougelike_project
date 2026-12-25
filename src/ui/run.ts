import type { createRun } from '../game/run';

type RunSnapshot = ReturnType<ReturnType<typeof createRun>['status']>;
type RunHudSnapshot = Pick<RunSnapshot, 'room' | 'phase' | 'reward'>;

const roomNames = { 1: 'Trạm tiền tiêu', 2: 'Khu phong tỏa' };
const rewards = {
  vitality: { name: 'Sinh lực', effect: '+25 HP hiện tại và tối đa', enemies: '2 Húc Giáp · 1 Gai Nhãn' },
  thunder: { name: 'Bước sấm', effect: '3 lượt Dash · HP giữ nguyên khi vào phòng', enemies: '1 Húc Giáp · 2 Gai Nhãn' },
};

export function runRoomTitle(room: RunSnapshot['room']) {
  return `Phòng ${room}/2 · ${roomNames[room]}`;
}

function describeReward(reward: RunSnapshot['reward']) {
  return reward ? `${rewards[reward].name} · ${rewards[reward].effect}` : 'Chưa chọn';
}

export function runStatusText(phase: RunSnapshot['phase'], paused: boolean) {
  switch (phase) {
    case 'intro': return 'Sẵn sàng';
    case 'fighting': return paused ? 'Tạm dừng' : 'Đang đấu';
    case 'choice': return 'Chọn cổng';
    case 'victory': return 'Chiến thắng';
    case 'defeat': return 'Thất bại';
  }
}

export function runOverlay(snapshot: RunHudSnapshot & Pick<RunSnapshot, 'hp' | 'maxHp'>) {
  const { room, phase, reward, hp, maxHp } = snapshot;
  if (phase === 'intro') {
    return {
      title: runRoomTitle(room),
      detail: reward ? `${rewards[reward].enemies}. ${describeReward(reward)}.` : '1 Húc Giáp · 1 Gai Nhãn. Dùng tường cứng để né đạn và chặn cú húc.',
      primary: `Bắt đầu phòng ${room}`,
    };
  }
  return {
    title: phase === 'victory' ? 'Hoàn thành Hành trình 2A' : 'Keneji đã gục',
    detail: `${runRoomTitle(room)} · ${Math.ceil(hp)}/${maxHp} HP. Thưởng · ${describeReward(reward)}.`,
    primary: 'Chơi lại từ đầu',
  };
}

export function mountRunHud(stage: HTMLElement) {
  document.title = 'Keneji · Hành trình 2A';
  document.querySelector<HTMLElement>('#arena-mode')!.textContent = 'Hành trình 2A';
  document.querySelector<HTMLElement>('#training-tip')!.hidden = true;
  document.querySelector<HTMLElement>('#run-tip')!.hidden = false;
  document.querySelector<HTMLElement>('#reset-label')!.textContent = 'Lượt mới';
  stage.dataset.mode = 'run';
  stage.setAttribute('aria-label', 'Hành trình 2A 3D');
  stage.querySelector<HTMLElement>('.run-hud')!.hidden = false;
  const room = stage.querySelector<HTMLElement>('#run-room')!;
  const reward = stage.querySelector<HTMLElement>('#run-reward')!;
  const progress = stage.querySelector<HTMLElement>('#run-progress')!;

  return {
    update(snapshot: RunHudSnapshot, remaining: number) {
      const roomText = runRoomTitle(snapshot.room);
      const rewardText = `Thưởng · ${describeReward(snapshot.reward)}`;
      const progressText = snapshot.phase === 'fighting'
        ? remaining ? `Còn ${remaining} quái` : 'Chờ đạn tan'
        : `Đã dọn ${snapshot.phase === 'victory' ? 2 : snapshot.phase === 'choice' ? 1 : snapshot.room - 1}/2 phòng`;
      if (room.textContent !== roomText) room.textContent = roomText;
      if (reward.textContent !== rewardText) reward.textContent = rewardText;
      if (progress.textContent !== progressText) progress.textContent = progressText;
    },
  };
}
