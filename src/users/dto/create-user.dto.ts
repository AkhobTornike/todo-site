import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { Role } from 'src/auth/enums/role.enum';
import { IsStrongPassword } from 'src/auth/validators/is-strong-password.validator';

export class CreateUserDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsNotEmpty()
  @IsStrongPassword({ message: 'Password must be strong' })
  password: string;

  @IsEnum(Role)
  @IsOptional()
  role?: Role;
}
