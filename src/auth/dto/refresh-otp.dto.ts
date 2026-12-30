import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshOtpDto {
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}
