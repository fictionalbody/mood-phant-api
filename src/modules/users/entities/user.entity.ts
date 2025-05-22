import { AUTH_PROVIDERS, AuthProvider } from 'src/common/constants';
import {
  Column,
  CreatedAt,
  DataType,
  HasMany,
  IsEmail,
  IsIn,
  Length,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';
import { ROLES, TRoles } from '../../../configs/roles.config';

import { Emotion } from 'src/modules/emotions/entities/emotion.entity';
import { Feeling } from 'src/modules/feelings/entities';
import { Mood } from 'src/modules/moods/entities/mood.entity';
import { Thought } from 'src/modules/thoughts/entities/thought.entity';

@Table({
  timestamps: true,
  tableName: 'users',
})
export class User extends Model<
  InferAttributes<User>,
  InferCreationAttributes<User>
> {
  @Column({
    allowNull: false,
    primaryKey: true,
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
  })
  declare id: CreationOptional<string>;

  @IsIn([Object.values(ROLES)])
  @Column({
    allowNull: false,
    type: DataType.STRING,
    defaultValue: ROLES.GUEST,
  })
  declare role: TRoles;

  @Length({ min: 2, max: 15 })
  @Column(DataType.STRING)
  declare firstName: string;

  @Length({ min: 2, max: 25 })
  @Column(DataType.STRING)
  declare lastName: string;

  @Length({ min: 8 })
  @Column({ allowNull: true, type: DataType.STRING })
  declare password?: string;

  @IsEmail
  @Column({ allowNull: false, type: DataType.STRING })
  declare email: string;

  @Column({ type: DataType.STRING })
  declare refreshToken: CreationOptional<string>;

  @IsIn([Object.values(AUTH_PROVIDERS)])
  @Column({
    type: DataType.STRING,
    allowNull: false,
    defaultValue: AUTH_PROVIDERS.LOCAL,
  })
  declare provider: AuthProvider;

  @Column({ type: DataType.STRING, allowNull: true })
  declare providerId?: string;

  @CreatedAt
  declare createdAt: CreationOptional<Date>;

  @UpdatedAt
  declare updatedAt: CreationOptional<Date>;

  @HasMany(() => Mood)
  declare moods: CreationOptional<Mood[]>;

  @HasMany(() => Emotion)
  declare emotions: CreationOptional<Emotion[]>;

  @HasMany(() => Feeling)
  declare feelings: CreationOptional<Feeling[]>;

  @HasMany(() => Thought)
  declare thoughts: CreationOptional<Thought[]>;
}
