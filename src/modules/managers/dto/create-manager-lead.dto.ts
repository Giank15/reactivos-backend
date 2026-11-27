import { IsString, IsEmail, IsOptional, IsNotEmpty, MaxLength, } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateManagerLeadDto {
    @ApiProperty({ required: true })
    @IsString()
    @IsNotEmpty()
    @MaxLength(120)
    name!: string;

    @ApiProperty({ required: true })
    @IsEmail()
    @MaxLength(160)
    email!: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    @MaxLength(40)
    phone?: string;

    @ApiProperty({ required: true })
    @IsString()
    @IsNotEmpty()
    @MaxLength(1000)
    message!: string;
}