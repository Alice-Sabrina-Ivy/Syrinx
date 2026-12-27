import { useSyncExternalStore } from "react";

/** A store of contract.js in a component: its state, and again whenever it changes. */
export const useStore = (store) => useSyncExternalStore(store.subscribe, store.getState, store.getState);
