import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SellerRole } from 'src/sellers/entities/seller-role.entity';
import { ArCollectionNotesController } from './ar-collection-notes.controller';
import { ArCollectionNotesService } from './ar-collection-notes.service';

@Module({
  imports: [TypeOrmModule.forFeature([SellerRole], 'postgresConnection')],
  controllers: [ArCollectionNotesController],
  providers: [ArCollectionNotesService],
})
export class ArCollectionNotesModule {}
