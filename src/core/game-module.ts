import { createElement, type ComponentType } from 'react'
import { z } from 'zod'

export const gameContractVersion = 1
export const identifier = z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/)
export const fraction = z.number().min(0).max(1)
export const gameStatus = z.enum(['progress', 'failure', 'complete'])
type GameStatus = z.infer<typeof gameStatus>
export type JsonValue = z.infer<ReturnType<typeof z.json>>

export type GameTransition<State> = {
  state: State
  status: GameStatus
  progress?: number
  message?: string
}

export type GameViewServices = {
  uploadPhotos?: (photos: readonly File[], accessCode: string) => Promise<void>
  uploadRequiresCode?: boolean
}

export type GameViewProps<Config, State, Action> = {
  config: Config
  state: State
  dispatch: (action: Action) => void
  services?: GameViewServices
}

export interface GameModule<Config, State, Action> {
  id: string
  contractVersion: typeof gameContractVersion
  stateVersion: number
  configSchema: z.ZodType<Config>
  stateSchema: z.ZodType<State>
  actionSchema: z.ZodType<Action>
  initialize: (config: Config) => State
  update: (config: Config, state: State, action: Action) => GameTransition<State>
  View: ComponentType<GameViewProps<Config, State, Action>>
  getHints?: (config: Config, state: State) => readonly string[]
}

export interface BoundGame {
  stateVersion: number
  initialize: () => JsonValue
  restore: (state: unknown) => JsonValue
  update: (state: JsonValue, action: unknown) => GameTransition<JsonValue>
  View: ComponentType<{ state: JsonValue; dispatch: (action: unknown) => void; services?: GameViewServices }>
  getHints: (state: JsonValue) => readonly string[]
}

export interface RegisteredGame {
  id: string
  bind: (config: unknown) => BoundGame
}

export function defineGame<Config, State, Action>(
  module: GameModule<Config, State, Action>,
): RegisteredGame {
  const id = identifier.parse(module.id)
  const stateVersion = z.number().int().positive().parse(module.stateVersion)
  z.literal(gameContractVersion).parse(module.contractVersion)

  return {
    id,
    bind(rawConfig) {
      const config = module.configSchema.parse(z.json().parse(rawConfig))
      z.json().parse(config)
      const restore = (state: unknown) => z.json().parse(module.stateSchema.parse(state))
      const View = module.View

      return {
        stateVersion,
        initialize: () => restore(module.initialize(config)),
        restore,
        update(state, rawAction) {
          const action = module.actionSchema.parse(z.json().parse(rawAction))
          z.json().parse(action)
          const result = module.update(config, module.stateSchema.parse(state), action)
          return {
            state: restore(result.state),
            status: gameStatus.parse(result.status),
            progress: fraction.optional().parse(result.progress),
            message: z.string().optional().parse(result.message),
          }
        },
        View: ({ state, dispatch, services }) => createElement(View, {
          config,
          state: module.stateSchema.parse(state),
          dispatch,
          services,
        }),
        getHints: (state) => module.getHints?.(config, module.stateSchema.parse(state)) ?? [],
      }
    },
  }
}
