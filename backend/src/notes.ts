import { Body, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Post, Put, Req, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Repository } from 'typeorm';
import { CATEGORIES } from './ai';
import { JwtGuard } from './auth';
import { Note } from './entities';

export class NoteDto {
  @IsString() @IsNotEmpty() @MaxLength(100) title: string;
  @IsString() @MaxLength(5000) content: string;
  @IsOptional() @IsIn(CATEGORIES) category?: string;
}

@Controller('notes')
@UseGuards(JwtGuard) // semua endpoint di sini privat
export class NotesController {
  constructor(@InjectRepository(Note) private notes: Repository<Note>) {}

  @Get()
  list(@Req() req: any) {
    return this.notes.find({ where: { userId: req.user.sub }, order: { id: 'DESC' } });
  }

  @Post()
  create(@Req() req: any, @Body() dto: NoteDto) {
    return this.notes.save({ ...dto, userId: req.user.sub });
  }

  @Put(':id')
  async update(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Body() dto: NoteDto) {
    const res = await this.notes.update({ id, userId: req.user.sub }, dto);
    if (!res.affected) throw new NotFoundException();
    return { id, ...dto };
  }

  @Delete(':id')
  async remove(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    const res = await this.notes.delete({ id, userId: req.user.sub });
    if (!res.affected) throw new NotFoundException();
    return { deleted: id };
  }
}
