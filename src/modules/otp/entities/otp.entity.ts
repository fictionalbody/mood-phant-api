import {
  Column,
  CreatedAt,
  DataType,
  Default,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
} from 'sequelize';

@Table({
  timestamps: true,
  tableName: 'otps',
})
export class Otp extends Model<
  InferAttributes<Otp>,
  InferCreationAttributes<Otp>
> {
  @Column({
    allowNull: false,
    primaryKey: true,
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
  })
  declare id: CreationOptional<string>;

  @Column({ allowNull: false })
  email: string;

  @Column({ allowNull: false, type: DataType.STRING })
  code: string;

  @Default(0)
  @Column({ type: DataType.INTEGER })
  attempts: CreationOptional<number>;

  @Column({ type: DataType.DATE, allowNull: false })
  expiresAt: Date;

  @CreatedAt
  declare createdAt: CreationOptional<Date>;

  @UpdatedAt
  declare updatedAt: CreationOptional<Date>;
}
