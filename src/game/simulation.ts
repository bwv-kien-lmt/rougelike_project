import { simulationConfig } from './config';
import type {
  EntityId, GameCommand, GameContext, GameEntity, GameEvent, GameModule, GroundPoint,
} from './contracts';

function isAttackCommand(command: GameCommand) {
  return command.type === 'attack' || command.type === 'attack-ended';
}

export function createSimulation(modules: readonly GameModule[], initiallyPaused: boolean) {
  let commands: GameCommand[] = [];
  let events: GameEvent[] = [];
  const state = {
    entities: new Map<EntityId, GameEntity>(),
    paused: initiallyPaused,
    aim: null as GroundPoint | null,
    tick: 0,
    timeSeconds: 0,
  };

  const context: GameContext = {
    state,
    dispatch(command) {
      if (!state.paused || isAttackCommand(command)) commands.push(command);
    },
    emit(event) {
      // Let a resolved hit interrupt input before the next command can spend energy or start an attack.
      if (event.type === 'hit') deliverEvent(event);
      else events.push(event);
    },
  };

  function deliverEvent(event: GameEvent) {
    for (const module of modules) module.event?.(event, context);
  }

  function deliverEvents() {
    const batch = events;
    events = [];
    for (const event of batch) deliverEvent(event);
  }

  function cancelInput() {
    state.aim = null;
    deliverEvent({ type: 'input-cancelled' });
  }

  return {
    state: context.state,
    dispatch(command: GameCommand) {
      if (!state.paused) context.dispatch(command);
    },
    setAim(aim: GroundPoint | null) {
      if (!state.paused) state.aim = aim;
    },
    setPaused(paused: boolean) {
      if (state.paused === paused) return;
      state.paused = paused;
      if (paused) {
        commands = commands.filter(isAttackCommand);
        cancelInput();
      }
    },
    // Drops queued commands and events, including attack samples kept while paused.
    discardPending() {
      commands = [];
      events = [];
    },
    reset() {
      cancelInput();
      commands = [];
      events = [];
      state.entities.clear();
      state.tick = 0;
      state.timeSeconds = 0;
      for (const module of modules) module.reset?.(context);
      deliverEvents();
    },
    step() {
      if (state.paused) return;
      const dt = simulationConfig.stepSeconds;
      state.tick += 1;
      state.timeSeconds = state.tick * dt;
      const batch = commands;
      commands = [];
      for (const command of batch) {
        for (const module of modules) module.command?.(command, context);
      }
      for (const module of modules) module.step?.(dt, context);
      deliverEvents();
    },
  };
}

export function startFrameLoop(simulation: ReturnType<typeof createSimulation>, render: () => void) {
  let previous: number | undefined;
  let remaining = 0;

  function frame(now: number) {
    if (simulation.state.paused) {
      previous = undefined;
      remaining = 0;
    } else {
      if (previous !== undefined) {
        const elapsed = (now - previous) / 1000;
        remaining += Math.min(elapsed, simulationConfig.maxFrameSeconds);
      }
      previous = now;
      while (remaining >= simulationConfig.stepSeconds) {
        simulation.step();
        remaining -= simulationConfig.stepSeconds;
      }
    }
    render();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
  return {
    resetClock() {
      previous = undefined;
      remaining = 0;
    },
  };
}
