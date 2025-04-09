import { ThoughtCreateParams } from './thought-create-params.interface';

export interface ThoughtUpdParams
  extends Partial<Omit<ThoughtCreateParams, 'userId' | 'timezone'>>,
    Pick<ThoughtCreateParams, 'userId' | 'timezone'> {
  id: string;
}
