import {
  IsString,
  IsOptional,
  IsNotEmpty,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateGalleryDto {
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

  @ApiProperty({ required: true, default: 'cultural' })
  @IsString()
  @IsNotEmpty()
  label!: string;

  @ApiProperty({ required: true })
  @IsString()
  @IsNotEmpty()
  image!: string;
}
