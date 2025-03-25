import { ThoughtCreateParams } from './thought-create-params.interface';

export interface ThoughtUpdParams
  extends Partial<Omit<ThoughtCreateParams, 'userId'>>,
    Pick<ThoughtCreateParams, 'userId'> {
  id: string;
}
