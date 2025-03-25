import { RESOURCE_SOURCE } from '../constants/resource-source.const';

export type ResourceKey = string;
export type ResourceSource =
  (typeof RESOURCE_SOURCE)[keyof typeof RESOURCE_SOURCE];

export interface ResourceOwnerMetadata {
  key: ResourceKey;
  source: ResourceSource;
}
