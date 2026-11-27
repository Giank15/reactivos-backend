import { PartialType } from '@nestjs/mapped-types';
import { CreateLabDto } from './create-lab.dto.js';

export class UpdateLabDto extends PartialType(CreateLabDto) { }