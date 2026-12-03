import { Type } from 'class-transformer';
import {
  ArrayMinSize, IsArray, IsBoolean, IsInt, IsNumber, IsOptional, IsString,
  Max, Min, MinLength, ValidateNested,
} from 'class-validator';

export class VariantDto {
  @IsString() @MinLength(1) size: string;
  @IsInt() @Min(0) stock: number;
}

export class CreateProductDto {
  @IsString() @MinLength(2) name: string;
  @IsOptional() @IsString() description?: string;
  @Type(() => Number) @IsNumber() @Min(0) price: number;
  @IsOptional() @IsInt() @Min(0) @Max(90) discount_percent?: number; // 0 = none, otherwise 5 to 90
  @IsOptional() @IsString() category?: string;
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => VariantDto)
  variants: VariantDto[];
}

export class UpdateProductDto {
  @IsOptional() @IsString() @MinLength(2) name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) price?: number;
  @IsOptional() @IsInt() @Min(0) @Max(90) discount_percent?: number; // 0 = none, otherwise 5 to 90
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsBoolean() is_active?: boolean;
}

export class UpdateStockDto {
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => VariantDto)
  variants: VariantDto[];
}

export class RemoveImageDto {
  @IsString() url: string;
}
