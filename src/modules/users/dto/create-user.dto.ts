import { IsString, MinLength, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class CreateUserDto {
    @ApiProperty({ required: true, uniqueItems: true })
    @IsString()
    @MinLength(1)
    email!: string;

    @ApiProperty({ required: true })
    @IsString()
    @MinLength(6)
    password!: string;

    @ApiProperty({ required: true })
    @IsString()
    @MinLength(1)
    firstName!: string;

    @ApiProperty({ required: true })
    @IsString()
    @MinLength(1)
    lastName!: string;

    @ApiProperty({ required: true, type: Types.ObjectId })
    @IsOptional()
    @IsString()
    role?: string;
}
