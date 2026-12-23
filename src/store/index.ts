import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux';
import {
  followupReducer,
  initialFollowupState,
  type FollowupState,
} from './followupSlice';

export function createFollowupStore(preloaded?: Partial<FollowupState>) {
  return configureStore({
    reducer: {
      followup: followupReducer,
    },
    preloadedState: preloaded
      ? {
          followup: {
            ...initialFollowupState,
            ...preloaded,
          },
        }
      : undefined,
  });
}

export type FollowupStore = ReturnType<typeof createFollowupStore>;
export type RootState = ReturnType<FollowupStore['getState']>;
export type AppDispatch = FollowupStore['dispatch'];

export const useFollowupDispatch: () => AppDispatch = useDispatch;
export const useFollowupSelector: TypedUseSelectorHook<RootState> = useSelector;

export * from './followupSlice';
export * from './followupSelectors';
