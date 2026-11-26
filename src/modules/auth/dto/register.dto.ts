import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
    @ApiProperty({ required: true })
    @IsEmail()
    email!: string;

    @ApiProperty({ required: true, minLength: 6 })
    @IsString()
    @MinLength(6)
    password!: string;

    @ApiProperty({ required: false, minLength: 1 })
    @IsString()
    @MinLength(1)
    firstName!: string;

    @ApiProperty({ required: false, minLength: 1 })
    @IsString()
    @MinLength(1)
    lastName!: string;
}
