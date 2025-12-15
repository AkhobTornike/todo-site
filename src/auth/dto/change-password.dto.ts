import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { Match } from '../validators/match.validator';
import { IsStrongPassword } from 'src/auth/validators/is-strong-password.validator';

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  currentPassword: string;

  @IsString()
  @IsNotEmpty()
  @IsStrongPassword({ message: 'New password must be strong' })
  newPassword: string;

  @IsString()
  @IsNotEmpty()
  @Match('newPassword', { message: 'Confirm password must match new password' })
  confirmPassword: string;

  @IsBoolean()
  @IsOptional()
  logoutFromAllDevices?: boolean;
}
