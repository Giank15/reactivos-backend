import {
    IsString,
    IsOptional,
    IsBoolean,
    IsNotEmpty,
    IsMongoId,
    IsIn,
    IsArray,
    ValidateNested,
    IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class BuildingManagerDto {
    @ApiProperty({ required: true })
    @IsMongoId({ message: 'managerId must be a valid MongoDB ObjectId' })
    managerId!: string;

    @ApiProperty({ required: true, enum: ['responsable', 'pasante'] })
    @IsIn(['responsable', 'pasante'])
    role!: 'responsable' | 'pasante';
}

class BuildingEquipmentDto {
    @ApiProperty({ required: true })
    @IsString()
    @IsNotEmpty()
    name!: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    capacitance?: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    refImage?: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    technicalSpec?: string;

    @ApiProperty({ required: true, enum: ['Medición y volumétricos', 'Contención y mezcla', 'Soporte y sujeción', 'Calentamiento y separación', 'Seguridad y protección'] })
    @IsIn(['Medición y volumétricos', 'Contención y mezcla', 'Soporte y sujeción', 'Calentamiento y separación', 'Seguridad y protección'])
    type!: 'Medición y volumétricos' | 'Contención y mezcla' | 'Soporte y sujeción' | 'Calentamiento y separación' | 'Seguridad y protección';
}

class BuildingSupplyDto {
    @ApiProperty({ required: true })
    @IsString()
    @IsNotEmpty()
    name!: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({ required: false, default: 0 })
    @IsNumber()
    @IsOptional()
    amount?: number;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    refImage?: string;

    @ApiProperty({ required: true, enum: ['Fungibles', 'No fungibles'] })
    @IsIn(['Fungibles', 'No fungibles'])
    type!: 'Fungibles' | 'No fungibles';
}

export class CreateBuildingDto {
    @ApiProperty({ required: true, uniqueItems: true })
    @IsOptional()
    @IsString()
    slug?: string;

    @ApiProperty({ required: false, type: [BuildingManagerDto], default: [] })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => BuildingManagerDto)
    managers?: BuildingManagerDto[];

    @ApiProperty({ required: true, enum: ['Laboratorio', 'Bodega'] })
    @IsIn(['Laboratorio', 'Bodega'])
    type!: 'Laboratorio' | 'Bodega';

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

    @ApiProperty({ required: false, type: [BuildingEquipmentDto], default: [] })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => BuildingEquipmentDto)
    equipments?: BuildingEquipmentDto[];

    @ApiProperty({ required: false, type: [BuildingSupplyDto], default: [] })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => BuildingSupplyDto)
    supplies?: BuildingSupplyDto[];

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}