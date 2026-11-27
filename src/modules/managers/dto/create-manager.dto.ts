import {
    IsString,
    IsOptional,
    IsBoolean,
    IsNotEmpty,
    IsUrl,
    Matches,
    IsArray,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateManagerDto {
    @ApiProperty({ required: true, uniqueItems: true })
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
    professionalTitle?: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({ required: false, default: '' })
    @IsOptional()
    @Transform(({ value }) => {
        if (typeof value !== 'string') return value;
        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : undefined;
    })
    @IsUrl({}, { message: 'website must be a valid URL' })
    website?: string;

    @ApiProperty({ required: false, default: '593983053579' })
    @IsOptional()
    @IsString()
    @Matches(/^\d{8,15}$/, { message: 'whatsappNumber must contain 8 to 15 digits' })
    whatsappNumber?: string;

    @ApiProperty({ required: false, default: [], type: [String] })
    @IsArray()
    @IsString({ each: true })
    contactEmail!: string[];

    @ApiProperty({ required: false, default: true })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}