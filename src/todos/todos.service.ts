import { HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Todo } from '@prisma/client';
import { QueryTodoDto } from './dto/query-todo.dto';

export interface PaginatedTodos {
  data: Todo[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

@Injectable()
export class TodosService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(createTodoDto: CreateTodoDto, userId: number): Promise<Todo> {
    try {
      const { categoryIds, order, ...todoData } = createTodoDto;

      let finalOrder = order;
      if (finalOrder === undefined) {
        const lastTodo = await this.prismaService.todo.findFirst({
          where: { userId },
          orderBy: { order: 'desc' },
        });
        finalOrder = lastTodo ? lastTodo.order + 1 : 0;
      }

      const todo = await this.prismaService.todo.create({
        data: {
          ...todoData,
          userId,
          order: finalOrder,
          ...(categoryIds &&
            categoryIds.length > 0 && {
              categories: {
                create: categoryIds.map((categoryId) => ({
                  category: { connect: { id: categoryId } },
                })),
              },
            }),
        },
        include: {
          categories: {
            include: {
              category: true,
            },
          },
        },
      });

      return todo;
    } catch (err) {
      if (err.code === 'P2025') {
        throw new NotFoundException('Related record not found');
      }
      throw new HttpException(`Failed to create todo: ${err}`, 500);
    }
  }

  async findAll(
    userId: number,
    queryDto: QueryTodoDto,
  ): Promise<PaginatedTodos> {
    try {
      const {
        page = 1,
        limit = 10,
        status,
        search,
        sortBy = 'order',
        sortOrder = 'asc',
      } = queryDto;

      const skip = (page - 1) * limit;
      const where: any = { userId };

      if (status) {
        where.status = status;
      }

      if (search) {
        where.title = {
          contains: search,
          mode: 'insensitive',
        };
      }

      const total = await this.prismaService.todo.count({ where });

      const data = await this.prismaService.todo.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [sortBy]: sortOrder,
        },
        include: {
          user: true,
          categories: {
            include: {
              category: true,
            },
          },
        },
      });

      const totalPages = Math.ceil(total / limit);
      const hasNextPage = page < totalPages;
      const hasPrevPage = page > 1;

      return {
        data,
        meta: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage,
          hasPrevPage,
        },
      };
    } catch (err) {
      if (err.code === 'P2025') {
        throw new NotFoundException('No todos found');
      }
      throw new HttpException(`Failed to fetch todos: ${err}`, 500);
    }
  }

  async findOne(id: number, userId: number): Promise<Todo | null> {
    try {
      return await this.prismaService.todo.findUnique({
        where: { id, userId },
        include: {
          user: true,
          categories: {
            include: {
              category: true,
            },
          },
        },
      });
    } catch (err) {
      if (err.code === 'P2025') {
        throw new NotFoundException('Todo not found');
      }
      throw new HttpException(`Failed to fetch todo: ${err}`, 500);
    }
  }

  async update(id: number, updateTodoDto: UpdateTodoDto): Promise<Todo> {
    try {
      const { categoryIds, ...todoData } = updateTodoDto;

      if (categoryIds !== undefined) {
        await this.prismaService.todoCategory.deleteMany({
          where: { todoId: id },
        });
      }

      return await this.prismaService.todo.update({
        where: { id },
        data: {
          ...todoData,
          ...(categoryIds &&
            categoryIds.length > 0 && {
              categories: {
                create: categoryIds.map((categoryIds) => ({
                  category: {
                    connect: { id: categoryIds },
                  },
                })),
              },
            }),
        },
        include: {
          categories: {
            include: {
              category: true,
            },
          },
        },
      });
    } catch (err) {
      if (err.code === 'P2025') {
        throw new NotFoundException('Todo not found');
      }
      throw new HttpException(`Failed to update todo: ${err}`, 500);
    }
  }

  async remove(id: number): Promise<Todo> {
    try {
      return await this.prismaService.todo.delete({
        where: { id },
      });
    } catch (err) {
      if (err.code === 'P2025') {
        throw new NotFoundException('Todo not found');
      }
      throw new HttpException(`Failed to delete todo: ${err}`, 500);
    }
  }

  async reorder(userId: number, reorderDto: any): Promise<void> {
    try {
      const todoIds = reorderDto.todos.map((t: any) => t.id);
      const userTodos = await this.prismaService.todo.findMany({
        where: { userId, id: { in: todoIds } },
        select: { id: true },
      });

      if (userTodos.length !== todoIds.length) {
        throw new NotFoundException(
          'Some todos not found or do not belong to you',
        );
      }

      await this.prismaService.$transaction(
        reorderDto.todos.map((item: any) =>
          this.prismaService.todo.update({
            where: { id: item.id },
            data: { order: item.order },
          }),
        ),
      );
    } catch (err) {
      if (err.code === 'P2025') {
        throw new NotFoundException('Todo not found');
      }
      throw new HttpException(`Failed to reorder todos: ${err}`, 500);
    }
  }
}
