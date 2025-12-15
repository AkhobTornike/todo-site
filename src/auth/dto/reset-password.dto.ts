import { IsNotEmpty, IsString } from 'class-validator';
import { IsStrongPassword } from '../validators/is-strong-password.validator';
import { Match } from '../validators/match.validator';

export class ResetPasswordDto {
  @IsNotEmpty()
  @IsString()
  token: string;

  @IsNotEmpty()
  @IsString()
  @IsStrongPassword({ message: 'Password is not strong enough.' })
  newPassword: string;

  @IsNotEmpty()
  @IsString()
  @Match('newPassword', { message: 'Passwords do not match.' })
  confirmNewPassword: string;
}
