import {
    IsString,
    IsOptional,
    IsBoolean,
    IsNotEmpty,
    IsMongoId,
    IsIn,
    IsArray,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class LabManagerDto {
    @IsMongoId({ message: 'managerId must be a valid MongoDB ObjectId' })
    managerId!: string;

    @IsIn(['responsable', 'pasante'])
    role!: 'responsable' | 'pasante';
}

export class CreateLabDto {
    @ApiProperty({ required: true, uniqueItems: true })
    @IsOptional()
    @IsString()
    slug?: string;

    @ApiProperty({ required: false, type: [LabManagerDto], default: [] })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => LabManagerDto)
    managers?: LabManagerDto[];

    @ApiProperty({ required: true })
    @IsString()
    @IsNotEmpty()
    name!: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    location?: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    shortDescription?: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({ required: false, default: [], type: [String] })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    shelves?: string[];

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}