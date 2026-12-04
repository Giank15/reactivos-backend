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
    TOOL_TYPES,
    TOOL_MATERIALS,
    ToolType,
    ToolMaterial
} from '../schemas/tool.schema.js';

class ToolBuildingDto {
    @ApiProperty({ required: true })
    @IsMongoId({ message: 'buildingId must be a valid MongoDB ObjectId' })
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

export class CreateToolDto {
    @ApiProperty({ required: true, uniqueItems: true })
    @IsOptional()
    @IsString()
    slug?: string;

    @ApiProperty({ required: false, type: [ToolBuildingDto], default: [] })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ToolBuildingDto)
    buildings?: ToolBuildingDto[];

    @ApiProperty({ required: true })
    @IsString()
    @IsNotEmpty()
    name!: string;

    @ApiProperty({ required: true, enum: ['medicionVolumetricos', 'contencionMezcla', 'soporteSujecion', 'calentamientoSeparacion', 'seguridadProteccion',] })
    @IsIn(TOOL_TYPES)
    type!: ToolType;

    @ApiProperty({ required: true, enum: ['vidrio', 'plastico', 'porcelana', 'metal',] })
    @IsIn(TOOL_MATERIALS)
    material!: ToolMaterial;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    modelName?: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    capacitance?: string;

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
    certificateImage?: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    technicalSpec?: string;

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    isCertified?: boolean;

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}