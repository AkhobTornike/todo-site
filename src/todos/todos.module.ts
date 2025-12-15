import { Module } from '@nestjs/common';
import { TodosService } from './todos.service';
import { TodosController } from './todos.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { CategoriesModule } from 'src/categories/categories.module';

@Module({
  imports: [PrismaModule, CategoriesModule],
  controllers: [TodosController],
  providers: [TodosService],
})
export class TodosModule {}
