import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Role } from 'src/auth/enums/role.enum';
import { GetCurrentUser } from '../auth/decorators/get-current.decorator';

@Controller('categories')
@UseGuards(JwtAuthGuard)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.USER)
  create(
    @GetCurrentUser('userId') userId: number,
    @Body() createCategoryDto: CreateCategoryDto,
  ) {
    return this.categoriesService.create(userId, createCategoryDto);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.USER)
  findAll(@GetCurrentUser('userId') userId: number) {
    return this.categoriesService.findAll(userId);
  }

  @Get(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.USER)
  findOne(@Param('id') id: string, @GetCurrentUser('userId') userId: number) {
    return this.categoriesService.findOne(+id, userId);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.USER)
  update(
    @Param('id') id: string,
    @GetCurrentUser('userId') userId: number,
    @Body() UpdateCategoryDto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(+id, userId, UpdateCategoryDto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.USER)
  remove(@Param('id') id: string, @GetCurrentUser('userId') userId: number) {
    return this.categoriesService.remove(+id, userId);
  }
}
