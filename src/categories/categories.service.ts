import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from '@prisma/client';

@Injectable()
export class CategoriesService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(
    userId: number,
    createCategoryDto: CreateCategoryDto,
  ): Promise<Category> {
    try {
      const existing = await this.prismaService.category.findFirst({
        where: {
          userId,
          name: createCategoryDto.name,
        },
      });

      if (existing) {
        throw new ConflictException('Category with this name already exists');
      }

      return await this.prismaService.category.create({
        data: {
          ...createCategoryDto,
          userId,
        },
      });
    } catch (err) {
      if (err instanceof ConflictException) {
        throw err;
      }
      throw new Error('Failed to create category');
    }
  }

  async findAll(userId: number): Promise<Category[]> {
    return await this.prismaService.category.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { todos: true },
        },
      },
    });
  }

  async findOne(id: number, userId: number): Promise<Category> {
    const category = await this.prismaService.category.findFirst({
      where: { id, userId },
      include: {
        _count: {
          select: { todos: true },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return category;
  }

  async update(
    id: number,
    userId: number,
    UpdateCategoryDto: UpdateCategoryDto,
  ): Promise<Category> {
    await this.findOne(id, userId);

    try {
      return await this.prismaService.category.update({
        where: { id },
        data: UpdateCategoryDto,
      });
    } catch (err) {
      throw new Error(`Failed to update category: ${err.message}`);
    }
  }

  async remove(id: number, userId: number): Promise<Category> {
    await this.findOne(id, userId);

    try {
      return await this.prismaService.category.delete({
        where: { id },
      });
    } catch (err) {
      throw new Error(`Failed to delete category: ${err.message}`);
    }
  }
}
