import {
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { User } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    try {
      const user: User = await this.prisma.user.create({
        data: createUserDto,
      });
      return user;
    } catch (err) {
      if (err.code === 'P2025') {
        throw new NotFoundException('Related record not found');
      } else if (err.code === 'P2002') {
        throw new ConflictException('Unique constraint failed');
      }
      throw new HttpException(`Failed to create user: ${err.message}`, 500);
    }
  }

  async findAll(): Promise<User[]> {
    try {
      return await this.prisma.user.findMany({
        include: {
          posts: true,
        },
      });
    } catch (err) {
      if (err.code === 'P2025') {
        throw new NotFoundException('No users found');
      } else if (err.code === 'P2002') {
        throw new ConflictException('Unique constraint failed');
      }
      throw new HttpException(`Failed to retrieve users: ${err.message}`, 500);
    }
  }

  async findOne(id: number): Promise<User | null> {
    try {
      return await this.prisma.user.findUnique({
        where: { id },
        include: {
          posts: true,
        },
      });
    } catch (err) {
      if (err.code === 'P2025') {
        throw new NotFoundException('User not found');
      } else if (err.code === 'P2002') {
        throw new ConflictException('Unique constraint failed');
      }
      throw new HttpException(`Failed to retrieve user: ${err.message}`, 500);
    }
  }

  async findByEmail(email: string): Promise<User | null> {
    try {
      return await this.prisma.user.findUnique({
        where: { email },
      });
    } catch (err) {
      if (err.code === 'P2025') {
        throw new NotFoundException('User not found');
      }
      throw new HttpException(`Failed to retrieve user: ${err.message}`, 500);
    }
  }

  async update(id: number, updateUserDto: UpdateUserDto): Promise<User> {
    try {
      return await this.prisma.user.update({
        where: { id },
        data: updateUserDto,
      });
    } catch (err) {
      if (err.code === 'P2025') {
        throw new NotFoundException('User not found');
      } else if (err.code === 'P2002') {
        throw new ConflictException('Unique constraint failed');
      }
      throw new HttpException(`Failed to update user: ${err.message}`, 500);
    }
  }

  async remove(id: number): Promise<User> {
    try {
      return await this.prisma.user.delete({
        where: { id },
      });
    } catch (err) {
      if (err.code === 'P2025') {
        throw new NotFoundException('User not found');
      } else if (err.code === 'P2002') {
        throw new ConflictException('Unique constraint failed');
      }
      throw new HttpException(`Failed to delete user: ${err.message}`, 500);
    }
  }
}
