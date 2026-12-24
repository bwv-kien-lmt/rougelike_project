import { createBossSimulation, getBoss } from '../game/boss';
import type { GameState } from '../game/contracts';
import { createBossTelegraphView } from '../view/boss-telegraphs';
import { createVarkhaView } from '../view/varkha';
import type { ArenaModule } from './extension';
import { getPlayer } from './player';

export function createBossEncounter() {
  const { simulation, result } = createBossSimulation(getPlayer);
  const telegraphs = createBossTelegraphView();
  const module: ArenaModule = {
    simulation,
    views: { boss: createVarkhaView },
  };

  return {
    module, result, telegraphs: telegraphs.root,
    sync(state: GameState) {
      telegraphs.update(getBoss(state)?.telegraphs ?? [], state.timeSeconds);
    },
  };
}
