import { useDispatch, useSelector } from "react-redux";
import type { TypedUseSelectorHook } from "react-redux";
import type { AppDispatch, RootState } from "./store";

/** Typed dispatch — use instead of the plain `useDispatch`. */
export const useAppDispatch: () => AppDispatch = useDispatch;
/** Typed selector — use instead of the plain `useSelector`. */
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
