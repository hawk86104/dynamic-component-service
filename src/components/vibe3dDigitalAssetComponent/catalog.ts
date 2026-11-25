import type { Vibe3dModelFactory } from './modelOptions'
import { VIBE3D_ASSET_CATALOG } from './catalogData'

const factories = import.meta.glob<Vibe3dModelFactory>('./vendor/assets/prototypes/*/model.ts', { import: 'createModel' })

export const ASSETS_BY_ID = new Map(VIBE3D_ASSET_CATALOG.map((asset) => {
  const load = factories[`./vendor/assets/prototypes/${asset.id}/model.ts`]
  return [asset.id, { ...asset, load }] as const
}))
