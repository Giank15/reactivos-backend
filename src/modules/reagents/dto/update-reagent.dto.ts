import { PartialType } from '@nestjs/mapped-types';
import { CreateReagentDto } from './create-reagent.dto.js';

export class UpdateReagentDto extends PartialType(CreateReagentDto) { }