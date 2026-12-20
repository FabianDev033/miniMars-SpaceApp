"use client";

import { useCallback, useReducer } from "react";
import { type RunConfig, type RunState, bank, leaveStop, moveTo, returnToBase, roll, startRun } from "~/domain/game/engine";
import { type Levels, NO_LEVELS } from "~/domain/game/progress";

type Action =
  | { type: "move"; nodeId: string }
  | { type: "roll"; config: RunConfig }
  | { type: "bank" }
  | { type: "leave" }
  | { type: "return" }
  | { type: "restart"; seed: number }
  | { type: "load"; state: RunState };

function reducer(state: RunState, action: Action): RunState {
  switch (action.type) {
    case "move":
      return moveTo(state, action.nodeId);
    case "roll":
      return roll(state, action.config);
    case "bank":
      return bank(state);
    case "leave":
      return leaveStop(state);
    case "return":
      return returnToBase(state);
    case "restart":
      return startRun(action.seed, state.trip, state.levels);
    case "load":
      return action.state;
  }
}

export const newSeed = () => Math.floor(Math.random() * 2 ** 31);

/** Estado de una salida, con las acciones del motor. */
export function useRun(trip = 0, levels: Levels = NO_LEVELS) {
  const [run, dispatch] = useReducer(reducer, undefined, () => startRun(newSeed(), trip, levels));
  return {
    run,
    move: useCallback((nodeId: string) => dispatch({ type: "move", nodeId }), []),
    roll: useCallback((config: RunConfig) => dispatch({ type: "roll", config }), []),
    bank: useCallback(() => dispatch({ type: "bank" }), []),
    leave: useCallback(() => dispatch({ type: "leave" }), []),
    goBack: useCallback(() => dispatch({ type: "return" }), []),
    restart: useCallback(() => dispatch({ type: "restart", seed: newSeed() }), []),
    load: useCallback((state: RunState) => dispatch({ type: "load", state }), []),
  };
}
