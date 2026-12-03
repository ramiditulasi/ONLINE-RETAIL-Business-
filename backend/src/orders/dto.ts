import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsOptional, IsString, IsUUID,
  Matches, Max, Min, MinLength, ValidateNested,
} from 'class-validator';

export const ORDER_FLOW = ['placed', 'packed', 'picked_up', 'out_for_delivery', 'delivered'] as const;
export const ALL_STATUSES = [...ORDER_FLOW, 'cancelled'] as const;

export class OrderItemDto {
  @IsUUID() variantId: string;
  @IsInt() @Min(1) @Max(10) quantity: number;
}

export class CreateOrderDto {
  @IsString() @MinLength(2) fullName: string;
  @Matches(/^[6-9]\d{9}$/, { message: 'Enter a valid 10-digit Indian mobile number' }) phone: string;
  @IsString() @MinLength(8, { message: 'Please enter your full address' }) addressLine: string;
  @IsOptional() @IsString() landmark?: string;
  @Matches(/^\d{6}$/, { message: 'Enter a valid 6-digit pincode' }) pincode: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => OrderItemDto)
  items: OrderItemDto[];
}

export class UpdateStatusDto {
  @IsIn(ALL_STATUSES as unknown as string[]) status: (typeof ALL_STATUSES)[number];
}
