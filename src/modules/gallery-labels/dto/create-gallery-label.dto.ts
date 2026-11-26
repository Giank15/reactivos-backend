import {
  IsString,
  IsOptional,
  IsNotEmpty,
  IsInt,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateGalleryLabelDto {
  @ApiProperty({ required: false, uniqueItems: true })
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiProperty({ required: true })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ required: false, default: '' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ required: false, default: '#3b7ddd' })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiProperty({ required: false, default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;
}
