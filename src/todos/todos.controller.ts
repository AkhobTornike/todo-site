import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { TodosService } from './todos.service';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { ReorderTodosDto } from './dto/reorder-todos.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { GetCurrentUser } from 'src/auth/decorators/get-current.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { QueryTodoDto } from './dto/query-todo.dto';

@Controller('todos')
@UseGuards(JwtAuthGuard)
export class TodosController {
  constructor(private readonly todosService: TodosService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.USER)
  create(
    @Body() createTodoDto: CreateTodoDto,
    @GetCurrentUser('userId') userId: number,
  ) {
    return this.todosService.create(createTodoDto, userId);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.USER)
  findAll(
    @GetCurrentUser('userId') userId: number,
    @Query() queryDto: QueryTodoDto,
  ) {
    return this.todosService.findAll(userId, queryDto);
  }

  @Patch('reorder')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.USER)
  reorder(
    @GetCurrentUser('userId') userId: number,
    @Body() reorderDto: ReorderTodosDto,
  ) {
    return this.todosService.reorder(userId, reorderDto);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @GetCurrentUser('userId') userId: number) {
    return this.todosService.findOne(+id, userId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateTodoDto: UpdateTodoDto) {
    return this.todosService.update(+id, updateTodoDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.todosService.remove(+id);
  }
}
