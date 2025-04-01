import {
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  ForeignKey,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';

import { EmotionDict } from './emotion-dict.entity';
import { User } from 'src/modules/users/entities/user.entity';

@Table({ tableName: 'emotions', timestamps: true })
export class Emotion extends Model<
  InferAttributes<Emotion>,
  InferCreationAttributes<Emotion>
> {
  @Column({
    allowNull: false,
    primaryKey: true,
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
  })
  declare id: CreationOptional<string>;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, allowNull: false })
  declare userId: User['id'];

  @ForeignKey(() => EmotionDict)
  @Column({ type: DataType.UUID, allowNull: false })
  declare emotionId: string;

  @CreatedAt
  declare createdAt: CreationOptional<Date>;

  @UpdatedAt
  declare updatedAt: CreationOptional<Date>;

  @BelongsTo(() => EmotionDict, 'emotionId')
  declare emotion_dict?: EmotionDict;
}
