import { IsBoolean, IsInt, IsPositive } from 'class-validator';

export class SetReviewDto {
  @IsInt()
  @IsPositive()
  orderNumber: number;

  @IsBoolean()
  reviewed: boolean;
}
