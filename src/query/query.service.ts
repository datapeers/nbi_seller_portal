import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryModel } from './entities/query.entity';
import { Repository } from 'typeorm';

@Injectable()
export class QueryService {
  constructor(
    @InjectRepository(QueryModel, 'postgresConnection')
    private readonly queryModelRepository: Repository<QueryModel>,
  ) {}

  async getQuery(name: string): Promise<QueryModel> {
    return this.queryModelRepository.findOne({
      where: { name },
    });
  }

  // Igual que getQuery pero falla explícitamente cuando el nombre no existe en
  // query_mirror, en lugar de devolver null y provocar un TypeError más abajo.
  async getQueryOrFail(name: string): Promise<QueryModel> {
    const queryCode = await this.getQuery(name);

    if (!queryCode) {
      throw new NotFoundException(`No existe la consulta "${name}"`);
    }

    return queryCode;
  }
}
