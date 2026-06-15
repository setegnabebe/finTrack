import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  create(userId: number, dto: CreateCategoryDto) {
    return this.prisma.category.create({
      data: { userId, name: dto.name, type: dto.type },
    });
  }

  findAll(userId: number) {
    return this.prisma.category.findMany({ where: { userId } });
  }

  async findOneOrFail(userId: number, id: number) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException('Category not found');
    if (category.userId !== userId) throw new ForbiddenException();
    return category;
  }
}
