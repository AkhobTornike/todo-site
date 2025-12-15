import { IsArray, IsInt, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class TodoOrderItem {
  @IsInt()
  id: number;

  @IsInt()
  order: number;
}

export class ReorderTodosDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TodoOrderItem)
  todos: TodoOrderItem[];
}
