import modelAssets from '../model-assets.json';

export const MODEL_SCHEME = 'bitchord-model';

export interface ModelFile {
  file: string;
  bytes: number;
  sha256: string;
}

export const MODELS: ModelFile[] = modelAssets;

export function modelAssetName(file: string): string {
  return `model_${file}`;
}
