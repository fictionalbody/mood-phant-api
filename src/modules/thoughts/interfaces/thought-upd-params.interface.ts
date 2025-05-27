import { ThoughtCreateParams } from './thought-create-params.interface';

export type ThoughtUpdParams = Omit<ThoughtCreateParams, 'createdAt'> & {
  id: string;
};
