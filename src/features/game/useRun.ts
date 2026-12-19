"use client";

import { useCallback, useReducer } from "react";
import { type RunState, acknowledge, moveTo, resolve, returnToBase, startRun } from "~/domain/game/engine";
import { PHOTO_POOL } from "~/data/photos";

type Action =
  | { type: "move"; nodeId: string }
  | { type: "resolve"; optionId: string }
  | { type: "ack" }
  | { type: "return" }
  | { type: "restart"; seed: number };

function reducer(state: RunState, action: Action): RunState {
  switch (action.type) {
    case "move":
      return moveTo(state, action.nodeId);
    case "resolve":
      return resolve(state, action.optionId, { photoPool: PHOTO_POOL });
    case "ack":
      return acknowledge(state);
    case "return":
      return returnToBase(state);
    case "restart":
      return startRun(action.seed);
  }
}

export const newSeed = () => Math.floor(Math.random() * 2 ** 31);

/** Estado de una salida, con las acciones del motor. */
export function useRun() {
  const [run, dispatch] = useReducer(reducer, undefined, () => startRun(newSeed()));
  return {
    run,
    move: useCallback((nodeId: string) => dispatch({ type: "move", nodeId }), []),
    choose: useCallback((optionId: string) => dispatch({ type: "resolve", optionId }), []),
    ack: useCallback(() => dispatch({ type: "ack" }), []),
    goBack: useCallback(() => dispatch({ type: "return" }), []),
    restart: useCallback(() => dispatch({ type: "restart", seed: newSeed() }), []),
  };
}
