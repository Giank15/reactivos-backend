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

class ReagentBuildingDto {
    @ApiProperty({ required: true })
    @IsMongoId({ message: 'BuildingId must be a valid MongoDB ObjectId' })
    buildingId!: string;

    @ApiProperty({ required: false, default: 0 })
    @IsNumber()
    @IsOptional()
    amount?: number;

    @ApiProperty({ required: false, type: [String], default: [] })
    @IsOptional()
    @IsArray()
    @IsMongoId({ each: true, message: 'Each shelfId must be a valid MongoDB ObjectId' })
    shelfIds?: string[];
}

export class CreateReagentDto {
    @ApiProperty({ required: true, uniqueItems: true })
    @IsOptional()
    @IsString()
    slug?: string;

    @ApiProperty({ required: false, type: [ReagentBuildingDto], default: [] })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ReagentBuildingDto)
    buildings?: ReagentBuildingDto[];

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