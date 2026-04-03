import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';

import { SubscriptionPlan } from 'src/common/constants/plans';

export class CheckoutDto {
  @ApiProperty({ enum: SubscriptionPlan })
  @IsEnum(SubscriptionPlan)
  plan!: SubscriptionPlan;
}

export class BillingPortalDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  returnUrl?: string;
}
