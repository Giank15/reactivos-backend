import {
    IsString,
    IsOptional,
    IsBoolean,
    IsNotEmpty,
    IsMongoId,
    IsArray,
    ValidateNested,
    IsNumber,
    IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import {
    REAGENT_CLASSIFICATIONS,
    ReagentClassification,
} from '../schemas/reagent.schema.js';

class ReagentLabDto {
    @ApiProperty({ required: true })
    @IsMongoId({ message: 'LabId must be a valid MongoDB ObjectId' })
    labId!: string;

    @ApiProperty({ required: false, default: 0 })
    @IsNumber()
    @IsOptional()
    amount?: number;
}

class ReagentStoreDto {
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
    description?: string;

    @ApiProperty({ required: false, default: 0 })
    @IsNumber()
    @IsOptional()
    amount?: number;

    @ApiProperty({ required: false, default: [], type: [String] })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    shelves?: string[];
}

export class CreateReagentDto {
    @ApiProperty({ required: true, uniqueItems: true })
    @IsOptional()
    @IsString()
    slug?: string;

    @ApiProperty({ required: false, type: [ReagentLabDto], default: [] })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ReagentLabDto)
    labs?: ReagentLabDto[];

    @ApiProperty({ required: false, type: ReagentStoreDto, default: () => ({ name: 'Bodega de reactivos', location: '', description: '', amount: 0, shelves: [] }) })
    @IsOptional()
    @ValidateNested({ each: true })
    @Type(() => ReagentStoreDto)
    store?: ReagentStoreDto;

    @ApiProperty({ required: true })
    @IsString()
    @IsNotEmpty()
    name!: string;

    @ApiProperty({ required: true, enum: ['acidos', 'oxidantes', 'cancerigenosToxicosInflamables', 'sales', 'sulfatosSulfitos', 'basesOxidosMetales', 'solidosOrganicosColorantesInertes',] })
    @IsIn(REAGENT_CLASSIFICATIONS)
    classification!: ReagentClassification;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    code?: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    formula?: string;

    @ApiProperty({ required: false, default: 0 })
    @IsNumber()
    @IsOptional()
    totalAmount?: number;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    shortDescription?: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    refImage?: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    technicalSpec?: string;

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}