import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  ConflictException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { prisma } from 'test/test-helpers';
import { PrismaClientRustError } from '@prisma/client-runtime-utils';

describe('UsersService', () => {
  let service: UsersService;
  let prismaService: PrismaService;

  const mockUser = {
    id: 1,
    email: 'test@example.com',
    name: 'Test User',
    password: '$2b$10$hashedpassword',
    role: Role.USER,
    emailVerified: false,
    verificationToken: null,
    verificationTokenExpiry: null,
    passwordResetToken: null,
    passwordResetTokenExpiry: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockUsers = [
    mockUser,
    {
      ...mockUser,
      id: 2,
      email: 'admin@example.com',
      name: 'Admin User',
      role: Role.ADMIN,
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should successfully create a user', async () => {
      const createUserDto = {
        email: 'newuser@example.com',
        name: 'New User',
        password: 'hashedPassword',
      };

      jest.spyOn(prismaService.user, 'create').mockResolvedValue(mockUser);

      const result = await service.create(createUserDto);

      expect(prismaService.user.create).toHaveBeenCalledWith({
        data: createUserDto,
      });
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException on P2025 error', async () => {
      const createUserDto = {
        email: 'newuser@example.com',
        name: 'New User',
        password: 'hashedPassword',
      };

      const prismaError: any = new Error('Related record not found');
      prismaError.code = 'P2025';

      jest.spyOn(prismaService.user, 'create').mockRejectedValue(prismaError);

      await expect(service.create(createUserDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException on P2002 error (unique constraint)', async () => {
      const createUserDto = {
        email: 'existinguser@example.com',
        name: 'Existing User',
        password: 'hashedPassword',
      };

      const prismaError: any = new Error('Unique constraint failed');
      prismaError.code = 'P2002';

      jest.spyOn(prismaService.user, 'create').mockRejectedValue(prismaError);

      await expect(service.create(createUserDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw HttpException on generic error', async () => {
      const createUserDto = {
        email: 'newuser@example.com',
        name: 'New User',
        password: 'hashedPassword',
      };

      jest
        .spyOn(prismaService.user, 'create')
        .mockRejectedValue(new Error('Database error'));

      await expect(service.create(createUserDto)).rejects.toThrow(
        HttpException,
      );
    });
  });

  describe('findAll', () => {
    it('should return all users with posts', async () => {
      jest.spyOn(prismaService.user, 'findMany').mockResolvedValue(mockUsers);

      const result = await service.findAll();

      expect(prismaService.user.findMany).toHaveBeenCalledWith({
        include: { posts: true },
      });
      expect(result).toEqual(mockUsers);
      expect(result).toHaveLength(2);
    });

    it('should throw ConflictExceptionon P2025 error', async () => {
      const prismaerror: any = new Error('No users found');
      prismaerror.code = 'P2025';

      jest.spyOn(prismaService.user, 'findMany').mockRejectedValue(prismaerror);
      await expect(service.findAll()).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException on P2002 error', async () => {
      const prismaerror: any = new Error('Unique constraint failed');
      prismaerror.code = 'P2002';

      jest.spyOn(prismaService.user, 'findMany').mockRejectedValue(prismaerror);

      await expect(service.findAll()).rejects.toThrow(ConflictException);
    });

    it('should throw HttpException on generic error', async () => {
      jest
        .spyOn(prismaService.user, 'findMany')
        .mockRejectedValue(new Error('Database error'));

      await expect(service.findAll()).rejects.toThrow(HttpException);
    });
  });

  describe('findOne', () => {
    it('should find and return a user with posts', async () => {
      const userId = 1;

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(mockUser);

      const result = await service.findOne(userId);

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { id: userId },
        include: { posts: true },
      });
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException on P2025 error', async () => {
      const userId = 999;

      const prismaError: any = new Error('User not found');
      prismaError.code = 'P2025';

      jest
        .spyOn(prismaService.user, 'findUnique')
        .mockRejectedValue(prismaError);

      await expect(service.findOne(userId)).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException on P2002 error', async () => {
      const userId = 1;
      const prismaError: any = new Error('Unique constraint failed');
      prismaError.code = 'P2002';

      jest
        .spyOn(prismaService.user, 'findUnique')
        .mockRejectedValue(prismaError);

      await expect(service.findOne(userId)).rejects.toThrow(ConflictException);
    });

    it('should throw HttpException on generic error', async () => {
      const userId = 1;

      jest
        .spyOn(prismaService.user, 'findUnique')
        .mockRejectedValue(new Error('Database error'));

      await expect(service.findOne(userId)).rejects.toThrow(HttpException);
    });
  });

  describe('findByEmail', () => {
    it('should find and return a user by email', async () => {
      const email = 'test@example.com';

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(mockUser);

      const result = await service.findByEmail(email);

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: email },
      });
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException on P2025 error', async () => {
      const email = 'nonexistent@example.com';
      const prismaError: any = new Error('User not found');
      prismaError.code = 'P2025';

      jest
        .spyOn(prismaService.user, 'findUnique')
        .mockRejectedValue(prismaError);

      await expect(service.findByEmail(email)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw HttpException on generic error', async () => {
      const email = 'test@example.com';

      jest
        .spyOn(prismaService.user, 'findUnique')
        .mockRejectedValue(new Error('Database error'));

      await expect(service.findByEmail(email)).rejects.toThrow(HttpException);
    });
  });

  describe('update', () => {
    it('should successfully update a user', async () => {
      const userId = 1;
      const updateUserDto = {
        name: 'Updated Name',
        email: 'updated@example.com',
      };

      const updatedUser = { ...mockUser, ...updateUserDto };

      jest.spyOn(prismaService.user, 'update').mockResolvedValue(updatedUser);

      const result = await service.update(userId, updateUserDto);

      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: updateUserDto,
      });
      expect(result).toEqual(updatedUser);
    });

    it('should throw NotFoundException on P2025 error', async () => {
      const userId = 999;
      const updateUserDto = { name: 'Updated Name' };

      const prismaError: any = new Error('User not found');
      prismaError.code = 'P2025';

      jest.spyOn(prismaService.user, 'update').mockRejectedValue(prismaError);

      await expect(service.update(userId, updateUserDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw conflictExceptio on P2002 error', async () => {
      const userId = 1;
      const updateUserDto = { email: 'existing@example.com' };
      const prismaError: any = new Error('Unique constraint failed');
      prismaError.code = 'P2002';

      jest.spyOn(prismaService.user, 'update').mockRejectedValue(prismaError);

      await expect(service.update(userId, updateUserDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw HttpException on generic error', async () => {
      const userId = 1;
      const updateUserDto = { name: 'Updated Name' };

      jest
        .spyOn(prismaService.user, 'update')
        .mockRejectedValue(new Error('Database error'));

      await expect(service.update(userId, updateUserDto)).rejects.toThrow(
        HttpException,
      );
    });
  });

  describe('remove', () => {
    it('should successfully remove a user', async () => {
      const userId = 1;

      jest.spyOn(prismaService.user, 'delete').mockResolvedValue(mockUser);

      const result = await service.remove(userId);

      expect(prismaService.user.delete).toHaveBeenCalledWith({
        where: { id: userId },
      });
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException on P2025 error', async () => {
      const userId = 999;
      const prismaError: any = new Error('User not found');
      prismaError.code = 'P2025';

      jest.spyOn(prismaService.user, 'delete').mockRejectedValue(prismaError);

      await expect(service.remove(userId)).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException on P2002 error', async () => {
      const userId = 1;
      const prismaerror: any = new Error('Unique constraint failed');
      prismaerror.code = 'P2002';

      jest.spyOn(prismaService.user, 'delete').mockRejectedValue(prismaerror);

      await expect(service.remove(userId)).rejects.toThrow(ConflictException);
    });

    it('should throw HttpException on generic error', async () => {
      const userId = 1;

      jest
        .spyOn(prismaService.user, 'delete')
        .mockRejectedValue(new Error('Database error'));

      await expect(service.remove(userId)).rejects.toThrow(HttpException);
    });
  });
});
