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

import { FeelingDict } from './feelings-dict.entity';
import { User } from 'src/modules/users/entities/user.entity';

@Table({ tableName: 'feelings', timestamps: true })
export class Feeling extends Model<
  InferAttributes<Feeling>,
  InferCreationAttributes<Feeling>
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

  @ForeignKey(() => FeelingDict)
  @Column({ type: DataType.UUID, allowNull: false })
  declare feelingId: string;

  @CreatedAt
  declare createdAt: CreationOptional<Date>;

  @UpdatedAt
  declare updatedAt: CreationOptional<Date>;

  @BelongsTo(() => FeelingDict, 'feelingId')
  declare feeling_dict?: FeelingDict;
}
