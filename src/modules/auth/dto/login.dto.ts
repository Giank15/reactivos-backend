import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
    @ApiProperty({ required: true })
    @IsEmail()
    email!: string;

    @ApiProperty({ required: true, minLength: 6 })
    @IsString()
    @MinLength(6)
    password!: string;
}
