import * as dayjs from 'dayjs';

import {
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

import { User } from 'src/modules/users/entities/user.entity';

@Table({
  timestamps: true,
  tableName: 'thoughts',
})
export class Thought extends Model<
  InferAttributes<Thought>,
  InferCreationAttributes<Thought>
> {
  @Column({
    primaryKey: true,
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
  })
  declare id: CreationOptional<string>;

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
    allowNull: false,
  })
  declare userId: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
    validate: { len: [1, 60] },
  })
  declare title: string;

  @Column({
    type: DataType.TEXT,
    allowNull: false,
    validate: { len: [1, 1000] },
  })
  declare content: string;

  @Column({
    type: DataType.DATE,
    allowNull: false,
    validate: {
      isDate: true,
      isFutureDate(value: Date) {
        const todayEnd = dayjs().endOf('day');
        if (dayjs(value).isAfter(todayEnd)) {
          throw new Error(`Thought can't be in the future.`);
        }
      },
    },
  })
  declare appearedAt: Date;

  @CreatedAt
  declare createdAt: CreationOptional<Date>;

  @UpdatedAt
  declare updatedAt: CreationOptional<Date>;

  // @Field(() => ID, { nullable: true })
  // @ForeignKey(() => MoodModel)
  // @Column({
  //   type: DataType.UUID,
  //   allowNull: true,
  // })
  // declare moodId: string | null;
}
