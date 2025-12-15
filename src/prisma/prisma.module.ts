import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { SeedService } from './seed.service';
import { SeedController } from './prisma.controller';

@Module({
  providers: [PrismaService, SeedService],
  exports: [PrismaService],
  controllers: [SeedController],
})
export class PrismaModule {}
