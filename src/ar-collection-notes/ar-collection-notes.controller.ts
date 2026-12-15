import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { UserDecorator } from 'src/auth/decorators/user.decorator';
import { LocalAuthGuard } from 'src/auth/guard/local.guard';
import { ArCollectionNotesService } from './ar-collection-notes.service';
import { CreateArCollectionNoteDto } from './dto/create-ar-collection-note.dto';

@Controller('ar-collection-notes')
@UseGuards(LocalAuthGuard)
export class ArCollectionNotesController {
  constructor(private readonly arCollectionNotesService: ArCollectionNotesService) {}

  // GET /ar-collection-notes: notas.
  @Get()
  findAll(@UserDecorator() user: any) {
    return this.arCollectionNotesService.findAll(user);
  }

  @Post()
  create(
    @Body(new ValidationPipe({ whitelist: true, transform: true }))
    dto: CreateArCollectionNoteDto,
    @UserDecorator() user: any,
  ) {
    return this.arCollectionNotesService.create(dto, user);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number, @UserDecorator() user: any) {
    return this.arCollectionNotesService.remove(id, user);
  }
}
