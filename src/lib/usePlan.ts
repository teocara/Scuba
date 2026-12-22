import { useSyncExternalStore } from 'react'
import { plan, watchPlan } from './plan'

export const usePlan = () => useSyncExternalStore(watchPlan, () => plan)
