import { Test, TestingModule } from '@nestjs/testing';
import { TodosService } from './todos.service';
import { PrismaService } from '../prisma/prisma.service';
import { HttpException, NotFoundException } from '@nestjs/common';
import { Status } from '@prisma/client';
import { NotFoundError, skip } from 'rxjs';
import { stat } from 'fs';

describe('TodosService', () => {
  let service: TodosService;
  let prismaService: PrismaService;

  const mockUser = {
    id: 1,
    email: 'test@example.com',
    name: 'Test User',
    password: 'hashedpassword',
    role: 'USER' as any,
    emailVerified: false,
    verificationToken: null,
    verificationTokenExpiry: null,
    passwordResetToken: null,
    passwordResetTokenExpiry: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTodo = {
    id: 1,
    title: 'Test Todo',
    status: Status.PENDING,
    userId: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTodos = [
    { ...mockTodo, id: 1, title: 'Todo 1', status: Status.PENDING },
    { ...mockTodo, id: 2, title: 'Todo 2', status: Status.ACTIVE },
    { ...mockTodo, id: 3, title: 'Todo 3', status: Status.COMPLETED },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TodosService,
        {
          provide: PrismaService,
          useValue: {
            todo: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
              count: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<TodosService>(TodosService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createTodo', () => {
    it('should create a new todo', async () => {
      const createTodoDto = {
        title: 'New Todo',
        status: Status.PENDING,
      };
      const userId = 1;

      jest.spyOn(prismaService.todo, 'create').mockResolvedValue(mockTodo);

      const result = await service.create(createTodoDto, userId);

      expect(prismaService.todo.create).toHaveBeenCalledWith({
        data: { ...createTodoDto, userId },
      });
      expect(result).toEqual(mockTodo);
    });

    it('should throw NotFoundException when related record not found (P2025)', async () => {
      const createTodoDto = {
        title: 'New Todo',
        status: Status.PENDING,
        userId: 9999,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const userId = 999;

      const prismaError: any = new Error('Record not found');
      prismaError.code = 'P2025';

      jest.spyOn(prismaService.todo, 'create').mockRejectedValue(prismaError);

      await expect(service.create(createTodoDto, userId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw HttpException on generic error', async () => {
      const createTodoDto = {
        title: 'New Todo',
        status: Status.PENDING,
      };
      const userId = 1;

      jest
        .spyOn(prismaService.todo, 'create')
        .mockRejectedValue(new Error('Database error'));

      await expect(service.create(createTodoDto, userId)).rejects.toThrow(
        HttpException,
      );
    });
  });

  describe('findAll', () => {
    it('should return all todos with default params', async () => {
      const userId = 1;
      const queryDto = {};

      jest.spyOn(prismaService.todo, 'count').mockResolvedValue(3);
      jest
        .spyOn(prismaService.todo, 'findMany')
        .mockResolvedValueOnce(mockTodos);

      const result = await service.findAll(userId, queryDto);

      expect(prismaService.todo.count).toHaveBeenCalledWith({
        where: { userId },
      });
      expect(prismaService.todo.findMany).toHaveBeenCalledWith({
        where: { userId },
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { user: true },
      });

      expect(result.data).toEqual(mockTodos);

      expect(result.meta).toEqual({
        total: 3,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      });
    });

    it('should apply pagination correctly', async () => {
      const userId = 1;
      const queryDto = { page: 2, limit: 2 };

      jest.spyOn(prismaService.todo, 'count').mockResolvedValue(5);
      jest
        .spyOn(prismaService.todo, 'findMany')
        .mockResolvedValue(mockTodos.slice(0, 2));

      const result = await service.findAll(userId, queryDto);

      expect(prismaService.todo.findMany).toHaveBeenCalledWith({
        where: { userId },
        skip: 2,
        take: 2,
        orderBy: { createdAt: 'desc' },
        include: { user: true },
      });

      expect(result.meta.page).toBe(2);
      expect(result.meta.limit).toBe(2);
      expect(result.meta.totalPages).toBe(3);
      expect(result.meta.hasNextPage).toBe(true);
      expect(result.meta.hasPrevPage).toBe(true);
    });

    it('should filter by status', async () => {
      const userId = 1;
      const queryDto = { status: Status.COMPLETED };

      jest.spyOn(prismaService.todo, 'count').mockResolvedValue(1);
      jest
        .spyOn(prismaService.todo, 'findMany')
        .mockResolvedValue([mockTodos[2]]);

      const result = await service.findAll(userId, queryDto);

      expect(prismaService.todo.findMany).toHaveBeenCalledWith({
        where: { userId, status: Status.COMPLETED },
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { user: true },
      });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].status).toBe(Status.COMPLETED);
    });

    it('should search by title', async () => {
      const userId = 1;
      const queryDto = { search: 'Todo 2' };

      jest.spyOn(prismaService.todo, 'count').mockResolvedValue(1);
      jest
        .spyOn(prismaService.todo, 'findMany')
        .mockResolvedValue([mockTodos[1]]);

      const result = await service.findAll(userId, queryDto);

      expect(prismaService.todo.count).toHaveBeenCalledWith({
        where: {
          userId,
          title: { contains: 'Todo 2', mode: 'insensitive' },
        },
      });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].title).toBe('Todo 2');
    });

    it('should sort correctly', async () => {
      const userId = 1;
      const queryDto = { sortBy: 'title' as const, sortOrder: 'asc' as const };

      jest.spyOn(prismaService.todo, 'count').mockResolvedValue(3);
      jest.spyOn(prismaService.todo, 'findMany').mockResolvedValue(mockTodos);

      await service.findAll(userId, queryDto);

      expect(prismaService.todo.findMany).toHaveBeenCalledWith({
        where: { userId },
        skip: 0,
        take: 10,
        orderBy: { title: 'asc' },
        include: { user: true },
      });
    });

    it('should throw HttpException when no todos found (P2025)', async () => {
      const userId = 1;
      const queryDto = {};

      const prismaError: any = new Error('No todos found');
      prismaError.code = 'P2025';

      jest.spyOn(prismaService.todo, 'count').mockRejectedValue(prismaError);

      await expect(service.findAll(userId, queryDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findOne', () => {
    it('should find and return a todo', async () => {
      const todoId = 1;
      const userId = 1;

      jest.spyOn(prismaService.todo, 'findUnique').mockResolvedValue(mockTodo);

      const result = await service.findOne(todoId, userId);

      expect(prismaService.todo.findUnique).toHaveBeenCalledWith({
        where: { id: todoId, userId },
        include: { user: true },
      });
      expect(result).toEqual(mockTodo);
    });

    it('should throw NotfoundExpection when todo not found (P2025)', async () => {
      const todoId = 999;
      const userId = 1;

      const prismaError: any = new Error('Todo not found');
      prismaError.code = 'P2025';

      jest
        .spyOn(prismaService.todo, 'findUnique')
        .mockRejectedValue(prismaError);

      await expect(service.findOne(todoId, userId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should successfully update a todo', async () => {
      const todoId = 1;
      const updateTodoDto = {
        title: 'Updated Todo',
        status: Status.ACTIVE,
      };

      const updateTodo = { ...mockTodo, ...updateTodoDto };

      jest.spyOn(prismaService.todo, 'update').mockResolvedValue(updateTodo);

      const result = await service.update(todoId, updateTodoDto);

      expect(prismaService.todo.update).toHaveBeenCalledWith({
        where: { id: todoId },
        data: updateTodoDto,
      });
      expect(result).toEqual(updateTodo);
    });

    it('should throw NotFoundException when todo not found (P2025)', async () => {
      const todoId = 999;
      const updateTodoDto = {
        title: 'Updated Todo',
      };

      const prismaError: any = new Error('Todo not found');
      prismaError.code = 'P2025';

      jest.spyOn(prismaService.todo, 'update').mockRejectedValue(prismaError);

      await expect(service.update(todoId, updateTodoDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw HttpExoception on generic error', async () => {
      const todoId = 1;
      const updateTodoDto = {
        title: 'Updated Todo',
      };

      jest
        .spyOn(prismaService.todo, 'update')
        .mockRejectedValue(new Error('Database error'));

      await expect(service.update(todoId, updateTodoDto)).rejects.toThrow(
        HttpException,
      );
    });
  });

  describe('remove', () => {
    it('should successfully delete a todo', async () => {
      const todoId = 1;

      jest.spyOn(prismaService.todo, 'delete').mockResolvedValue(mockTodo);

      const result = await service.remove(todoId);

      expect(prismaService.todo.delete).toHaveBeenCalledWith({
        where: { id: todoId },
      });
    });

    it('should throw NotFoundException when todo not found (P2025)', async () => {
      const todoId = 999;

      const prismaError: any = new Error('Todo not found');
      prismaError.code = 'P2025';

      jest.spyOn(prismaService.todo, 'delete').mockRejectedValue(prismaError);

      await expect(service.remove(todoId)).rejects.toThrow(NotFoundException);
    });

    it('should throw HttpException on generic error', async () => {
      const todoId = 1;

      jest
        .spyOn(prismaService.todo, 'delete')
        .mockRejectedValue(new Error('Database error'));

      await expect(service.remove(todoId)).rejects.toThrow(HttpException);
    });
  });
});
