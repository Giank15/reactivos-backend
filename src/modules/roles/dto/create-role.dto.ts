import {
  IsString,
  IsArray,
  ValidateNested,
  IsOptional,
  IsNotEmpty,
  ArrayNotEmpty,
  ArrayUnique,
  Matches,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { PERMISSION_ACTIONS } from '../../../common/constants/permissions.constants.js';

class PermissionDto {
  // El módulo (resource) se valida en runtime contra el catálogo
  // auto-descubierto (RolesService.validatePermissions), no aquí, porque
  // los módulos se descubren dinámicamente al arrancar la app.
  @ApiProperty({ required: true })
  @IsString()
  @IsNotEmpty()
  resource!: string;

  @ApiProperty({ required: true, type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsString({ each: true })
  @Matches(new RegExp(`^(${PERMISSION_ACTIONS.join('|')})$`), {
    each: true,
    message: `each action must be one of: ${PERMISSION_ACTIONS.join(', ')}`,
  })
  actions!: string[];
}

export class CreateRoleDto {
  @ApiProperty({ required: true, uniqueItems: true })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  @Matches(/^[A-Za-z0-9_ -]+$/, {
    message: 'name only allows letters, numbers, spaces, hyphen and underscore',
  })
  name!: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  @MaxLength(160)
  description?: string;

  @ApiProperty({ required: false, type: [PermissionDto], default: [] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PermissionDto)
  permissions!: PermissionDto[];
}
